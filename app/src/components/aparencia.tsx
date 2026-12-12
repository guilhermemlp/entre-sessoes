"use client";

import { useSyncExternalStore } from "react";
import { aplicarTema, lerTema, type Tema } from "@/lib/tema";

const OPCOES: { v: Tema; rotulo: string }[] = [
  { v: "auto", rotulo: "Automática" },
  { v: "claro", rotulo: "Clara" },
  { v: "escuro", rotulo: "Escura" },
];
const MUDOU = "es:tema:mudou";
const assinar = (avisar: () => void) => {
  window.addEventListener(MUDOU, avisar);
  return () => window.removeEventListener(MUDOU, avisar);
};

export function Aparencia() {
  const atual = useSyncExternalStore(assinar, () => lerTema(localStorage), () => "auto" as Tema);
  const escolher = (t: Tema) => {
    aplicarTema(t, document.documentElement, localStorage);
    window.dispatchEvent(new Event(MUDOU));
  };
  return (
    <div className="card">
      <h3>Aparência</h3>
      <div className="filtro" role="group" aria-label="Aparência">
        {OPCOES.map((o) => (
          <button key={o.v} type="button" aria-pressed={atual === o.v} onClick={() => escolher(o.v)}>
            {o.rotulo}
          </button>
        ))}
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        Vale só neste aparelho. A automática acompanha o claro ou escuro do sistema.
      </p>
    </div>
  );
}
