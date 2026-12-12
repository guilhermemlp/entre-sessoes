import type { Metadata } from "next";
import { Suspense } from "react";
import { Aparencia } from "@/components/aparencia";
import { EsqueletoBloco } from "@/components/esqueleto";
import { Excluir } from "@/components/excluir";
import { Acesso } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";
import { carregarRegistroProfissional } from "@/lib/dados/perfil";

export const metadata: Metadata = { title: "Perfil · Entre Sessões" };

// Perfil do profissional: conta, dados profissionais e exclusão.
export default function PerfilPage() {
  return (
    <div className="perfil">
      <header className="topo">
        <div>
          <h2 className="ptitle">Perfil</h2>
          <p className="hint">Conta e dados profissionais</p>
        </div>
      </header>
      <Suspense fallback={<EsqueletoBloco />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  const [usuario, registro] = await Promise.all([usuarioAtual(), carregarRegistroProfissional()]);
  return (
    <>
      <Acesso usuario={usuario} />
      <Aparencia />
      <div className="card">
        <h3>Dados profissionais</h3>
        {registro ? (
          <>
            <p>
              <b>{registro.numero}</b>
            </p>
            <p className="hint">
              {registro.conferido
                ? "Registro conferido no conselho."
                : "Informado por você no cadastro. Ainda não foi conferido no conselho."}{" "}
              Quem você convida vê este número no convite.
            </p>
          </>
        ) : (
          <p className="empty">Nenhum registro de conselho informado.</p>
        )}
      </div>
      <div className="card">
        <h3>Excluir conta</h3>
        <p className="hint" style={{ marginBottom: 14 }}>
          Apaga sua conta e encerra o acompanhamento com todos os pacientes.
        </p>
        <Excluir>
          <p>
            <b>Você perde o acesso a todos os pacientes, e não tem volta.</b> Seu login, seu registro no conselho e seus
            convites são apagados. Cada paciente continua com a conta, os registros e a conversa dele, com o seu nome. Se
            precisar guardar algo dos atendimentos, copie antes.
          </p>
        </Excluir>
      </div>
    </>
  );
}
