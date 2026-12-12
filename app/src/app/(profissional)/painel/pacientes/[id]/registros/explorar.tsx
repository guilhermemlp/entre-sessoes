"use client";

import { useState } from "react";
import { Grafico } from "@/components/grafico";
import { dm, fmt, type DataISO } from "@/lib/datas";
import {
  anterior,
  escrito,
  estatistica,
  indicadores,
  noPeriodo,
  periodo,
  poucas,
  resposta,
  valorDe,
  type Indicador,
  type Janela,
  redacoes,
} from "@/lib/registros";
import { atrasado, type Dia, type Extra } from "@/lib/resumo";
import { Mapa } from "../mapa";

type Props = { registros: Dia[]; extras: Extra[]; hoje: DataISO; ultima: DataISO; houveSessao: boolean };

const JANELAS: { v: Janela; rotulo: string }[] = [
  { v: "7", rotulo: "7 dias" },
  { v: "28", rotulo: "28 dias" },
  { v: "90", rotulo: "90 dias" },
  { v: "sessao", rotulo: "Desde a sessão" },
];
const REMEDIO = { tomei: "tomou", esqueci: "esqueceu", nao: "não usa" };
const respostas = (n: number) => (n === 1 ? "1 resposta" : `${n} respostas`);

// Consultar as respostas ao longo do tempo: período, comparação com o anterior e o dia a dia.
export function Explorar({ registros, extras, hoje, ultima, houveSessao }: Props) {
  const lista = indicadores(extras);
  const [janela, setJanela] = useState<Janela>("28");
  const [k, setK] = useState(lista[0].k);
  const ind = lista.find((i) => i.k === k) ?? lista[0];
  const p = periodo(janela, hoje, ultima);
  const antes = anterior(p);
  const atual = estatistica(registros, valorDe(ind), p);
  const passado = estatistica(registros, valorDe(ind), antes);
  const doPeriodo = noPeriodo(registros, p);
  // Inclui o período anterior, porque é com ele que a média é comparada.
  const textos = redacoes(registros, ind.k, { de: antes.de, ate: p.ate, dias: p.dias * 2 });
  // "Não uso" não entra na conta: quem não usa não esquece.
  const remedios = doPeriodo.filter((d) => d.remedio === "tomei" || d.remedio === "esqueci");
  const simNao = extras.filter((e) => e.tipo === "yn");
  const media = (i: Indicador, e: { n: number; media: number | null }) => (
    <>
      {escrito(i, e.media)} <small>N = {e.n}{e.n > 0 && poucas(e.n) ? ", poucas" : ""}</small>
    </>
  );

  return (
    <>
      <div className="filtro" role="group" aria-label="Período">
        {JANELAS.map((j) => (
          <button key={j.v} type="button" aria-pressed={janela === j.v} onClick={() => setJanela(j.v)}>
            {j.v === "sessao" && !houveSessao ? "Desde o início" : j.rotulo}
          </button>
        ))}
      </div>
      <p className="hint" style={{ margin: "8px 0 14px" }}>
        {fmt(p.de)} a {fmt(p.ate)} · {doPeriodo.length} de {p.dias} {p.dias === 1 ? "dia" : "dias"} com registro
      </p>

      <div className="painel-grade">
        <section className="blk" aria-labelledby="t-grafico">
          <h3 id="t-grafico">{ind.rotulo}</h3>
          <label className="escolher">
            <span className="sr">Indicador</span>
            <select value={ind.k} onChange={(e) => setK(e.target.value)}>
              {lista.map((i) => (
                <option key={i.k} value={i.k}>
                  {i.rotulo}
                </option>
              ))}
            </select>
          </label>
          <Grafico key={`${ind.k}-${janela}`} ind={ind} pontos={atual.pontos} periodo={p} />
          {textos.length > 1 && (
            <p className="note">
              O texto desta pergunta mudou entre os períodos comparados:{" "}
              {textos.map((t) => `“${t.texto}” (${dm(t.de)} a ${dm(t.ate)})`).join("; ")}.
            </p>
          )}
        </section>
        <section className="blk medias" aria-label="Médias">
          <p className="kl">Média do período</p>
          <b>{escrito(ind, atual.media)}</b>
          <p>
            {respostas(atual.n)}
            {atual.n > 0 && poucas(atual.n) ? ": poucas para representar o período" : ""}
          </p>
          <hr />
          <p className="kl">
            Período anterior ({dm(antes.de)} a {dm(antes.ate)})
          </p>
          <b className="menor">{escrito(ind, passado.media)}</b>
          <p>
            {respostas(passado.n)}
            {passado.n > 0 && poucas(passado.n) ? ": poucas para comparar" : ""}
          </p>
        </section>
      </div>

      <section className="blk" aria-labelledby="t-todos">
        <h3 id="t-todos">Todos os indicadores</h3>
        <div className="wide">
          <table>
            <thead>
              <tr>
                <th>Indicador</th>
                <th className="n">Período anterior</th>
                <th className="n">Período</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((i) => (
                <tr key={i.k}>
                  <td>{i.rotulo}</td>
                  <td className="n">{media(i, estatistica(registros, valorDe(i), antes))}</td>
                  <td className="n">{media(i, estatistica(registros, valorDe(i), p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {simNao.map((e) => {
          const respondidos = doPeriodo.filter((d) => d.x[e.id] != null);
          return (
            <p key={e.id} style={{ marginTop: 10 }}>
              {e.label}:{" "}
              {respondidos.length ? (
                <>
                  sim em <b>{respondidos.filter((d) => d.x[e.id] === 1).length}</b> de {respostas(respondidos.length)}
                </>
              ) : (
                "sem respostas no período"
              )}
            </p>
          );
        })}
        <p style={{ marginTop: 10 }}>
          Remédio:{" "}
          {remedios.length ? (
            <>
              esqueceu em <b>{remedios.filter((d) => d.remedio === "esqueci").length}</b> de {respostas(remedios.length)}
            </>
          ) : (
            "nenhuma resposta de uso no período"
          )}
        </p>
      </section>

      <section className="blk" aria-labelledby="t-mapa">
        <h3 id="t-mapa">Mapa dos últimos 28 dias</h3>
        <Mapa registros={registros} extras={extras} ultima={houveSessao ? ultima : null} hoje={hoje} />
        <p className="note">Toque em uma coluna ou escolha o dia para ler por extenso.</p>
      </section>

      <section className="blk" aria-labelledby="t-dias">
        <h3 id="t-dias">Dia a dia</h3>
        {doPeriodo.length ? (
          [...doPeriodo].reverse().map((d) => <Detalhe key={d.date} d={d} lista={lista} simNao={simNao} />)
        ) : (
          <p className="empty">Nenhum registro no período.</p>
        )}
        <p className="note">Origem: registro diário do paciente. Ausência de resposta não é valor baixo.</p>
      </section>
    </>
  );
}

function Detalhe({ d, lista, simNao }: { d: Dia; lista: Indicador[]; simNao: Extra[] }) {
  // Se a pergunta mudou de texto depois, vale o que a pessoa leu ao responder.
  const antes = (k: string, rotulo: string) => {
    const lido = d.textos?.[k];
    return lido && !rotulo.startsWith(lido) ? <small> (perguntado como “{lido}”)</small> : null;
  };
  return (
    <details className="mais">
      <summary>
        {fmt(d.date)}
        {d.evento ? " · com anotação" : ""}
        {atrasado(d) ? " · preenchido depois" : ""}
      </summary>
      <dl className="respostas">
        {lista.map((i) => {
          const v = valorDe(i)(d);
          return v == null ? null : (
            <div key={i.k}>
              <dt>
                {i.rotulo}
                {i.extra && antes(i.k, i.rotulo)}
              </dt>
              <dd>{resposta(i, v)}</dd>
            </div>
          );
        })}
        {simNao.map((e) =>
          d.x[e.id] == null ? null : (
            <div key={e.id}>
              <dt>
                {e.label}
                {antes(e.id, e.label)}
              </dt>
              <dd>{d.x[e.id] === 1 ? "Sim" : "Não"}</dd>
            </div>
          ),
        )}
        {d.remedio && (
          <div>
            <dt>Remédio</dt>
            <dd>{REMEDIO[d.remedio]}</dd>
          </div>
        )}
        {d.evento && (
          <div>
            <dt>Sobre o dia</dt>
            <dd className="texto-livre">{d.evento}</dd>
          </div>
        )}
        {atrasado(d) && (
          <div>
            <dt>Preenchido em</dt>
            <dd>{fmt(d.em)}</dd>
          </div>
        )}
      </dl>
    </details>
  );
}
