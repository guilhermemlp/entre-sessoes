import type { Metadata } from "next";
import { Suspense } from "react";
import { Aparencia } from "@/components/aparencia";
import { Calendario } from "@/components/calendario";
import { EsqueletoBloco } from "@/components/esqueleto";
import { Excluir } from "@/components/excluir";
import { Acesso } from "@/components/sair";
import { SegundaEtapa } from "@/components/segunda-etapa";
import { NaoCarregou } from "@/components/tentar";
import { usuarioAtual } from "@/lib/auth/usuario";
import { opcional } from "@/lib/dados/opcional";
import { carregarLigacaoDaAgenda, carregarRegistroProfissional, temSegundaEtapa } from "@/lib/dados/perfil";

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
  const [usuario, registro, etapa, agenda] = await Promise.all([
    usuarioAtual(),
    carregarRegistroProfissional(),
    opcional(temSegundaEtapa()),
    opcional(carregarLigacaoDaAgenda().then((ligacao) => ({ ligacao }))),
  ]);
  return (
    <>
      <Acesso usuario={usuario} />
      {etapa === null ? <NaoCarregou oQue="a verificação em duas etapas" /> : <SegundaEtapa ligada={etapa} />}
      {agenda ? <Calendario ligacao={agenda.ligacao} /> : <NaoCarregou oQue="a ligação com outro calendário" />}
      <Aparencia />
      <details className="card mais">
        <summary>Como funciona</summary>
        <h4>O que aparece na ficha</h4>
        <p className="hint">Só o que cada paciente escolhe compartilhar com você. Cada abertura do resumo fica registrada e ele pode consultar.</p>
        <h4>Sessões</h4>
        <p className="hint">Marque a data na aba Sessões. O paciente confirma presença ou pede para remarcar; a agenda só muda quando você aceita.</p>
        <h4>Limite do app</h4>
        <p className="hint">Organiza registros e mensagens entre sessões. Não diagnostica, não avisa de risco e não é canal de emergência.</p>
      </details>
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
