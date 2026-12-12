import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { fmt } from "@/lib/datas";
import { CartaoPedido } from "@/components/pedido";
import { NaoCarregou } from "@/components/tentar";
import { opcional } from "@/lib/dados/opcional";
import { carregarPedidos } from "@/lib/dados/agenda";
import { contarNaoLidas } from "@/lib/dados/mensagens";
import { carregarFicha } from "@/lib/dados/profissional";
import { resumir, resumoEmTexto } from "@/lib/resumo";
import { juntarNomes } from "@/lib/assuntos";
import { desligados } from "@/lib/permissoes";
import { Cabeca } from "./cabeca";

// Ficha do paciente: cabeçalho, aviso da sessão e abas (protótipo: head, banner, ptabs).
export default function FichaLayout({ params, children }: LayoutProps<"/painel/pacientes/[id]">) {
  return (
    <Suspense fallback={<EsqueletoBloco altura={90} />}>
      <Topo params={params} />
      {children}
    </Suspense>
  );
}

async function Topo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [f, pedidos, naoLidas] = await Promise.all([carregarFicha(id), opcional(carregarPedidos()), opcional(contarNaoLidas())]);
  const quando = f.proxima ? `${fmt(f.proxima)} às ${f.hora}` : "sem data marcada";
  // Sem as anotações o texto sairia como "nada marcado": então não se oferece copiar.
  const texto = f.semNotas ? "" : resumoEmTexto(f.nome, quando, f.ultima, resumir(f.registros, f.assuntos, f.ultima, f.hoje, f.extrasMostradas, f.assuntosDesde), f.ve, f.feitas.length > 0);
  return (
    <Cabeca
      linkId={f.linkId}
      nome={f.nome}
      hoje={f.hoje}
      proxima={f.proxima}
      hora={f.hora}
      texto={texto}
      naoLidas={naoLidas?.[f.linkId] ?? 0}
      ultimoRegistro={f.ve.registros ? (f.registros.at(-1)?.date ?? "") : null}
    >
      {desligados(f.ve).length > 0 && (
        <p className="aviso">
          {f.nome} não está compartilhando com você: {juntarNomes(desligados(f.ve))}. Isso não quer dizer que não houve registro.
        </p>
      )}
      {!pedidos && <NaoCarregou oQue="os pedidos de alteração" />}
      {(pedidos ?? [])
        .filter((p) => p.linkId === f.linkId)
        .map((p) => (
          <CartaoPedido key={p.id} p={p} />
        ))}
    </Cabeca>
  );
}
