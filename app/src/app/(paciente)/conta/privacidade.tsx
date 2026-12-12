"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { encerrarCompartilhamento, excluirConta } from "@/lib/dados/acoes-privacidade";

// Ações sem volta: sempre em dois passos, dizendo o que acontece antes de confirmar.

export function Encerrar({ vinculo, profissional }: { vinculo: string; profissional: string }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  if (!aberto) {
    return (
      <button className="ghost cheio" onClick={() => setAberto(true)}>
        Encerrar compartilhamento
      </button>
    );
  }
  return (
    <div className="confirma">
      <p>
        <b>{profissional} deixa de ver seus registros agora.</b> Você continua com tudo o que registrou. O que{" "}
        {profissional} já leu ou copiou não volta. A conversa também termina: ninguém envia mais mensagens, e só você continua
        podendo ler. Para compartilhar de novo, será preciso um novo convite.
      </p>
      <div className="acts">
        <button className="ghost" disabled={pendente} onClick={() => setAberto(false)}>
          Manter
        </button>
        <button
          className="mini warn"
          disabled={pendente}
          onClick={() =>
            iniciar(async () => {
              const r = await encerrarCompartilhamento(vinculo);
              if (!r.ok) return setErro(r.erro);
              router.refresh();
            })
          }
        >
          {pendente ? "Encerrando…" : "Encerrar"}
        </button>
      </div>
      <p role="status" className="err">{erro}</p>
    </div>
  );
}

export function Excluir() {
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
          const r = await excluirConta(texto);
          if (!r.ok) setErro(r.erro);
        });
      }}
    >
      <p>
        <b>Isso apaga sua conta, registros, anotações e mensagens, e não tem volta.</b> As conversas somem também para o
        profissional. Se quiser guardar uma cópia, baixe seus dados
        antes.
      </p>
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
