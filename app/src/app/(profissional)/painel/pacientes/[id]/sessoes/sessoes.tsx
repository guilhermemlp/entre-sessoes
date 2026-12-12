"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import {
  desfazerSessao,
  desmarcarOutraSessao,
  desmarcarSessao,
  marcarOutraSessao,
  registrarSessao,
  salvarSessao,
} from "@/lib/dados/acoes-profissional";
import { enviar } from "@/lib/envio";
import { fmt, parse, rel, somar, type DataISO } from "@/lib/datas";
import { duracoes, previstas, terminaAs, type Marcada, type SessaoPassada, type Situacao } from "@/lib/agenda";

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
  minutos: number;
  // A próxima é avulsa, e a repetição continua em uma das outras.
  avulsa: boolean;
  agendadas: Marcada[];
  passadas: SessaoPassada[];
};

const FREQ: Record<number, string> = { 7: "toda semana", 14: "a cada 2 semanas", 0: "sem repetição" };

// Protótipo: sessoes().
export function Sessoes({ linkId, nome, hoje, proxima, confirmada, hora, freq, habitual, minutos, avulsa, agendadas, passadas }: Props) {
  const router = useRouter();
  const [data, setData] = useState(proxima ?? "");
  const [h, setH] = useState(hora);
  const [f, setF] = useState<0 | 7 | 14>(freq);
  const [min, setMin] = useState(minutos);
  const [msg, setMsg] = useState({ texto: "", erro: false });
  // Horário já ocupado que a pessoa viu: o próximo Salvar marca mesmo assim. Mudar o horário pede de novo.
  const [visto, setVisto] = useState("");
  const quando = `${data} ${h} ${f} ${min}`;
  const [pendente, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  // Só as que a repetição prevê além das marcadas; a remarcação de uma vez não as desloca.
  const seguintes = proxima ? previstas({ proxima, hora, freq, habitual, avulsa, marcadas: agendadas }, somar(60, proxima)).slice(0, 3) : [];
  const temRepeticao = !!proxima && freq > 0 && !avulsa;

  // Quando o servidor devolve outra próxima sessão (ex.: depois de marcar como feita), os campos acompanham.
  const [vindo, setVindo] = useState({ proxima, hora, freq, minutos });
  if (vindo.proxima !== proxima || vindo.hora !== hora || vindo.freq !== freq || vindo.minutos !== minutos) {
    setVindo({ proxima, hora, freq, minutos });
    setMin(minutos);
    setData(proxima ?? "");
    setH(hora);
    setF(freq);
  }

  const salvar = () =>
    iniciar(async () => {
      const r = await enviar(() => salvarSessao(linkId, data, h, f, min, visto === quando));
      if (!r.ok) {
        if (r.conflito) setVisto(quando);
        return setMsg({ texto: r.erro, erro: true });
      }
      setMsg({ texto: `Salvo: ${fmt(data)}, das ${h} às ${terminaAs({ hora: h, minutos: min })}${avulsa ? "" : `, ${FREQ[f]}`}.`, erro: false });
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
          <label htmlFor="sMin">
            Duração
            <select id="sMin" value={min} onChange={(e) => setMin(Number(e.target.value))}>
              {duracoes(min).map((m) => (
                <option key={m} value={m}>
                  {m} min{h ? `, até ${terminaAs({ hora: h, minutos: m })}` : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        {habitual && (
          <p className="hint" style={{ marginTop: 10 }}>
            Remarcada só desta vez. Depois, volta ao habitual:{" "}
            {parse(habitual.data).toLocaleDateString("pt-BR", { weekday: "long" })} às {habitual.hora}. Se você mudar a data ou o
            horário aqui, o novo dia passa a ser o habitual.
          </p>
        )}
        {avulsa ? (
          <p className="hint" style={{ marginTop: 10 }}>
            Sessão avulsa. A repetição ({FREQ[freq]}) continua a partir da data marcada com “repete”, abaixo.
          </p>
        ) : (
          <>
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
          </>
        )}
        <div className="srow">
          <button className="primary sm" onClick={salvar} disabled={pendente}>
            {data && visto === quando ? "Salvar mesmo assim" : "Salvar"}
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
            texto={`Desmarcar a sessão de ${proxima ? fmt(proxima) : ""}? ${nome} é avisado no app.${temRepeticao ? " A repetição também para." : ""}${agendadas.length ? ` A de ${fmt(agendadas[0].data)} passa a ser a próxima.` : ""}`}
            acao="Desmarcar sessão"
            pendente={pendente}
            aoConfirmar={desmarcar}
            aoCancelar={() => setConfirmar(false)}
          />
        )}
        {seguintes.length > 0 && (
          <p className="hint" style={{ marginTop: 12 }}>
            Previstas pela repetição: {seguintes.map((s) => `${fmt(s.data)} às ${s.hora}`).join("; ")}.
          </p>
        )}
        <p className="note">
          {nome} vê a data e o horário no app. Com repetição, a próxima data é marcada quando você registra a sessão.
          O resumo considera os registros desde a última sessão feita.
        </p>
      </div>
      {proxima && <Outras linkId={linkId} nome={nome} hoje={hoje} horaPadrao={habitual?.hora ?? hora} freq={freq} agendadas={agendadas} />}
      <Registradas linkId={linkId} hoje={hoje} proxima={proxima} freq={freq} outras={agendadas.length > 0} passadas={passadas} />
    </>
  );
}

// As outras sessões já marcadas, depois da próxima: marcar mais uma e desmarcar.
function Outras({ linkId, nome, hoje, horaPadrao, freq, agendadas }: Pick<Props, "linkId" | "nome" | "hoje" | "freq" | "agendadas"> & { horaPadrao: string }) {
  const router = useRouter();
  const [form, setForm] = useState<{ data: string; hora: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [tirar, setTirar] = useState<DataISO | null>(null);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const mudar = (novo: typeof form) => {
    setForm(novo);
    setOcupado(false);
    setErro("");
  };

  const marcar = ({ data, hora }: { data: string; hora: string }) =>
    iniciar(async () => {
      const r = await enviar(() => marcarOutraSessao(linkId, data, hora, ocupado));
      if (!r.ok) {
        setOcupado(!!r.conflito);
        return setErro(r.erro);
      }
      avisar(`Sessão de ${fmt(data)} marcada.`);
      mudar(null);
      router.refresh();
    });

  const desmarcar = (data: DataISO) =>
    iniciar(async () => {
      const r = await enviar(() => desmarcarOutraSessao(linkId, data));
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      avisar(`Sessão de ${fmt(data)} desmarcada.`);
      setTirar(null);
      router.refresh();
    });

  return (
    <div className="blk">
      <h4>Outras sessões marcadas</h4>
      {agendadas.length ? (
        <ul className="held" style={{ marginBottom: 12 }}>
          {agendadas.map((s) => (
            <li key={s.data} className="abre">
              <div>
                {fmt(s.data)} às {s.hora}
                <br />
                <span>
                  {rel(s.data, hoje)}
                  {s.serie && ` · repete ${FREQ[freq]}`}
                </span>
              </div>
              {tirar === s.data ? (
                <Confirma
                  texto={`Desmarcar a sessão de ${fmt(s.data)}? ${nome} é avisado no app.${s.serie ? " A repetição também para." : ""}`}
                  acao="Desmarcar sessão"
                  pendente={pendente}
                  aoConfirmar={() => desmarcar(s.data)}
                  aoCancelar={() => setTirar(null)}
                />
              ) : (
                <button
                  type="button"
                  className="mini"
                  aria-label={`Desmarcar a sessão de ${fmt(s.data)}`}
                  onClick={() => {
                    mudar(null);
                    setTirar(s.data);
                  }}
                >
                  Desmarcar
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty" style={{ marginBottom: 12 }}>
          Nenhuma além da próxima.
        </p>
      )}
      {form ? (
        <form
          className="confirma"
          aria-label="Marcar mais uma sessão"
          onSubmit={(e) => {
            e.preventDefault();
            marcar(form);
          }}
        >
          <div className="sgrid">
            <label>
              Data
              <input type="date" required min={hoje} max={somar(365, hoje)} value={form.data} onChange={(e) => mudar({ ...form, data: e.target.value })} />
            </label>
            <label>
              Horário
              <input type="time" required step={300} value={form.hora} onChange={(e) => mudar({ ...form, hora: e.target.value })} />
            </label>
          </div>
          <p className="hint">As que já estão marcadas não mudam. {nome} é avisado no app.</p>
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={() => mudar(null)}>
              Cancelar
            </button>
            <button className="primary sm" disabled={pendente}>
              {pendente ? "Marcando…" : ocupado ? "Marcar mesmo assim" : "Marcar sessão"}
            </button>
          </div>
        </form>
      ) : (
        <button
          className="ghost"
          onClick={() => {
            setTirar(null);
            mudar({ data: "", hora: horaPadrao });
          }}
        >
          Marcar mais uma sessão
        </button>
      )}
      <p role="status" className="err">
        {erro}
      </p>
    </div>
  );
}

const SITUACAO: Record<Situacao, string> = { held: "Aconteceu", missed: "Não compareceu", canceled: "Cancelada" };

// Sessões de hoje e passadas: registrar, com a situação, e desfazer.
function Registradas({ linkId, hoje, proxima, freq, outras, passadas }: Pick<Props, "linkId" | "hoje" | "proxima" | "freq" | "passadas"> & { outras: boolean }) {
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
                : daProxima && outras
                  ? "A próxima sessão passa para a seguinte já marcada."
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
