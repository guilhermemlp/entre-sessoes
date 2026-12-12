import Link from "next/link";
import { CartaoDeAcesso } from "@/components/form";

// Endereço errado ou ficha que deixou de existir (por exemplo, o paciente encerrou o compartilhamento).
export default function NaoEncontrada() {
  return (
    <CartaoDeAcesso titulo="Página não encontrada">
      <p className="hint" style={{ margin: "8px 0 16px" }}>
        O endereço pode estar errado, ou o conteúdo não está mais disponível para você.
      </p>
      <Link href="/" className="primary">
        Ir para o início
      </Link>
    </CartaoDeAcesso>
  );
}
