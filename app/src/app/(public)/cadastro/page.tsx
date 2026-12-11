import type { Metadata } from "next";
import { CartaoDeAcesso } from "@/components/form";
import { FormularioCadastro } from "./formulario";

export const metadata: Metadata = { title: "Criar conta · Entre Sessões" };

// P2 sem convite. A conta nasce como paciente; virar profissional é outro caminho (R1).
export default function CadastroPage() {
  return (
    <CartaoDeAcesso titulo="Criar conta">
      <FormularioCadastro />
    </CartaoDeAcesso>
  );
}
