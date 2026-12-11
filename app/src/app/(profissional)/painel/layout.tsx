import type { Metadata } from "next";
import { Suspense } from "react";
import { Painel } from "@/components/painel";
import { carregarLista } from "@/lib/dados/profissional";

export const metadata: Metadata = { title: "Entre Sessões — profissional" };

// Painel do profissional: tela separada do app do paciente (prototipo/index.html, #profissional).
export default function PainelLayout({ children }: LayoutProps<"/painel">) {
  return (
    <Suspense fallback={<div className="pro" />}>
      <Moldura>{children}</Moldura>
    </Suspense>
  );
}

async function Moldura({ children }: { children: React.ReactNode }) {
  const { pacientes, hoje } = await carregarLista();
  return (
    <Painel pacientes={pacientes} hoje={hoje}>
      {children}
    </Painel>
  );
}
