import Link from "next/link";
import type { ItemDaAgenda } from "@/lib/agenda";
import { fmt, type DataISO } from "@/lib/datas";
import { situacaoDaSessao } from "@/lib/pacientes";

const ROTULO = { marcada: "", prevista: "prevista", feita: "feita" };

type Dias = { data: DataISO; itens: (ItemDaAgenda & { confirmada: boolean })[] }[];

// A semana completa, de segunda a domingo: usada na Agenda.
export function GradeSemana({ dias, hoje }: { dias: Dias; hoje: DataISO }) {
  return (
    <ol className="semana">
      {dias.map((d) => (
        <li key={d.data} className={[d.data === hoje && "hoje", d.itens.length === 0 && "livre"].filter(Boolean).join(" ") || undefined}>
          <h4>
            {fmt(d.data)}
            {d.data === hoje && <small>hoje</small>}
          </h4>
          {d.itens.length === 0 && <p className="empty">Livre</p>}
          {d.itens.map((i) => (
            <Link key={`${i.linkId}-${i.tipo}`} href={`/painel/pacientes/${i.linkId}`} className={`compromisso ${i.tipo}`}>
              {i.hora && <b>{i.hora}</b>}
              <span>{i.nome}</span>
              {ROTULO[i.tipo] && <small>{ROTULO[i.tipo]}</small>}
              {i.confirmada && <small>confirmada</small>}
            </Link>
          ))}
        </li>
      ))}
    </ol>
  );
}

// Dia e lista: um dia por bloco, legível no celular. A lista pula os dias sem sessão.
export function ListaDeDias({ dias, hoje, pular }: { dias: Dias; hoje: DataISO; pular: boolean }) {
  const mostrar = pular ? dias.filter((d) => d.itens.length) : dias;
  if (!mostrar.length) return <p className="empty">Nenhuma sessão neste período.</p>;
  return (
    <>
      {mostrar.map((d) => (
        <section className="blk" key={d.data}>
          <h3>
            {fmt(d.data)}
            {d.data === hoje && " · hoje"}
          </h3>
          {d.itens.length ? (
            <ul className="dia-lista">
              {d.itens.map((i) => (
                <li key={`${i.linkId}-${i.tipo}`}>
                  <b className="hora">{i.hora ?? "—"}</b>
                  <div>
                    <b>{i.nome}</b>
                    <span>{situacaoDaSessao(i.tipo, false, i.confirmada)}</span>
                  </div>
                  <Link href={`/painel/pacientes/${i.linkId}/sessoes`} className="alink" aria-label={`Abrir sessões de ${i.nome}`}>
                    Abrir
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Livre.</p>
          )}
        </section>
      ))}
    </>
  );
}
