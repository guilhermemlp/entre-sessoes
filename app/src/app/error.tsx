"use client";

import { CartaoDeAcesso } from "@/components/form";

// Falha ao carregar uma tela: diz o que houve em português e deixa tentar de novo.
export default function Falha({ reset }: { error: Error; reset: () => void }) {
  return (
    <CartaoDeAcesso titulo="Esta tela não carregou">
      <p className="hint" style={{ margin: "8px 0 16px" }}>
        Pode ser a conexão. O que você já salvou continua guardado.
      </p>
      <button className="primary" onClick={reset}>
        Tentar de novo
      </button>
    </CartaoDeAcesso>
  );
}
