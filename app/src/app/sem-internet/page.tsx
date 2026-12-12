import type { Metadata } from "next";
import { CopiaGuardada } from "./copia-guardada";

export const metadata: Metadata = { title: "Sem internet · Entre Sessões" };

// Tela que o service worker (public/sw.js) abre quando não há conexão. É igual para todo mundo:
// os dados vêm da cópia no próprio aparelho, nunca do servidor.
export default function SemInternetPage() {
  return (
    <main className="pac" aria-label="Sem internet">
      <CopiaGuardada />
    </main>
  );
}
