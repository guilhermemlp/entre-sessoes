import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { NaoCarregou } from "@/components/tentar";
import { carregarListaDePacientes } from "@/lib/dados/pacientes";
import type { Filtros } from "@/lib/pacientes";
import { Lista } from "./lista";

export const metadata: Metadata = { title: "Pacientes · Entre Sessões" };

export default function PacientesPage({ searchParams }: PageProps<"/painel/pacientes">) {
  return (
    <>
      <AtualizarAoVoltar />
      <header className="topo">
        <div>
          <h2 className="ptitle">Pacientes</h2>
          <p className="hint">Busca, filtros e acesso às fichas</p>
        </div>
        <Link href="/painel/convidar" className="primary sm">
          Convidar paciente
        </Link>
      </header>
      <Suspense fallback={<EsqueletoBloco altura={360} />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/painel/pacientes">, "searchParams">) {
  const [q, dados] = await Promise.all([searchParams, carregarListaDePacientes()]);
  // Vindo de um atalho do Painel, o filtro do endereço vale no lugar do guardado.
  const doEndereco: Partial<Filtros> = {
    ...(q.sessao === "sem" && { sessao: "sem" as const }),
    ...(q.naoLidas === "1" && { naoLidas: true }),
    ...(q.vinculo === "encerrados" && { vinculo: "encerrados" as const }),
  };
  const pedido = Object.keys(doEndereco).length ? doEndereco : null;
  const { faltou, ...lista } = dados;
  return (
    <>
      {faltou.length > 0 && <NaoCarregou oQue={faltou.join(", ")} />}
      <Lista key={JSON.stringify(pedido)} {...lista} pedido={pedido} />
    </>
  );
}
