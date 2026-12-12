"use server";

import { createClient } from "@/lib/supabase/server";
import { hojeNoFuso, somar, DIAS_PARA_TRAS } from "@/lib/datas";
import { oQueVe } from "@/lib/permissoes";

// Salvamento automático do registro (D-017): cada toque chama uma destas ações.
// Tudo passa pela RLS com a sessão da própria pessoa. Texto livre nunca vai para log (doc 04).

type Resultado = { ok: true } | { ok: false; erro: string };

const ERRO = "Não salvou. Confira a conexão e tente de novo.";
const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function contexto(data: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid || !DATA.test(data)) return null;
  const { data: perfil } = await supabase.from("profiles").select("timezone").eq("id", uid).single();
  // Sem o fuso, o registro poderia cair no dia errado.
  if (!perfil) return null;
  const timezone = perfil.timezone ?? "America/Sao_Paulo";
  const hoje = hojeNoFuso(timezone);
  // Até 4 semanas atrás, nunca no futuro (protótipo: BACK = 27).
  if (data > hoje || data < somar(-DIAS_PARA_TRAS, hoje)) return null;
  return { supabase, uid, timezone };
}

async function idDoDia(ctx: NonNullable<Awaited<ReturnType<typeof contexto>>>, data: string) {
  const { supabase, uid, timezone } = ctx;
  await supabase
    .from("daily_records")
    .upsert({ user_id: uid, record_date: data, timezone }, { onConflict: "user_id,record_date", ignoreDuplicates: true });
  const { data: dia } = await supabase.from("daily_records").select("id").eq("user_id", uid).eq("record_date", data).single();
  return dia?.id ?? null;
}

// Perguntas iguais pedidas por profissionais diferentes recebem a mesma resposta, num pedido só.
export async function salvarValor(data: string, perguntaIds: string | string[], valor: number): Promise<Resultado> {
  const ids = [perguntaIds].flat();
  const ctx = await contexto(data);
  if (!ctx || !ids.length || !Number.isInteger(valor)) return { ok: false, erro: ERRO };
  const { data: perguntas } = await ctx.supabase.from("variable_definitions").select("id, current_version_id").in("id", ids);
  const versoes = new Map(perguntas?.map((p) => [p.id, p.current_version_id]));
  if (!ids.every((id) => versoes.get(id))) return { ok: false, erro: ERRO };
  const dia = await idDoDia(ctx, data);
  if (!dia) return { ok: false, erro: ERRO };
  const { error } = await ctx.supabase.from("metric_entries").upsert(
    ids.map((id) => ({
      daily_record_id: dia,
      variable_definition_id: id,
      user_id: ctx.uid,
      scale_version_id: versoes.get(id)!,
      value_numeric: valor,
    })),
    { onConflict: "daily_record_id,variable_definition_id" },
  );
  return error ? { ok: false, erro: ERRO } : { ok: true };
}

// O que a pessoa escreve sobre o dia: um texto por dia. Vazio apaga.
export async function salvarFrase(data: string, texto: string): Promise<Resultado> {
  const ctx = await contexto(data);
  const frase = texto.trim().slice(0, 5000);
  if (!ctx) return { ok: false, erro: ERRO };
  const { data: existente, error: e1 } = await ctx.supabase
    .from("notes")
    .select("id")
    .eq("user_id", ctx.uid)
    .eq("kind", "day")
    .eq("record_date", data)
    .maybeSingle();
  if (e1) return { ok: false, erro: ERRO };
  if (!frase) {
    if (!existente) return { ok: true };
    const { error: e2 } = await ctx.supabase.from("notes").delete().eq("id", existente.id);
    return e2 ? { ok: false, erro: ERRO } : { ok: true };
  }
  // A frase aparece junto do registro do dia: sem ele, o profissional não a veria.
  if (!existente && !(await idDoDia(ctx, data))) return { ok: false, erro: ERRO };
  const { error } = existente
    ? await ctx.supabase.from("notes").update({ body: frase }).eq("id", existente.id)
    : await ctx.supabase.from("notes").insert({ user_id: ctx.uid, kind: "day", record_date: data, body: frase });
  return error ? { ok: false, erro: ERRO } : { ok: true };
}

