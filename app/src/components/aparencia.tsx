"use client";

import { useSyncExternalStore } from "react";
import { Icone } from "@/components/icones";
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

const useTema = () => useSyncExternalStore(assinar, () => lerTema(localStorage), () => "auto" as Tema);
const escolher = (t: Tema) => {
  aplicarTema(t, document.documentElement, localStorage);
  window.dispatchEvent(new Event(MUDOU));
};

// Atalho do menu lateral. Voltar para a automática é no Perfil.
export function AlternarTema() {
  const atual = useTema();
  return (
    <div className="tema so-web" role="group" aria-label="Aparência">
      <button type="button" aria-label="Aparência clara" aria-pressed={atual === "claro"} onClick={() => escolher("claro")}>
        <Icone nome="sol" />
      </button>
      <button type="button" aria-label="Aparência escura" aria-pressed={atual === "escuro"} onClick={() => escolher("escuro")}>
        <Icone nome="lua" />
      </button>
    </div>
  );
}

export function Aparencia() {
  const atual = useTema();
  return (
    <div className="card">
      <div className="cab">
        <Icone nome="sol" />
        <h3>Aparência</h3>
      </div>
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
