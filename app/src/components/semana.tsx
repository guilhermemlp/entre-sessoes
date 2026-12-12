import Link from "next/link";
import type { ItemDaSemana } from "@/lib/dados/agenda";
import { fmt, type DataISO } from "@/lib/datas";

const ROTULO = { marcada: "", prevista: "prevista", feita: "feita" };

type Dias = { data: DataISO; itens: ItemDaSemana[] }[];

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
            </Link>
          ))}
        </li>
      ))}
    </ol>
  );
}
