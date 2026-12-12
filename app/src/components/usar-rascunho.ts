"use client";

import { useEffect, useState } from "react";
import { rascunhos } from "@/lib/rascunho";

// Campo de texto que volta como estava se a pessoa sair da tela antes de o envio ser confirmado.
export function useRascunho(dono: string, nome: string) {
  const [texto, setTexto] = useState("");
  // Só depois de montar: o servidor não conhece o rascunho.
  useEffect(() => {
    queueMicrotask(() => {
      const salvo = rascunhos(dono).ler(nome);
      if (salvo) setTexto((t) => t || salvo);
    });
  }, [dono, nome]);

  return {
    texto,
    mudar: (t: string) => {
      setTexto(t);
      rascunhos(dono).guardar(nome, t);
    },
    // Chamado com o que de fato chegou ao banco.
    enviado: (t: string) => {
      rascunhos(dono).confirmar(nome, t);
      setTexto("");
    },
  };
}
