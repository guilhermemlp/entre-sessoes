"use client";

import { useState } from "react";
import { sairDaConta } from "@/lib/auth/acoes";
import type { Usuario } from "@/lib/auth/usuario";
import { temEnvioPendente } from "@/lib/copia";
import { limparRascunhos } from "@/lib/rascunho";

// Único jeito de encerrar o login (D-020). Vale só para este aparelho.
function BotaoSair() {
  const [aviso, setAviso] = useState("");
  return (
    <form
      action={sairDaConta}
      onSubmit={(e) => {
        // Sem internet não há como sair, e apagar antes perderia o que está guardado.
        if (!navigator.onLine) {
          e.preventDefault();
          setAviso("Sem internet. Conecte para sair da conta.");
          return;
        }
        const perde = "Há registros ou textos ainda não enviados, guardados só neste aparelho. Sair apaga. Sair mesmo assim?";
        if (temEnvioPendente() && !window.confirm(perde)) return e.preventDefault();
        limparRascunhos();
      }}
    >
      <button className="ghost" style={{ width: "100%" }}>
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
      <h3>Acesso</h3>
      <p>{usuario.nome ?? "Sem nome"}</p>
      <p className="hint" style={{ marginBottom: 14, overflowWrap: "anywhere" }}>
        {usuario.email}
      </p>
      <BotaoSair />
    </div>
  );
}
