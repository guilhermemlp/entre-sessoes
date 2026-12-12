import type { CSSProperties, ReactNode } from "react";
import { dm, fmt, somar, type DataISO } from "@/lib/datas";
import { OFF_NOTE, atrasado, type Dia, type Extra } from "@/lib/resumo";

// Mapa dos últimos 28 dias: porte de heat() do protótipo.
export function Mapa({ registros, extras, ultima, hoje }: { registros: Dia[]; extras: Extra[]; ultima: DataISO | null; hoje: DataISO }) {
  const cols = Array.from({ length: 28 }, (_, i) => somar(i - 27, hoje));
  const by = Object.fromEntries(registros.map((x) => [x.date, x])) as Record<DataISO, Dia | undefined>;
  const shade = (v: number, lo: number, hi: number): CSSProperties => ({
    background: `color-mix(in srgb,var(--brand) ${Math.round(12 + 88 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))))}%,transparent)`,
  });
  const sc = (d: DataISO) => (d === ultima ? " sess" : "") + (atrasado(by[d]) ? " late" : "");
  const miss = (d: DataISO) => <div key={d} className={`c miss${sc(d)}`} title={`${fmt(d)}: sem registro`} />;

  type Celula = (d: DataISO, e: Dia | undefined) => ReactNode;
  const row = (label: string, cell: Celula, off?: boolean) => [
    <div key={`l-${label}`} className={`lbl${off ? " off" : ""}`} title={label + (off ? OFF_NOTE : "")}>
      {label}
    </div>,
    ...cols.map((d) => cell(d, by[d])),
  ];
  const num = (get: (x: Dia) => number | undefined, lo: number, hi: number, u: string): Celula =>
    function celulaNumero(d, e) {
      const v = e ? get(e) : undefined;
      return v != null ? <div key={d} className={`c${sc(d)}`} style={shade(v, lo, hi)} title={`${fmt(d)}: ${v}${u}`} /> : miss(d);
    };
  const remCell: Celula = (d, e) =>
    !e?.remedio ? (
      miss(d)
    ) : (
      <div
        key={d}
        className={`c ${e.remedio === "esqueci" ? "flag" : e.remedio === "tomei" ? "took" : "none"}${sc(d)}`}
        title={`${fmt(d)}: ${e.remedio === "esqueci" ? "esqueceu" : e.remedio === "tomei" ? "tomou" : "não usa"}`}
      />
    );
  const ynCell = (k: string): Celula =>
    function celulaSimNao(d, e) {
      const v = e ? e.x[k] : undefined;
      return v == null ? miss(d) : <div key={d} className={`c ${v === 1 ? "flag" : "took"}${sc(d)}`} title={`${fmt(d)}: ${v === 1 ? "sim" : "não"}`} />;
    };

  const axis = [
    <div key="ax0" />,
    ...cols.map((d, i) =>
      d === ultima ? (
        <div key={`ax-${d}`} className="ax s" title="Última sessão">
          S
        </div>
      ) : (
        <div key={`ax-${d}`} className="ax">
          {i % 7 === 6 ? dm(d) : null}
        </div>
      ),
    ),
  ];

  return (
    <>
      <div className="wide mapa">
        <div className="heat" role="img" aria-label="Mapa dos últimos 28 dias por indicador">
          {axis}
          {row("Sono", num((x) => x.sono, 3, 9, " h"))}
          {row("Descansado", num((x) => x.acordou, 1, 3, ""))}
          {row("Humor", num((x) => x.humor, 1, 5, ""))}
          {row("Energia", num((x) => x.energia, 1, 5, ""))}
          {row("Ansiedade", num((x) => x.ansiedade, 1, 5, ""))}
          {row("Remédio", remCell)}
          {extras.map((e) => row(e.short || e.label, e.tipo === "yn" ? ynCell(e.id) : num((x) => x.x[e.id], 1, 5, ""), e.off))}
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
          sem registro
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
    </>
  );
}
