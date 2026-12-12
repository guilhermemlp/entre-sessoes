import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { carregarFicha } from "@/lib/dados/profissional";
import { Remover } from "./remover";
import { Sessoes } from "./sessoes";

// R7: próxima sessão e sessões feitas.
export default function SessoesPage({ params }: PageProps<"/painel/pacientes/[id]/sessoes">) {
  return (
    <Suspense fallback={<EsqueletoBloco />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await carregarFicha(id);
  return (
    <>
      <Sessoes
        linkId={f.linkId}
        nome={f.nome}
        hoje={f.hoje}
        proxima={f.proxima}
        confirmada={f.confirmada}
        hora={f.hora}
        freq={f.freq}
        habitual={f.habitual}
        minutos={f.minutos}
        avulsa={f.avulsa}
        agendadas={f.agendadas}
        passadas={f.passadas}
      />
      <Remover linkId={f.linkId} nome={f.nome} />
    </>
  );
}
