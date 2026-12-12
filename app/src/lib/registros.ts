// Contas da ficha: período, amostra e atividade. Só descrevem os registros.

import { dias, somar, type DataISO } from "./datas";
import { atrasado, f1, METRICAS, OFF_NOTE, type Anotacao, type Dia, type Extra } from "./resumo";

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

// Dias sem resposta interrompem a linha: ela não inventa o que houve no meio.
export function trechos(pontos: Ponto[]) {
  const partes: Ponto[][] = [];
  for (const p of pontos) {
    const ultima = partes.at(-1);
    if (ultima && somar(1, ultima.at(-1)!.date) === p.date) ultima.push(p);
    else partes.push([p]);
  }
  return partes;
}

export function atividadeRecente(f: { registros: Dia[]; assuntos: Anotacao[]; feitas: DataISO[] }, maximo: number) {
  return [
    ...f.registros.map((r) => ({ date: r.date, texto: atrasado(r) ? "Registro diário preenchido depois" : "Registro diário enviado" })),
    ...f.assuntos.map((a) => ({ date: a.date, texto: "Assunto adicionado para a sessão" })),
    ...f.feitas.map((date) => ({ date, texto: "Sessão realizada" })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, maximo);
}

export type Indicador = { k: string; rotulo: string; min: number; max: number; palavras?: readonly string[]; extra?: boolean };

export function indicadores(extras: Extra[]): Indicador[] {
  return [
    ...METRICAS.map((m) => ({ k: m.k, rotulo: m.label, min: 1, max: 5, palavras: m.w })),
    { k: "sono", rotulo: "Sono", min: 0, max: 14 },
    { k: "acordou", rotulo: "Como acordou", min: 1, max: 3, palavras: ["Cansado(a)", "Mais ou menos", "Descansado(a)"] },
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
