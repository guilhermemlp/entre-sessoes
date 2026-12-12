"use client";

import { useState } from "react";
import { dias, dm, fmt, type DataISO } from "@/lib/datas";
import { marcas, resposta, type Indicador, type Periodo, type Ponto } from "@/lib/registros";

// Uma série ao longo do tempo, como no desenho do plano: linha contínua, com um ponto só nos dias respondidos.
// Posições em %, para os pontos e textos não encolherem no celular.
export function Grafico({ ind, pontos, periodo }: { ind: Indicador; pontos: Ponto[]; periodo: Periodo }) {
  const [marcado, setMarcado] = useState<DataISO | null>(null);
  const x = (d: DataISO) => `${periodo.dias > 1 ? (dias(d, periodo.de) / (periodo.dias - 1)) * 100 : 50}%`;
  const y = (v: number) => `${100 - ((v - ind.min) / (ind.max - ind.min)) * 100}%`;
  const grade = marcas(ind);
  const escolhido = pontos.find((p) => p.date === marcado);
  const valores = pontos.map((p) => p.v);

  if (!pontos.length) return <p className="empty">Nenhuma resposta de {ind.rotulo.toLowerCase()} no período.</p>;
  return (
    <figure className="grafico">
      <div className="plano">
        <div className="eixo-y" aria-hidden="true">
          {grade.map((v) => (
            <span key={v} style={{ top: y(v) }}>
              {v}
            </span>
          ))}
        </div>
        <svg role="group" aria-label={`${ind.rotulo}, escala de ${ind.min} a ${ind.max}. Cada ponto é uma resposta.`}>
          {grade.map((v) => (
            <line key={v} className="grade" x1="0" x2="100%" y1={y(v)} y2={y(v)} />
          ))}
          {pontos.slice(1).map((p, i) => (
            <line key={p.date} className="traco" x1={x(pontos[i].date)} y1={y(pontos[i].v)} x2={x(p.date)} y2={y(p.v)} />
          ))}
          {pontos.map((p) => (
            <g
              key={p.date}
              role="button"
              tabIndex={0}
              aria-label={`${fmt(p.date)}: ${resposta(ind, p.v)}`}
              aria-pressed={marcado === p.date}
              onClick={() => setMarcado(p.date)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                setMarcado(p.date);
              }}
            >
              <title>{`${fmt(p.date)}: ${resposta(ind, p.v)}`}</title>
              <circle className="alvo" cx={x(p.date)} cy={y(p.v)} r="12" />
              <circle className="ponto" cx={x(p.date)} cy={y(p.v)} r={marcado === p.date ? 6 : 4} />
            </g>
          ))}
        </svg>
      </div>
      <div className="eixo-x" aria-hidden="true">
        <span>{dm(periodo.de)}</span>
        <span>{dm(periodo.ate)}</span>
      </div>
      <p className="escolha-ponto" role="status">
        {escolhido ? `${fmt(escolhido.date)}: ${resposta(ind, escolhido.v)}` : "Toque em um ponto para ver a resposta."}
      </p>
      <figcaption className="hint">
        {pontos.length === 1 ? "1 resposta" : `${pontos.length} respostas`} entre {dm(periodo.de)} e {dm(periodo.ate)}; a menor foi{" "}
        {Math.min(...valores)} e a maior {Math.max(...valores)}, na escala de {ind.min} a {ind.max}. Os pontos são os dias com resposta; a linha
        apenas os liga.
      </figcaption>
      <details className="mais">
        <summary>Ver os valores em tabela</summary>
        <table>
          <thead>
            <tr>
              <th>Dia</th>
              <th>{ind.rotulo}</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.date}>
                <td>{fmt(p.date)}</td>
                <td>{resposta(ind, p.v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
