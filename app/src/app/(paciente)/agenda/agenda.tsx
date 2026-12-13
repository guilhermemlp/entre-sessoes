"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icone } from "@/components/icones";
import { Pessoa } from "@/components/tela";
import type { Horario, SessaoPassada } from "@/lib/agenda";
import { confirmarPresenca, pedirCancelamento, pedirRemarcacao, retirarPedido } from "@/lib/dados/acoes-agenda";
import type { SessaoDoPaciente } from "@/lib/dados/agenda";
import { cap, fmt, parse, rel, somar, type DataISO } from "@/lib/datas";

const quando = (h: Horario) => `${fmt(h.data)} às ${h.hora}`;

type Props = {
  hoje: DataISO;
  sessoes: SessaoDoPaciente[];
  // Por vínculo, para dizer a profissão.
  conselhos: Record<string, string | null | undefined>;
  anteriores: (SessaoPassada & { id: string; profissional: string })[];
};

type Resposta = { ok: true } | { ok: false; erro: string };

// Envia e relê a agenda. Sem internet a chamada nem responde: avisa em vez de ficar parada.
function useEnvio() {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const rodar = (acao: () => Promise<Resposta>, aoConcluir?: () => void) =>
    iniciar(async () => {
      const r: Resposta = await acao().catch(() => ({ ok: false as const, erro: "Não foi enviado. Confira a conexão e tente de novo." }));
      setErro(r.ok ? "" : r.erro);
      if (r.ok) aoConcluir?.();
      router.refresh();
    });
  return { erro, pendente, rodar };
}

const Erro = ({ texto }: { texto: string }) =>
  texto ? (
    <p className="err" role="alert" style={{ marginTop: 10 }}>
      {texto}
    </p>
  ) : null;

type Aba = "proximas" | "pedidos" | "anteriores";

export function Agenda({ hoje, sessoes, conselhos, anteriores }: Props) {
  const [ver, setVer] = useState<Aba>("proximas");
  const [quem, setQuem] = useState<string | null>(null);
  // Com mais de um profissional dá para ver um de cada vez. O nome segue escrito em cada compromisso.
  const nomes = [...new Set([...sessoes, ...anteriores].map((x) => x.profissional))];
  const doFiltro = <T extends { profissional: string }>(lista: T[]) => (quem ? lista.filter((x) => x.profissional === quem) : lista);
  const proximas = doFiltro(sessoes);
  const pedidos = proximas.filter((s) => s.pedido);
  const abas: [Aba, string][] = [
    ["proximas", "Próximas"],
    ["pedidos", pedidos.length ? `Pedidos (${pedidos.length})` : "Pedidos"],
    ["anteriores", "Anteriores"],
  ];
  const coluna = (aba: Aba) => (ver === aba ? "" : " so-web");

  return (
    <>
      {nomes.length > 1 && (
        <div className="filtro" role="group" aria-label="Filtrar por profissional">
          {[null, ...nomes].map((n) => (
            <button key={n ?? ""} type="button" aria-pressed={quem === n} onClick={() => setQuem(n)}>
              {n ?? "Todos"}
            </button>
          ))}
        </div>
      )}
      <div className="pill so-celular" role="group" aria-label="Mostrar">
        {abas.map(([aba, rotulo]) => (
          <button key={aba} aria-pressed={ver === aba} onClick={() => setVer(aba)}>
            {rotulo}
          </button>
        ))}
      </div>
      {/* No celular, uma parte por vez. No computador, lado a lado, sem o seletor. */}
      <div className="grade2">
        <section className={`grade2-col${coluna("proximas")}`} aria-label="Próximas sessões">
          {proximas.length ? (
            proximas.map((s) => <Sessao key={s.linkId} s={s} hoje={hoje} conselho={conselhos[s.linkId]} />)
          ) : (
            <div className="card">
              <h3>{sessoes.length ? "Nenhuma sessão deste profissional" : "Nenhum profissional vinculado"}</h3>
              <p className="hint">
                {sessoes.length ? "O compartilhamento com ele foi encerrado." : "Quando você aceitar um convite, as sessões aparecem aqui."}
              </p>
            </div>
          )}
        </section>
        <div className={`grade2-col${ver === "proximas" ? " so-web" : ""}`}>
          <section className={`card${coluna("pedidos")}`} aria-label="Pedidos de alteração">
            <div className="cab">
              <Icone nome="relogio" />
              <h3>Pedidos de alteração</h3>
            </div>
            {pedidos.length ? (
              pedidos.map((s) => <Pedido key={s.linkId} s={s} />)
            ) : (
              <p className="hint">Nenhum pedido para remarcar ou cancelar.</p>
            )}
          </section>
          <section className={`card${coluna("anteriores")}`} aria-label="Sessões anteriores">
            <div className="cab">
              <Icone nome="lista" />
              <h3>Anteriores</h3>
            </div>
            <Anteriores lista={doFiltro(anteriores)} />
          </section>
        </div>
      </div>
    </>
  );
}

// "Não aconteceu", sem culpa: a falta é um fato da agenda, não um julgamento.
const SITUACAO = { held: "realizada", missed: "não aconteceu", canceled: "cancelada" };

