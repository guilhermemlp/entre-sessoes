import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  confirmada,
  conflitos,
  depoisDeCancelar,
  diasDaAgenda,
  MINUTOS_DA_SESSAO,
  paraPassada,
  paraSerie,
  previstas,
  segunda,
  textoDoConflito,
  ultimaFeita,
  type Compromisso,
  type Horario,
} from "@/lib/agenda";
import { desdeASessao, diaDoTopo, SEM_SESSAO } from "@/lib/inicio";
import { hojeNoFuso, somar, type DataISO } from "@/lib/datas";
import { createClient } from "@/lib/supabase/server";
import { exigir } from "./exigir";
import { oQueVe } from "@/lib/permissoes";
import { carregarDiasRegistrados, carregarQuandoAnotou, contexto, ultimaSessao } from "./profissional";

const COLUNAS =
  "id, patient_id, patient_name, status, consented_at, next_session_on, next_session_time, session_every_days, regular_session_on, regular_session_time, next_is_extra, session_minutes, planned_sessions(on_date, at_time, is_series, regular_on, regular_time), confirmed_on, confirmed_time, sessions(held_on, held_time, outcome, closed_at), session_requests(id, kind, status, session_on, session_time, proposed_on, proposed_time, created_at), share_grants(category, revoked_at)";

const horario = (data: string, hora: string): Horario => ({ data, hora: hora.slice(0, 5) });

// Paciente ---------------------------------------------------------------------

export type PedidoDoPaciente = {
  id: string;
  tipo: "reschedule" | "cancel";
  de: Horario;
  para: Horario | null;
  situacao: "pending" | "accepted" | "declined";
};

export type SessaoDoPaciente = {
  linkId: string;
  profissional: string;
  proxima: Horario | null;
  confirmada: boolean;
  // Depois da próxima: as já marcadas e as que a repetição prevê, em ordem.
  seguintes: (Horario & { marcada: boolean })[];
  pedido: PedidoDoPaciente | null;
};

export async function carregarAgendaPaciente() {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) redirect("/entrar");
  const perfil = exigir(await supabase.from("profiles").select("timezone").eq("id", uid).single());
  const hoje = hojeNoFuso(perfil.timezone ?? "America/Sao_Paulo");

  const [r1, r2] = await Promise.all([
    supabase.rpc("my_care_links"),
    supabase
      .from("care_links")
      .select(COLUNAS)
      .eq("patient_id", uid)
      .order("created_at")
      .order("created_at", { referencedTable: "session_requests", ascending: false })
      .limit(1, { referencedTable: "session_requests" }),
  ]);
  const vinculos = exigir(r2);
  const nomes = new Map(exigir(r1).map((n) => [n.id, n.professional_name]));
  const nome = (id: string) => nomes.get(id) ?? "Seu profissional";

  const sessoes: SessaoDoPaciente[] = vinculos
    .filter((v) => v.status === "active")
    .map((v) => {
      const serie = paraSerie(v);
      const r = v.session_requests[0];
      // Só o último pedido, e só enquanto diz algo útil: em aberto, ou respondido sobre uma sessão que ainda não passou.
      const util = r && (r.status === "pending" || ((r.status === "accepted" || r.status === "declined") && r.session_on >= hoje));
      return {
        linkId: v.id,
        profissional: nome(v.id),
        proxima: serie.proxima ? { data: serie.proxima, hora: serie.hora } : null,
        confirmada: confirmada(v),
        seguintes: [
          ...(serie.marcadas ?? []).filter((m) => m.data >= hoje).map((m) => ({ data: m.data, hora: m.hora, marcada: true })),
          ...(serie.proxima && serie.proxima >= hoje ? previstas(serie, somar(60, hoje)).slice(0, 3).map((p) => ({ ...p, marcada: false })) : []),
        ].sort((a, b) => a.data.localeCompare(b.data)),
        pedido: util
          ? {
              id: r.id,
              tipo: r.kind,
              de: horario(r.session_on, r.session_time),
              para: r.proposed_on && r.proposed_time ? horario(r.proposed_on, r.proposed_time) : null,
              situacao: r.status as PedidoDoPaciente["situacao"],
            }
          : null,
      };
    });

  const anteriores = vinculos
    .flatMap((v) =>
      v.sessions.map((s) => ({ id: `${v.id}-${s.held_on}`, ...paraPassada(s), profissional: nome(v.id) })),
    )
    .sort((a, b) => b.data.localeCompare(a.data));

  return { hoje, sessoes, anteriores };
}

