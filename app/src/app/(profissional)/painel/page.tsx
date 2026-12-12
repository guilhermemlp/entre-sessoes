import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { CartaoPedido } from "@/components/pedido";
import { carregarPedidos } from "@/lib/dados/agenda";
import { carregarConvites, carregarEncerrados, carregarLista } from "@/lib/dados/profissional";
import { fmt } from "@/lib/datas";

// R2: no computador, a lista fica na lateral e aqui vai a orientação; no celular, a lista ocupa a tela.
export default function PainelPage() {
  return (
    <Suspense fallback={<EsqueletoBloco />}>
      <Inicio />
    </Suspense>
  );
}

async function Inicio() {
  const [{ pacientes, nome }, convites, encerrados, pedidos] = await Promise.all([
    carregarLista(),
    carregarConvites(),
    carregarEncerrados(),
    carregarPedidos(),
  ]);
  return (
    <div className="vazio-painel">
      <h3 style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{nome ? `Olá, ${nome}` : "Painel"}</h3>
      {pacientes.length ? (
        <p className="hint">Escolha um paciente na lista para ver o resumo antes da sessão.</p>
      ) : (
        <div className="blk">
          <h4>Nenhum paciente ainda</h4>
          <p className="hint" style={{ marginBottom: 12 }}>
            Convide um paciente. Ele recebe um link, cria a conta e aceita o compartilhamento. Depois disso, os registros
            diários dele aparecem aqui.
          </p>
          <Link href="/painel/convidar" className="primary sm">
            Convidar paciente
          </Link>
        </div>
      )}
      {pedidos.map((p) => (
        <CartaoPedido key={p.id} p={p} />
      ))}
      {convites.length > 0 && (
        <div className="blk">
          <h4>
            Convites pendentes<small>{convites.length}</small>
          </h4>
          <p className="hint">
            {convites.map((c) => c.patient_name).join(", ")}.{" "}
            <Link href="/painel/convidar" className="alink">
              Ver convites
            </Link>
          </p>
        </div>
      )}
      {encerrados.length > 0 && (
        <div className="blk">
          <h4>Compartilhamentos encerrados</h4>
          <p className="hint">O paciente encerrou o compartilhamento, e os registros dele não aparecem mais aqui.</p>
          <ul className="encerrados">
            {encerrados.map((v) => (
              <li key={v.id}>
                {v.nome}: {fmt(v.em)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
