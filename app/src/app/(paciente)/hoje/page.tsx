import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Abas, Cabecalho, assuntosPendentes } from "@/components/paciente";
import { carregarPaciente } from "@/lib/dados/paciente";
import { Registro } from "./registro";

export const metadata: Metadata = { title: "Entre Sessões — paciente" };

// P5, aba "Registro" do app do paciente (prototipo/index.html).
export default function HojePage() {
  return (
    <div className="pac" aria-label="App do paciente">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  const dados = await carregarPaciente();
  if (dados.novo) redirect("/boas-vindas");
  return (
    <>
      <section className="ptab">
        <Cabecalho dados={dados} />
        <Registro dados={dados} />
      </section>
      <Abas atual="reg" pendentes={assuntosPendentes(dados)} />
    </>
  );
}
