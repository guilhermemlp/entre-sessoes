"use client";

import { useState, useTransition } from "react";
import { removerPaciente } from "@/lib/dados/acoes-profissional";

// Sem volta para o profissional: em dois passos, dizendo o que acontece antes de confirmar.
export function Remover({ linkId, nome }: { linkId: string; nome: string }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  return (
    <div className="blk">
      <h4>Remover paciente</h4>
      {!aberto ? (
        <>
          <p className="hint" style={{ marginBottom: 12 }}>
            Encerra o acompanhamento no app. A conta de {nome} não é apagada.
          </p>
          <button className="ghost" onClick={() => setAberto(true)}>
            Remover {nome}
          </button>
        </>
      ) : (
        <div className="confirma">
          <p>
            <b>Você perde agora o acesso aos registros, às sessões e à conversa com {nome}.</b> A conta e os dados continuam com{" "}
            {nome}, que vê que você encerrou. Se precisar guardar algo do atendimento, copie antes. Para acompanhar de novo, será
            preciso um novo convite.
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
                  const r = await removerPaciente(linkId);
                  if (!r.ok) setErro(r.erro);
                })
              }
            >
              {pendente ? "Removendo…" : "Remover"}
            </button>
          </div>
          <p role="status" className="err">
            {erro}
          </p>
        </div>
      )}
    </div>
  );
}
