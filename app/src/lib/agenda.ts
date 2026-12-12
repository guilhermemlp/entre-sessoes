import { parse, somar, type DataISO } from "./datas";

// Contas da agenda. O banco faz a mesma conta ao aceitar um cancelamento (answer_session_request) e ao registrar uma sessão (record_session).

export type Serie = {
  proxima: DataISO | null;
  hora: string;
  freq: number; // dias entre sessões; 0 = não repete
  // Dia e horário de sempre, quando a próxima foi remarcada só desta vez.
  habitual: { data: DataISO; hora: string } | null;
};

export type Horario = { data: DataISO; hora: string };

export const segunda = (d: DataISO): DataISO => somar(-((parse(d).getDay() + 6) % 7), d);

// Primeira data da repetição que vem depois de `apos` e não está no passado.
function seguinte(base: DataISO, freq: number, apos: DataISO, hoje: DataISO): DataISO | null {
  if (freq <= 0) return null;
  let d = somar(freq, base);
  while (d <= apos || d < hoje) d = somar(freq, d);
  return d;
}

// Sessões que a repetição prevê depois da próxima, até `ate`.
export function previstas(s: Serie, ate: DataISO): Horario[] {
  if (!s.proxima || s.freq <= 0) return [];
  const hora = s.habitual?.hora ?? s.hora;
  const datas: Horario[] = [];
  for (let d = somar(s.freq, s.habitual?.data ?? s.proxima); d <= ate; d = somar(s.freq, d)) {
    if (d > s.proxima) datas.push({ data: d, hora });
  }
  return datas;
}

// Para onde a agenda vai se a próxima sessão for cancelada.
export function depoisDeCancelar(s: Serie, hoje: DataISO): Horario | null {
  if (!s.proxima) return null;
  const data = seguinte(s.habitual?.data ?? s.proxima, s.freq, s.proxima, hoje);
  return data === null ? null : { data, hora: s.habitual?.hora ?? s.hora };
}

// Linha de care_links → série.
export const paraSerie = (v: {
  next_session_on: string | null;
  next_session_time: string;
  session_every_days: number;
  regular_session_on: string | null;
  regular_session_time: string | null;
}): Serie => ({
  proxima: v.next_session_on,
  hora: v.next_session_time.slice(0, 5),
  freq: v.session_every_days,
  habitual:
    v.regular_session_on && v.regular_session_time
      ? { data: v.regular_session_on, hora: v.regular_session_time.slice(0, 5) }
      : null,
});

export type Situacao = "held" | "missed" | "canceled";
export type SessaoPassada = { data: DataISO; hora: string | null; situacao: Situacao };

export type ItemDaAgenda = {
  linkId: string;
  nome: string;
  hora: string | null;
  tipo: "marcada" | "prevista" | "feita" | "faltou" | "cancelada";
};
const TIPO = { held: "feita", missed: "faltou", canceled: "cancelada" } as const;

// A última que aconteceu. Falta e cancelamento não contam: os assuntos seguem em aberto.
export const ultimaFeita = <T extends { held_on: string; outcome: Situacao }>(sessoes: T[]): T | null =>
  sessoes.filter((s) => s.outcome === "held").sort((a, b) => a.held_on.localeCompare(b.held_on)).at(-1) ?? null;

// Linha de sessions → sessão registrada.
export const paraPassada = (s: { held_on: string; held_time: string | null; outcome: Situacao }): SessaoPassada => ({
  data: s.held_on,
  hora: s.held_time?.slice(0, 5) ?? null,
  situacao: s.outcome,
});

// Cada dia de `inicio` a `fim`, com o que a agenda sabe dele.
export function diasDaAgenda(
  vinculos: { linkId: string; nome: string; serie: Serie; passadas: SessaoPassada[] }[],
  inicio: DataISO,
  fim: DataISO,
  hoje: DataISO,
) {
  const itens = new Map<DataISO, ItemDaAgenda[]>();
  const por = (data: DataISO, item: ItemDaAgenda) => {
    if (data >= inicio && data <= fim) itens.set(data, [...(itens.get(data) ?? []), item]);
  };
  for (const v of vinculos) {
    const base = { linkId: v.linkId, nome: v.nome };
    for (const p of v.passadas) por(p.data, { ...base, hora: p.hora, tipo: TIPO[p.situacao] });
    if (v.serie.proxima) por(v.serie.proxima, { ...base, hora: v.serie.hora, tipo: "marcada" });
    for (const p of previstas(v.serie, fim)) if (p.data >= hoje) por(p.data, { ...base, hora: p.hora, tipo: "prevista" });
  }
  const dias: { data: DataISO; itens: ItemDaAgenda[] }[] = [];
  for (let data = inicio; data <= fim; data = somar(1, data)) {
    dias.push({ data, itens: (itens.get(data) ?? []).sort((a, b) => (a.hora ?? "").localeCompare(b.hora ?? "") || a.nome.localeCompare(b.nome)) });
  }
  return dias;
}

// Vale a confirmação feita para exatamente esta data e horário: mudou a sessão, deixa de valer.
export const confirmada = (v: { next_session_on: string | null; next_session_time: string; confirmed_on: string | null; confirmed_time: string | null }) =>
  v.confirmed_on !== null && v.confirmed_on === v.next_session_on && v.confirmed_time === v.next_session_time;

export type Compromisso = { id: string; hora: string | null; titulo: string; anotacao: string };

// As horas cheias mostradas no dia: das 7h às 20h, esticando até caber o que houver.
export function horasDoDia(horarios: string[]): string[] {
  const horas = horarios.map((h) => Number(h.slice(0, 2)));
  const de = Math.min(7, ...horas);
  const ate = Math.max(20, ...horas);
  return Array.from({ length: ate - de + 1 }, (_, i) => String(de + i).padStart(2, "0") + ":00");
}
