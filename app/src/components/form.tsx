import { Folhas } from "@/components/icones";
import type { ComponentProps, ReactNode } from "react";

// Peças de formulário com as classes do protótipo (.card, .primary, .ghost, campos de 48 px).

export function Campo({ rotulo, dica, ...input }: { rotulo: string; dica?: string } & ComponentProps<"input">) {
  const id = input.id ?? input.name;
  return (
    <label className="campo" htmlFor={id}>
      <span>{rotulo}</span>
      <input id={id} type="text" {...input} />
      {dica && <span className="hint">{dica}</span>}
    </label>
  );
}

export function Botao({ children, carregando, ...botao }: { carregando?: boolean } & ComponentProps<"button">) {
  return (
    <button className="primary" style={{ marginTop: 16 }} {...botao} disabled={carregando || botao.disabled}>
      {children}
    </button>
  );
}

export function BotaoSecundario({ children, ...botao }: ComponentProps<"button">) {
  return (
    <button className="ghost" style={{ marginTop: 10, width: "100%" }} {...botao}>
      {children}
    </button>
  );
}

export function Mensagens({ erro, aviso }: { erro?: string; aviso?: string }) {
  return (
    <p role="status" style={{ marginTop: erro || aviso ? 12 : 0 }}>
      {erro && <span className="err">{erro}</span>}
      {aviso && <span className="ok-msg">{aviso}</span>}
    </p>
  );
}

export function Marca() {
  return (
    <div className="brand">
      <Folhas className="marca" />Entre Sessões
    </div>
  );
}

export function CartaoDeAcesso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="acesso">
      <div className="box">
        <Marca />
        <div className="card">
          <h2 style={{ marginBottom: 4 }}>{titulo}</h2>
          {children}
        </div>
      </div>
    </main>
  );
}
