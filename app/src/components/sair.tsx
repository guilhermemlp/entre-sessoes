import { sairDaConta } from "@/lib/auth/acoes";

// Único jeito de encerrar o login (D-020). Vale só para este aparelho.
export function BotaoSair() {
  return (
    <form action={sairDaConta}>
      <button className="ghost" style={{ width: "100%", color: "var(--accent)" }}>
        Sair da conta
      </button>
      <p className="hint" style={{ marginTop: 6 }}>
        Você continua conectado nos outros aparelhos.
      </p>
    </form>
  );
}
