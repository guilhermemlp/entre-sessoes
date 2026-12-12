"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Busca os dados de novo quando a pessoa volta para esta aba, para um pedido recente não ficar escondido.
// Não usar na ficha: cada carregamento do resumo conta como uma leitura.
export function AtualizarAoVoltar() {
  const router = useRouter();
  useEffect(() => {
    const voltar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", voltar);
    return () => document.removeEventListener("visibilitychange", voltar);
  }, [router]);
  return null;
}
