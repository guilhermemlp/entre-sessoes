"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Situacao } from "@/lib/agenda";
import { hojeNoFuso } from "@/lib/datas";

// Ações do painel: convite, perguntas extras e sessões. Todas passam pela RLS do profissional.

type Resultado = { ok: true; msg?: string; token?: string } | { ok: false; erro: string };

const SEM_HABITUAL = { regular_session_on: null, regular_session_time: null };
const ERRO = "Não deu certo. Tente de novo em instantes.";
const UUID = /^[0-9a-f-]{36}$/;

async function ctx() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub ?? null;
  const { data: perfil } = uid
    ? await supabase.from("profiles").select("timezone").eq("id", uid).single()
    : { data: null };
  return { supabase, uid, hoje: hojeNoFuso(perfil?.timezone ?? "America/Sao_Paulo") };
}

const atualizar = (linkId?: string) => {
  revalidatePath("/painel", "layout");
  if (linkId) revalidatePath(`/painel/pacientes/${linkId}`, "layout");
};

// Tira o paciente do painel: encerra o compartilhamento. A conta e os dados continuam com ele.
export async function removerPaciente(linkId: string): Promise<Resultado> {
  if (!UUID.test(linkId)) return { ok: false, erro: ERRO };
  const supabase = await createClient();
  const { error } = await supabase.rpc("end_sharing", { p_link: linkId });
  // 42501: já encerrado, talvez pelo paciente. O resultado é o mesmo.
  if (error && error.code !== "42501") return { ok: false, erro: "O paciente não foi removido. Tente de novo." };
  atualizar();
  redirect("/painel");
}

// R3: convidar paciente.
export async function criarConvite(nome: string, proxima: string, hora: string, freq: number, perguntas: string[]): Promise<Resultado> {
  const { supabase, uid, hoje } = await ctx();
  const dados = z
    .object({
      nome: z.string().trim().min(1, "Digite o nome do paciente.").max(80, "Nome muito longo."),
      proxima: z.union([z.literal(""), z.iso.date()]),
      freq: z.union([z.literal(0), z.literal(7), z.literal(14)]),
      perguntas: z.array(z.string().regex(UUID)).max(30),
    })
    .safeParse({ nome, proxima, freq, perguntas });
  if (!uid || !dados.success) return { ok: false, erro: dados.error?.issues[0]?.message ?? ERRO };
  if (dados.data.proxima && dados.data.proxima < hoje) return { ok: false, erro: "Escolha hoje ou uma data futura." };
  if (dados.data.proxima && !/^\d{2}:\d{2}$/.test(hora)) return { ok: false, erro: "Escolha o horário da sessão." };
  const { data, error } = await supabase
    .from("invites")
    .insert({
      professional_id: uid,
      patient_name: dados.data.nome,
      next_session_on: dados.data.proxima || null,
      next_session_time: dados.data.proxima ? hora : null,
      session_every_days: dados.data.proxima ? dados.data.freq : 0,
      question_ids: dados.data.perguntas,
    })
    .select("token")
    .single();
  if (error || !data) return { ok: false, erro: ERRO };
  atualizar();
  return { ok: true, token: data.token };
}

