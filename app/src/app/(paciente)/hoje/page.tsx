import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Novidades } from "@/components/novidades";
import { Abas, Cabecalho } from "@/components/paciente";
import { carregarPaciente } from "@/lib/dados/paciente";
import { Registro } from "./registro";

export const metadata: Metadata = { title: "Hoje · Entre Sessões" };

// O registro do dia.
export default function HojePage() {
  return (
    <main className="pac" aria-label="App do paciente">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const dados = await carregarPaciente();
  if (dados.novo) redirect("/boas-vindas");
  return (
    <>
      <section className="ptab hoje">
        <Cabecalho dados={dados} />
        <Novidades avisos={dados.avisos} />
        <Registro dados={dados} />
      </section>
      <Abas atual="reg" dados={dados} />
    </>
  );
}
