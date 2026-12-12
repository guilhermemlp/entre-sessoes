"use client";

import { useEffect } from "react";
import { apagarCopia } from "@/lib/copia";

// Liga o service worker (public/sw.js). Só na versão publicada: em desenvolvimento o cache atrapalha.
export function AbrirSemInternet() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

// Nas telas de quem não está logado: apaga a cópia da conta que saiu, foi excluída ou perdeu o acesso.
export function EsquecerCopia() {
  useEffect(() => apagarCopia(), []);
  return null;
}
