import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { carregarFicha, contexto, registrarLeitura } from "@/lib/dados/profissional";
import { dm, fmt, nDias, somar } from "@/lib/datas";
import { f1, resumir } from "@/lib/resumo";
import { Imprimir } from "./imprimir";

export const metadata: Metadata = { title: "Resumo para imprimir · Entre Sessões" };

// O mesmo resumo da ficha, em uma folha para salvar em PDF. Abrir conta como leitura, igual à ficha.
export default function ImprimirPage({ params }: PageProps<"/imprimir/[id]">) {
  return (
    <Suspense fallback={<EsqueletoFicha />}>
      <Folha params={params} />
    </Suspense>
  );
}

async function Folha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [f, eu] = await Promise.all([carregarFicha(id), contexto()]);
  await registrarLeitura(f.linkId);
  const r = resumir(f.registros, f.assuntos, f.ultima, f.hoje, f.extrasMostradas, f.fechada);
  const houve = f.feitas.length > 0;
  const inicio = somar(1, f.ultima);
  const ano = f.hoje.slice(0, 4);
  // Com os registros desligados, as frases compartilhadas chegam soltas.
  const frases = [...r.events, ...f.frasesSoltas.filter((x) => x.date > f.ultima)].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="folha">
      <div className="nao-imprime">
        <Link href={`/painel/pacientes/${f.linkId}`} className="back">
          ← Voltar à ficha
        </Link>
        <Imprimir titulo={`Resumo - ${f.nome} - ${f.hoje}`} />
      </div>

      <header>
        <h1>{f.nome}</h1>
        <p>
          Resumo de {dm(inicio)} a {dm(f.hoje)}/{ano}
          {houve ? `, desde a sessão de ${fmt(f.ultima)}` : ", desde o início do acompanhamento"}
        </p>
        <p>Próxima sessão: {f.proxima ? `${fmt(f.proxima)} às ${f.hora}` : "sem data marcada"}</p>
      </header>

      <section>
        <h2>Assuntos para a sessão</h2>
        {!f.ve.assuntos ? (
          <p>Não compartilhados.</p>
        ) : f.semNotas ? (
          <p>Não carregaram. Atualize a página antes de salvar.</p>
        ) : r.topics.length ? (
          <ul>
            {r.topics.map((t, i) => (
              <li key={i}>
                {t.text} <small>({fmt(t.date)})</small>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhum assunto marcado.</p>
        )}
      </section>

      <section>
        <h2>Registros diários</h2>
        {!f.ve.registros ? (
          <p>Não compartilhados.</p>
        ) : (
          <>
            <p>
              Registrou {r.since.length} de {nDias(r.span)}.
              {r.late.length > 0 && ` Preenchidos 2 ou mais dias depois: ${r.late.map((x) => fmt(x.date)).join(", ")}.`}
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Média</th>
                  {houve && <th scope="col">2 semanas antes da sessão</th>}
                  <th scope="col">No período</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((x) => (
                  <tr key={x.k}>
                    <th scope="row">{x.label}</th>
                    {houve && <td>{f1(x.a)}</td>}
                    <td>{f1(x.b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul>
              {r.tired > 0 && (
                <li>
                  Acordou cansado(a) em {r.tired} de {nDias(r.since.length)}.
                </li>
              )}
              <li>
                Remédio:{" "}
                {r.forgot.length ? `esqueceu em ${nDias(r.forgot.length)} (${r.forgot.map((x) => fmt(x.date)).join(", ")})` : "nenhuma dose esquecida registrada"}.
              </li>
              {r.yn.map((y) => (
                <li key={y.label}>
                  {y.label}: {!y.asked ? "sem respostas" : y.n.length ? `sim em ${y.n.length} de ${y.asked} respostas (${y.n.map(fmt).join(", ")})` : `não, em ${y.asked} ${y.asked === 1 ? "resposta" : "respostas"}`}.
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2>O que a pessoa escreveu sobre os dias</h2>
        {!f.ve.frase ? (
          <p>Não compartilhado.</p>
        ) : f.semNotas ? (
          <p>Não carregou. Atualize a página antes de salvar.</p>
        ) : frases.length ? (
          <dl>
            {frases.map((e) => (
              <div key={e.date}>
                <dt>{fmt(e.date)}</dt>
                <dd>{e.text}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>Nada escrito no período.</p>
        )}
      </section>

      <footer>
        <p>
          Gerado em {dm(f.hoje)}/{ano}
          {eu.nome && ` por ${eu.nome}`}. Descreve o que a pessoa registrou no Entre Sessões, sem interpretação nem diagnóstico.
        </p>
        <p>Contém dados de saúde: guarde e compartilhe com cuidado.</p>
      </footer>
    </main>
  );
}
