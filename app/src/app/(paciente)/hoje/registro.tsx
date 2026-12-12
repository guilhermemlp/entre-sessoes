"use client";

import { useEffect, useRef, useState } from "react";
import { salvarFrase, salvarValor } from "@/lib/dados/acoes-paciente";
import type { DadosPaciente, DiaRegistrado, Pergunta } from "@/lib/dados/paciente";
import { cap, dias, fmt, somar, DIAS_PARA_TRAS, type DataISO } from "@/lib/datas";

// Tela "Registro" de prototipo/index.html (section data-tab="reg"), com salvamento a cada toque.

type Status = { tipo: "idle" | "saving" | "ok" | "err"; msg: string };

const ehPersonalizada = (p: Pergunta) => /^c[0-9a-f]{32}$/.test(p.key);

// word() do protótipo: palavra do ponto, ou extremos para as perguntas extras.
function palavra(p: Pergunta, v: number | undefined) {
  if (v == null) return "";
  if (p.anchors) return p.anchors[v - 1] ?? "";
  return v === 1 ? cap(p.lo ?? "") : v === 5 ? cap(p.hi ?? "") : `${v} de 5`;
}

export function Registro({ dados }: { dados: DadosPaciente }) {
  const { hoje, nucleo, extras } = dados;
  const [dia, setDia] = useState<DataISO>(hoje);
  const [outro, setOutro] = useState(false);
  const [registros, setRegistros] = useState<Record<DataISO, DiaRegistrado>>(dados.registros);
  const [frase, setFrase] = useState(dados.registros[hoje]?.frase ?? "");
  const [status, setStatus] = useState<Status>({ tipo: "idle", msg: "" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const atual = registros[dia];
  const valor = (p: Pergunta) => atual?.v[p.id];
  const tem = !!atual && (Object.keys(atual.v).length > 0 || !!atual.frase);
  const nome = dia === hoje ? "hoje" : dia === somar(-1, hoje) ? "ontem" : "em " + fmt(dia);

  const salvo = () => {
    const h = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setStatus({ tipo: "ok", msg: dia === hoje ? `Salvo às ${h}. Até amanhã, se der.` : `Salvo o registro de ${fmt(dia)} às ${h}.` });
  };

  const marcarLocal = (muda: (d: DiaRegistrado) => DiaRegistrado) =>
    setRegistros((r) => ({ ...r, [dia]: muda(r[dia] ?? { v: {}, frase: "", em: hoje }) }));

  async function tocar(p: Pergunta, v: number) {
    marcarLocal((d) => ({ ...d, v: { ...d.v, [p.id]: v } }));
    setStatus({ tipo: "saving", msg: "Salvando…" });
    const r = await salvarValor(dia, p.id, v);
    if (r.ok) salvo();
    else setStatus({ tipo: "err", msg: r.erro });
  }

  async function gravarFrase(texto: string, data = dia) {
    clearTimeout(timer.current);
    if ((registros[data]?.frase ?? "") === texto.trim()) return;
    setRegistros((r) => ({ ...r, [data]: { ...(r[data] ?? { v: {}, frase: "", em: hoje }), frase: texto.trim() } }));
    setStatus({ tipo: "saving", msg: "Salvando…" });
    const r = await salvarFrase(data, texto);
    if (r.ok) salvo();
    else setStatus({ tipo: "err", msg: r.erro });
  }

  // Ao trocar de dia, grava a frase pendente do dia anterior e carrega a do novo.
  function irPara(d: DataISO, ehOutro: boolean) {
    if (frase.trim() !== (registros[dia]?.frase ?? "")) void gravarFrase(frase, dia);
    setDia(d);
    setOutro(ehOutro);
    setFrase(registros[d]?.frase ?? "");
    setStatus({ tipo: "idle", msg: "" });
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const sono = valor(nucleo.sono);
  const faltam = Array.from({ length: 14 }, (_, i) => somar(-2 - i, hoje)).filter((d) => !registros[d]);

  const escala = (p: Pergunta) => (
    <div key={p.id}>
      <div className="q">
        <span>{p.label}</span>
        <span className="val" aria-live="polite">
          {palavra(p, valor(p))}
        </span>
      </div>
      <div className="seg scale" role="group" aria-label={p.label}>
        {[1, 2, 3, 4, 5].map((v) => (
          <button key={v} type="button" aria-pressed={valor(p) === v} onClick={() => tocar(p, v)}>
            {v}
          </button>
        ))}
      </div>
      <div className="ends">
        <span>{p.lo}</span>
        <span>{p.hi}</span>
      </div>
    </div>
  );

  const simNao = (p: Pergunta) => (
    <div key={p.id}>
      <div className="q">
        <span>
          {p.label}
          {ehPersonalizada(p) ? "" : " hoje?"}
        </span>
      </div>
      <div className="seg yn" style={{ ["--n" as string]: 2 }} role="group" aria-label={p.label}>
        <button type="button" aria-pressed={valor(p) === 0} onClick={() => tocar(p, 0)}>
          Não
        </button>
        <button type="button" aria-pressed={valor(p) === 1} onClick={() => tocar(p, 1)}>
          Sim
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="colunas tres">
        <div className="coluna">
          <div className="card">
            <h3>Como foi o dia?</h3>
            <div className="pill" role="group" aria-label="Dia do registro" style={{ marginTop: 10 }}>
              <button type="button" aria-pressed={!outro && dia === hoje} onClick={() => irPara(hoje, false)}>
                Hoje
              </button>
              <button type="button" aria-pressed={!outro && dia === somar(-1, hoje)} onClick={() => irPara(somar(-1, hoje), false)}>
                Ontem
              </button>
              <button type="button" aria-pressed={outro} onClick={() => irPara(faltam[0] ?? somar(-2, hoje), true)}>
                Outro dia
              </button>
            </div>
            {outro && (
              <div className="other">
                <label className="hint" htmlFor="otherDate">
                  Qual dia? Até 4 semanas atrás.
                </label>
                <input
                  type="date"
                  id="otherDate"
                  value={dia}
                  max={hoje}
                  min={somar(-DIAS_PARA_TRAS, hoje)}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) return;
                    const n = Math.max(-DIAS_PARA_TRAS, Math.min(0, dias(v, hoje)));
                    irPara(somar(n, hoje), true);
                  }}
                />
                {faltam.length > 0 && (
                  <div>
                    <p className="hint" style={{ marginTop: 6 }}>
                      Dias sem registro nas últimas duas semanas
                    </p>
                    <div className="miss-list">
                      {faltam.map((d) => (
                        <button key={d} type="button" aria-pressed={d === dia} onClick={() => irPara(d, true)}>
                          {fmt(d)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <p className={`status${tem ? " done" : ""}`}>
              {tem
                ? `Você já registrou ${nome}. Pode ajustar se quiser.`
                : outro
                  ? `Registrando ${nome}. Responda como você lembra daquele dia.`
                  : "Leva uns 25 segundos. Se esquecer, dá para registrar outro dia."}
            </p>
          </div>

          <div className="card">
            <h3>Sua noite</h3>
            <div className="q">
              <span>Horas de sono</span>
            </div>
            <div className="step">
              <button type="button" aria-label="Menos uma hora" onClick={() => tocar(nucleo.sono, sono == null ? 7 : Math.max(0, sono - 1))}>
                −
              </button>
              <output aria-live="polite" className={sono == null ? "vazio" : undefined}>
                {sono == null ? "Toque em − ou +" : `${sono} h`}
              </output>
              <button type="button" aria-label="Mais uma hora" onClick={() => tocar(nucleo.sono, sono == null ? 7 : Math.min(14, sono + 1))}>
                +
              </button>
            </div>
            <div className="q">
              <span>Como acordou?</span>
            </div>
            <div className="seg" style={{ ["--n" as string]: 3 }} role="group" aria-label="Como acordou">
              {(nucleo.acordou.anchors ?? []).map((txt, i) => (
                <button key={txt} type="button" aria-pressed={valor(nucleo.acordou) === i + 1} onClick={() => tocar(nucleo.acordou, i + 1)}>
                  {txt}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="coluna">
          <div className="card">
            <h3>Como você está</h3>
            {[nucleo.humor, nucleo.energia, nucleo.ansiedade].map(escala)}
          </div>

          <div className="card">
            <h3>Remédio</h3>
            <div className="seg" style={{ ["--n" as string]: 3, marginTop: 10 }} role="group" aria-label="Remédio">
              {(nucleo.remedio.anchors ?? []).map((txt, i) => (
                <button key={txt} type="button" aria-pressed={valor(nucleo.remedio) === i + 1} onClick={() => tocar(nucleo.remedio, i + 1)}>
                  {txt}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="coluna">
          {extras.length > 0 && (
            <div className="card">
              <h3>Pedido pelo seu profissional</h3>
              {extras.map((p) => (p.tipo === "yes_no" ? simNao(p) : escala(p)))}
            </div>
          )}

          <div className="card">
            <h3>
              <label htmlFor="evento">Algo marcou o dia?</label>
            </h3>
            <p className="hint" style={{ marginBottom: 10 }}>
              Opcional. Uma frase basta.
            </p>
            <input
              type="text"
              id="evento"
              maxLength={1000}
              placeholder="Ex.: conversa difícil com minha irmã"
              value={frase}
              onChange={(e) => {
                const t = e.target.value;
                setFrase(t);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => void gravarFrase(t), 1200);
              }}
              onBlur={() => void gravarFrase(frase)}
            />
          </div>

          <p className="help">
            Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU). Este app não acompanha em tempo real.
          </p>
        </div>
      </div>

      <div className="savebar">
        <p className={`status${status.tipo === "ok" ? " done" : status.tipo === "err" ? " err" : ""}`} role="status" style={{ minHeight: 24 }}>
          {status.msg || "Cada toque é salvo na hora."}
        </p>
      </div>
    </>
  );
}
