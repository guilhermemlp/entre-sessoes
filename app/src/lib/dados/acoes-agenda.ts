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
  return falha(error.code, { "22023": "Escolha uma data a partir de hoje, até 6 meses, diferente da atual.", "23505": REPETIDO }, ENVIO);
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

export async function responderPedido(id: string, aceitar: boolean): Promise<Resultado> {
  const padrao = "A resposta não foi salva. Tente de novo.";
  if (!UUID.test(id)) return { ok: false, erro: padrao };
  const supabase = await createClient();
  const { error } = await supabase.rpc("answer_session_request", { p_request: id, p_accept: aceitar });
  if (error) {
    const mudou = "Este pedido mudou ou foi retirado. Atualize a página.";
    return falha(error.code, { "22023": mudou, "42501": mudou }, padrao);
  }
  revalidatePath("/painel", "layout");
  return { ok: true };
}
