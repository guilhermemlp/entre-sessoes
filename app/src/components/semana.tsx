import Link from "next/link";
import { faixa, type Compromisso, type ItemDaAgenda } from "@/lib/agenda";
import { fmt, type DataISO } from "@/lib/datas";
import { situacaoDaSessao } from "@/lib/pacientes";

const ROTULO = { marcada: "", futura: "", prevista: "prevista", feita: "feita", faltou: "não compareceu", cancelada: "cancelada" };

type Dias = { data: DataISO; itens: (ItemDaAgenda & { confirmada: boolean })[]; compromissos: Compromisso[] }[];

const doDia = (data: DataISO) => `/painel/agenda?ver=dia&de=${data}`;
const vazio = (d: Dias[number]) => !d.itens.length && !d.compromissos.length;

// A semana completa, de segunda a domingo: usada na Agenda. O cartão inteiro abre o dia.
export function GradeSemana({ dias, hoje }: { dias: Dias; hoje: DataISO }) {
  return (
    <ol className="semana">
      {dias.map((d) => (
        <li key={d.data} className={[d.data === hoje && "hoje", vazio(d) && "livre"].filter(Boolean).join(" ") || undefined}>
          <h4>
            <Link href={doDia(d.data)} className="abrir-dia">
              {fmt(d.data)}
            </Link>
            {d.data === hoje && <small>hoje</small>}
          </h4>
          {vazio(d) && <p className="empty">Livre</p>}
          {d.itens.map((i) => (
            <Link key={`${i.linkId}-${i.tipo}`} href={`/painel/pacientes/${i.linkId}`} className={`compromisso ${i.tipo}`}>
              {i.hora && <b>{i.hora}</b>}
              <span>{i.nome}</span>
              {ROTULO[i.tipo] && <small>{ROTULO[i.tipo]}</small>}
              {i.confirmada && <small>confirmada</small>}
            </Link>
          ))}
          {d.compromissos.map((c) => (
            <p key={c.id} className="compromisso proprio">
              {c.hora && <b>{c.hora}</b>}
              <span>{c.titulo}</span>
              {!c.hora && <small>nota</small>}
            </p>
          ))}
        </li>
      ))}
    </ol>
  );
}

// A lista, um dia por bloco, legível no celular. Pula os dias sem nada.
export function ListaDeDias({ dias, hoje }: { dias: Dias; hoje: DataISO }) {
  const mostrar = dias.filter((d) => !vazio(d));
  if (!mostrar.length) return <p className="empty">Nada marcado neste período.</p>;
  return (
    <>
      {mostrar.map((d) => (
        <section className="blk" key={d.data}>
          <h3>
            <Link href={doDia(d.data)} className="abrir-dia">
              {fmt(d.data)}
              {d.data === hoje && " · hoje"}
            </Link>
          </h3>
          <ul className="dia-lista">
            {d.itens.map((i) => (
              <li key={`${i.linkId}-${i.tipo}`}>
                <b className="hora">{i.hora ?? "—"}</b>
                <div>
                  <b>{i.nome}</b>
                  <span>
                    {situacaoDaSessao(i.tipo, false, i.confirmada)}
                    {i.hora && ` · ${faixa({ hora: i.hora, minutos: i.minutos })}`}
                  </span>
                </div>
                <Link href={`/painel/pacientes/${i.linkId}/sessoes`} className="alink" aria-label={`Abrir sessões de ${i.nome}`}>
                  Abrir
                </Link>
              </li>
            ))}
            {d.compromissos.map((c) => (
              <li key={c.id}>
                <b className="hora">{c.hora ?? "—"}</b>
                <div>
                  <b>{c.titulo}</b>
                  <span>{c.hora ? `compromisso · ${faixa({ hora: c.hora, minutos: c.minutos })}` : "nota do dia"}</span>
                </div>
                <Link href={doDia(d.data)} className="alink" aria-label={`Abrir ${c.titulo}`}>
                  Abrir
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
