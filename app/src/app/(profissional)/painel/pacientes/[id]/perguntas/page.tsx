import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { carregarFicha } from "@/lib/dados/profissional";
import { Perguntas } from "./perguntas";

// R6/R8: perguntas extras deste paciente; a lista é do profissional.
export default function PerguntasPage({ params }: PageProps<"/painel/pacientes/[id]/perguntas">) {
  return (
    <Suspense fallback={<EsqueletoBloco />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await carregarFicha(id);
  return <Perguntas linkId={f.linkId} nome={f.nome} biblioteca={f.biblioteca} marcadas={f.marcadas} />;
}