export async function cancelarConvite(id: string): Promise<Resultado> {
  const { supabase } = await ctx();
  if (!UUID.test(id)) return { ok: false, erro: ERRO };
  const { error } = await supabase.from("invites").update({ canceled_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, erro: ERRO };
  atualizar();
  return { ok: true };
}

// R6: marcar ou desmarcar uma pergunta extra para o paciente.
export async function marcarPergunta(linkId: string, perguntaId: string, ligada: boolean): Promise<Resultado> {
  const { supabase } = await ctx();
  if (!UUID.test(linkId) || !UUID.test(perguntaId)) return { ok: false, erro: ERRO };
  const agora = new Date().toISOString();
  const { data: mudou, error } = await supabase
    .from("link_questions")
    .update(ligada ? { enabled_at: agora, disabled_at: null } : { disabled_at: agora })
    .eq("care_link_id", linkId)
    .eq("variable_definition_id", perguntaId)
    .select("care_link_id");
  if (error) return { ok: false, erro: ERRO };
  if (ligada && !mudou?.length) {
    const { error: e2 } = await supabase.from("link_questions").insert({ care_link_id: linkId, variable_definition_id: perguntaId });
    if (e2) return { ok: false, erro: ERRO };
  }
  atualizar(linkId);
  return { ok: true };
}

// R8: a lista é do profissional e vale para todos os pacientes dele.
export async function criarPergunta(linkId: string, texto: string, tipo: "scale5" | "yes_no"): Promise<Resultado> {
  const { supabase } = await ctx();
  const label = texto.trim();
  if (!label || label.length > 120 || !UUID.test(linkId)) return { ok: false, erro: "Escreva a pergunta (até 120 caracteres)." };
  const { data, error } = await supabase.rpc("create_question", { p_label: label, p_kind: tipo });
  if (error || !data) return { ok: false, erro: ERRO };
  // Como no protótipo, a pergunta nova já fica marcada para este paciente.
  return marcarPergunta(linkId, data, true);
}

export async function renomearPergunta(linkId: string, perguntaId: string, texto: string): Promise<Resultado> {
  const { supabase } = await ctx();
  const label = texto.trim();
  if (!label || label.length > 120 || !UUID.test(perguntaId)) return { ok: false, erro: "Escreva a pergunta (até 120 caracteres)." };
  const { error } = await supabase.rpc("rename_question", { p_var: perguntaId, p_label: label });
  if (error) return { ok: false, erro: ERRO };
  atualizar(linkId);
  return { ok: true };
}

// Remover: sai da lista e de todos os pacientes. As respostas já dadas continuam no mapa e no resumo.
export async function removerPergunta(linkId: string, perguntaId: string): Promise<Resultado> {
  const { supabase } = await ctx();
  if (!UUID.test(perguntaId)) return { ok: false, erro: ERRO };
  const { error } = await supabase.from("variable_definitions").update({ archived_at: new Date().toISOString() }).eq("id", perguntaId);
  if (error) return { ok: false, erro: ERRO };
  atualizar(linkId);
  return { ok: true };
}

export async function restaurarPergunta(linkId: string, perguntaId: string): Promise<Resultado> {
  const { supabase } = await ctx();
  if (!UUID.test(perguntaId)) return { ok: false, erro: ERRO };
  const { error } = await supabase.from("variable_definitions").update({ archived_at: null }).eq("id", perguntaId);
  if (error) return { ok: false, erro: ERRO };
  return marcarPergunta(linkId, perguntaId, true);
}

// R7: próxima sessão (data, horário, repetição).
export async function salvarSessao(linkId: string, data: string, hora: string, freq: number): Promise<Resultado> {
  const { supabase, hoje } = await ctx();
  if (!UUID.test(linkId)) return { ok: false, erro: ERRO };
  if (!data) return { ok: false, erro: "Escolha uma data." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, erro: "Escolha uma data." };
  if (data < hoje) return { ok: false, erro: "Escolha hoje ou uma data futura." };
  if (!/^\d{2}:\d{2}$/.test(hora)) return { ok: false, erro: "Escolha um horário." };
  if (![0, 7, 14].includes(freq)) return { ok: false, erro: ERRO };
  const { data: antes } = await supabase.from("care_links").select("next_session_on, next_session_time").eq("id", linkId).single();
  if (!antes) return { ok: false, erro: ERRO };
  // Data ou horário novos viram o habitual. Salvar sem mexer neles mantém uma remarcação "só desta vez".
  const mudou = antes.next_session_on !== data || antes.next_session_time.slice(0, 5) !== hora;
  const { error } = await supabase
    .from("care_links")
    .update({
      next_session_on: data,
      next_session_time: hora,
      session_every_days: freq,
      ...(mudou || !freq ? SEM_HABITUAL : {}),
    })
    .eq("id", linkId);
  if (error) return { ok: false, erro: ERRO };
  atualizar(linkId);
  return { ok: true };
}

export async function desmarcarSessao(linkId: string): Promise<Resultado> {
  const { supabase } = await ctx();
  if (!UUID.test(linkId)) return { ok: false, erro: ERRO };
  const { error } = await supabase.from("care_links").update({ next_session_on: null, ...SEM_HABITUAL }).eq("id", linkId);
  if (error) return { ok: false, erro: ERRO };
  atualizar(linkId);
  return { ok: true, msg: "Sessão desmarcada." };
}

// Registra uma sessão de hoje ou passada, com a situação. O banco avança a próxima quando era dela que se tratava.
export async function registrarSessao(linkId: string, data: string, hora: string, situacao: Situacao): Promise<Resultado> {
  if (!UUID.test(linkId) || !["held", "missed", "canceled"].includes(situacao)) return { ok: false, erro: ERRO };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, erro: "Escolha uma data." };
  if (hora && !/^\d{2}:\d{2}$/.test(hora)) return { ok: false, erro: "Confira o horário." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_session", { p_link: linkId, p_on: data, p_time: (hora || null) as string, p_outcome: situacao });
  if (error) return { ok: false, erro: error.code === "22023" ? "Escolha hoje ou uma data do último ano." : ERRO };
  atualizar(linkId);
  return { ok: true };
}

export async function desfazerSessao(linkId: string, data: string): Promise<Resultado> {
  if (!UUID.test(linkId) || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, erro: ERRO };
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_session", { p_link: linkId, p_on: data });
  if (error) return { ok: false, erro: error.code === "22023" ? "Este registro já foi desfeito. Atualize a página." : ERRO };
  atualizar(linkId);
  return { ok: true };
}
