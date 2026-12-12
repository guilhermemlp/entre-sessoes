"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Lembrete } from "@/components/lembrete";
import { concluirBoasVindas } from "@/lib/dados/acoes-boas-vindas";
import type { DadosLembrete } from "@/lib/dados/lembrete";

const TITULOS = ["Um registro curto por dia", "O que é seu e o que é compartilhado", "Quer um lembrete?"];

export function Passos({ profissional, lembrete }: { profissional: string | null; lembrete: DadosLembrete }) {
  const [passo, setPasso] = useState(0);
  const [agendou, setAgendou] = useState(false);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const titulo = useRef<HTMLHeadingElement>(null);
  const mudou = useRef(false);

  // Ao trocar de passo, o leitor de tela começa pelo título novo.
  useEffect(() => {
    if (mudou.current) titulo.current?.focus();
  }, [passo]);

  const ir = (n: number) => {
    mudou.current = true;
    setPasso(n);
  };
  const concluir = () =>
    iniciar(async () => {
      const ok = await concluirBoasVindas().catch(() => false);
      if (!ok) return setErro("Não deu para continuar. Confira a conexão e tente de novo.");
      // Carregamento completo de propósito: quem veio pelo convite tem em cache que /hoje desvia para cá
      // (o redirect do Next e o revalidatePath não limpam isso), e voltaria às boas-vindas.
      window.location.replace("/hoje");
    });
  const ultimo = passo === TITULOS.length - 1;

  return (
    <>
      <p className="hint">
        {passo + 1} de {TITULOS.length}
      </p>
      <h2 ref={titulo} tabIndex={-1} className="bv-titulo">
        {TITULOS[passo]}
      </h2>

      {passo === 0 && (
        <div className="bv">
          <p>Sono, humor, energia, ansiedade e remédio. Leva uns 25 segundos.</p>
          <p>Cada toque já fica salvo. Você pode pular o que quiser e preencher dias das últimas 4 semanas.</p>
        </div>
      )}
      {passo === 1 && (
        <div className="bv">
          <p>
            {profissional ? (
              <>
                <b>{profissional} vê</b> seus registros, o que você escrever sobre o dia e os assuntos que você guardar para a sessão.
              </>
            ) : (
              <>
                <b>Por enquanto, só você vê o que registra.</b> Se aceitar o convite de um profissional, ele passa a ver seus
                registros, o que você escrever sobre o dia e os assuntos que você guardar para a sessão.
              </>
            )}
          </p>
          <p>
            <b>Só você vê</b> as suas notas pessoais, em Preparar sessão.
          </p>
          <p className="hint">Em Perfil, você vê quem tem acesso e pode encerrar o compartilhamento quando quiser.</p>
        </div>
      )}
      {ultimo && (
        <div className="bv">
          <p>Escolha um horário e adicione um evento diário à sua agenda. É opcional.</p>
          <div>
            <Lembrete dados={lembrete} aoAbrir={() => setAgendou(true)} />
          </div>
        </div>
      )}

      <button
        className={ultimo && !agendou ? "ghost cheio" : "primary"}
        style={{ marginTop: 20 }}
        disabled={pendente}
        onClick={ultimo ? concluir : () => ir(passo + 1)}
      >
        {!ultimo ? "Continuar" : pendente ? "Abrindo…" : agendou ? "Começar" : "Agora não"}
      </button>
      <div className="bv-pe">
        {passo > 0 && (
          <button className="alink" disabled={pendente} onClick={() => ir(passo - 1)}>
            Voltar
          </button>
        )}
        {!ultimo && (
          <button className="alink" disabled={pendente} onClick={concluir}>
            Pular
          </button>
        )}
      </div>
      <p role="status" className="err">
        {erro}
      </p>
      {passo === 0 && (
        <p className="hint" style={{ marginTop: 14 }}>
          O app não é um serviço de emergência. Se precisar de ajuda agora, ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      )}
    </>
  );
}
