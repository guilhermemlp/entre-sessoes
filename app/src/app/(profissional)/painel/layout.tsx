import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { Painel } from "@/components/painel";
import { carregarLista } from "@/lib/dados/profissional";

export const metadata: Metadata = { title: "Entre Sessões — profissional" };

// Painel do profissional: tela separada do app do paciente (prototipo/index.html, #profissional).
export default function PainelLayout({ children }: LayoutProps<"/painel">) {
  return (
    <Suspense fallback={<div className="pro"><div className="side" /><div className="main"><EsqueletoFicha /></div></div>}>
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
