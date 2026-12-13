"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { desconectarOutros } from "@/lib/auth/acoes-conta";
import { tokenDoConvite } from "@/lib/convite";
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

// Quem recebeu o convite por mensagem pode colar o link aqui, sem sair do app.
export function TenhoConvite() {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  return (
    <form
      className="colar"
      onSubmit={(e) => {
        e.preventDefault();
        const token = tokenDoConvite(texto);
        if (!token) return setErro("Não achei o convite nesse texto. Cole o link inteiro.");
        router.push(`/convite/${token}`);
      }}
    >
      <label className="sr" htmlFor="convite">
        Link do convite
      </label>
      <input
        id="convite"
        type="text"
        autoComplete="off"
        placeholder="Cole o link do convite"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro("");
        }}
      />
      <button className="primary sm">Abrir convite</button>
      <p role="status" className="err">{erro}</p>
    </form>
  );
}

// Para celular perdido ou computador de outra pessoa. Este aparelho continua conectado.
export function Aparelhos() {
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const desconectar = () =>
    iniciar(async () => {
      const r = await enviar(desconectarOutros);
      setAviso(r.ok ? { erro: false, texto: "Pronto. Os outros aparelhos vão precisar entrar de novo." } : { erro: true, texto: r.erro });
      setAberto(false);
    });
  return (
    <>
      {aberto ? (
        <div className="confirma">
          <p>Os outros aparelhos saem da sua conta. O que ainda não foi enviado neles pode se perder.</p>
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={() => setAberto(false)}>
              Voltar
            </button>
            <button type="button" className="primary sm" disabled={pendente} onClick={desconectar}>
              {pendente ? "Desconectando…" : "Desconectar"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="ghost cheio"
          onClick={() => {
            setAberto(true);
            setAviso(null);
          }}
        >
          Desconectar os outros aparelhos
        </button>
      )}
      <p role="status" className={aviso?.erro ? "err" : "status done"}>
        {aviso?.texto}
      </p>
    </>
  );
}
