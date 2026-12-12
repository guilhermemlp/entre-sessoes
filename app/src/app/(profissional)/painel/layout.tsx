import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { Painel } from "@/components/painel";
import { carregarPedidos } from "@/lib/dados/agenda";
import { contarNaoLidas } from "@/lib/dados/mensagens";
import { opcional } from "@/lib/dados/opcional";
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
  const [{ pacientes }, pedidos, naoLidas] = await Promise.all([carregarLista(), opcional(carregarPedidos()), opcional(contarNaoLidas())]);
  return (
    <Painel pacientes={pacientes.map(({ id, nome }) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))} pedidos={pedidos?.length ?? 0} naoLidas={naoLidas ?? {}}>
      {children}
    </Painel>
  );
}
