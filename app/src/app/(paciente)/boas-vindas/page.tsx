import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Marca } from "@/components/form";
import { usuarioAtual } from "@/lib/auth/usuario";
import { carregarLembrete } from "@/lib/dados/lembrete";
import { carregarVinculos } from "@/lib/dados/privacidade";
import { Passos } from "./passos";

export const metadata: Metadata = { title: "Boas-vindas · Entre Sessões" };

// Aparece uma vez, no primeiro acesso do paciente (quem manda para cá é /hoje).
export default function BoasVindasPage() {
  return (
    <main className="acesso">
      <div className="box">
        <Marca />
        <div className="card">
          <Suspense fallback={<span className="sk" style={{ height: 320 }} />}>
            <Conteudo />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Conteudo() {
  const usuario = await usuarioAtual();
  if (usuario.papel === "professional") redirect("/painel");
  const [vinculos, lembrete] = await Promise.all([carregarVinculos(), carregarLembrete()]);
  return <Passos profissional={vinculos.find((v) => v.ativo)?.profissional ?? null} lembrete={lembrete} />;
}
