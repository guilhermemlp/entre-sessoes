import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { Excluir } from "@/components/excluir";
import { Acesso } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";

export const metadata: Metadata = { title: "Perfil · Entre Sessões" };

// Perfil do profissional, no mesmo padrão do paciente: dados de acesso, sair e excluir a conta.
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
  const usuario = await usuarioAtual();
  return (
    <>
      <Acesso usuario={usuario} />
      <div className="card">
        <h3>Excluir conta</h3>
        <p className="hint" style={{ marginBottom: 14 }}>
          Apaga sua conta e encerra o acompanhamento com todos os pacientes.
        </p>
        <Excluir>
          <p>
            <b>Você perde o acesso a todos os pacientes, e não tem volta.</b> Seu login, seu registro no conselho e seus convites
            são apagados. Cada paciente continua com a conta, os registros e a conversa dele, com o seu nome. Se precisar guardar
            algo dos atendimentos, copie antes.
          </p>
        </Excluir>
      </div>
    </>
  );
}
