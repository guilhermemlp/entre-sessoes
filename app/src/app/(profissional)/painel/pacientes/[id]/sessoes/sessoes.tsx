"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { desfazerSessao, desmarcarSessao, registrarSessao, salvarSessao } from "@/lib/dados/acoes-profissional";
import { enviar } from "@/lib/envio";
import { fmt, parse, rel, somar, type DataISO } from "@/lib/datas";
import { previstas, type SessaoPassada, type Situacao } from "@/lib/agenda";

type Props = {
  linkId: string;
  nome: string;
  hoje: DataISO;
  proxima: DataISO | null;
  confirmada: boolean;
  hora: string;
  freq: 0 | 7 | 14;
  // Dia e horário de sempre, quando a próxima foi remarcada só desta vez.
  habitual: { data: DataISO; hora: string } | null;
  passadas: SessaoPassada[];
};

const FREQ: Record<number, string> = { 7: "toda semana", 14: "a cada 2 semanas", 0: "sem repetição" };

// Protótipo: sessoes().
export function Sessoes({ linkId, nome, hoje, proxima, confirmada, hora, freq, habitual, passadas }: Props) {
  const router = useRouter();
  const [data, setData] = useState(proxima ?? "");
  const [h, setH] = useState(hora);
  const [f, setF] = useState<0 | 7 | 14>(freq);
  const [msg, setMsg] = useState({ texto: "", erro: false });
  const [pendente, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  // Só as que a repetição prevê depois da próxima; a remarcação de uma vez não as desloca.
  const seguintes = proxima ? previstas({ proxima, hora, freq, habitual }, somar(60, proxima)).slice(0, 3) : [];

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
      const r = await enviar(() => salvarSessao(linkId, data, h, f));
      if (!r.ok) return setMsg({ texto: r.erro, erro: true });
      setMsg({ texto: `Salvo: ${fmt(data)} às ${h}, ${FREQ[f]}.`, erro: false });
      router.refresh();
    });

  const desmarcar = () =>
    iniciar(async () => {
      const r = await enviar(() => desmarcarSessao(linkId));
      setConfirmar(false);
      setMsg(r.ok ? { texto: "Sessão desmarcada.", erro: false } : { texto: r.erro, erro: true });
      router.refresh();
    });

  return (
    <>
      <div className="blk">
        <h4>Próxima sessão</h4>
        {proxima && proxima >= hoje && (
          <p className="hint" style={{ marginBottom: 10 }}>
            {confirmada ? `${nome} confirmou presença.` : `Aguardando a confirmação de ${nome}.`}
          </p>
        )}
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
            <button className="ghost" onClick={() => setConfirmar(true)} disabled={pendente}>
              Desmarcar
            </button>
          ) : null}
          <span className={`msg${msg.erro ? " err" : ""}`} role="status">
            {msg.texto}
          </span>
        </div>
        {confirmar && (
          <Confirma
            texto={`Desmarcar a sessão de ${proxima ? fmt(proxima) : ""}? ${nome} deixa de ver a data no app.`}
            acao="Desmarcar sessão"
            pendente={pendente}
            aoConfirmar={desmarcar}
            aoCancelar={() => setConfirmar(false)}
          />
        )}
        {seguintes.length > 0 && (
          <p className="hint" style={{ marginTop: 12 }}>
            Previstas depois desta: {seguintes.map((s) => `${fmt(s.data)} às ${s.hora}`).join("; ")}.
          </p>
        )}
        <p className="note">
          {nome} vê a data e o horário no app. Com repetição, a próxima data é marcada quando você registra a sessão.
          O resumo considera os registros desde a última sessão feita.
        </p>
      </div>
      <Registradas linkId={linkId} hoje={hoje} proxima={proxima} freq={freq} passadas={passadas} />
    </>
  );
}

const SITUACAO: Record<Situacao, string> = { held: "Aconteceu", missed: "Não compareceu", canceled: "Cancelada" };

