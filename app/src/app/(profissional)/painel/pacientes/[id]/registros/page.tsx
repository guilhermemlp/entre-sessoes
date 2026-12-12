import { Suspense } from "react";
import { EsqueletoFicha } from "@/components/esqueleto";
import { carregarFicha, registrarLeitura } from "@/lib/dados/profissional";
import { fmt } from "@/lib/datas";
import { Explorar } from "./explorar";

export default function RegistrosPage({ params }: PageProps<"/painel/pacientes/[id]/registros">) {
  return (
    <Suspense fallback={<EsqueletoFicha />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await carregarFicha(id);
  await registrarLeitura(f.linkId);

  if (!f.ve.registros) {
    return (
      <>
        <div className="blk">
          <h3>Registros diários não compartilhados</h3>
          <p className="hint">Isso não quer dizer que não houve registro.</p>
        </div>
        {f.frasesSoltas.length > 0 && (
          <div className="blk">
            <h3>O que marcou os dias</h3>
            <ul className="events">
              {f.frasesSoltas.map((e) => (
                <li key={e.date}>
                  <span>{fmt(e.date)}</span>
                  {e.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }
  return <Explorar registros={f.registros} extras={f.extrasMostradas} hoje={f.hoje} ultima={f.ultima} houveSessao={f.feitas.length > 0} />;
}
