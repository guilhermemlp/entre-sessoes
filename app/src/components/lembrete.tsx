"use client";

import { useState } from "react";
import { guardarLembrete } from "@/lib/dados/acoes-boas-vindas";
import type { DadosLembrete } from "@/lib/dados/lembrete";
import { horaValida, linkGoogle, primeiroDia } from "@/lib/lembrete";

// Escolher o horário e levar para a agenda. O mesmo nas boas-vindas e no Perfil.
export function Lembrete({ dados, aoAbrir }: { dados: DadosLembrete; aoAbrir?: () => void }) {
  const [hora, setHora] = useState(dados.hora);
  const [aberto, setAberto] = useState(false);
  const ok = horaValida(hora);
  const abrir = () => {
    setAberto(true);
    aoAbrir?.();
    void guardarLembrete(hora);
  };
  return (
    <>
      <label className="campo" htmlFor="horaLembrete">
        <span>Horário</span>
        <input
          type="time"
          id="horaLembrete"
          value={hora}
          onChange={(e) => {
            setHora(e.target.value);
            setAberto(false);
          }}
        />
      </label>
      {ok ? (
        <div className="baixar">
          <a className="ghost" href={linkGoogle(primeiroDia(dados.hoje, dados.agora, hora), hora)} target="_blank" rel="noreferrer" onClick={abrir}>
            Google Agenda
          </a>
          <a className="ghost" href={`/conta/lembrete?hora=${hora}`} onClick={abrir}>
            iPhone ou outra agenda
          </a>
        </div>
      ) : (
        <p className="hint">Escolha um horário.</p>
      )}
      <p role="status" className="hint" style={{ marginTop: 10 }}>
        {aberto
          ? "Agora confirme o evento na sua agenda."
          : "O evento se chama “Seu registro de hoje”, sem citar terapia nem o nome do app."}
      </p>
    </>
  );
}