// Profissional -----------------------------------------------------------------

const quemConfirmou = (vinculos: ({ id: string } & Parameters<typeof confirmada>[0])[]) => new Set(vinculos.filter(confirmada).map((v) => v.id));
// Só a sessão marcada pode estar confirmada: a prevista e a feita, não.
const marcar = <T extends { linkId: string; tipo: string }>(i: T, sim: Set<string>) => ({ ...i, confirmada: i.tipo === "marcada" && sim.has(i.linkId) });

export type Pedido = {
  id: string;
  linkId: string;
  nome: string;
  tipo: "reschedule" | "cancel";
  de: Horario;
  para: Horario | null;
  repete: boolean;
  // Para onde a agenda vai se um cancelamento for aceito (nulo: fica sem data).
  seguinte: Horario | null;
  // O que já ocupa o horário proposto, por escrito. Vazio: está livre.
  conflito: string;
  vencido: boolean;
  criado: string;
};

const carregarVinculos = cache(async () => {
  const { supabase, uid } = await contexto();
  return exigir(
    await supabase
      .from("care_links")
      .select(COLUNAS)
      .eq("professional_id", uid)
      .eq("status", "active")
      .eq("session_requests.status", "pending"),
  );
});

// Até onde uma repetição é conferida contra o que já existe.
const DIAS_DE_CONFLITO = 56;

// O que já ocupa este horário (e as repetições dele), por escrito. Vazio: está livre.
export async function conferirHorario(linkId: string | null, data: DataISO, hora: string, freq: number, minutos?: number): Promise<string> {
  const vinculos = await carregarVinculos();
  const datas: Horario[] = [];
  for (let d = data; d <= somar(freq ? DIAS_DE_CONFLITO : 0, data); d = somar(freq || 1, d)) datas.push({ data: d, hora });
  const compromissos = await carregarCompromissos(data, datas.at(-1)!.data);
  const duracao = minutos ?? vinculos.find((v) => v.id === linkId)?.session_minutes ?? MINUTOS_DA_SESSAO;
  const achados = conflitos(
    vinculos.map((v) => ({ linkId: v.id, nome: v.patient_name, minutos: v.session_minutes, serie: paraSerie(v) })),
    compromissos,
    datas,
    duracao,
    linkId,
  );
  return achados.length ? textoDoConflito(achados) : "";
}

export const carregarPedidos = cache(async (): Promise<Pedido[]> => {
  const [{ hoje }, vinculos] = await Promise.all([contexto(), carregarVinculos()]);
  const pedidos = vinculos
    .flatMap((v) => v.session_requests.map((r) => ({ v, r })))
    .sort((a, b) => a.r.session_on.localeCompare(b.r.session_on) || a.r.created_at.localeCompare(b.r.created_at));
  return Promise.all(
    pedidos.map(async ({ v, r }) => {
      const serie = paraSerie(v);
      const para = r.proposed_on && r.proposed_time ? horario(r.proposed_on, r.proposed_time) : null;
      return {
        id: r.id,
        linkId: v.id,
        nome: v.patient_name,
        tipo: r.kind,
        de: horario(r.session_on, r.session_time),
        para,
        repete: serie.freq > 0,
        seguinte: depoisDeCancelar(serie, hoje),
        conflito: para && para.data >= hoje ? await conferirHorario(v.id, para.data, para.hora, 0) : "",
        vencido: !!para && para.data < hoje,
        criado: r.created_at,
      };
    }),
  );
});

