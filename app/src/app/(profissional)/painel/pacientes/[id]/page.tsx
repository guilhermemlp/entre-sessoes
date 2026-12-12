import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { fmt, nDias } from "@/lib/datas";
import { carregarFicha, registrarLeitura } from "@/lib/dados/profissional";
import { f1, resumir, sgn } from "@/lib/resumo";
import { Mapa } from "./mapa";

// R4: resumo antes da sessão (protótipo: renderSheet, aba resumo).
export default function ResumoPage({ params }: PageProps<"/painel/pacientes/[id]">) {
  return (
    <Suspense fallback={<EsqueletoFicha />}>
      <Resumo params={params} />
    </Suspense>
  );
}

async function Resumo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await carregarFicha(id);
  await registrarLeitura(f.linkId);
  const r = resumir(f.registros, f.assuntos, f.ultima, f.hoje, f.extrasMostradas, f.assuntosDesde);
  const sono = r.rows.find((x) => x.k === "sono")!;
  const kpis = [
    {
      l: "Registros desde a sessão",
      v: (
        <>
          {r.since.length}
          <small> de {nDias(r.span)}</small>
        </>
      ),
      s: r.late.length
        ? `${r.late.length} ${r.late.length === 1 ? "preenchido" : "preenchidos"} 2+ dias depois`
        : "Todos no dia ou no seguinte",
    },
    {
      l: "Sono médio",
      v:
        sono.b == null ? (
          "—"
        ) : (
          <>
            {f1(sono.b)}
            <small> h</small>
          </>
        ),
      s: sono.d == null ? "Sem base de comparação" : `${sgn(sono.d)} h vs. 2 semanas antes`,
      up: sono.d != null && Math.abs(sono.d) >= 1,
    },
    {
      l: "Acordou cansado(a)",
      v: (
        <>
          {r.tired}
          <small> de {nDias(r.since.length)}</small>
        </>
      ),
      s: "Desde a última sessão",
    },
    {
      l: "Doses esquecidas",
      v: String(r.forgot.length),
      s: r.forgot.length ? r.forgot.map((x) => fmt(x.date)).join(", ") : "Nenhuma registrada",
      up: r.forgot.length > 0,
    },
  ];

  // Sem os registros, os números e o mapa diriam "nada" sobre o que só não foi compartilhado.
  if (!f.ve.registros) {
    return (
      <>
        <div className="blk">
          <h4>Quer falar sobre</h4>
          {!f.ve.assuntos ? (
            <p className="empty">Assuntos não compartilhados.</p>
          ) : r.topics.length ? (
            <div className="topics">
              {r.topics.map((t, i) => (
                <p className="topic" key={i}>
                  “{t.text}”<small>Anotado {fmt(t.date)}</small>
                </p>
              ))}
            </div>
          ) : (
            <p className="empty">Nada marcado para esta sessão.</p>
          )}
        </div>
        {f.frasesSoltas.length > 0 && (
          <div className="blk">
            <h4>O que marcou os dias</h4>
            <ul className="events">
              {f.frasesSoltas.map((e) => (
                <li key={e.date}>
                  <span>{fmt(e.date)}</span>
                  {e.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="kpis">
        {kpis.map((k) => (
          <div className="kpi" key={k.l}>
            <span className="kl">{k.l}</span>
            <b>{k.v}</b>
            <span className={`ks${k.up ? " up" : ""}`}>{k.s}</span>
          </div>
        ))}
      </div>

      <div className="blk">
        <h4>Quer falar sobre</h4>
        {r.topics.length ? (
          <div className="topics">
            {r.topics.map((t, i) => (
              <p className="topic" key={i}>
                “{t.text}”<small>Anotado {fmt(t.date)}</small>
              </p>
            ))}
          </div>
        ) : (
          <p className="empty">{f.ve.assuntos ? "Nada marcado para esta sessão." : "Assuntos não compartilhados."}</p>
        )}
      </div>

      <div className="blk">
        <h4>Últimos 28 dias</h4>
        <Mapa registros={f.registros} extras={f.extrasMostradas} ultima={f.ultima} hoje={f.hoje} />
      </div>

      <div className="blk">
        <h4>
          Desde a última sessão<small>comparado às 2 semanas antes</small>
        </h4>
        {r.since.length ? (
          <>
            <div className="wide">
              <table>
                <thead>
                  <tr>
                    <th>Indicador</th>
                    <th className="n">2 semanas antes</th>
                    <th className="n">Desde a sessão</th>
                    <th className="n">Mudança</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((x) => (
                    <tr key={x.k}>
                      <td>{x.label}</td>
                      <td className="n">{f1(x.a)}</td>
                      <td className="n">{f1(x.b)}</td>
                      <td className={`n ${x.d != null && Math.abs(x.d) >= 1 ? "up" : ""}`}>{x.d == null ? "—" : sgn(x.d)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {r.yn.length ? (
              <div className="yn">
                {r.yn.map((y) => (
                  <p key={y.label}>
                    {y.label}:{" "}
                    {y.asked ? (
                      y.n.length ? (
                        <>
                          sim em <b>{y.n.length}</b> {y.n.length === 1 ? "dia" : "dias"} ({y.n.map(fmt).join(", ")})
                        </>
                      ) : (
                        y.asked === 1 ? "não no único dia respondido" : `não em nenhum dos ${y.asked} dias respondidos`
                      )
                    ) : (
                      "ainda sem respostas"
                    )}
                  </p>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="empty">Nenhum registro desde a última sessão.</p>
        )}
        <p className="note">
          Médias dos registros diários. Mudança de 1 ponto ou mais em destaque. É descrição, não interpretação clínica.
        </p>
      </div>

      <div className="blk">
        <h4>O que marcou os dias</h4>
        {r.events.length ? (
          <ul className="events">
            {r.events.map((e) => (
              <li key={e.date}>
                <span>{fmt(e.date)}</span>
                {e.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Nada registrado.</p>
        )}
      </div>
    </>
  );
}
