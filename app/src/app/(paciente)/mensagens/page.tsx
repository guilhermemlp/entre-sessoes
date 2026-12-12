import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Conversa } from "@/components/conversa";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Abas } from "@/components/paciente";
import { carregarConversa, carregarConversasDoPaciente } from "@/lib/dados/mensagens";
import { carregarPaciente } from "@/lib/dados/paciente";

export const metadata: Metadata = { title: "Mensagens · Entre Sessões" };

type Busca = PageProps<"/mensagens">["searchParams"];

// Conversa do paciente com o profissional. Com mais de uma (dois profissionais, ou uma encerrada), escolhe no topo.
export default function MensagensPage({ searchParams }: PageProps<"/mensagens">) {
  return (
    <div className="pac">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const [{ com }, dados, conversas] = await Promise.all([searchParams, carregarPaciente(), carregarConversasDoPaciente()]);
  const atual = conversas.find((c) => c.linkId === com) ?? conversas[0];
  const aberta = atual ? await carregarConversa(atual.linkId) : null;
  return (
    <>
      <section className="ptab">
        <h2 className="ptitle">Mensagens</h2>
        {conversas.length > 1 && (
          <nav className="ptabs conversas" aria-label="Conversas">
            {conversas.map((c) => (
              <Link
                key={c.linkId}
                href={`/mensagens?com=${c.linkId}`}
                aria-current={c.linkId === atual.linkId ? "page" : undefined}
              >
                {c.profissional}
                {c.encerrada && " (encerrada)"}
                {c.naoLidas > 0 && (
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
            <Conversa key={atual.linkId} inicial={aberta} com={atual.profissional} lado="paciente" />
          </div>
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
