"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

// Parte da tela que não carregou: diz o que houve e deixa tentar de novo, sem perder o resto.
export function NaoCarregou({ oQue }: { oQue: string }) {
  const router = useRouter();
  const [tentando, iniciar] = useTransition();
  return (
    <div className="parcial" role="alert">
      <p>Não foi possível carregar {oQue}. Isso não quer dizer que não haja nada.</p>
      <button type="button" className="ghost" disabled={tentando} onClick={() => iniciar(() => router.refresh())}>
        {tentando ? "Carregando…" : "Tentar de novo"}
      </button>
    </div>
  );
}
