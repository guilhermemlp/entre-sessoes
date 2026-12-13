import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Conversa } from "@/components/conversa";
import { Icone } from "@/components/icones";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { NaoCarregou } from "@/components/tentar";
import { Abas } from "@/components/paciente";
import { Ajuda, Pessoa, Topo } from "@/components/tela";
import { carregarConversa, carregarConversasDoPaciente } from "@/lib/dados/mensagens";
import { carregarPaciente } from "@/lib/dados/paciente";
import { dmy } from "@/lib/datas";

export const metadata: Metadata = { title: "Mensagens · Entre Sessões" };

type Busca = PageProps<"/mensagens">["searchParams"];

// Conversa do paciente com o profissional. Com dois profissionais, a pessoa escolhe para quem vai escrever antes de abrir.
export default function MensagensPage({ searchParams }: PageProps<"/mensagens">) {
  return (
    <main className="pac">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const [{ com }, dados, conversas] = await Promise.all([searchParams, carregarPaciente(), carregarConversasDoPaciente()]);
  const ativas = conversas.filter((c) => !c.encerrada);
  // Só abre sozinha quando não há dúvida de para quem é.
  const unica = ativas.length === 1 ? ativas[0] : conversas.length === 1 ? conversas[0] : undefined;
  const atual = conversas.find((c) => c.linkId === com) ?? unica;
  const aberta = atual ? await carregarConversa(atual.linkId) : null;
  const vinculo = dados.vinculos.find((v) => v.id === atual?.linkId);
  const marcada = vinculo?.ativo && vinculo.data && vinculo.data >= dados.hoje ? vinculo.data : null;
  return (
    <>
      <section className="ptab tela mensagens">
        <Topo titulo="Mensagens" texto="Converse com quem acompanha você." nome={dados.nome} />
        {conversas.some((c) => c.naoLidas === null) && <NaoCarregou oQue="o aviso de mensagens não lidas" />}
        {atual && conversas.length > 1 && (
          <nav className="ptabs conversas" aria-label="Conversas">
            {conversas.map((c) => (
              <Link
                key={c.linkId}
                href={`/mensagens?com=${c.linkId}`}
                aria-current={c.linkId === atual.linkId ? "page" : undefined}
              >
                {c.profissional}
                {c.encerrada && " (encerrada)"}
                <Novas n={c.naoLidas} />
              </Link>
            ))}
          </nav>
        )}
        {atual && aberta ? (
          <div className="grade2">
            <div className="grade2-col">
              {conversas.length === 1 && <p className="hint conversa-com">Com {atual.profissional}</p>}
              <Conversa key={atual.linkId} dono={dados.dono} inicial={aberta} com={atual.profissional} lado="paciente" />
            </div>
            <div className="grade2-col lado">
              {conversas.length > 1 && (
                <nav className="card lista-conversas" aria-label="Conversas">
                  <div className="cab">
                    <Icone nome="conversa" />
                    <h3>Conversas</h3>
                  </div>
                  <ul>
                    {conversas.map((c) => (
                      <li key={c.linkId}>
                        <Link href={`/mensagens?com=${c.linkId}`} aria-current={c.linkId === atual.linkId ? "page" : undefined}>
                          <Pessoa nome={c.profissional} />
                          <Novas n={c.naoLidas} />
                          <span className="ultima">
                            {c.ultima ? `${c.ultima.minha ? "Você: " : ""}${c.ultima.texto}` : "Nenhuma mensagem ainda"}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
              <section className="card com-quem" aria-label="Com quem você fala">
                <div className="cab">
                  <Icone nome="pessoa" />
                  <h3>Com quem você fala</h3>
                </div>
                <Pessoa nome={atual.profissional} conselho={vinculo?.conselho} />
                <p className="hint">
                  {atual.encerrada
                    ? "Compartilhamento encerrado."
                    : marcada
                      ? `Próxima sessão: ${dmy(marcada)} • ${vinculo!.hora.replace(":", "h")}`
                      : "Sem sessão marcada."}
                </p>
                {!atual.encerrada && (
                  <>
                    <Link href="/sessao" className="atalho-lado">
                      <Icone nome="lapis" />
                      <span>
                        <b>Anotar para a sessão</b>
                        <small>Para não esquecer de falar sobre algo. Uma mensagem não entra na sua lista de assuntos.</small>
                      </span>
                    </Link>
                    <Link href="/agenda" className="atalho-lado">
                      <Icone nome="calendario" />
                      <span>
                        <b>Remarcar ou cancelar</b>
                        <small>Peça pela Agenda: o pedido fica registrado e a resposta aparece lá.</small>
                      </span>
                    </Link>
                  </>
                )}
              </section>
            </div>
          </div>
        ) : conversas.length > 0 ? (
          <>
            <div className="card">
              <div className="cab">
                <Icone nome="conversa" />
                <h3>Para quem você quer escrever?</h3>
              </div>
              <p className="hint">Cada conversa é separada: um profissional não vê a do outro.</p>
              <ul className="destinos">
                {conversas.map((c) => (
                  <li key={c.linkId}>
                    <Link href={`/mensagens?com=${c.linkId}`}>
                      <b>{c.profissional}</b>
                      <span>
                        {c.naoLidas
                          ? `${c.naoLidas} ${c.naoLidas === 1 ? "mensagem não lida" : "mensagens não lidas"}`
                          : c.encerrada
                            ? "Encerrada, só para ler"
                            : c.ultima
                              ? `${c.ultima.minha ? "Você: " : ""}${c.ultima.texto}`
                              : "Nenhuma mensagem ainda"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Ajuda />
          </>
        ) : (
          <>
            <div className="card">
              <div className="cab">
                <Icone nome="conversa" />
                <h3>Nenhuma conversa ainda</h3>
              </div>
              <p>Aqui fica a conversa com o seu profissional.</p>
              <p className="hint">Ela começa quando você aceitar o convite que ele enviar.</p>
              <Link href="/conta" className="alink">
                Tenho um convite →
              </Link>
            </div>
            <Ajuda />
          </>
        )}
      </section>
      <Abas atual="mensagens" dados={dados} />
    </>
  );
}

function Novas({ n }: { n: number | null }) {
  if (!n) return null;
  return (
    <span className="count novas">
      {n}
      <span className="sr"> não {n === 1 ? "lida" : "lidas"}</span>
    </span>
  );
}
