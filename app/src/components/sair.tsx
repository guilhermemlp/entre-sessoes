"use client";

import { sairDaConta } from "@/lib/auth/acoes";
import type { Usuario } from "@/lib/auth/usuario";
import { limparRascunhos } from "@/lib/rascunho";

// Único jeito de encerrar o login (D-020). Vale só para este aparelho.
function BotaoSair() {
  return (
    <form action={sairDaConta} onSubmit={() => limparRascunhos()}>
      <button className="ghost" style={{ width: "100%" }}>
        Sair da conta
      </button>
      <p className="hint" style={{ marginTop: 6 }}>
        Você continua conectado nos outros aparelhos.
      </p>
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
