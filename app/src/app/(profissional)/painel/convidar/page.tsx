import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { carregarBiblioteca, carregarConvites, carregarLista } from "@/lib/dados/profissional";
import { Convidar } from "./convidar";

// R3: convidar paciente (doc 13, seção 6).
export default function ConvidarPage() {
  return (
    <>
      <Link href="/painel/pacientes" className="back">
        ← Pacientes
      </Link>
      <Suspense fallback={<EsqueletoBloco />}>
        <Conteudo />
      </Suspense>
    </>
  );
}

async function Conteudo() {
  const [biblioteca, convites, { hoje }] = await Promise.all([carregarBiblioteca(), carregarConvites(), carregarLista()]);
  return <Convidar biblioteca={biblioteca.filter((p) => !p.arquivada)} convites={convites} hoje={hoje} />;
}
