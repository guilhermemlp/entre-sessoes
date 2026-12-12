"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { encerrarCompartilhamento } from "@/lib/dados/acoes-privacidade";
import { enviar } from "@/lib/envio";

// Ação sem volta: em dois passos, dizendo o que acontece antes de confirmar.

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
              const r = await enviar(() => encerrarCompartilhamento(vinculo));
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