// Vínculos ativos para os quais a pessoa deixa os assuntos ligados.
async function quemVeAssuntos(supabase: Awaited<ReturnType<typeof createClient>>, uid: string) {
  const { data, error } = await supabase
    .from("care_links")
    .select("id, share_grants(category, revoked_at)")
    .eq("patient_id", uid)
    .eq("status", "active");
  return error ? null : data.filter((v) => oQueVe(v.share_grants).assuntos).map((v) => v.id);
}

// Privada, ou assunto para a sessão de um profissional. Sem profissional ativo, o assunto espera a pessoa escolher.
export type Destino = { privada: true } | { privada: false; vinculo: string | null };

export async function guardarAnotacao(texto: string, destino: Destino): Promise<Resultado> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  const corpo = texto.trim().slice(0, 1000);
  if (!uid || !corpo) return { ok: false, erro: "Escreva a anotação." };
  const { data: perfil } = await supabase.from("profiles").select("timezone").eq("id", uid).single();
  if (!perfil) return { ok: false, erro: ERRO };

  const vinculo = destino.privada ? null : destino.vinculo;
  if (!destino.privada) {
    const veem = await quemVeAssuntos(supabase, uid);
    if (!veem) return { ok: false, erro: ERRO };
    // Nunca compartilha sem a pessoa saber com quem.
    if (vinculo ? !veem.includes(vinculo) : veem.length > 0) {
      return { ok: false, erro: "Escolha para qual sessão é este assunto." };
    }
  }
  const { error } = await supabase.from("notes").insert({
    user_id: uid,
    kind: destino.privada ? "private" : "session",
    care_link_id: vinculo,
    record_date: hojeNoFuso(perfil.timezone ?? "America/Sao_Paulo"),
    body: corpo,
  });
  return error ? { ok: false, erro: ERRO } : { ok: true };
}

// Escolhe ou troca quem vê um assunto. Passa a valer como anotado hoje, para entrar na próxima sessão.
export async function compartilharAnotacao(id: string, vinculo: string): Promise<Resultado> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) return { ok: false, erro: ERRO };
  const [r1, veem] = await Promise.all([supabase.from("profiles").select("timezone").eq("id", uid).single(), quemVeAssuntos(supabase, uid)]);
  if (r1.error || !veem) return { ok: false, erro: ERRO };
  if (!veem.includes(vinculo)) return { ok: false, erro: "Escolha para qual sessão é este assunto." };
  const { data, error } = await supabase
    .from("notes")
    .update({ care_link_id: vinculo, record_date: hojeNoFuso(r1.data.timezone ?? "America/Sao_Paulo") })
    .eq("id", id)
    .eq("kind", "session")
    .select("id");
  if (error) return { ok: false, erro: ERRO };
  return data.length ? { ok: true } : { ok: false, erro: "Esta anotação não existe mais. Atualize a página." };
}

// Muda só o texto: quem vê continua o mesmo.
export async function editarAnotacao(id: string, texto: string): Promise<Resultado> {
  const corpo = texto.trim().slice(0, 1000);
  if (!corpo) return { ok: false, erro: "Escreva a anotação." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("notes").update({ body: corpo }).eq("id", id).in("kind", ["session", "private"]).select("id");
  if (error) return { ok: false, erro: ERRO };
  return data.length ? { ok: true } : { ok: false, erro: "Esta anotação não existe mais. Atualize a página." };
}

export async function apagarAnotacao(id: string): Promise<Resultado> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").delete().eq("id", id).in("kind", ["session", "private"]);
  return error ? { ok: false, erro: ERRO } : { ok: true };
}
