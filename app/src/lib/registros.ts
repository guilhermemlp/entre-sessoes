// Contas da ficha: período, amostra e atividade. Só descrevem os registros.

import { dias, somar, type DataISO } from "./datas";
import { atrasado, f1, METRICAS, OFF_NOTE, type Dia, type Extra } from "./resumo";

export type Janela = "7" | "28" | "90" | "sessao";
export type Periodo = { de: DataISO; ate: DataISO; dias: number };
export type Ponto = { date: DataISO; v: number };

// Menos que isto, a média é mostrada com a ressalva de amostra pequena.
const AMOSTRA = 5;
export const poucas = (n: number) => n < AMOSTRA;

export function periodo(janela: Janela, hoje: DataISO, ultimaSessao: DataISO): Periodo {
  const n = janela === "sessao" ? Math.max(1, dias(hoje, ultimaSessao)) : Number(janela);
  return { de: somar(1 - n, hoje), ate: hoje, dias: n };
}

export const anterior = (p: Periodo): Periodo => ({ de: somar(-p.dias, p.de), ate: somar(-1, p.de), dias: p.dias });

export const noPeriodo = <T extends { date: DataISO }>(lista: T[], p: Periodo) => lista.filter((x) => x.date >= p.de && x.date <= p.ate);

export function estatistica(registros: Dia[], valor: (d: Dia) => number | undefined, p: Periodo) {
  const pontos: Ponto[] = noPeriodo(registros, p).flatMap((d) => {
    const v = valor(d);
    return v == null ? [] : [{ date: d.date, v }];
  });
  const media = pontos.length ? pontos.reduce((t, x) => t + x.v, 0) / pontos.length : null;
  return { n: pontos.length, media, pontos };
}

// Linhas de grade: todos os pontos das escalas curtas; nas longas (horas de sono), de dois em dois.
export function marcas({ min, max }: { min: number; max: number }) {
  const passo = max - min > 8 ? 2 : 1;
  return Array.from({ length: Math.floor((max - min) / passo) + 1 }, (_, i) => min + i * passo);
}

export function atividadeRecente(f: { registros: Dia[]; assuntos: { date: DataISO }[]; feitas: DataISO[] }, maximo: number) {
  return [
    ...f.registros.map((r) => ({ date: r.date, texto: atrasado(r) ? "Registro diário preenchido depois" : "Registro diário enviado" })),
    ...f.assuntos.map((a) => ({ date: a.date, texto: "Assunto adicionado para a sessão" })),
    ...f.feitas.map((date) => ({ date, texto: "Sessão realizada" })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, maximo);
}

// Por que não há valor num dia. Lacuna não é valor baixo, e pergunta que não existia não é falta de resposta.
export function ausencia(dia: Dia | undefined, data: DataISO, pergunta?: { desde?: DataISO; ate?: DataISO; primeira?: DataISO }) {
  if (!dia) return "sem registro";
  const { desde, ate, primeira } = pergunta ?? {};
  // Uma pergunta religada guarda só a data mais nova: se já havia resposta antes, não se afirma que ela não existia.
  if (desde && data < desde && !(primeira && primeira <= data)) return "a pergunta ainda não era feita";
  if (ate && data > ate) return "a pergunta não era mais feita";
  return "sem resposta";
}

export type Indicador = { k: string; rotulo: string; min: number; max: number; palavras?: readonly string[]; extra?: boolean };

export function indicadores(extras: Extra[]): Indicador[] {
  return [
    ...METRICAS.map((m) => ({ k: m.k, rotulo: m.label, min: 1, max: 5, palavras: m.w })),
    { k: "sono", rotulo: "Sono", min: 0, max: 14 },
    { k: "acordou", rotulo: "Como acordou", min: 1, max: 5, palavras: ["Muito cansado(a)", "Cansado(a)", "Neutro", "Bem disposto(a)", "Muito disposto(a)"] },
    ...extras.filter((e) => e.tipo === "scale").map((e) => ({ k: e.id, rotulo: e.label + (e.off ? OFF_NOTE : ""), min: 1, max: 5, extra: true })),
  ];
}

export const valorDe = (i: Indicador) => (d: Dia) =>
  i.extra ? d.x[i.k] : (d[i.k as "sono" | "acordou" | "humor" | "energia" | "ansiedade"] as number | undefined);

export const escrito = (i: Indicador, v: number | null) => (v == null ? "—" : i.k === "sono" ? `${f1(v)} h` : `${f1(v)} / ${i.max}`);

export const resposta = (i: Indicador, v: number) =>
  i.k === "sono" ? `${v} h` : i.palavras ? `${v} de ${i.max} (${i.palavras[v - 1]})` : `${v} de ${i.max}`;

// Com que palavras a pergunta foi feita no período. Mais de uma redação: a comparação pede cuidado.
export function redacoes(registros: Dia[], k: string, p: Periodo) {
  const usadas = new Map<string, { texto: string; de: DataISO; ate: DataISO }>();
  for (const d of noPeriodo(registros, p).sort((a, b) => a.date.localeCompare(b.date))) {
    const texto = d.textos?.[k];
    if (!texto) continue;
    const ja = usadas.get(texto);
    if (ja) ja.ate = d.date;
    else usadas.set(texto, { texto, de: d.date, ate: d.date });
  }
  return [...usadas.values()];
}
