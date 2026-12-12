import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { CartaoPedido } from "@/components/pedido";
import { GradeSemana } from "@/components/semana";
import { carregarPedidos, carregarSemana } from "@/lib/dados/agenda";
import { dm, somar } from "@/lib/datas";

export const metadata: Metadata = { title: "Agenda · Entre Sessões" };

export default function AgendaPage({ searchParams }: PageProps<"/painel/agenda">) {
  return (
    <>
      <Link href="/painel" className="back">
        ← Início
      </Link>
      <AtualizarAoVoltar />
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
      <GradeSemana dias={s.dias} hoje={s.hoje} />
      <p className="note">
        “Prevista” vem da repetição de cada paciente e é confirmada quando você marca a sessão anterior como feita.
      </p>
    </>
  );
}
