import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Conversa } from "@/components/conversa";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { NaoCarregou } from "@/components/tentar";
import { Abas } from "@/components/paciente";
import { carregarConversa, carregarConversasDoPaciente } from "@/lib/dados/mensagens";
import { carregarPaciente } from "@/lib/dados/paciente";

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
  return (
    <>
      <section className="ptab">
        <h2 className="ptitle">Mensagens</h2>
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
                {!!c.naoLidas && (
                  <span className="count novas">
                    {c.naoLidas}
                    <span className="sr"> não {c.naoLidas === 1 ? "lida" : "lidas"}</span>
                  </span>
                )}
              </Link>
            ))}
          </nav>
        )}
        {atual && aberta ? (
          <div>
            {conversas.length === 1 && <p className="hint conversa-com">Com {atual.profissional}</p>}
            <Conversa key={atual.linkId} dono={dados.dono} inicial={aberta} com={atual.profissional} lado="paciente" />
          </div>
        ) : conversas.length > 0 ? (
          <>
            <div className="card">
              <h3>Para quem você quer escrever?</h3>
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
                            : "Abrir conversa"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <p className="help">
              Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
            </p>
          </>
        ) : (
          <>
            <div className="card">
              <p>Aqui fica a conversa com o seu profissional.</p>
              <p className="hint">Ela começa quando você aceitar o convite que ele enviar.</p>
            </div>
            <p className="help">
              Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
            </p>
          </>
        )}
      </section>
      <Abas atual="mensagens" dados={dados} />
    </>
  );
}
