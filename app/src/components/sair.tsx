"use client";

import { useState, useTransition } from "react";
import { DadosDeAcesso } from "@/components/conta";
import { Icone } from "@/components/icones";
import { sairDaConta } from "@/lib/auth/acoes";
import type { Usuario } from "@/lib/auth/usuario";
import { temEnvioPendente } from "@/lib/copia";
import { abrirDoZero, enviar } from "@/lib/envio";
import { limparRascunhos } from "@/lib/rascunho";

// Devolve o erro, ou vai para a tela de entrar sem deixar nada na aba nem no aparelho.
export async function sair(): Promise<string> {
  const r = await enviar(sairDaConta);
  if (!r.ok) return "Não deu para sair. Confira a conexão e tente de novo.";
  limparRascunhos();
  abrirDoZero("/entrar");
  return "";
}

// Único jeito de encerrar o login (D-020). Vale só para este aparelho.
function BotaoSair() {
  const [aviso, setAviso] = useState("");
  const [pendente, iniciar] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // Sem internet não há como sair, e apagar antes perderia o que está guardado.
        if (!navigator.onLine) return setAviso("Sem internet. Conecte para sair da conta.");
        const perde = "Há registros ou textos ainda não enviados, guardados só neste aparelho. Sair apaga. Sair mesmo assim?";
        if (temEnvioPendente() && !window.confirm(perde)) return;
        iniciar(async () => setAviso(await sair()));
      }}
    >
      <button className="ghost" style={{ width: "100%" }} disabled={pendente}>
        Sair da conta
      </button>
      <p className="hint" style={{ marginTop: 6 }}>
        Você continua conectado nos outros aparelhos.
      </p>
      <p role="status" className="err">{aviso}</p>
    </form>
  );
}

// Dados de acesso e sair da conta: o mesmo cartão no Perfil do paciente e no do profissional.
export function Acesso({ usuario }: { usuario: Usuario }) {
  return (
    <div className="card">
      <div className="cab">
        <Icone nome="pessoa" />
        <h3>Acesso</h3>
      </div>
      <DadosDeAcesso nome={usuario.nome} email={usuario.email} />
      <BotaoSair />
    </div>
  );
}
