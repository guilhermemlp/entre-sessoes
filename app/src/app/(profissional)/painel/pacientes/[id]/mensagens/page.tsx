import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Conversa } from "@/components/conversa";
import { EsqueletoBloco } from "@/components/esqueleto";
import { usuarioAtual } from "@/lib/auth/usuario";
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
  const [f, aberta, eu] = await Promise.all([carregarFicha(id), carregarConversa(id), usuarioAtual()]);
  if (!aberta) notFound();
  return <Conversa key={id} dono={eu.id} inicial={aberta} com={f.nome} lado="profissional" />;
}
