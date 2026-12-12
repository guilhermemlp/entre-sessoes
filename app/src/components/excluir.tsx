"use client";

import { useState, useTransition, type ReactNode } from "react";
import { excluirConta } from "@/lib/dados/acoes-privacidade";
import { abrirDoZero, enviar } from "@/lib/envio";
import { limparRascunhos } from "@/lib/rascunho";

// Excluir a própria conta, paciente ou profissional. Sem volta: em dois passos, com o efeito (children) dito antes.
export function Excluir({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  if (!aberto) {
    return (
      <button className="ghost cheio" onClick={() => setAberto(true)}>
        Excluir minha conta
      </button>
    );
  }
  return (
    <form
      className="confirma"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await enviar(() => excluirConta(texto));
          if (!r.ok) return setErro(r.erro);
          limparRascunhos();
          abrirDoZero("/");
        });
      }}
    >
      {children}
      <label className="campo">
        <span>Digite EXCLUIR para confirmar</span>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" autoCapitalize="characters" />
      </label>
      <div className="acts">
        <button
          type="button"
          className="ghost"
          disabled={pendente}
          onClick={() => {
            setAberto(false);
            setTexto("");
            setErro("");
          }}
        >
          Manter conta
        </button>
        <button className="mini warn" disabled={pendente || texto.trim().toUpperCase() !== "EXCLUIR"}>
          {pendente ? "Excluindo…" : "Excluir conta"}
        </button>
      </div>
      <p role="status" className="err">{erro}</p>
    </form>
  );
}
