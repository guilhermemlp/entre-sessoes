"use client";

import { useState, type CSSProperties } from "react";
import { dm, fmt, somar, type DataISO } from "@/lib/datas";
import { ausencia } from "@/lib/registros";
import { METRICAS, OFF_NOTE, atrasado, type Dia, type Extra } from "@/lib/resumo";

// Mapa dos últimos 28 dias: porte de heat() do protótipo. A cor resume; o dia escolhido é lido por extenso.

const shade = (v: number, lo: number, hi: number): CSSProperties => ({
  background: `color-mix(in srgb,var(--brand) ${Math.round(12 + 88 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))))}%,transparent)`,
});

// O que um dia tem em uma linha: o texto e a aparência do quadrado. Nulo: não há resposta.
type Valor = { texto: string; classe?: string; estilo?: CSSProperties } | null;
type Linha = { rotulo: string; off?: boolean; ler: (d: Dia) => Valor; pergunta?: { desde?: DataISO; ate?: DataISO; primeira?: DataISO } };

function numero(get: (d: Dia) => number | undefined, lo: number, hi: number, escrever: (v: number) => string) {
  return (d: Dia): Valor => {
    const v = get(d);
    return v == null ? null : { texto: escrever(v), estilo: shade(v, lo, hi) };
  };
}

const REMEDIO = { tomei: { texto: "tomou", classe: "took" }, esqueci: { texto: "esqueceu", classe: "flag" }, nao: { texto: "não usa", classe: "none" } };
const ACORDOU = ["muito cansado(a)", "cansado(a)", "neutro", "bem disposto(a)", "muito disposto(a)"];

function linhas(registros: Dia[], extras: Extra[]): Linha[] {
  return [
    { rotulo: "Sono", ler: numero((d) => d.sono, 3, 9, (v) => `${v} h`) },
    { rotulo: "Como acordou", ler: numero((d) => d.acordou, 1, 5, (v) => ACORDOU[v - 1] ?? String(v)) },
    ...METRICAS.map((m) => ({ rotulo: m.label, ler: numero((d) => d[m.k], 1, 5, (v) => `${v} de 5, ${m.w[v - 1].toLowerCase()}`) })),
    { rotulo: "Remédio", ler: (d) => (d.remedio ? REMEDIO[d.remedio] : null) },
    ...extras.map((e): Linha => {
      const ler =
        e.tipo === "yn"
          ? (d: Dia): Valor => (d.x[e.id] == null ? null : d.x[e.id] === 1 ? { texto: "sim", classe: "flag" } : { texto: "não", classe: "took" })
          : numero((d) => d.x[e.id], 1, 5, (v) => `${v} de 5`);
      const primeira = registros.find((d) => d.x[e.id] != null)?.date;
      return { rotulo: e.short || e.label, off: e.off, ler, pergunta: { desde: e.desde, ate: e.ate, primeira } };
    }),
  ];
}

export function Mapa({ registros, extras, ultima, hoje }: { registros: Dia[]; extras: Extra[]; ultima: DataISO | null; hoje: DataISO }) {
  const cols = Array.from({ length: 28 }, (_, i) => somar(i - 27, hoje));
  const by = Object.fromEntries(registros.map((x) => [x.date, x])) as Record<DataISO, Dia | undefined>;
  const todas = linhas(registros, extras);
  const [dia, setDia] = useState<DataISO>(() => cols.findLast((d) => by[d]) ?? hoje);
  const i = cols.indexOf(dia);
  const sc = (d: DataISO) => (d === ultima ? " sess" : "") + (atrasado(by[d]) ? " late" : "") + (d === dia ? " sel" : "");

  const celula = (l: Linha, d: DataISO) => {
    const e = by[d];
    const v = e ? l.ler(e) : null;
    const titulo = `${fmt(d)}: ${v?.texto ?? ausencia(e, d, l.pergunta)}`;
    const classe = v ? (v.classe ? ` ${v.classe}` : "") : " miss";
    return <div key={d} className={`c${classe}${sc(d)}`} style={v?.estilo} title={titulo} onClick={() => setDia(d)} />;
  };

  const eixo = [
    <div key="ax0" />,
    ...cols.map((d, n) =>
      d === ultima ? (
        <div key={`ax-${d}`} className="ax s" title="Última sessão">
          S
        </div>
      ) : (
        <div key={`ax-${d}`} className="ax">
          {n % 7 === 6 ? dm(d) : null}
        </div>
      ),
    ),
  ];

  return (
    <>
      <div className="wide mapa">
        <div className="heat" role="img" aria-label="Mapa dos últimos 28 dias por indicador. Os valores de cada dia estão logo abaixo.">
          {eixo}
          {todas.map((l) => [
            <div key={`l-${l.rotulo}`} className={`lbl${l.off ? " off" : ""}`} title={l.rotulo + (l.off ? OFF_NOTE : "")}>
              {l.rotulo}
            </div>,
            ...cols.map((d) => celula(l, d)),
          ])}
        </div>
      </div>
      <div className="legend">
        <span>
          <i style={{ background: "color-mix(in srgb,var(--brand) 15%,transparent)" }} />
          valor baixo
        </span>
        <span>
          <i style={{ background: "var(--brand)" }} />
          valor alto
        </span>
        <span>
          <i style={{ border: "1px dashed var(--mute)" }} />
          sem resposta
        </span>
        <span>
          <i style={{ background: "var(--warn)" }} />
          dose esquecida ou “sim”
        </span>
        {ultima && (
          <span>
            <b style={{ color: "var(--brand-text)" }}>S</b> última sessão
          </span>
        )}
        {cols.some((d) => atrasado(by[d])) ? (
          <span>
            <span className="dot" />
            registrado 2 ou mais dias depois
          </span>
        ) : null}
        {extras.some((e) => e.off) ? (
          <span>
            <em>Nome em itálico</em>: pergunta que não é mais feita, mostrada pelo histórico
          </span>
        ) : null}
      </div>

      <div className="dia-mapa">
        <div className="escolher-dia">
          <button type="button" className="mini" aria-label="Dia anterior" disabled={i <= 0} onClick={() => setDia(cols[i - 1])}>
            ‹
          </button>
          <select aria-label="Dia do mapa" value={dia} onChange={(e) => setDia(e.target.value)}>
            {cols.map((d) => (
              <option key={d} value={d}>
                {fmt(d)}
                {by[d] ? "" : " (sem registro)"}
              </option>
            ))}
          </select>
          <button type="button" className="mini" aria-label="Próximo dia" disabled={i >= cols.length - 1} onClick={() => setDia(cols[i + 1])}>
            ›
          </button>
        </div>
        <div role="status">
          {by[dia] ? (
            <dl className="respostas">
              {todas.map((l) => (
                <div key={l.rotulo}>
                  <dt>{l.rotulo}</dt>
                  <dd>{l.ler(by[dia]!)?.texto ?? ausencia(by[dia], dia, l.pergunta)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="empty">Sem registro em {fmt(dia)}.</p>
          )}
        </div>
      </div>
    </>
  );
}
