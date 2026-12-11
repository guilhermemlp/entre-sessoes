import type { Metadata } from "next";
import { CartaoDeAcesso } from "@/components/form";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar · Entre Sessões" };

// Login de paciente e profissional (doc 13, seção 7). O login só termina em "Sair da conta" (D-020).
export default function EntrarPage() {
  return (
    <CartaoDeAcesso titulo="Entrar">
      <FormularioEntrar />
    </CartaoDeAcesso>
  );
}
