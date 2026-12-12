"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { desmarcarSessao, marcarFeita, salvarSessao } from "@/lib/dados/acoes-profissional";
import { fmt, parse, rel, type DataISO } from "@/lib/datas";

type Props = {
  linkId: string;
  nome: string;
  hoje: DataISO;
  proxima: DataISO | null;
  hora: string;
  freq: 0 | 7 | 14;
  // Dia e horário de sempre, quando a próxima foi remarcada só desta vez.
  habitual: { data: DataISO; hora: string } | null;
  feitas: DataISO[];
};

const FREQ: Record<number, string> = { 7: "toda semana", 14: "a cada 2 semanas", 0: "sem repetição" };

// Protótipo: sessoes().
export function Sessoes({ linkId, nome, hoje, proxima, hora, freq, habitual, feitas }: Props) {
  const router = useRouter();
  const [data, setData] = useState(proxima ?? "");
  const [h, setH] = useState(hora);
  const [f, setF] = useState<0 | 7 | 14>(freq);
  const [msg, setMsg] = useState({ texto: "", erro: false });
  const [pendente, iniciar] = useTransition();

  // Quando o servidor devolve outra próxima sessão (ex.: depois de marcar como feita), os campos acompanham.
  const [vindo, setVindo] = useState({ proxima, hora, freq });
  if (vindo.proxima !== proxima || vindo.hora !== hora || vindo.freq !== freq) {
    setVindo({ proxima, hora, freq });
    setData(proxima ?? "");
    setH(hora);
    setF(freq);
  }

  const salvar = () =>
    iniciar(async () => {
      const r = await salvarSessao(linkId, data, h, f);
      if (!r.ok) return setMsg({ texto: r.erro, erro: true });
      setMsg({ texto: `Salvo: ${fmt(data)} às ${h}, ${FREQ[f]}.`, erro: false });
      router.refresh();
    });

  const desmarcar = () =>
    iniciar(async () => {
      const r = await desmarcarSessao(linkId);
      setMsg(r.ok ? { texto: "Sessão desmarcada.", erro: false } : { texto: r.erro, erro: true });
      router.refresh();
    });

  const feita = () =>
    iniciar(async () => {
      const r = await marcarFeita(linkId);
      if (!r.ok) return setMsg({ texto: r.erro, erro: true });
      setMsg({ texto: `Sessão de ${fmt(r.msg!)} marcada como feita.`, erro: false });
      router.refresh();
    });

  const passadas = [...feitas].sort().reverse();
  const ultima = feitas.at(-1);

  return (
    <>
      <div className="blk">
        <h4>Próxima sessão</h4>
        <div className="sgrid">
          <label htmlFor="sDate">
            Data
            <input type="date" id="sDate" min={hoje} value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          <label htmlFor="sTime">
            Horário
            <input type="time" id="sTime" value={h} step={300} onChange={(e) => setH(e.target.value)} />
          </label>
        </div>
        {habitual && (
          <p className="hint" style={{ marginTop: 10 }}>
            Remarcada só desta vez. Depois, volta ao habitual:{" "}
            {parse(habitual.data).toLocaleDateString("pt-BR", { weekday: "long" })} às {habitual.hora}. Se você mudar a data ou o
            horário aqui, o novo dia passa a ser o habitual.
          </p>
        )}
        <div className="q">
          <span>Repetir</span>
        </div>
        <div className="pill freq" role="group" aria-label="Repetição">
          {([7, 14, 0] as const).map((v) => (
            <button key={v} aria-pressed={f === v} onClick={() => setF(v)}>
              {v === 7 ? "Toda semana" : v === 14 ? "A cada 2 semanas" : "Não repetir"}
            </button>
          ))}
        </div>
        <div className="srow">
          <button className="primary sm" onClick={salvar} disabled={pendente}>
            Salvar
          </button>
          {proxima ? (
            <button className="ghost" onClick={desmarcar} disabled={pendente}>
              Desmarcar
            </button>
          ) : null}
          <span className={`msg${msg.erro ? " err" : ""}`} role="status">
            {msg.texto}
          </span>
        </div>
        <p className="note">
          {nome} vê a data e o horário no app. Com repetição, a próxima data é sugerida quando você marca a sessão como feita.
          O resumo considera os registros desde a última sessão feita.
        </p>
      </div>
      <div className="blk">
        <h4>
          Sessões feitas<small>{passadas.length} no total</small>
        </h4>
        {passadas.includes(hoje) ? null : (
          <div className="srow" style={{ margin: "0 0 12px" }}>
            <button className="ghost" onClick={feita} disabled={pendente}>
              Marcar sessão de hoje como feita
            </button>
          </div>
        )}
        {passadas.length ? (
          <ul className="held">
            {passadas.map((d) => (
              <li key={d}>
                {fmt(d)}
                <span>
                  {d === ultima ? "última sessão · " : ""}
                  {rel(d, hoje)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Nenhuma sessão marcada como feita.</p>
        )}
      </div>
    </>
  );
}
