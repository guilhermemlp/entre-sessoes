"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { mudarPermissao } from "@/lib/dados/acoes-privacidade";
import type { Ve } from "@/lib/permissoes";

// O que este profissional vê. Antes de mudar, a tela diz quem e o que muda; depois, confirma.

const ITENS: { chave: keyof Ve; rotulo: string; isso: string }[] = [
  { chave: "registros", rotulo: "Registros diários e perguntas extras", isso: "seus registros diários e as perguntas extras" },
  { chave: "frase", rotulo: "O que você escreve sobre o dia", isso: "o que você escreve sobre o dia" },
  { chave: "assuntos", rotulo: "Assuntos para a sessão", isso: "os assuntos para a sessão" },
];

export function Permissoes({ vinculo, profissional, ve }: { vinculo: string; profissional: string; ve: Ve }) {
  const router = useRouter();
  const [pedido, setPedido] = useState<{ chave: keyof Ve; ligar: boolean } | null>(null);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  const efeito = (isso: string, ligar: boolean) =>
    ligar
      ? `${profissional} volta a ver ${isso}, inclusive o que você anotou enquanto estava desligado.`
      : `${profissional} deixa de ver ${isso}. O que já leu ou copiou não volta, e nada é apagado.`;

  const escolher = (chave: keyof Ve, ligar: boolean) => {
    setPedido({ chave, ligar });
    setAviso(null);
  };

  const confirmar = () => {
    if (!pedido) return;
    const { chave, ligar } = pedido;
    const { isso } = ITENS.find((i) => i.chave === chave)!;
    iniciar(async () => {
      const r = await mudarPermissao(vinculo, chave, ligar).catch(() => ({ ok: false as const, erro: "Não mudou. Confira a conexão e tente de novo." }));
      if (!r.ok) return setAviso({ erro: true, texto: r.erro });
      setAviso({ erro: false, texto: ligar ? `Pronto. ${profissional} voltou a ver ${isso}.` : `Pronto. ${profissional} não vê mais ${isso}.` });
      setPedido(null);
      router.refresh();
    });
  };

  return (
    <fieldset className="vinculo permite">
      <legend>
        <span className="tag">Compartilhado com {profissional}</span>
      </legend>
      {ITENS.map((item) => (
        <label className="ck" key={item.chave}>
          <input
            type="checkbox"
            checked={pedido?.chave === item.chave ? pedido.ligar : ve[item.chave]}
            disabled={pendente}
            onChange={(e) => (e.target.checked === ve[item.chave] ? setPedido(null) : escolher(item.chave, e.target.checked))}
          />
          {item.rotulo}
        </label>
      ))}
      {pedido && pedido.ligar !== ve[pedido.chave] && (
        <div className="confirma">
          <p>{efeito(ITENS.find((i) => i.chave === pedido.chave)!.isso, pedido.ligar)}</p>
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={() => setPedido(null)}>
              Cancelar
            </button>
            <button type="button" className="primary sm" disabled={pendente} onClick={confirmar}>
              {pendente ? "Mudando…" : pedido.ligar ? "Voltar a compartilhar" : "Deixar de compartilhar"}
            </button>
          </div>
        </div>
      )}
      <p className="hint">A conversa entre vocês é sempre visível para os dois.</p>
      <p role="status" className={aviso?.erro ? "err" : "status done"}>
        {aviso?.texto}
      </p>
    </fieldset>
  );
}