// Sessões de hoje e passadas: registrar, com a situação, e desfazer.
function Registradas({ linkId, hoje, proxima, freq, passadas }: Pick<Props, "linkId" | "hoje" | "proxima" | "freq" | "passadas">) {
  const router = useRouter();
  const [form, setForm] = useState<{ data: DataISO; hora: string; situacao: Situacao } | null>(null);
  const [desfazer, setDesfazer] = useState<DataISO | null>(null);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const ultima = passadas.find((p) => p.situacao === "held")?.data;
  const feitas = passadas.filter((p) => p.situacao === "held").length;

  const enviarE = (acao: () => ReturnType<typeof registrarSessao>, aviso: string) =>
    iniciar(async () => {
      const r = await enviar(acao);
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      avisar(aviso);
      setForm(null);
      setDesfazer(null);
      router.refresh();
    });

  const jaExiste = form && passadas.find((p) => p.data === form.data);
  const daProxima = !!form && !!proxima && proxima <= form.data;

  return (
    <div className="blk">
      <h4>
        Sessões registradas<small>{feitas === 1 ? "1 realizada" : `${feitas} realizadas`}</small>
      </h4>
      {form ? (
        <form
          className="confirma"
          aria-label="Registrar sessão"
          style={{ marginBottom: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            enviarE(() => registrarSessao(linkId, form.data, form.hora, form.situacao), `Sessão de ${fmt(form.data)} registrada.`);
          }}
        >
          <div className="sgrid">
            <label>
              Data
              <input type="date" required max={hoje} min={somar(-365, hoje)} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </label>
            <label>
              Horário (opcional)
              <input type="time" step={300} value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })} />
            </label>
            <label>
              Situação
              <select value={form.situacao} onChange={(e) => setForm({ ...form, situacao: e.target.value as Situacao })}>
                {(Object.keys(SITUACAO) as Situacao[]).map((s) => (
                  <option key={s} value={s}>
                    {SITUACAO[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="hint" role="status">
            {jaExiste
              ? `Já há uma sessão registrada neste dia (${SITUACAO[jaExiste.situacao].toLowerCase()}). Salvar substitui.`
              : proxima && !daProxima
                ? `A próxima sessão, em ${fmt(proxima)}, continua marcada.`
                : daProxima && freq
                  ? "A próxima sessão passa para a data seguinte da repetição."
                  : daProxima
                    ? "Sem repetição: a próxima sessão fica sem data até você marcar."
                    : ""}
          </p>
          <p className="hint">
            {form.situacao === "held"
              ? "O próximo resumo conta os registros a partir desta sessão."
              : "Os assuntos anotados continuam em aberto para a próxima sessão."}
          </p>
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={() => setForm(null)}>
              Cancelar
            </button>
            <button className="primary sm" disabled={pendente}>
              {pendente ? "Salvando…" : "Registrar"}
            </button>
          </div>
        </form>
      ) : (
        <div className="srow" style={{ margin: "0 0 12px" }}>
          <button
            className="ghost"
            onClick={() => {
              setErro("");
              setDesfazer(null);
              setForm({ data: proxima && proxima < hoje ? proxima : hoje, hora: "", situacao: "held" });
            }}
          >
            Registrar sessão
          </button>
        </div>
      )}
      {passadas.length ? (
        <ul className="held">
          {passadas.map((p) => (
            <li key={p.data} className="abre">
              <div>
                {fmt(p.data)}
                {p.hora && ` às ${p.hora}`}
                <br />
                <span>
                  {SITUACAO[p.situacao]} · {p.data === ultima ? "última sessão · " : ""}
                  {rel(p.data, hoje)}
                </span>
              </div>
              {desfazer === p.data ? (
                <Confirma
                  texto={`Desfazer o registro de ${fmt(p.data)}? Se ele mudou a próxima sessão, ela volta ao que era.`}
                  acao="Desfazer"
                  pendente={pendente}
                  aoConfirmar={() => enviarE(() => desfazerSessao(linkId, p.data), `Registro de ${fmt(p.data)} desfeito.`)}
                  aoCancelar={() => setDesfazer(null)}
                />
              ) : (
                <button
                  type="button"
                  className="mini"
                  aria-label={`Desfazer o registro de ${fmt(p.data)}`}
                  onClick={() => {
                    setErro("");
                    setForm(null);
                    setDesfazer(p.data);
                  }}
                >
                  Desfazer
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Nenhuma sessão registrada.</p>
      )}
      <p role="status" className="err">
        {erro}
      </p>
    </div>
  );
}

function Confirma(p: { texto: string; acao: string; pendente: boolean; aoConfirmar: () => void; aoCancelar: () => void }) {
  return (
    <div className="confirma">
      <p>{p.texto}</p>
      <div className="acts">
        <button type="button" className="ghost" disabled={p.pendente} onClick={p.aoCancelar}>
          Cancelar
        </button>
        <button type="button" className="primary sm" disabled={p.pendente} onClick={p.aoConfirmar}>
          {p.pendente ? "Salvando…" : p.acao}
        </button>
      </div>
    </div>
  );
}
