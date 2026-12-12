import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Abas, assuntosPendentes } from "@/components/paciente";
import { carregarPaciente } from "@/lib/dados/paciente";
import { Notas } from "./notas";

export const metadata: Metadata = { title: "Para a sessão · Entre Sessões" };

// P6, aba "Para a sessão" do app do paciente (prototipo/index.html).
export default function SessaoPage() {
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
  return (
    <>
      <section className="ptab">
        <h2 className="ptitle">Para a sessão</h2>
        <Notas notas={dados.notas} />
        <p className="help">
          Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      </section>
      <Abas atual="notas" pendentes={assuntosPendentes(dados)} />
    </>
  );
}
