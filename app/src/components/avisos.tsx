"use client";

import { useEffect, useState } from "react";

// Confirmação do que deu certo quando o bloco que fez a ação sai da tela (um pedido respondido, um convite cancelado).

const EVENTO = "entre-sessoes:aviso";
const DURACAO = 8000;

export const avisar = (texto: string) => window.dispatchEvent(new CustomEvent(EVENTO, { detail: texto }));

export function Avisos() {
  const [texto, setTexto] = useState("");

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    const mostrar = (e: Event) => {
      clearTimeout(relogio);
      setTexto((e as CustomEvent<string>).detail);
      relogio = setTimeout(() => setTexto(""), DURACAO);
    };
    window.addEventListener(EVENTO, mostrar);
    return () => {
      clearTimeout(relogio);
      window.removeEventListener(EVENTO, mostrar);
    };
  }, []);

  // A região fica sempre no documento, para o leitor de tela anunciar o texto que entrar.
  return (
    <div className="avisos" role="status">
      {texto && <p>{texto}</p>}
    </div>
  );
}
