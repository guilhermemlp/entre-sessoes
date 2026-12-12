import type { Metadata } from "next";
import { Suspense } from "react";
import { CartaoDeAcesso } from "@/components/form";
import { FormularioVerificar } from "./formulario";

export const metadata: Metadata = { title: "Verificação em duas etapas · Entre Sessões" };

// Segunda etapa do login, para quem ligou. O proxy e o banco não deixam passar sem ela.
export default function VerificarPage() {
  return (
    <CartaoDeAcesso titulo="Verificação em duas etapas">
      <Suspense>
        <FormularioVerificar />
      </Suspense>
    </CartaoDeAcesso>
  );
}
