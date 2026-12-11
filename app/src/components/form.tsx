import type { ComponentProps, ReactNode } from "react";

// Peças de formulário com a identidade do protótipo: alvos de 48 px, foco visível, rótulo sempre à mostra.

export function Campo({ rotulo, dica, ...input }: { rotulo: string; dica?: string } & ComponentProps<"input">) {
  const id = input.id ?? input.name;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        {...input}
        className="min-h-12 rounded-xl border border-line bg-card px-4 text-base placeholder:text-mute"
      />
      {dica && <p className="text-sm text-mute">{dica}</p>}
    </div>
  );
}

export function Botao({ children, carregando, ...botao }: { carregando?: boolean } & ComponentProps<"button">) {
  return (
    <button
      {...botao}
      disabled={carregando || botao.disabled}
      className="min-h-12 rounded-xl bg-brand px-5 font-semibold text-brand-ink transition-opacity disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function BotaoSecundario({ children, ...botao }: ComponentProps<"button">) {
  return (
    <button
      {...botao}
      className="min-h-12 rounded-xl border border-line bg-card px-5 font-semibold text-ink"
    >
      {children}
    </button>
  );
}

export function Mensagens({ erro, aviso }: { erro?: string; aviso?: string }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {erro && <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent">{erro}</p>}
      {aviso && <p className="rounded-xl bg-soft px-4 py-3 text-sm font-medium">{aviso}</p>}
    </div>
  );
}

export function CartaoDeAcesso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-lg font-extrabold tracking-tight text-brand">Entre Sessões</p>
        <div className="rounded-3xl bg-card p-6 shadow-[0_1px_0_var(--line)]">
          <h1 className="mb-5 text-2xl font-extrabold tracking-tight">{titulo}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
