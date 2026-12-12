// Resumo para o profissional, portado de prototipo/index.html (summary, plain).
// Só descreve os registros; não interpreta (doc 00, seção 7). Ausência nunca vira zero (D-010).

import { paraAProxima } from "./assuntos";
import { TUDO, type Ve } from "./permissoes";
import { dias, fmt, nDias, somar, type DataISO } from "./datas";

export type Remedio = "tomei" | "esqueci" | "nao";

export type Dia = {
  date: DataISO;
  sono?: number;
  acordou?: number; // 1 muito cansado(a) … 5 muito disposto(a)
  humor?: number;
  energia?: number;
  ansiedade?: number;
  remedio?: Remedio;
  x: Record<string, number>; // perguntas extras: id → valor
  evento?: string;
  em: DataISO; // dia (local) em que foi preenchido pela primeira vez
  textos?: Record<string, string>; // texto da pergunta quando a resposta foi dada: métrica ou id da extra
};

export type Extra = {
  id: string;
  label: string;
  short?: string | null;
  tipo: "scale" | "yn";
  lo?: string | null;
  hi?: string | null;
  off?: boolean; // não é mais perguntada, aparece pelo histórico
  desde?: DataISO; // quando passou a ser perguntada a este paciente
  ate?: DataISO; // quando deixou de ser
};

export type Anotacao = { date: DataISO; text: string; em: string }; // em: instante em que foi anotada

export const METRICAS = [
  { k: "humor", label: "Humor", lo: "muito para baixo", hi: "muito bem", w: ["Muito para baixo", "Para baixo", "Neutro", "Bem", "Muito bem"] },
  { k: "energia", label: "Energia", lo: "muito baixa", hi: "muito alta", w: ["Muito baixa", "Baixa", "Média", "Alta", "Muito alta"] },
  { k: "ansiedade", label: "Ansiedade", lo: "nenhuma", hi: "muita", w: ["Nenhuma", "Pouca", "Moderada", "Bastante", "Muita"] },
] as const;

export const OFF_NOTE = " (não é mais perguntada)";

// Registro feito mais de 1 dia depois do dia a que se refere: memória menos confiável.
export const atrasado = (x: Dia | undefined) => !!(x && x.em && dias(x.em, x.date) > 1);

const media = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
export const f1 = (v: number | null) => (v == null ? "—" : v.toFixed(1).replace(".", ","));
// O sinal segue o número mostrado: uma diferença que arredonda para 0,0 não tem sinal.
export const sgn = (v: number) => {
  const n = f1(Math.abs(v));
  return (n === "0,0" ? "" : v > 0 ? "+" : "−") + n;
};

type Chave = "sono" | "acordou" | "humor" | "energia" | "ansiedade";

export type Linha = { k: string; label: string; a: number | null; b: number | null; d: number | null };

export type Resumo = {
  since: Dia[];
  span: number;
  rows: Linha[];
  yn: { label: string; n: DataISO[]; asked: number }[];
  forgot: Dia[];
  tired: number;
  late: Dia[];
  events: { date: DataISO; text: string }[];
  topics: Anotacao[];
};

