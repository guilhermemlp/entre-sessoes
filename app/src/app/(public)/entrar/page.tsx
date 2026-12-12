import type { Metadata } from "next";
import { Suspense } from "react";
import { EsquecerCopia } from "@/components/abrir-sem-internet";
import { CartaoDeAcesso } from "@/components/form";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar · Entre Sessões" };

// Login de paciente e profissional (doc 13, seção 7). O login só termina em "Sair da conta" (D-020).
export default function EntrarPage() {
  return (
    <CartaoDeAcesso titulo="Entrar">
      <Suspense>
        <FormularioEntrar />
      </Suspense>
      <EsquecerCopia />
    </CartaoDeAcesso>
  );
}
