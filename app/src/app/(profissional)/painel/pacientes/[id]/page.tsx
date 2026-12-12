import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { carregarFicha, registrarLeitura } from "@/lib/dados/profissional";
import { fmt, parse } from "@/lib/datas";
import { atividadeRecente, noPeriodo, periodo } from "@/lib/registros";
import { resumir } from "@/lib/resumo";
import { NaoCarregou } from "@/components/tentar";
import { Evolucao } from "./evolucao";

// Resumo antes da sessão: o que foi compartilhado, com período e quantidade sempre à vista.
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
  const recentes = noPeriodo(f.registros, periodo("28", f.hoje, f.ultima));
  const ultimo = f.registros.at(-1)?.date;
  const atividade = atividadeRecente({ registros: f.registros, assuntos: f.assuntos, feitas: f.feitas }, 6);
  const nao = "Não compartilhado";

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <span className="kl">Registros no período</span>
          <b>{f.ve.registros ? recentes.length : "—"}</b>
          <span className="ks">{f.ve.registros ? "últimos 28 dias" : nao}</span>
        </div>
        <div className="kpi">
          <span className="kl">Último registro</span>
          <b>{f.ve.registros && ultimo ? parse(ultimo).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(" de ", " ").replace(".", "") : "—"}</b>
          <span className="ks">{!f.ve.registros ? nao : ultimo ? ultimo.slice(0, 4) : "nenhum em 180 dias"}</span>
        </div>
        <div className="kpi">
          <span className="kl">Assuntos abertos</span>
          <b>{f.ve.assuntos && !f.semNotas ? r.topics.length : "—"}</b>
          <span className="ks">{!f.ve.assuntos ? nao : f.semNotas ? "Não carregou" : "compartilhados"}</span>
        </div>
      </div>

      <div className="painel-grade iguais">
        <section className="blk" aria-labelledby="t-assuntos">
          <h3 id="t-assuntos">Assuntos para a próxima sessão</h3>
          {!f.ve.assuntos ? (
            <p className="empty">Assuntos não compartilhados.</p>
          ) : f.semNotas ? (
            <NaoCarregou oQue="os assuntos e as frases do dia" />
          ) : (
            <>
              <p style={{ marginBottom: 10 }}>
                <span className="tag">Compartilhado</span>
              </p>
              {r.topics.length ? (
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
            </>
          )}
        </section>

        <section className="blk" aria-labelledby="t-evolucao">
          <h3 id="t-evolucao">Evolução dos registros</h3>
          {f.ve.registros ? (
            <Evolucao registros={f.registros} extras={f.extrasMostradas} hoje={f.hoje} />
          ) : (
            <p className="empty">Registros diários não compartilhados.</p>
          )}
        </section>
      </div>

      <section className="blk" aria-labelledby="t-atividade">
        <div className="cabeca-bloco">
          <h3 id="t-atividade">Atividade recente</h3>
          <Link href={`/painel/pacientes/${f.linkId}/registros`} className="alink">
            Ver registros
          </Link>
        </div>
        {atividade.length ? (
          <ol className="linha-tempo">
            {atividade.map((a, i) => (
              <li key={i}>
                <time dateTime={a.date}>{fmt(a.date)}</time>
                {a.texto}
              </li>
            ))}
          </ol>
        ) : (
          <p className="empty">Nada ainda.</p>
        )}
      </section>

      <p className="note">
        Médias e tendências mostram quantidade de respostas, período e origem. É descrição, sem conclusão diagnóstica.
      </p>
    </>
  );
}
