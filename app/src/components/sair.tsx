import { sairDaConta } from "@/lib/auth/acoes";

// Único jeito de encerrar o login (D-020). Vale só para este aparelho.
export function BotaoSair() {
  return (
    <form action={sairDaConta}>
      <button className="min-h-12 w-full rounded-xl border border-line bg-card px-5 font-semibold text-accent">
        Sair da conta
      </button>
      <p className="mt-2 text-sm text-mute">Você continua conectado nos outros aparelhos.</p>
    </form>
  );
}
