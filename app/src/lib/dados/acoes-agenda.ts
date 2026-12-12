"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Pedidos de mudança de sessão. Quem pode pedir, retirar e responder é decidido no banco.

type Resultado = { ok: true } | { ok: false; erro: string };

const UUID = /^[0-9a-f-]{36}$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

const ENVIO = "O pedido não foi enviado. Tente de novo.";
const REPETIDO = "Você já tem um pedido em aberto. Atualize a página.";

const falha = (codigo: string, porCodigo: Record<string, string>, padrao: string): Resultado => ({
  ok: false,
  erro: porCodigo[codigo] ?? padrao,
});

export async function pedirRemarcacao(linkId: string, data: string, hora: string): Promise<Resultado> {
  if (!UUID.test(linkId) || !DATA.test(data) || !HORA.test(hora)) return { ok: false, erro: "Escolha a data e o horário." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_session_change", { p_link: linkId, p_kind: "reschedule", p_on: data, p_time: hora });
  if (!error) return { ok: true };
  return falha(error.code, { "22000": "Você já tem uma sessão nesse dia. Escolha outro.", "22023": "Escolha uma data a partir de hoje, até 6 meses, diferente da atual.", "23505": REPETIDO }, ENVIO);
}

// Presença confirmada para a data e o horário que a pessoa está vendo.
export async function confirmarPresenca(linkId: string, data: string, hora: string): Promise<Resultado> {
  const padrao = "Não deu para confirmar. Tente de novo.";
  if (!UUID.test(linkId) || !DATA.test(data) || !HORA.test(hora)) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_session", { p_link: linkId, p_on: data, p_time: hora });
  if (!error) return { ok: true };
  return falha(error.code, { "22023": "Essa sessão mudou. Atualize a página." }, padrao);
}

export async function pedirCancelamento(linkId: string): Promise<Resultado> {
  if (!UUID.test(linkId)) return { ok: false, erro: ENVIO };
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_session_change", { p_link: linkId, p_kind: "cancel" });
  if (!error) return { ok: true };
  return falha(error.code, { "22023": "Essa sessão mudou. Atualize a página.", "23505": REPETIDO }, ENVIO);
}

export async function retirarPedido(id: string): Promise<Resultado> {
  const padrao = "Não deu para retirar o pedido. Tente de novo.";
  if (!UUID.test(id)) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_session_request", { p_request: id });
  if (!error) return { ok: true };
  return falha(error.code, { "42501": "O pedido já foi respondido. Atualize a página." }, padrao);
}

// A pessoa leu o que mudou na agenda. A RLS só deixa marcar os próprios avisos.
export async function marcarAvisosVistos(ids: string[]): Promise<Resultado> {
  const padrao = "Não deu para marcar como visto. Tente de novo.";
  if (!ids.length || ids.length > 100 || !ids.every((id) => UUID.test(id))) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.from("notices").update({ read_at: new Date().toISOString() }).in("id", ids);
  return error ? { ok: false, erro: padrao } : { ok: true };
}

export async function responderPedido(id: string, aceitar: boolean): Promise<Resultado> {
  const padrao = "A resposta não foi salva. Tente de novo.";
  if (!UUID.test(id)) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.rpc("answer_session_request", { p_request: id, p_accept: aceitar });
  if (error) {
    const mudou = "Este pedido mudou ou foi retirado. Atualize a página.";
    const mesmoDia = "Este paciente já tem outra sessão no dia proposto. Recuse e combine outra data.";
    return falha(error.code, { "22023": mudou, "42501": mudou, "22000": mesmoDia }, padrao);
  }
  revalidatePath("/painel", "layout");
  return { ok: true };
}

// Compromissos e notas da agenda do profissional. A RLS só deixa mexer nos próprios.
export async function salvarCompromisso(id: string | null, data: string, hora: string, minutos: number, titulo: string, anotacao: string): Promise<Resultado> {
  const padrao = "Não salvou. Tente de novo.";
  const nome = titulo.trim().slice(0, 120);
  if (!nome) return { ok: false, erro: "Escreva o que é." };
  if (!DATA.test(data) || (hora && !HORA.test(hora)) || (id && !UUID.test(id)) || !Number.isInteger(minutos) || minutos < 5 || minutos > 720)
    return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) return { ok: false, erro: padrao };
  const campos = { on_date: data, at_time: hora || null, minutes: minutos, title: nome, details: anotacao.trim().slice(0, 2000) || null };
  const { data: linhas, error } = id
    ? await supabase.from("agenda_items").update(campos).eq("id", id).select("id")
    : await supabase.from("agenda_items").insert({ ...campos, professional_id: uid }).select("id");
  if (error) return { ok: false, erro: padrao };
  if (!linhas.length) return { ok: false, erro: "Este item não existe mais. Atualize a página." };
  revalidatePath("/painel", "layout");
  return { ok: true };
}

export async function excluirCompromisso(id: string): Promise<Resultado> {
  const padrao = "Não deu para excluir. Tente de novo.";
  if (!UUID.test(id)) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.from("agenda_items").delete().eq("id", id);
  if (error) return { ok: false, erro: padrao };
  revalidatePath("/painel", "layout");
  return { ok: true };
}