// Compromissos e notas do profissional de `inicio` a `fim`, os sem horário primeiro.
export async function carregarCompromissos(inicio: string, fim: string): Promise<(Compromisso & { data: string })[]> {
  const { supabase, uid } = await contexto();
  const linhas = exigir(
    await supabase
      .from("agenda_items")
      .select("id, on_date, at_time, minutes, title, details")
      .eq("professional_id", uid)
      .gte("on_date", inicio)
      .lte("on_date", fim)
      .order("at_time", { nullsFirst: true })
      .order("created_at"),
  );
  return linhas.map((c) => ({ id: c.id, data: c.on_date, hora: c.at_time?.slice(0, 5) ?? null, minutos: c.minutes, titulo: c.title, anotacao: c.details ?? "" }));
}

export type Modo = "dia" | "semana" | "lista";

const DATA = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
// Quantos dias a lista mostra de cada vez.
const DIAS_DA_LISTA = 28;

export async function carregarPeriodo(modo: Modo, pedida: string | undefined) {
  const [{ hoje }, vinculos] = await Promise.all([contexto(), carregarVinculos()]);
  const base = pedida && DATA.test(pedida) ? pedida : hoje;
  const inicio = modo === "semana" ? segunda(base) : base;
  const tamanho = modo === "dia" ? 1 : modo === "semana" ? 7 : DIAS_DA_LISTA;
  const fim = somar(tamanho - 1, inicio);
  const dias = diasDaAgenda(
    vinculos.map((v) => ({ linkId: v.id, nome: v.patient_name, minutos: v.session_minutes, serie: paraSerie(v), passadas: v.sessions.map(paraPassada) })),
    inicio,
    fim,
    hoje,
  );
  const sim = quemConfirmou(vinculos);
  // Falhar aqui derruba a tela: sem os compromissos, um horário ocupado apareceria como livre.
  const anotados = await carregarCompromissos(inicio, fim);
  // Quem pode ter consulta marcada pela agenda, e o que já está marcado para cada um.
  const pacientes = vinculos
    .map((v) => ({ linkId: v.id, nome: v.patient_name, minutos: v.session_minutes, proxima: v.next_session_on }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return {
    hoje,
    inicio,
    fim,
    tamanho,
    pacientes,
    dias: dias.map((d) => ({ data: d.data, itens: d.itens.map((i) => marcar(i, sim)), compromissos: anotados.filter((c) => c.data === d.data) })),
  };
}

const feitas = (v: { sessions: { held_on: string; outcome: string }[] }) => v.sessions.filter((s) => s.outcome === "held").map((s) => s.held_on);

// Topo do início: as sessões de hoje (ou do próximo dia com sessão) e o que chegou desde a última.
export async function carregarDiaDoTopo() {
  const [{ hoje, timezone }, vinculos] = await Promise.all([contexto(), carregarVinculos()]);
  const dia = diaDoTopo(
    vinculos.map((v) => ({ linkId: v.id, nome: v.patient_name, serie: paraSerie(v), feitas: feitas(v) })),
    hoje,
  );
  if (!dia) return null;
  const doDia = new Map(
    vinculos
      .filter((v) => dia.itens.some((i) => i.linkId === v.id))
      .map((v) => {
        const aceite = hojeNoFuso(timezone, new Date(v.consented_at));
        const ultima = ultimaSessao(feitas(v), aceite);
        return [v.id, { paciente: v.patient_id, ve: oQueVe(v.share_grants), ultima, fechada: ultimaFeita(v.sessions)?.closed_at ?? null }];
      }),
  );
  const ids = [...new Set([...doDia.values()].map((d) => d.paciente))];
  const desde = [...doDia.values()].map((d) => d.ultima).sort()[0];
  const anotadosDesde = [...doDia.values()].map((d) => d.fechada ?? SEM_SESSAO).sort()[0];
  const [registros, assuntos] = await Promise.all([carregarDiasRegistrados(ids, desde), carregarQuandoAnotou(ids, anotadosDesde)]);
  return {
    data: dia.data,
    itens: dia.itens.map((i) => {
      const { paciente, ultima, fechada, ve } = doDia.get(i.linkId)!;
      return { ...marcar(i, quemConfirmou(vinculos)), ve, ...desdeASessao(registros.get(paciente) ?? [], assuntos.get(paciente) ?? [], ultima, hoje, fechada) };
    }),
  };
}
