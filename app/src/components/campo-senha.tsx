"use client";

import { useState, type ComponentProps } from "react";

// Campo de senha com o botão de mostrar: quem confere o que digitou erra menos e usa senha melhor.
export function CampoSenha({ rotulo = "Senha", dica, ...input }: { rotulo?: string; dica?: string } & ComponentProps<"input">) {
  const [visivel, setVisivel] = useState(false);
  const id = input.id ?? input.name;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="com-botao">
        <input id={id} {...input} type={visivel ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button type="button" aria-label={visivel ? "Esconder senha" : "Mostrar senha"} aria-controls={id} onClick={() => setVisivel(!visivel)}>
          {visivel ? "Esconder" : "Mostrar"}
        </button>
      </div>
      {dica && <span className="hint">{dica}</span>}
    </div>
  );
}
