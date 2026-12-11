import type { Metadata } from "next";
import { CartaoDeAcesso } from "@/components/form";
import { FormularioProfissional } from "./formulario";

export const metadata: Metadata = { title: "Cadastro de profissional · Entre Sessões" };

// R1: nome, conselho e número, e-mail. Verificação do registro fica pendente (doc 13, seção 6).
export default function CadastroProfissionalPage() {
  return (
    <CartaoDeAcesso titulo="Cadastro de profissional">
      <FormularioProfissional />
    </CartaoDeAcesso>
  );
}
