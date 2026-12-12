"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { apagarAnotacao, guardarAnotacao } from "@/lib/dados/acoes-paciente";
import type { Nota } from "@/lib/dados/paciente";
import { fmt } from "@/lib/datas";

// Sem internet a chamada nem responde: avisa e mantém o que a pessoa escreveu.
const semResposta = () => ({ ok: false as const, erro: "Não salvou. Confira a conexão e tente de novo." });

// Aba "Para a sessão" de prototipo/index.html (section data-tab="notas").
export function Notas({ notas }: { notas: Nota[] }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [priv, setPriv] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const campo = useRef<HTMLTextAreaElement>(null);

  const guardar = () => {
    if (!texto.trim()) {
      campo.current?.focus();
      return;
    }
    iniciar(async () => {
      const r = await guardarAnotacao(texto, priv).catch(semResposta);
      if (!r.ok) return setErro(r.erro);
      setErro("");
      setTexto("");
      setPriv(false);
      router.refresh();
    });
  };

  const apagar = (id: string) =>
    iniciar(async () => {
      const r = await apagarAnotacao(id).catch(semResposta);
      if (!r.ok) return setErro(r.erro);
      setErro("");
      router.refresh();
    });

  return (
    <div className="colunas">
      <div className="card">
        <h3>
          <label htmlFor="nota">O que você quer levar?</label>
        </h3>
        <p className="hint" style={{ marginBottom: 10 }}>
          Anote antes de esquecer. O profissional vê antes da consulta.
        </p>
        <textarea
          id="nota"
          ref={campo}
          maxLength={1000}
          placeholder="Ex.: quero falar sobre o trabalho"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <label className="ck">
          <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /> Só para mim, não compartilhar
        </label>
        <button className="primary" style={{ marginTop: 6 }} onClick={guardar} disabled={salvando}>
          {salvando ? "Guardando…" : "Guardar anotação"}
        </button>
        {erro && (
          <p className="err" role="status" style={{ marginTop: 8 }}>
            {erro}
          </p>
        )}
      </div>
      <div className="card">
        <h3>Suas anotações</h3>
        <ul className="notes">
          {notas.length ? (
            notas.map((x) => (
              <li key={x.id}>
                <div>
                  {x.priv ? <span className="tag priv">Só para mim</span> : <span className="tag">Para a sessão</span>}
                  <div>{x.text}</div>
                  <small>{fmt(x.date)}</small>
                </div>
                <button className="x" aria-label="Apagar anotação" onClick={() => apagar(x.id)} disabled={salvando}>
                  ×
                </button>
              </li>
            ))
          ) : (
            <li className="empty">Nenhuma anotação ainda.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
