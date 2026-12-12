"use client";

import { useState } from "react";
import { Grafico } from "@/components/grafico";
import { dm, type DataISO } from "@/lib/datas";
import { escrito, estatistica, indicadores, periodo, poucas, valorDe } from "@/lib/registros";
import type { Dia, Extra } from "@/lib/resumo";

export function Evolucao({ registros, extras, hoje }: { registros: Dia[]; extras: Extra[]; hoje: DataISO }) {
  const lista = indicadores(extras);
  const [k, setK] = useState(lista[0].k);
  const ind = lista.find((i) => i.k === k) ?? lista[0];
  const p = periodo("28", hoje, hoje);
  const e = estatistica(registros, valorDe(ind), p);
  return (
    <>
      <label className="escolher">
        <span className="sr">Indicador</span>
        <select value={ind.k} onChange={(ev) => setK(ev.target.value)}>
          {lista.map((i) => (
            <option key={i.k} value={i.k}>
              {i.rotulo}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">
        {dm(p.de)} a {dm(p.ate)} · N = {e.n} · média {escrito(ind, e.media)}
        {e.n > 0 && poucas(e.n) ? " (poucas respostas)" : ""} · registro diário
      </p>
      <Grafico key={ind.k} ind={ind} pontos={e.pontos} periodo={p} />
    </>
  );
}
