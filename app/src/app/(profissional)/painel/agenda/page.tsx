import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { CartaoPedido } from "@/components/pedido";
import { GradeSemana, ListaDeDias } from "@/components/semana";
import { NaoCarregou } from "@/components/tentar";
import { carregarPedidos, carregarPeriodo, type Modo } from "@/lib/dados/agenda";
import { opcional } from "@/lib/dados/opcional";
import { dm, fmt, somar } from "@/lib/datas";
import { DiaDaAgenda } from "./dia";

export const metadata: Metadata = { title: "Agenda · Entre Sessões" };

const MODOS: { modo: Modo; rotulo: string }[] = [
  { modo: "dia", rotulo: "Dia" },
  { modo: "semana", rotulo: "Semana" },
  { modo: "lista", rotulo: "Lista" },
];

export default function AgendaPage({ searchParams }: PageProps<"/painel/agenda">) {
  return (
    <>
      <AtualizarAoVoltar />
      <header className="topo">
        <div>
          <h2 className="ptitle">Agenda</h2>
          <p className="hint">Toque em um dia para ver os horários e anotar</p>
        </div>
      </header>
      <Suspense fallback={<EsqueletoBloco altura={360} />}>
        <Periodo searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Periodo({ searchParams }: Pick<PageProps<"/painel/agenda">, "searchParams">) {
  const q = await searchParams;
  const modo: Modo = q.ver === "dia" || q.ver === "lista" ? q.ver : "semana";
  const [pedidos, a] = await Promise.all([opcional(carregarPedidos()), carregarPeriodo(modo, typeof q.de === "string" ? q.de : undefined)]);
  const atual = a.hoje >= a.inicio && a.hoje <= a.fim;
  const ir = (m: Modo, de?: string) => `/painel/agenda?ver=${m}${de ? `&de=${de}` : ""}`;

  return (
    <>
      <section className="pedidos-area" aria-labelledby="t-pedidos">
        <h3 id="t-pedidos">
          Pedidos de alteração{!!pedidos?.length && <span className="count">{pedidos.length}</span>}
        </h3>
        {!pedidos ? (
          <NaoCarregou oQue="os pedidos de alteração" />
        ) : pedidos.length ? (
          pedidos.map((p) => <CartaoPedido key={p.id} p={p} />)
        ) : (
          <p className="empty">Nenhum pedido aguardando resposta.</p>
        )}
      </section>

      <div className="barra-agenda">
        <nav className="filtro" aria-label="Modo da agenda">
          {MODOS.map((m) => (
            <Link key={m.modo} href={ir(m.modo, atual ? undefined : a.inicio)} aria-current={modo === m.modo ? "page" : undefined}>
              {m.rotulo}
            </Link>
          ))}
        </nav>
        <p className="periodo">{modo === "dia" ? fmt(a.inicio) : `${dm(a.inicio)} a ${dm(a.fim)}`}</p>
        <nav className="filtro" aria-label="Período">
          <Link href={ir(modo, somar(-a.tamanho, a.inicio))}>← Anterior</Link>
          {!atual && <Link href={ir(modo)}>Hoje</Link>}
          <Link href={ir(modo, somar(a.tamanho, a.inicio))}>Próximo →</Link>
        </nav>
      </div>

      {modo === "semana" && <GradeSemana dias={a.dias} hoje={a.hoje} />}
      {modo === "lista" && <ListaDeDias dias={a.dias} hoje={a.hoje} />}
      {modo === "dia" && (
        <DiaDaAgenda
          key={a.inicio}
          data={a.inicio}
          hoje={a.hoje}
          pacientes={a.pacientes}
          sessoes={a.dias[0].itens}
          compromissos={a.dias[0].compromissos}
        />
      )}
      <p className="note">
        “Prevista” vem da repetição de cada paciente e passa a ser a próxima sessão quando você marca a anterior como feita. Para ver esta
        agenda no Google ou no celular, abra{" "}
        <Link href="/painel/perfil#calendario" className="alink">
          Perfil
        </Link>
        .
      </p>
    </>
  );
}
