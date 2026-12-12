"use client";

import { useEffect, useRef, useState } from "react";
import { salvarFrase, salvarValor } from "@/lib/dados/acoes-paciente";
import type { DadosPaciente, DiaRegistrado, Pergunta } from "@/lib/dados/paciente";
import { cap, dias, fmt, somar, DIAS_PARA_TRAS, type DataISO } from "@/lib/datas";
import { juntarNomes } from "@/lib/assuntos";
import { juntarPerguntas, type PerguntaJunta } from "@/lib/perguntas";
import { rascunhos, type Resposta } from "@/lib/rascunho";
import { guardarCopia } from "@/lib/copia";
import { criarSalvamento, type Situacao } from "@/lib/salvamento";

// O registro do dia, com salvamento a cada toque. O que é opcional fica recolhido.

const ehPersonalizada = (p: Pergunta) => /^c[0-9a-f]{32}$/.test(p.key);

// word() do protótipo: palavra do ponto, ou extremos para as perguntas extras.
function palavra(p: Pergunta, v: number | undefined) {
  if (v == null) return "";
  if (p.anchors) return p.anchors[v - 1] ?? "";
  return v === 1 ? cap(p.lo ?? "") : v === 5 ? cap(p.hi ?? "") : `${v} de 5`;
}

export function Registro({ dados, semInternet = false }: { dados: DadosPaciente; semInternet?: boolean }) {
  const { dono, hoje, nucleo, extras } = dados;
  const nomesQueVeem = (item: "registros" | "frase") =>
    juntarNomes(dados.vinculos.filter((v) => v.ativo && v.ve[item]).map((v) => v.profissional));
  const quemVe = nomesQueVeem("registros");
  const quemVeFrase = nomesQueVeem("frase");
  const [dia, setDia] = useState<DataISO>(hoje);
  const [outro, setOutro] = useState(false);
  const [registros, setRegistros] = useState<Record<DataISO, DiaRegistrado>>(dados.registros);
  const [frase, setFrase] = useState(dados.registros[hoje]?.frase ?? "");
  const [situacao, setSituacao] = useState<(Situacao & { hora?: string }) | null>(null);
  const [salvamento] = useState(() =>
    criarSalvamento((s) =>
      setSituacao({ ...s, hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }),
    ),
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const recuperado = useRef(false);

  // Cada envio passa por aqui: só sai do rascunho o que o banco confirmou.
  const enviarValor = (r: Resposta) => {
    rascunhos(dono).esperar(r);
    void salvamento.salvar(`${r.dia}:${r.ids.join()}`, async () => {
      const resultado = await salvarValor(r.dia, r.ids, r.v);
      if (resultado.ok) rascunhos(dono).chegou(r);
      return resultado;
    });
  };
  const enviarFrase = (data: DataISO, texto: string) =>
    void salvamento.salvar(`${data}:frase`, async () => {
      const resultado = await salvarFrase(data, texto);
      if (resultado.ok) rascunhos(dono).confirmar(`frase:${data}`, texto);
      return resultado;
    });

  // Ao voltar, reenvia o que tinha ficado sem confirmação.
  useEffect(() => {
    if (recuperado.current) return;
    recuperado.current = true;
    queueMicrotask(() => {
      const guarda = rascunhos(dono);
      for (const r of guarda.respostas()) {
        if (dias(r.dia, hoje) < -DIAS_PARA_TRAS) continue;
        setRegistros((todos) => {
          const d = todos[r.dia] ?? { v: {}, frase: "", em: hoje };
          return { ...todos, [r.dia]: { ...d, v: { ...d.v, ...Object.fromEntries(r.ids.map((id) => [id, r.v])) } } };
        });
        enviarValor(r);
      }
      for (let i = 0; i <= DIAS_PARA_TRAS; i++) {
        const data = somar(-i, hoje);
        const texto = guarda.ler(`frase:${data}`);
        if (!texto) continue;
        setRegistros((todos) => ({ ...todos, [data]: { ...(todos[data] ?? { v: {}, em: hoje }), frase: texto.trim() } }));
        if (data === hoje) setFrase(texto);
        enviarFrase(data, texto);
      }
    });
    // Roda uma vez, ao abrir a tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O que a tela mostra fica no aparelho, para abrir sem internet.
  useEffect(() => guardarCopia({ ...dados, registros }), [dados, registros]);

  // A conexão voltou: envia o que falhou sem esperar o toque.
  useEffect(() => {
    const reenviar = () => void salvamento.tentarDeNovo();
    window.addEventListener("online", reenviar);
    return () => window.removeEventListener("online", reenviar);
  }, [salvamento]);

  // Fechar a aba perderia o que ainda não chegou. Sem internet fica guardado, e a tela vai sozinha para o app.
  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => {
      if (!semInternet && salvamento.pendente()) e.preventDefault();
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [salvamento, semInternet]);

  const atual = registros[dia];
  const valor = (p: Pergunta) => atual?.v[p.id];
  const tem = !!atual && (Object.keys(atual.v).length > 0 || !!atual.frase);
  const nome = dia === hoje ? "hoje" : dia === somar(-1, hoje) ? "ontem" : "em " + fmt(dia);

  const falhou = situacao?.tipo === "falhou";
  const desligado = semInternet || (falhou && !navigator.onLine);
  // A chave de cada resposta começa pelo dia a que ela se refere.
  const mensagem = () => {
    if (!situacao) return semInternet ? "Sem internet: o que você tocar fica guardado neste aparelho." : "Cada toque é salvo na hora.";
    if (situacao.tipo === "falhou" && desligado) return "Guardado neste aparelho. Vai ser enviado quando a conexão voltar.";
    if (situacao.tipo === "salvando") return "Salvando…";
    if (situacao.tipo === "falhou")
      return situacao.quantas === 1
        ? "Uma resposta não foi salva. Confira a conexão."
        : `${situacao.quantas} respostas não foram salvas. Confira a conexão.`;
    const d = situacao.chave.slice(0, 10);
    return d === hoje ? `Salvo às ${situacao.hora}. Até amanhã, se der.` : `Salvo o registro de ${fmt(d)} às ${situacao.hora}.`;
  };

  const marcarLocal = (muda: (d: DiaRegistrado) => DiaRegistrado) =>
    setRegistros((r) => ({ ...r, [dia]: muda(r[dia] ?? { v: {}, frase: "", em: hoje }) }));

  // ids: a pergunta e as iguais a ela, pedidas por outro profissional.
  function tocar(p: Pergunta, v: number, ids = [p.id]) {
    marcarLocal((d) => ({ ...d, v: { ...d.v, ...Object.fromEntries(ids.map((id) => [id, v])) } }));
    enviarValor({ dia, ids, v });
  }

  function gravarFrase(texto: string, data = dia) {
    clearTimeout(timer.current);
    if ((registros[data]?.frase ?? "") === texto.trim()) return;
    setRegistros((r) => ({ ...r, [data]: { ...(r[data] ?? { v: {}, frase: "", em: hoje }), frase: texto.trim() } }));
    enviarFrase(data, texto);
  }

  // Ao trocar de dia, grava a frase pendente do dia anterior e carrega a do novo.
  function irPara(d: DataISO, ehOutro: boolean) {
    gravarFrase(frase, dia);
    setDia(d);
    setOutro(ehOutro);
    setFrase(registros[d]?.frase ?? "");
    // Uma resposta que falhou continua avisada, mesmo em outro dia.
    if (!salvamento.pendente()) setSituacao(null);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const sono = valor(nucleo.sono);
  const perguntasExtras = juntarPerguntas(extras);
  const respondido = (j: PerguntaJunta) => j.ids.map((id) => atual?.v[id]).find((v) => v != null);
  const respondidas = perguntasExtras.filter((j) => respondido(j) != null).length;
  // Um bloco para cada combinação de quem pediu.
  const blocos = new Map<string, PerguntaJunta[]>();
  for (const j of perguntasExtras) {
    const nomes = juntarNomes(j.de);
    blocos.set(nomes, [...(blocos.get(nomes) ?? []), j]);
  }
  const faltam = Array.from({ length: 14 }, (_, i) => somar(-2 - i, hoje)).filter((d) => !registros[d]);

  const escala = (p: Pergunta, marcado = valor(p), ids?: string[]) => (
    <div key={p.id}>
      <div className="q">
        <span>{p.label}</span>
        <span className="val" aria-live="polite">
          {palavra(p, marcado)}
        </span>
      </div>
      {/* Barra: preenche até o ponto escolhido. */}
      <div className="seg barra" role="group" aria-label={p.label}>
        {[1, 2, 3, 4, 5].map((v) => (
          <button key={v} type="button" className={marcado != null && v < marcado ? "ate" : undefined} aria-pressed={marcado === v} onClick={() => tocar(p, v, ids)}>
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

  const simNao = (p: Pergunta, marcado: number | undefined, ids: string[]) => (
    <div key={p.id}>
      <div className="q">
        <span>
          {p.label}
          {ehPersonalizada(p) ? "" : " hoje?"}
        </span>
      </div>
      <div className="seg yn" style={{ ["--n" as string]: 2 }} role="group" aria-label={p.label}>
        <button type="button" aria-pressed={marcado === 0} onClick={() => tocar(p, 0, ids)}>
          Não
        </button>
        <button type="button" aria-pressed={marcado === 1} onClick={() => tocar(p, 1, ids)}>
          Sim
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="colunas tres">
        <div className="coluna">
          <div className="dia">
            <h3 className="sr">Que dia você quer registrar?</h3>
            <div className="pill" role="group" aria-label="Dia do registro">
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
            <p className={`status${tem && !falhou ? " done" : ""}`}>
              {falhou
                ? desligado
                  ? "Há respostas guardadas só neste aparelho, por enquanto."
                  : "Ainda há respostas que não foram salvas."
                : tem
                  ? `Você já registrou ${nome}. Pode ajustar se quiser.`
                  : outro
                    ? `Registrando ${nome}. Responda como você lembra daquele dia.`
                    : "Leva uns 25 segundos. Pule o que quiser."}
            </p>
          </div>

          <div className="card">
            <h3>1. Sono</h3>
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
            <div className="seg chips tons" style={{ ["--n" as string]: 3 }} role="group" aria-label="Como acordou">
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
            <h3>2. Como estou</h3>
            {[nucleo.humor, nucleo.energia, nucleo.ansiedade].map((p) => escala(p))}
          </div>

          <details className="card dobra">
            <summary>
              <div>
                <h3>3. Medicação</h3>
                <small>{palavra(nucleo.remedio, valor(nucleo.remedio)) || "Abrir registro opcional"}</small>
              </div>
            </summary>
            <div className="seg chips" style={{ ["--n" as string]: 3, marginTop: 14 }} role="group" aria-label="Medicação">
              {(nucleo.remedio.anchors ?? []).map((txt, i) => (
                <button key={txt} type="button" aria-pressed={valor(nucleo.remedio) === i + 1} onClick={() => tocar(nucleo.remedio, i + 1)}>
                  {txt}
                </button>
              ))}
            </div>
          </details>
        </div>
        <div className="coluna">
          {perguntasExtras.length > 0 && (
            <details className="card dobra">
              <summary>
                <div>
                  <h3>4. Perguntas adicionais</h3>
                  <small>Definidas com seu profissional</small>
                </div>
                <span>
                  {respondidas} de {perguntasExtras.length}
                  <span className="sr"> respondidas</span>
                </span>
              </summary>
              {[...blocos].map(([nomes, lista]) => (
                <section key={nomes} aria-label={`Pedidas por ${nomes}`}>
                  <p className="hint quem-pediu">Pedidas por {nomes}</p>
                  {lista.map((j) =>
                    j.pergunta.tipo === "yes_no" ? simNao(j.pergunta, respondido(j), j.ids) : escala(j.pergunta, respondido(j), j.ids),
                  )}
                </section>
              ))}
            </details>
          )}

          <div className="card">
            <h3>
              <label htmlFor="evento">{perguntasExtras.length > 0 ? 5 : 4}. Algo marcou o dia?</label>
            </h3>
            <p className="hint" style={{ marginBottom: 10 }}>
              Opcional. Uma frase basta.
              {quemVeFrase !== quemVe && (quemVeFrase ? ` Quem vê esta frase: ${quemVeFrase}.` : " Só você vê esta frase.")}
            </p>
            <textarea
              id="evento"
              maxLength={1000}
              placeholder="Escreva algo que queira lembrar ou conversar…"
              value={frase}
              onChange={(e) => {
                const t = e.target.value;
                setFrase(t);
                rascunhos(dono).guardar(`frase:${dia}`, t);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => gravarFrase(t), 1200);
              }}
              onBlur={() => gravarFrase(frase)}
            />
          </div>

          <p className="quem-ve">
            {quemVe ? (
              <>
                <span className="tag">Compartilhado</span> Quem vê este registro: <b>{quemVe}</b>.
              </>
            ) : (
              <>
                <span className="tag priv">Só você</span> Ninguém mais vê os números deste registro por enquanto.
              </>
            )}
          </p>
          <p className="help">
            Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU). Este app não acompanha em tempo real.
          </p>
        </div>
      </div>

      {/* Sem internet não há menu embaixo. */}
      <div className="savebar" style={semInternet ? { bottom: 0 } : undefined}>
        <p
          className={`status${situacao?.tipo === "salvo" ? " done" : falhou ? " err" : ""}`}
          role="status"
          style={{ minHeight: 24 }}
        >
          {mensagem()}
        </p>
        {falhou && !semInternet && (
          <button type="button" className="ghost" onClick={() => void salvamento.tentarDeNovo()}>
            Tentar de novo
          </button>
        )}
      </div>
    </>
  );
}
