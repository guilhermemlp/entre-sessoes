"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { cancelarConvite, criarConvite } from "@/lib/dados/acoes-profissional";
import { enviar } from "@/lib/envio";
import type { Pergunta } from "@/lib/dados/paciente";

// R3 (doc 13): o protótipo não tem esta tela; usa as mesmas classes dos blocos do painel.

type Convite = { id: string; token: string; patient_name: string; expires_at: string };

const nada = () => () => {};

function Compartilhar({ token, nome }: { token: string; nome: string }) {
  const [copiado, setCopiado] = useState("");
  const origem = useSyncExternalStore(nada, () => window.location.origin, () => "");
  const url = `${origem}/convite/${token}`;
  const texto = `Olá, ${nome}! Este é o convite para o Entre Sessões, o registro diário que vou ver antes das nossas sessões: ${url}`;
  return (
    <div className="copiar" style={{ marginTop: 10 }}>
      <input type="text" readOnly value={url} aria-label={`Link do convite de ${nome}`} onFocus={(e) => e.target.select()} />
      <button
        className="ghost"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopiado("Copiado");
          } catch {
            setCopiado("Não foi possível copiar");
          }
          setTimeout(() => setCopiado(""), 1800);
        }}
      >
        {copiado || "Copiar link"}
      </button>
      <a className="ghost" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
      <a className="ghost" href={`mailto:?subject=${encodeURIComponent("Convite para o Entre Sessões")}&body=${encodeURIComponent(texto)}`}>
        E-mail
      </a>
    </div>
  );
}

export function Convidar({ biblioteca, convites, hoje }: { biblioteca: Pergunta[]; convites: Convite[]; hoje: string }) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [freq, setFreq] = useState(0);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ erro?: string; token?: string; nome?: string }>({});
  // Data e horário já ocupados que a pessoa viu: o próximo envio marca mesmo assim.
  const [visto, setVisto] = useState("");
  const quando = `${data} ${hora} ${freq}`;
  const [erroConvite, setErroConvite] = useState("");
  const [pendente, iniciar] = useTransition();

  const gerar = () =>
    iniciar(async () => {
      const r = await enviar(() => criarConvite(nome, data, hora, freq, marcadas, visto === quando));
      if (!r.ok) {
        if (r.conflito) setVisto(quando);
        return setMsg({ erro: r.erro });
      }
      setMsg({ token: r.token, nome: nome.trim() });
      setNome("");
      setData("");
      setHora("");
      setFreq(0);
      setMarcadas([]);
      router.refresh();
    });

  const cancelar = (c: Convite) =>
    iniciar(async () => {
      const r = await enviar(() => cancelarConvite(c.id));
      setErroConvite(r.ok ? "" : r.erro);
      if (!r.ok) return;
      avisar(`Convite de ${c.patient_name} cancelado. O link não vale mais.`);
      router.refresh();
    });

  // Mesma conta do protótipo: 25 s do núcleo + 3 s por extra.
  const segundos = 25 + 3 * marcadas.length;

  return (
    <>
      <div className="blk">
        <h4>Convidar paciente</h4>
        <div className="sgrid">
          <label htmlFor="cNome">
            Nome do paciente
            <input type="text" id="cNome" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
          </label>
          <label htmlFor="cData">
            Próxima sessão (opcional)
            <input type="date" id="cData" min={hoje} value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          {data && (
            <>
              <label htmlFor="cHora">
                Horário da sessão
                <input type="time" id="cHora" required step={300} value={hora} onChange={(e) => setHora(e.target.value)} />
              </label>
              <label htmlFor="cFreq">
                Repetir
                <select id="cFreq" value={freq} onChange={(e) => setFreq(Number(e.target.value))}>
                  <option value={7}>Toda semana</option>
                  <option value={14}>A cada 2 semanas</option>
                  <option value={0}>Não repetir</option>
                </select>
              </label>
            </>
          )}
        </div>
        <div className="q">
          <span>Perguntas extras iniciais</span>
        </div>
        <p className="hint">Além do núcleo igual para todos. Dá para mudar depois, na ficha do paciente.</p>
        <div className="cfg">
          {biblioteca.map((p) => (
            <div className="exrow" key={p.id}>
              <label className="ck">
                <input
                  type="checkbox"
                  checked={marcadas.includes(p.id)}
                  onChange={(e) => setMarcadas((m) => (e.target.checked ? [...m, p.id] : m.filter((x) => x !== p.id)))}
                />{" "}
                {p.label} <span className="kind">{p.tipo === "yes_no" ? "sim/não" : "1 a 5"}</span>
              </label>
            </div>
          ))}
        </div>
        <p className="time">
          O registro vai levar cerca de <b>{segundos} segundos</b>.
          {segundos > 40 ? <span className="up"> Quanto mais longo o registro, maior o risco de a pessoa desistir.</span> : null}
        </p>
        <div className="srow">
          <button className="primary sm" onClick={gerar} disabled={pendente}>
            {pendente ? "Gerando…" : data && visto === quando ? "Gerar mesmo assim" : "Gerar convite"}
          </button>
          <span className={`msg${msg.erro ? " err" : ""}`} role="status">
            {msg.erro ?? (msg.token ? `Convite de ${msg.nome} criado. Envie o link:` : "")}
          </span>
        </div>
        {msg.token && msg.nome && <Compartilhar token={msg.token} nome={msg.nome} />}
        <p className="note">
          O link vale por 14 dias e serve uma vez. O paciente cria a conta, vê exatamente o que você vai ver e aceita. As
          notas pessoais dele e os assuntos que ele guardar para outro profissional nunca chegam a você.
        </p>
      </div>

      <div className="blk">
        <h4>
          Convites pendentes<small>{convites.length}</small>
        </h4>
        {convites.length ? (
          <ul className="held">
            {convites.map((c) => (
              <li key={c.id} style={{ display: "block" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                  <b>{c.patient_name}</b>
                  <button
                    className="mini warn"
                    disabled={pendente}
                    aria-label={`Cancelar o convite de ${c.patient_name}`}
                    onClick={() => cancelar(c)}
                  >
                    Cancelar
                  </button>
                </div>
                <Compartilhar token={c.token} nome={c.patient_name} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Nenhum convite esperando resposta.</p>
        )}
        {erroConvite && (
          <p className="err" role="alert">
            {erroConvite}
          </p>
        )}
      </div>
    </>
  );
}
