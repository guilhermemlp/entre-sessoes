"use server";

import { createClient } from "@/lib/supabase/server";
import { hojeNoFuso, somar, DIAS_PARA_TRAS } from "@/lib/datas";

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

export async function salvarValor(data: string, perguntaId: string, valor: number): Promise<Resultado> {
  const ctx = await contexto(data);
  if (!ctx || !Number.isInteger(valor)) return { ok: false, erro: ERRO };
  const { data: pergunta } = await ctx.supabase
    .from("variable_definitions")
    .select("current_version_id")
    .eq("id", perguntaId)
    .single();
  if (!pergunta?.current_version_id) return { ok: false, erro: ERRO };
  const dia = await idDoDia(ctx, data);
  if (!dia) return { ok: false, erro: ERRO };
  const { error } = await ctx.supabase.from("metric_entries").upsert(
    {
      daily_record_id: dia,
      variable_definition_id: perguntaId,
      user_id: ctx.uid,
      scale_version_id: pergunta.current_version_id,
      value_numeric: valor,
    },
    { onConflict: "daily_record_id,variable_definition_id" },
  );
  return error ? { ok: false, erro: ERRO } : { ok: true };
}

// "Algo marcou o dia?": uma frase por dia. Vazio apaga.
export async function salvarFrase(data: string, texto: string): Promise<Resultado> {
  const ctx = await contexto(data);
  const frase = texto.trim().slice(0, 1000);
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

// "Para a sessão": anotação para o profissional ou "só para mim" (separada no banco).
export async function guardarAnotacao(texto: string, soParaMim: boolean): Promise<Resultado> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  const corpo = texto.trim().slice(0, 1000);
  if (!uid || !corpo) return { ok: false, erro: "Escreva a anotação." };
  const { data: perfil } = await supabase.from("profiles").select("timezone").eq("id", uid).single();
  if (!perfil) return { ok: false, erro: ERRO };
  const { error } = await supabase.from("notes").insert({
    user_id: uid,
    kind: soParaMim ? "private" : "session",
    record_date: hojeNoFuso(perfil.timezone ?? "America/Sao_Paulo"),
    body: corpo,
  });
  return error ? { ok: false, erro: ERRO } : { ok: true };
}

export async function apagarAnotacao(id: string): Promise<Resultado> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").delete().eq("id", id).in("kind", ["session", "private"]);
  return error ? { ok: false, erro: ERRO } : { ok: true };
}
