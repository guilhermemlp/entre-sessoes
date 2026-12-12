import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Abas } from "@/components/paciente";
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
      <section className="ptab">
        <h2 className="ptitle">Agenda</h2>
        <Agenda {...agenda} />
      </section>
      <Abas atual="agenda" dados={dados} />
    </>
  );
}
