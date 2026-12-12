import { opcional } from "./opcional";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { hojeNoFuso } from "@/lib/datas";
import type { Mensagem } from "@/lib/mensagens";
import { createClient } from "@/lib/supabase/server";
import { exigir } from "./exigir";

// Conversas, lidas com a sessão de quem abre: a RLS decide quem lê.
// O paciente lê sempre; o profissional, só enquanto o compartilhamento está ativo.

type Banco = Awaited<ReturnType<typeof createClient>>;

const UUID = /^[0-9a-f-]{36}$/;
// Quantas mensagens vêm por vez.
const PAGINA = 50;
const COLUNAS = "id, from_patient, body, created_at";

type Linha = { id: number; from_patient: boolean; body: string; created_at: string };

const paraMensagem = (l: Linha, souPaciente: boolean): Mensagem => ({
  id: l.id,
  minha: l.from_patient === souPaciente,
  texto: l.body,
  em: l.created_at,
});

// Nulo quando a pessoa não faz parte da conversa ou perdeu o acesso.
async function acesso(supabase: Banco, uid: string, linkId: string) {
  if (!UUID.test(linkId)) return null;
  const { data, error } = await supabase.from("care_links").select("patient_id, status").eq("id", linkId).maybeSingle();
  if (error) throw new Error("a conversa não carregou", { cause: error.code });
  if (!data) return null;
  const souPaciente = data.patient_id === uid;
  const encerrada = data.status !== "active";
  return encerrada && !souPaciente ? null : { souPaciente, encerrada };
}

// As mais recentes, ou as anteriores a uma mensagem. Pede uma a mais para saber se há outras antes.
async function ultimas(supabase: Banco, linkId: string, souPaciente: boolean, antes?: number) {
  let consulta = supabase.from("messages").select(COLUNAS).eq("care_link_id", linkId);
  if (antes !== undefined) consulta = consulta.lt("id", antes);
  const { data, error } = await consulta.order("id", { ascending: false }).limit(PAGINA + 1);
  if (error) throw new Error("as mensagens não carregaram", { cause: error.code });
  return {
    mensagens: data.slice(0, PAGINA).reverse().map((l) => paraMensagem(l, souPaciente)),
    haMais: data.length > PAGINA,
  };
}

async function seguintes(supabase: Banco, linkId: string, souPaciente: boolean, depois: number) {
  const { data, error } = await supabase
    .from("messages")
    .select(COLUNAS)
    .eq("care_link_id", linkId)
    .gt("id", depois)
    .order("id")
    .limit(PAGINA + 1);
  if (error) throw new Error("as mensagens não carregaram", { cause: error.code });
  return { mensagens: data.slice(0, PAGINA).map((l) => paraMensagem(l, souPaciente)), haMais: data.length > PAGINA };
}

export type Trecho = { mensagens: Mensagem[]; haMais: boolean; encerrada: boolean };

// Usado pela rota que a conversa aberta consulta.
export async function buscarTrecho(uid: string, linkId: string, cursor: { antes: number } | { depois: number }): Promise<Trecho | null> {
  const supabase = await createClient();
  const a = await acesso(supabase, uid, linkId);
  if (!a) return null;
  const trecho =
    "antes" in cursor
      ? await ultimas(supabase, linkId, a.souPaciente, cursor.antes)
      : await seguintes(supabase, linkId, a.souPaciente, cursor.depois);
  return { ...trecho, encerrada: a.encerrada };
}

export type ConversaAberta = Trecho & { linkId: string; timezone: string; hoje: string; naoLidas: number };

const pessoa = cache(async () => {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) redirect("/entrar");
  return { supabase, uid };
});

// Não lidas por conversa, só para quem está vendo: o outro lado não sabe.
export const contarNaoLidas = cache(async (): Promise<Record<string, number>> => {
  const { supabase } = await pessoa();
  const { data, error } = await supabase.rpc("my_unread_messages");
  if (error) throw new Error("as não lidas não carregaram", { cause: error.code });
  return Object.fromEntries(data.map((l) => [l.care_link_id, l.unread]));
});

export async function carregarConversa(linkId: string): Promise<ConversaAberta | null> {
  const { supabase, uid } = await pessoa();
  const a = await acesso(supabase, uid, linkId);
  if (!a) return null;
  const [trecho, naoLidas, r3] = await Promise.all([
    ultimas(supabase, linkId, a.souPaciente),
    opcional(contarNaoLidas()),
    supabase.from("profiles").select("timezone").eq("id", uid).single(),
  ]);
  const timezone = exigir(r3).timezone ?? "America/Sao_Paulo";
  return { ...trecho, encerrada: a.encerrada, linkId, timezone, hoje: hojeNoFuso(timezone), naoLidas: naoLidas ? (naoLidas[linkId] ?? 0) : 1 };
}

// naoLidas nulo: a contagem não carregou.
export type ItemDeConversa = { linkId: string; profissional: string; encerrada: boolean; naoLidas: number | null };

// Conversas do paciente: as ativas e as encerradas que têm alguma mensagem.
export async function carregarConversasDoPaciente(): Promise<ItemDeConversa[]> {
  const { supabase } = await pessoa();
  const [{ data: vinculos, error }, naoLidas] = await Promise.all([supabase.rpc("my_care_links"), opcional(contarNaoLidas())]);
  if (error) throw new Error("as conversas não carregaram", { cause: error.code });
  const comMensagem = await Promise.all(
    vinculos.map(async (v) => {
      if (v.status === "active") return true;
      const r = await supabase.from("messages").select("id").eq("care_link_id", v.id).limit(1);
      if (r.error) throw new Error("as conversas não carregaram", { cause: r.error.code });
      return r.data.length > 0;
    }),
  );
  return vinculos
    .filter((_, i) => comMensagem[i])
    .map((v) => ({
      linkId: v.id,
      profissional: v.professional_name ?? "Seu profissional",
      encerrada: v.status !== "active",
      naoLidas: naoLidas ? (naoLidas[v.id] ?? 0) : null,
    }));
}
