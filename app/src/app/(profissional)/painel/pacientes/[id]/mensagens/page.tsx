import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Conversa } from "@/components/conversa";
import { EsqueletoBloco } from "@/components/esqueleto";
import { carregarConversa } from "@/lib/dados/mensagens";
import { carregarFicha } from "@/lib/dados/profissional";

// Conversa com o paciente. Sem compartilhamento ativo, a ficha inteira deixa de existir, e a conversa junto.
export default function MensagensPage({ params }: PageProps<"/painel/pacientes/[id]/mensagens">) {
  return (
    <Suspense fallback={<EsqueletoBloco altura={380} />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [f, aberta] = await Promise.all([carregarFicha(id), carregarConversa(id)]);
  if (!aberta) notFound();
  return <Conversa key={id} inicial={aberta} com={f.nome} lado="profissional" />;
}
