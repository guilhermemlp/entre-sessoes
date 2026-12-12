import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { CartaoPedido } from "@/components/pedido";
import { carregarPedidos, carregarSemana } from "@/lib/dados/agenda";
import { dm, fmt, somar } from "@/lib/datas";

export const metadata: Metadata = { title: "Agenda · Entre Sessões" };

const ROTULO = { marcada: "", prevista: "prevista", feita: "feita" };

export default function AgendaPage({ searchParams }: PageProps<"/painel/agenda">) {
  return (
    <>
      <Link href="/painel" className="back">
        ← Pacientes
      </Link>
      <Suspense fallback={<EsqueletoBloco altura={360} />}>
        <Semana searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Semana({ searchParams }: Pick<PageProps<"/painel/agenda">, "searchParams">) {
  const { semana } = await searchParams;
  const [pedidos, s] = await Promise.all([carregarPedidos(), carregarSemana(typeof semana === "string" ? semana : undefined)]);
  const atual = s.hoje >= s.inicio && s.hoje <= s.fim;
  return (
    <>
      <div className="shead">
        <div className="who">
          <div>
            <h3>Agenda</h3>
            <p className="meta">
              {dm(s.inicio)} a {dm(s.fim)}
            </p>
          </div>
        </div>
        <nav className="acts" aria-label="Semana">
          <Link className="ghost" href={`/painel/agenda?semana=${somar(-7, s.inicio)}`}>
            ← Anterior
          </Link>
          {!atual && (
            <Link className="ghost" href="/painel/agenda">
              Esta semana
            </Link>
          )}
          <Link className="ghost" href={`/painel/agenda?semana=${somar(7, s.inicio)}`}>
            Próxima →
          </Link>
        </nav>
      </div>
      {pedidos.map((p) => (
        <CartaoPedido key={p.id} p={p} />
      ))}
      <ol className="semana">
        {s.dias.map((d) => (
          <li key={d.data} className={d.data === s.hoje ? "hoje" : undefined}>
            <h4>
              {fmt(d.data)}
              {d.data === s.hoje && <small>hoje</small>}
            </h4>
            {d.itens.length === 0 && <p className="empty">Livre</p>}
            {d.itens.map((i) => (
              <Link key={`${i.linkId}-${i.tipo}`} href={`/painel/pacientes/${i.linkId}`} className={`compromisso ${i.tipo}`}>
                {i.hora && <b>{i.hora}</b>}
                <span>{i.nome}</span>
                {ROTULO[i.tipo] && <small>{ROTULO[i.tipo]}</small>}
              </Link>
            ))}
          </li>
        ))}
      </ol>
      <p className="note">
        “Prevista” vem da repetição de cada paciente e é confirmada quando você marca a sessão anterior como feita.
      </p>
    </>
  );
}
