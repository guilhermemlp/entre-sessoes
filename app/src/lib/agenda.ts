import { fmt, parse, somar, type DataISO } from "./datas";

// Contas da agenda. O banco faz a mesma conta ao aceitar um cancelamento e ao registrar uma sessão (advance_next_session).

export type Serie = {
  proxima: DataISO | null;
  hora: string;
  freq: number; // dias entre sessões; 0 = não repete
  // Dia e horário de sempre, quando a próxima foi remarcada só desta vez.
  habitual: Horario | null;
  // A próxima é avulsa: a repetição segue a partir da linha `serie` das já marcadas.
  avulsa?: boolean;
  // Outras sessões já marcadas, em ordem, sempre depois da próxima.
  marcadas?: Marcada[];
};

export type Horario = { data: DataISO; hora: string };
export type Marcada = Horario & { serie: boolean; habitual: Horario | null };

export const segunda = (d: DataISO): DataISO => somar(-((parse(d).getDay() + 6) % 7), d);

// Primeira data da repetição que vem depois de `apos` e não está no passado.
function seguinte(base: DataISO, freq: number, apos: DataISO, hoje: DataISO): DataISO | null {
  if (freq <= 0) return null;
  let d = somar(freq, base);
  while (d <= apos || d < hoje) d = somar(freq, d);
  return d;
}

// A sessão que puxa a repetição: a próxima ou, se ela é avulsa, uma das já marcadas.
function daRepeticao(s: Serie): { data: DataISO; base: Horario } | null {
  if (!s.proxima || s.freq <= 0) return null;
  const m = s.avulsa ? s.marcadas?.find((x) => x.serie) : { data: s.proxima, hora: s.hora, habitual: s.habitual };
  return m ? { data: m.data, base: m.habitual ?? { data: m.data, hora: m.hora } } : null;
}

// Sessões que a repetição prevê além das já marcadas, até `ate`.
export function previstas(s: Serie, ate: DataISO): Horario[] {
  const r = daRepeticao(s);
  if (!r) return [];
  const jaMarcadas = new Set(s.marcadas?.map((m) => m.data));
  const datas: Horario[] = [];
  for (let d = somar(s.freq, r.base.data); d <= ate; d = somar(s.freq, d)) {
    if (d > r.data && !jaMarcadas.has(d)) datas.push({ data: d, hora: r.base.hora });
  }
  return datas;
}

// Para onde a agenda vai se a próxima sessão for cancelada: a mais cedo entre as já marcadas e a repetição.
export function depoisDeCancelar(s: Serie, hoje: DataISO): Horario | null {
  if (!s.proxima) return null;
  const marcada = s.marcadas?.[0];
  const r = s.avulsa ? null : daRepeticao(s);
  const data = r && seguinte(r.base.data, s.freq, s.proxima, hoje);
  if (marcada && (!data || marcada.data <= data)) return { data: marcada.data, hora: marcada.hora };
  return data ? { data, hora: r!.base.hora } : null;
}

// A próxima que ainda não passou. Com uma sessão passada em aberto, vale a seguinte já marcada.
export function vigente(s: Serie, hoje: DataISO): Horario | null {
  if (!s.proxima) return null;
  const futura = s.proxima >= hoje ? null : s.marcadas?.find((m) => m.data >= hoje);
  return futura ? { data: futura.data, hora: futura.hora } : { data: s.proxima, hora: s.hora };
}

// Linha de care_links → série.
export const paraSerie = (v: {
  next_session_on: string | null;
  next_session_time: string;
  session_every_days: number;
  regular_session_on: string | null;
  regular_session_time: string | null;
  next_is_extra?: boolean;
  planned_sessions?: { on_date: string; at_time: string; is_series: boolean; regular_on: string | null; regular_time: string | null }[];
}): Serie => ({
  proxima: v.next_session_on,
  hora: v.next_session_time.slice(0, 5),
  freq: v.session_every_days,
  habitual:
    v.regular_session_on && v.regular_session_time
      ? { data: v.regular_session_on, hora: v.regular_session_time.slice(0, 5) }
      : null,
  avulsa: !!v.next_is_extra,
  marcadas: (v.planned_sessions ?? [])
    .map((m) => ({
      data: m.on_date,
      hora: m.at_time.slice(0, 5),
      serie: m.is_series,
      habitual: m.regular_on && m.regular_time ? { data: m.regular_on, hora: m.regular_time.slice(0, 5) } : null,
    }))
    .sort((a, b) => a.data.localeCompare(b.data)),
});

export type Situacao = "held" | "missed" | "canceled";
export type SessaoPassada = { data: DataISO; hora: string | null; situacao: Situacao };