// ultimaSessao: data da última sessão feita (ou a véspera do início do vínculo, se ainda não houve).
// fechada: instante em que ela terminou. Nulo: ainda não houve sessão, e todo assunto está por conversar.
export function resumir(
  registros: Dia[],
  assuntos: Anotacao[],
  ultimaSessao: DataISO,
  hoje: DataISO,
  extras: Extra[],
  fechada: string | null,
): Resumo {
  const since = registros.filter((x) => x.date > ultimaSessao);
  const from = somar(-14, ultimaSessao);
  const before = registros.filter((x) => x.date > from && x.date <= ultimaSessao);
  const span = Math.max(1, -dias(ultimaSessao, hoje));
  const val = (x: Dia, k: string, ex?: boolean) => (ex ? x.x[k] : x[k as Chave]);
  const defs = [
    { k: "sono", label: "Sono (h)" },
    { k: "acordou", label: "Acordou descansado (1–5)" },
    ...METRICAS.map((m) => ({ k: m.k, label: `${m.label} (1–5)` })),
    ...extras
      .filter((e) => e.tipo === "scale")
      .map((e) => ({ k: e.id, label: `${e.label} (1–5)${e.off ? OFF_NOTE : ""}`, ex: true })),
  ];
  const rows = defs.map((m) => {
    const nums = (lista: Dia[]) =>
      lista.map((x) => val(x, m.k, "ex" in m ? m.ex : false)).filter((v): v is number => v != null);
    const a = media(nums(before));
    const b = media(nums(since));
    return { k: m.k, label: m.label, a, b, d: a != null && b != null ? b - a : null };
  });
  const yn = extras
    .filter((e) => e.tipo === "yn")
    .map((e) => ({
      label: e.label + (e.off ? OFF_NOTE : ""),
      n: since.filter((x) => x.x[e.id] === 1).map((x) => x.date),
      asked: since.filter((x) => x.x[e.id] != null).length,
    }));
  return {
    since,
    span,
    rows,
    yn,
    forgot: since.filter((x) => x.remedio === "esqueci"),
    tired: since.filter((x) => x.acordou != null && x.acordou <= 2).length,
    late: since.filter(atrasado),
    events: since.filter((x) => x.evento).map((x) => ({ date: x.date, text: x.evento as string })),
    topics: assuntos.filter((n) => paraAProxima(n.em, fechada)),
  };
}

// Texto do "Copiar resumo", igual ao protótipo.
// houveSessao: falso enquanto o vínculo não tem sessão feita; então ultimaSessao é só a véspera do aceite.
export function resumoEmTexto(nome: string, quando: string, ultimaSessao: DataISO, r: Resumo, ve: Ve = TUDO, houveSessao = true) {
  const desde = houveSessao ? "desde a sessão" : "desde o início";
  const assuntos = !ve.assuntos
    ? ["Assuntos para a sessão não compartilhados"]
    : ["Quer falar sobre:", ...(r.topics.length ? r.topics.map((t) => "- " + t.text) : ["- nada marcado"])];
  if (!ve.registros) return [`${nome} — sessão ${quando}`, "Registros diários não compartilhados", "", ...assuntos].join("\n");
  const L = [
    `${nome} — sessão ${quando} — registrou ${r.since.length} de ${nDias(r.span)} desde ${houveSessao ? fmt(ultimaSessao) : `o início do acompanhamento, em ${fmt(somar(1, ultimaSessao))}`}`,
    ...(r.late.length ? [`Preenchidos 2 ou mais dias depois: ${r.late.map((x) => fmt(x.date)).join(", ")}`] : []),
    "",
    ...assuntos,
    "",
    houveSessao ? "Médias (2 semanas antes → desde a sessão):" : "Médias desde o início do acompanhamento:",
  ];
  r.rows.forEach((x) => L.push(`- ${x.label}: ${houveSessao ? `${f1(x.a)} → ` : ""}${f1(x.b)}`));
  if (r.tired) L.push(`- Acordou cansado(a) em ${r.tired} de ${nDias(r.since.length)}`);
  L.push(
    "",
    "Remédio: " +
      (r.forgot.length
        ? `esqueceu em ${r.forgot.length} dia(s): ${r.forgot.map((x) => fmt(x.date)).join(", ")}`
        : "nenhuma dose esquecida registrada"),
  );
  if (r.yn.length) L.push("", `Perguntas de sim ou não (${desde}):`);
  r.yn.forEach((y) =>
    L.push(
      `- ${y.label}: ${
        !y.asked
          ? "ainda sem respostas"
          : y.n.length
            ? `sim em ${y.n.length} dia(s): ${y.n.map(fmt).join(", ")}`
            : y.asked === 1
              ? "não no único dia respondido"
              : `não em nenhum dos ${y.asked} dias respondidos`
      }`,
    ),
  );
  L.push("", "O que escreveu sobre os dias:", ...(r.events.length ? r.events.map((e) => `- ${fmt(e.date)}: ${e.text}`) : ["- nada registrado"]));
  return L.join("\n");
}
