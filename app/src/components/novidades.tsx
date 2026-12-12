"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Aviso } from "@/lib/avisos";
import { marcarAvisosVistos } from "@/lib/dados/acoes-agenda";
import { enviar } from "@/lib/envio";

// O que mudou na agenda por ação do profissional. Fica até a pessoa dizer que viu.
export function Novidades({ avisos }: { avisos: Aviso[] }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  if (!avisos.length) return null;
  return (
    <section className="banner novidades" aria-label="O que mudou">
      <div>
        {avisos.map((a) => (
          <p key={a.id}>{a.texto}</p>
        ))}
        {erro && (
          <span className="err" role="status">
            {erro}
          </span>
        )}
      </div>
      <button
        className="ghost"
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            const r = await enviar(() => marcarAvisosVistos(avisos.map((a) => a.id)));
            setErro(r.ok ? "" : r.erro);
            if (r.ok) router.refresh();
          })
        }
      >
        Entendi
      </button>
    </section>
  );
}
