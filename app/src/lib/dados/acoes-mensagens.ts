"use server";

import { revalidatePath } from "next/cache";
import { MAXIMO, type Mensagem } from "@/lib/mensagens";
import { createClient } from "@/lib/supabase/server";

// Enviar e marcar como lida. Quem pode é decidido no banco.

const UUID = /^[0-9a-f-]{36}$/;

type Envio = { ok: true; mensagem: Mensagem } | { ok: false; erro: string; encerrada?: boolean };

// `chave` vem do aparelho: repetir um envio que já chegou devolve a mesma mensagem, sem duplicar.
export async function enviarMensagem(linkId: string, chave: string, texto: string): Promise<Envio> {
  const padrao = "A mensagem não foi enviada. Tente de novo.";
  if (!UUID.test(linkId) || !UUID.test(chave) || typeof texto !== "string") return { ok: false, erro: padrao };
  const limpo = texto.trim();
  if (!limpo) return { ok: false, erro: "Escreva a mensagem antes de enviar." };
  if (limpo.length > MAXIMO) return { ok: false, erro: `A mensagem passou de ${MAXIMO} caracteres. Divida em duas.` };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_message", { p_link: linkId, p_client_id: chave, p_body: limpo });
  if (error?.code === "42501") {
    return { ok: false, encerrada: true, erro: "A mensagem não foi enviada: o compartilhamento foi encerrado." };
  }
  if (error || !data) return { ok: false, erro: padrao };
  return { ok: true, mensagem: { id: data.id, minha: true, texto: data.body, em: data.created_at } };
}

export async function marcarLidas(linkId: string, ate: number): Promise<boolean> {
  if (!UUID.test(linkId) || !Number.isSafeInteger(ate) || ate < 1) return false;
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_messages_read", { p_link: linkId, p_upto: ate });
  if (error) return false;
  // Os números de não lidas ficam no menu, na lista de pacientes e na ficha.
  revalidatePath("/", "layout");
  return true;
}
