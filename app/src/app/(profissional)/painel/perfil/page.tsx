import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { Acesso } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";

export const metadata: Metadata = { title: "Perfil · Entre Sessões" };

// Perfil do profissional, no mesmo padrão do paciente: dados de acesso e sair da conta.
export default function PerfilPage() {
  return (
    <>
      <Link href="/painel" className="back">
        ← Início
      </Link>
      <div className="perfil">
        <h2 className="ptitle">Perfil</h2>
        <Suspense fallback={<EsqueletoBloco />}>
          <Conteudo />
        </Suspense>
      </div>
    </>
  );
}

async function Conteudo() {
  return <Acesso usuario={await usuarioAtual()} />;
}
