"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Horario } from "@/lib/agenda";
import { pedirCancelamento, pedirRemarcacao, retirarPedido } from "@/lib/dados/acoes-agenda";
import type { SessaoDoPaciente } from "@/lib/dados/agenda";
import { cap, fmt, rel, somar, type DataISO } from "@/lib/datas";

const quando = (h: Horario) => `${fmt(h.data)} às ${h.hora}`;

type Props = {
  hoje: DataISO;
  sessoes: SessaoDoPaciente[];
  anteriores: { id: string; data: DataISO; profissional: string }[];
};

export function Agenda({ hoje, sessoes, anteriores }: Props) {
  const [ver, setVer] = useState<"proximas" | "anteriores">("proximas");
  return (
    <>
      <div className="pill duas so-celular" role="group" aria-label="Mostrar sessões">
        <button aria-pressed={ver === "proximas"} onClick={() => setVer("proximas")}>
          Próximas
        </button>
        <button aria-pressed={ver === "anteriores"} onClick={() => setVer("anteriores")}>
          Anteriores
        </button>
      </div>
      {/* No celular, uma lista por vez. No computador, as duas lado a lado, sem o seletor. */}
      <div className="colunas">
        <div className={`coluna${ver === "proximas" ? "" : " so-web"}`}>
          <h3 className="so-web">Próximas</h3>
          {sessoes.length ? (
            sessoes.map((s) => <Sessao key={s.linkId} s={s} hoje={hoje} />)
          ) : (
            <div className="card">
              <h3>Nenhum profissional vinculado</h3>
              <p className="hint">Quando você aceitar um convite, as sessões aparecem aqui.</p>
            </div>
          )}
        </div>
        <div className={`coluna${ver === "anteriores" ? "" : " so-web"}`}>
          <h3 className="so-web">Anteriores</h3>
          <Anteriores lista={anteriores} />
        </div>
      </div>
    </>
  );
}

function Anteriores({ lista }: { lista: Props["anteriores"] }) {
  return (
    <div className="card">
      {lista.length ? (
        <ul className="held">
          {lista.map((a) => (
            <li key={a.id}>
              {fmt(a.data)}
              <span>{a.profissional}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">As sessões aparecem aqui depois que o profissional marca como feitas.</p>
      )}
    </div>
  );
}

function Sessao({ s, hoje }: { s: SessaoDoPaciente; hoje: DataISO }) {
  const router = useRouter();
  const [aberto, setAberto] = useState<"remarcar" | "cancelar" | null>(null);
  const [data, setData] = useState("");
  const [hora, setHora] = useState(s.proxima?.hora ?? "");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const rodar = (acao: () => Promise<{ ok: true } | { ok: false; erro: string }>) =>
    iniciar(async () => {
      const r = await acao();
      setErro(r.ok ? "" : r.erro);
      if (r.ok) {
        setAberto(null);
        setData("");
      }
      router.refresh();
    });

  const passou = !!s.proxima && s.proxima.data < hoje;
  const emAberto = s.pedido?.situacao === "pending" ? s.pedido : null;
  const respondido = s.pedido && s.pedido.situacao !== "pending" ? s.pedido : null;
  const acao = respondido?.tipo === "cancel" ? "cancelar" : "remarcar";

  return (
    <div className="card">
      <p className="hint">{s.profissional}</p>
      <p className="quando">{s.proxima ? cap(quando(s.proxima)) : "Sem data marcada"}</p>
      <p className="hint">
        {!s.proxima
          ? `A próxima sessão aparece aqui quando ${s.profissional} marcar.`
          : passou
            ? `Esta data já passou. A próxima aparece aqui quando ${s.profissional} marcar.`
            : cap(rel(s.proxima.data, hoje))}
      </p>

      {respondido?.situacao === "accepted" && (
        <p className="aviso ok">
          Seu pedido para {acao} a sessão de {fmt(respondido.de.data)} foi aceito.
        </p>
      )}
      {respondido?.situacao === "declined" && (
        <p className="aviso">
          {s.profissional} não pôde aceitar o pedido para {acao} a sessão de {quando(respondido.de)}. Se precisar, combinem por
          fora do app.
        </p>
      )}

      {emAberto && (
        <div className="confirma">
          <p>
            <b>Aguardando resposta de {s.profissional}.</b>{" "}
            {emAberto.para ? `Você pediu para mudar para ${quando(emAberto.para)}.` : "Você pediu para cancelar esta sessão."} Até
            a resposta, vale {quando(emAberto.de)}.
          </p>
          <button className="ghost" disabled={pendente} onClick={() => rodar(() => retirarPedido(emAberto.id))}>
            Retirar pedido
          </button>
        </div>
      )}

      {s.proxima && !passou && !emAberto && !aberto && (
        <div className="baixar">
          <button className="ghost" onClick={() => setAberto("remarcar")}>
            Pedir para remarcar
          </button>
          <button className="ghost" onClick={() => setAberto("cancelar")}>
            Pedir para cancelar
          </button>
        </div>
      )}

      {aberto === "remarcar" && !emAberto && (
        <form
          className="confirma"
          onSubmit={(e) => {
            e.preventDefault();
            rodar(() => pedirRemarcacao(s.linkId, data, hora));
          }}
        >
          <div className="sgrid">
            <label>
              Nova data
              <input type="date" required min={hoje} max={somar(180, hoje)} value={data} onChange={(e) => setData(e.target.value)} />
            </label>
            <label>
              Horário
              <input type="time" required step={300} value={hora} onChange={(e) => setHora(e.target.value)} />
            </label>
          </div>
          <p className="hint">A sessão só muda quando {s.profissional} aceitar.</p>
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={() => setAberto(null)}>
              Voltar
            </button>
            <button className="primary sm" disabled={pendente}>
              {pendente ? "Enviando…" : "Enviar pedido"}
            </button>
          </div>
        </form>
      )}

      {aberto === "cancelar" && !emAberto && s.proxima && (
        <div className="confirma">
          <p>
            Pedir para cancelar a sessão de {quando(s.proxima)}? Ela continua valendo até {s.profissional} aceitar. As regras de
            cancelamento são as que vocês combinaram.
          </p>
          <div className="acts">
            <button className="ghost" disabled={pendente} onClick={() => setAberto(null)}>
              Voltar
            </button>
            <button className="primary sm" disabled={pendente} onClick={() => rodar(() => pedirCancelamento(s.linkId))}>
              {pendente ? "Enviando…" : "Enviar pedido"}
            </button>
          </div>
        </div>
      )}
      {erro && (
        <p className="err" role="status" style={{ marginTop: 10 }}>
          {erro}
        </p>
      )}

      {s.previstas.length > 0 && (
        <div className="seguintes">
          <p className="hint">Depois desta, previstas:</p>
          <ul>
            {s.previstas.map((p) => (
              <li key={p.data}>{quando(p)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
