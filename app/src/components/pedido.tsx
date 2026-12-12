"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { enviar } from "@/lib/envio";
import type { Horario } from "@/lib/agenda";
import { responderPedido } from "@/lib/dados/acoes-agenda";
import type { Pedido } from "@/lib/dados/agenda";
import { fmt } from "@/lib/datas";

const quando = (h: Horario) => `${fmt(h.data)} às ${h.hora}`;

function efeito(p: Pedido) {
  if (p.para) return p.repete ? "Só esta sessão muda. As seguintes continuam no dia e horário habituais." : "";
  return p.seguinte ? `Se aceitar, a próxima passa a ser ${quando(p.seguinte)}.` : "Se aceitar, fica sem sessão marcada.";
}

// Pedido do paciente, com o efeito de aceitar dito antes do clique. Usado na agenda, no início e na ficha.
export function CartaoPedido({ p }: { p: Pedido }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const responder = (aceitar: boolean) =>
    iniciar(async () => {
      const r = await enviar(() => responderPedido(p.id, aceitar));
      setErro(r.ok ? "" : r.erro);
      if (r.ok) avisar(aceitar ? `Pedido de ${p.nome} aceito. A agenda foi atualizada.` : `Pedido de ${p.nome} recusado. A data continua a mesma.`);
      router.refresh();
    });

  return (
    <div className="banner pedido">
      <div>
        <p>
          {p.para
            ? `${p.nome} pediu para remarcar: de ${quando(p.de)} para ${quando(p.para)}.`
            : `${p.nome} pediu para cancelar a sessão de ${quando(p.de)}.`}
        </p>
        <span className="hint">{p.vencido ? "A data proposta já passou. Recuse e combine outra." : efeito(p)}</span>
        {!p.vencido && p.conflito.length > 0 && (
          <span className="hint up">Você já tem {p.conflito.join(" e ")} nesse horário.</span>
        )}
        {erro && (
          <span className="err" role="status">
            {erro}
          </span>
        )}
      </div>
      <div className="acts">
        <button className="ghost" disabled={pendente} onClick={() => responder(false)}>
          Recusar
        </button>
        {!p.vencido && (
          <button className="primary sm" disabled={pendente} onClick={() => responder(true)}>
            Aceitar
          </button>
        )}
      </div>
    </div>
  );
}
