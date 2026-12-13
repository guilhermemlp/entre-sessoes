import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Novidades } from "@/components/novidades";
import { Abas } from "@/components/paciente";
import { Ajuda, Topo } from "@/components/tela";
import { carregarAgendaPaciente } from "@/lib/dados/agenda";
import { carregarPaciente } from "@/lib/dados/paciente";
import { Agenda } from "./agenda";

export const metadata: Metadata = { title: "Agenda · Entre Sessões" };

export default function AgendaPage() {
  return (
    <main className="pac">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const [dados, agenda] = await Promise.all([carregarPaciente(), carregarAgendaPaciente()]);
  return (
    <>
      <section className="ptab tela agenda">
        <Topo titulo="Agenda" texto="Suas sessões e pedidos." nome={dados.nome} />
        <Novidades avisos={dados.avisos} />
        <Agenda {...agenda} conselhos={Object.fromEntries(dados.vinculos.map((v) => [v.id, v.conselho]))} />
        <Ajuda />
      </section>
      <Abas atual="agenda" dados={dados} />
    </>
  );
}