export type ItemDaAgenda = {
  linkId: string;
  nome: string;
  hora: string | null;
  minutos: number;
  // marcada: a próxima, que o paciente confirma. futura: outra já marcada, depois dela. prevista: só pela repetição.
  tipo: "marcada" | "futura" | "prevista" | "feita" | "faltou" | "cancelada";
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
  vinculos: { linkId: string; nome: string; minutos?: number; serie: Serie; passadas: SessaoPassada[] }[],
  inicio: DataISO,
  fim: DataISO,
  hoje: DataISO,
) {
  const itens = new Map<DataISO, ItemDaAgenda[]>();
  const por = (data: DataISO, item: ItemDaAgenda) => {
    if (data >= inicio && data <= fim) itens.set(data, [...(itens.get(data) ?? []), item]);
  };
  for (const v of vinculos) {
    const base = { linkId: v.linkId, nome: v.nome, minutos: v.minutos ?? MINUTOS_DA_SESSAO };
    for (const p of v.passadas) por(p.data, { ...base, hora: p.hora, tipo: TIPO[p.situacao] });
    if (v.serie.proxima) por(v.serie.proxima, { ...base, hora: v.serie.hora, tipo: "marcada" });
    for (const m of v.serie.marcadas ?? []) por(m.data, { ...base, hora: m.hora, tipo: "futura" });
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

export type Compromisso = { id: string; hora: string | null; minutos: number; titulo: string; anotacao: string };

export const MINUTOS_DA_SESSAO = 50;
export const MINUTOS_DO_COMPROMISSO = 60;
// Durações oferecidas. A que já estava salva entra na lista mesmo que não seja uma delas.
export const duracoes = (atual: number) => [...new Set([30, 40, 45, 50, 60, 80, 90, 100, 120, 180, 240, atual])].sort((a, b) => a - b);

type Ocupado = { hora: string; minutos: number };
const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");

// Quando termina. Depois da meia-noite mostra a hora do dia seguinte.
export function terminaAs({ hora, minutos }: Ocupado) {
  const fim = emMinutos(hora) + minutos;
  return `${pad(Math.floor(fim / 60) % 24)}:${pad(fim % 60)}`;
}
export const faixa = (o: Ocupado) => `${o.hora} a ${terminaAs(o)}`;

// Terminar às 15:00 e começar às 15:00 não é conflito.
export const sobrepoe = (a: Ocupado, b: Ocupado) =>
  emMinutos(a.hora) < emMinutos(b.hora) + b.minutos && emMinutos(b.hora) < emMinutos(a.hora) + a.minutos;

export type Conflito = Horario & { minutos: number; nome: string };

// O que já ocupa os horários pedidos. `exceto`: o próprio paciente, que não conflita consigo.
export function conflitos(
  vinculos: { linkId: string; nome: string; minutos: number; serie: Serie }[],
  compromissos: (Compromisso & { data: DataISO })[],
  pedidos: Horario[],
  minutos: number,
  exceto: string | null,
): Conflito[] {
  return pedidos.flatMap(({ data, hora }) => {
    const ocupam = [
      ...vinculos
        .filter((v) => v.linkId !== exceto)
        .flatMap(({ nome, minutos, serie: s }) =>
          [...(s.proxima ? [{ data: s.proxima, hora: s.hora }] : []), ...(s.marcadas ?? []), ...previstas(s, data)]
            .filter((h) => h.data === data)
            .map((h) => ({ data, hora: h.hora, minutos, nome })),
        ),
      ...compromissos.flatMap((c) => (c.data === data && c.hora ? [{ data, hora: c.hora, minutos: c.minutos, nome: c.titulo }] : [])),
    ];
    return ocupam.filter((o) => sobrepoe(o, { hora, minutos })).sort((a, b) => a.hora.localeCompare(b.hora));
  });
}

export function textoDoConflito(lista: Conflito[]) {
  const ditos = lista.slice(0, 3).map((c) => `${c.nome}, ${fmt(c.data)}, das ${c.hora} às ${terminaAs(c)}`);
  const resto = lista.length - ditos.length;
  return `Horário ocupado: ${ditos.join("; ")}${resto ? `; e mais ${resto}` : ""}.`;
}

// As horas cheias mostradas no dia: das 7h às 20h, esticando até caber o que houver.
export function horasDoDia(horarios: string[]): string[] {
  const horas = horarios.map((h) => Number(h.slice(0, 2)));
  const de = Math.min(7, ...horas);
  const ate = Math.max(20, ...horas);
  return Array.from({ length: ate - de + 1 }, (_, i) => String(de + i).padStart(2, "0") + ":00");
}