function Anteriores({ lista }: { lista: Props["anteriores"] }) {
  if (!lista.length) return <p className="hint">As sessões aparecem aqui depois que o profissional registra cada uma.</p>;
  return (
    <ul className="held">
      {lista.map((a) => (
        <li key={a.id}>
          {a.hora ? quando({ data: a.data, hora: a.hora }) : fmt(a.data)}
          <span className={`ponto ${a.situacao}`}>
            {a.profissional} · {SITUACAO[a.situacao]}
          </span>
        </li>
      ))}
    </ul>
  );
}

const verbo = (tipo: "reschedule" | "cancel") => (tipo === "cancel" ? "cancelar" : "remarcar");

function Pedido({ s }: { s: SessaoDoPaciente }) {
  const { erro, pendente, rodar } = useEnvio();
  const p = s.pedido!;
  const estado = { pending: "Aguardando resposta", accepted: "Aceito", declined: "Não aceito" }[p.situacao];
  return (
    <div className="pedido-meu">
      <b>{s.profissional}</b>
      <span className={`ponto ${p.situacao}`}>{estado}</span>
      <p>
        Pedido para {verbo(p.tipo)} a sessão de {quando(p.de)}
        {p.para && ` para ${quando(p.para)}`}.
      </p>
      {p.situacao === "pending" && (
        <>
          <p className="hint">Até a resposta, vale {quando(p.de)}.</p>
          <button className="ghost cheio" disabled={pendente} onClick={() => rodar(() => retirarPedido(p.id))}>
            {pendente ? "Retirando…" : "Retirar pedido"}
          </button>
        </>
      )}
      {p.situacao === "declined" && <p className="hint">{s.profissional} não pôde aceitar. Se precisar, combinem por fora do app.</p>}
      <Erro texto={erro} />
    </div>
  );
}

function Sessao({ s, hoje, conselho }: { s: SessaoDoPaciente; hoje: DataISO; conselho?: string | null }) {
  const { erro, pendente, rodar } = useEnvio();
  const [aberto, setAberto] = useState<"remarcar" | "cancelar" | null>(null);
  const [data, setData] = useState("");
  const [hora, setHora] = useState(s.proxima?.hora ?? "");
  const fechar = () => {
    setAberto(null);
    setData("");
  };

  const passou = !!s.proxima && s.proxima.data < hoje;
  const emAberto = s.pedido?.situacao === "pending" ? s.pedido : null;
  const marcada = !!s.proxima && !passou;

  const dia = s.proxima ? parse(s.proxima.data) : null;

  return (
    <div className="card sessao">
      <div className="cab">
        <Icone nome="calendario" />
        <h3>Próxima sessão</h3>
      </div>
      <Pessoa nome={s.profissional} conselho={conselho} />

      <div className="marcada">
        <span className="dia-mes" aria-hidden="true">
          <b>{dia ? dia.getDate() : "—"}</b>
          {dia && <small>{dia.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</small>}
        </span>
        <div>
          <p className="hora">
            {s.proxima && dia ? (
              <>
                <span className="sr">{fmt(s.proxima.data)}, </span>
                {cap(dia.toLocaleDateString("pt-BR", { weekday: "long" }))}, {s.proxima.hora.replace(":", "h")}
              </>
            ) : (
              "Sem data marcada"
            )}
          </p>
          <p className="hint">
            {!s.proxima
              ? `A próxima sessão aparece aqui quando ${s.profissional} marcar.`
              : passou
                ? `Esta data já passou. A próxima aparece aqui quando ${s.profissional} marcar.`
                : cap(rel(s.proxima.data, hoje))}
          </p>
          {marcada && !emAberto && (
            <p className={`ponto ${s.confirmada ? "accepted" : "pending"}`}>{s.confirmada ? "Presença confirmada" : "Aguardando sua confirmação"}</p>
          )}
        </div>
      </div>

      {emAberto && (
        <p className="aviso">
          Você pediu para {verbo(emAberto.tipo)} esta sessão. Aguardando resposta, em Pedidos de alteração.
        </p>
      )}

      {marcada && !emAberto && !aberto && (
        <div className="escolhas">
          {!s.confirmada && (
            <button className="primary" disabled={pendente} onClick={() => rodar(() => confirmarPresenca(s.linkId, s.proxima!.data, s.proxima!.hora), fechar)}>
              <Icone nome="ok" />
              {pendente ? "Confirmando…" : "Confirmar presença"}
            </button>
          )}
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
            rodar(() => pedirRemarcacao(s.linkId, data, hora), fechar);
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
            <button type="button" className="ghost" disabled={pendente} onClick={fechar}>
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
            <button className="ghost" disabled={pendente} onClick={fechar}>
              Voltar
            </button>
            <button className="primary sm" disabled={pendente} onClick={() => rodar(() => pedirCancelamento(s.linkId), fechar)}>
              {pendente ? "Enviando…" : "Enviar pedido"}
            </button>
          </div>
        </div>
      )}
      <Erro texto={erro} />

      {marcada && (
        <Link href="/sessao" className="alink">
          Preparar esta sessão →
        </Link>
      )}

      {s.seguintes.length > 0 && (
        <div className="seguintes">
          <p className="hint">Depois desta:</p>
          <ul>
            {s.seguintes.map((p) => (
              <li key={p.data}>
                {quando(p)} <span className="hint">{p.marcada ? "marcada" : "prevista"}</span>
              </li>
            ))}
          </ul>
          <p className="hint">Dá para confirmar ou pedir mudança quando ela for a próxima. Antes disso, combine por mensagem.</p>
        </div>
      )}
    </div>
  );
}
