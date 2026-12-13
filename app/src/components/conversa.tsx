"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { enviarMensagem, marcarLidas } from "@/lib/dados/acoes-mensagens";
import type { ConversaAberta, Trecho } from "@/lib/dados/mensagens";
import { hojeNoFuso } from "@/lib/datas";
import { juntar, porDia, MAXIMO } from "@/lib/mensagens";
import { rascunhos } from "@/lib/rascunho";
import { useRascunho } from "./usar-rascunho";

// Conversa entre paciente e profissional, igual dos dois lados. Não mostra "online", "digitando" nem "visto",
// e nada do que foi enviado se apaga ou edita.

const INTERVALO = 10_000;

type Props = { dono: string; inicial: ConversaAberta; com: string; lado: "paciente" | "profissional" };

export function Conversa({ dono, inicial, com, lado }: Props) {
  const { linkId, timezone } = inicial;
  const router = useRouter();
  const [mensagens, setMensagens] = useState(inicial.mensagens);
  const [haAntes, setHaAntes] = useState(inicial.haMais);
  const [fechou, setFechou] = useState(false);
  const [hoje, setHoje] = useState(inicial.hoje);
  const [semNovas, setSemNovas] = useState(false);
  const [abaixo, setAbaixo] = useState(false);
  const [erroAntes, setErroAntes] = useState("");
  const [buscandoAntes, setBuscandoAntes] = useState(false);
  const rascunho = `mensagem:${lado}:${linkId}`;
  const { texto, mudar, enviado } = useRascunho(dono, rascunho);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  // Até onde a busca já foi. Só a busca avança: uma mensagem enviada daqui pode passar à frente de outra que ainda não chegou.
  const cursor = useRef(inicial.mensagens.at(-1)?.id ?? 0);
  const buscando = useRef(false);
  const noFim = useRef(true);
  const irAoFim = useRef(false);
  const alturaAntes = useRef<number | null>(null);
  const lidaAte = useRef(inicial.naoLidas > 0 ? 0 : (inicial.mensagens.findLast((m) => !m.minha)?.id ?? 0));

  const encerrada = inicial.encerrada || fechou;

  const buscar = useCallback(async () => {
    if (buscando.current) return;
    buscando.current = true;
    try {
      for (let mais = true; mais; ) {
        const r = await fetch(`/api/mensagens/${linkId}?depois=${cursor.current}`, { cache: "no-store" });
        // Saiu da conta ou perdeu o acesso: a própria página decide para onde ir.
        if (r.status === 401 || r.status === 404) return router.refresh();
        if (!r.ok) throw new Error(String(r.status));
        const t = (await r.json()) as Trecho;
        const ultima = t.mensagens.at(-1);
        if (ultima) {
          cursor.current = ultima.id;
          setMensagens((m) => juntar(m, t.mensagens));
        }
        if (t.encerrada) setFechou(true);
        mais = t.haMais;
      }
      setHoje(hojeNoFuso(timezone));
      setSemNovas(false);
    } catch {
      setSemNovas(true);
    } finally {
      buscando.current = false;
    }
  }, [linkId, timezone, router]);

  // Busca ao abrir, ao voltar para o app e de tempos em tempos, só com a conversa à vista.
  useEffect(() => {
    if (encerrada) return;
    const seVisivel = () => {
      if (document.visibilityState === "visible") void buscar();
    };
    seVisivel();
    const relogio = setInterval(seVisivel, INTERVALO);
    document.addEventListener("visibilitychange", seVisivel);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", seVisivel);
    };
  }, [buscar, encerrada]);

  // O que chegou e está à vista conta como lido, só para o número de quem lê.
  const recebida = mensagens.findLast((m) => !m.minha)?.id ?? 0;
  useEffect(() => {
    const marcar = () => {
      if (document.visibilityState !== "visible" || recebida <= lidaAte.current) return;
      const anterior = lidaAte.current;
      lidaAte.current = recebida;
      marcarLidas(linkId, recebida)
        .catch(() => false)
        .then((ok) => {
          if (!ok) lidaAte.current = anterior;
        });
    };
    marcar();
    document.addEventListener("visibilitychange", marcar);
    return () => document.removeEventListener("visibilitychange", marcar);
  }, [linkId, recebida]);

  // Rolagem: abre no fim e acompanha o que chega, sem puxar quem está lendo mais acima.
  useLayoutEffect(() => {
    const el = lista.current;
    if (!el) return;
    if (alturaAntes.current !== null) {
      el.scrollTop += el.scrollHeight - alturaAntes.current;
      alturaAntes.current = null;
    } else if (noFim.current || irAoFim.current) {
      el.scrollTop = el.scrollHeight;
      irAoFim.current = false;
    } else {
      setAbaixo(true);
    }
  }, [mensagens]);

  const rolou = () => {
    const el = lista.current!;
    noFim.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    if (noFim.current) setAbaixo(false);
  };

  const verAnteriores = async () => {
    setBuscandoAntes(true);
    setErroAntes("");
    try {
      const r = await fetch(`/api/mensagens/${linkId}?antes=${mensagens[0].id}`, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const t = (await r.json()) as Trecho;
      if (t.mensagens.length) alturaAntes.current = lista.current?.scrollHeight ?? null;
      setMensagens((m) => juntar(m, t.mensagens));
      setHaAntes(t.haMais);
    } catch {
      setErroAntes("As mensagens anteriores não carregaram. Tente de novo.");
    } finally {
      setBuscandoAntes(false);
    }
  };

  const enviar = () => {
    if (!texto.trim()) {
      campo.current?.focus();
      return;
    }
    // A mesma chave para o mesmo texto: se o envio chegou e só a resposta se perdeu, repetir não duplica.
    // A chave fica junto do rascunho, para valer mesmo depois de sair da tela.
    const guarda = rascunhos(dono);
    const daVez = guarda.ler(`chave:${rascunho}`) || crypto.randomUUID();
    guarda.guardar(`chave:${rascunho}`, daVez);
    iniciar(async () => {
      const r = await enviarMensagem(linkId, daVez, texto).catch(() => ({
        ok: false as const,
        encerrada: false,
        erro: "A mensagem não foi enviada. Confira a conexão e tente de novo.",
      }));
      if (!r.ok) {
        setErro(r.erro);
        if (r.encerrada) router.refresh();
        return;
      }
      guarda.guardar(`chave:${rascunho}`, "");
      irAoFim.current = true;
      setErro("");
      enviado(texto);
      setMensagens((m) => juntar(m, [r.mensagem]));
      void buscar();
      // A lista de conversas mostra a última mensagem.
      router.refresh();
      campo.current?.focus();
    });
  };

  const dias = porDia(mensagens, timezone, hoje);

  return (
    <section className="conversa" aria-label={`Conversa com ${com}`}>
      <p className="conversa-aviso">
        {lado === "paciente" ? (
          <>
            A resposta pode demorar. Este não é um canal de emergência: se precisar de ajuda agora, ligue <b>188</b> (CVV, 24 h)
            ou <b>192</b> (SAMU).
          </>
        ) : (
          <>
            {com} vê aqui que a resposta pode demorar e que, em uma emergência, deve ligar <b>188</b> (CVV, 24 h) ou <b>192</b>{" "}
            (SAMU).
          </>
        )}
      </p>

      <div className="conversa-lista" ref={lista} onScroll={rolou} role="log" aria-label="Mensagens" tabIndex={0}>
        {haAntes && (
          <button className="ghost" onClick={verAnteriores} disabled={buscandoAntes}>
            {buscandoAntes ? "Carregando…" : "Ver mensagens anteriores"}
          </button>
        )}
        {erroAntes && (
          <p className="err" role="status">
            {erroAntes}
          </p>
        )}
        {dias.length === 0 && <p className="empty">Nenhuma mensagem ainda.</p>}
        {dias.map((d) => (
          <div key={d.data} className="conversa-dia">
            <h4>{d.titulo}</h4>
            <ul>
              {d.mensagens.map((m) => (
                <li key={m.id} className={m.minha ? "minha" : undefined}>
                  <span className="sr">{m.minha ? "Você" : com}: </span>
                  <p>{m.texto}</p>
                  <time dateTime={m.em}>{m.hora}</time>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {abaixo && (
        <button
          className="ghost conversa-abaixo"
          onClick={() => {
            lista.current!.scrollTop = lista.current!.scrollHeight;
            setAbaixo(false);
          }}
        >
          Ver mensagem nova
        </button>
      )}
      {semNovas && !encerrada && (
        <p className="hint" role="status">
          As mensagens novas não estão carregando. O app continua tentando.
        </p>
      )}

      {encerrada ? (
        <p className="conversa-fim">O compartilhamento foi encerrado. Só você continua podendo ler esta conversa.</p>
      ) : (
        <form
          className="conversa-escrever"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          {lado === "paciente" && <p className="hint quem-ve">Só você e {com} veem esta conversa.</p>}
          <label className="sr" htmlFor="mensagem">
            Mensagem para {com}
          </label>
          <textarea
            id="mensagem"
            ref={campo}
            rows={2}
            maxLength={MAXIMO}
            placeholder="Escreva uma mensagem"
            aria-describedby="mensagem-dica"
            value={texto}
            readOnly={enviando}
            onChange={(e) => {
              rascunhos(dono).guardar(`chave:${rascunho}`, "");
              mudar(e.target.value);
            }}
          />
          <button className={lado === "paciente" ? "primary sm largo" : "primary sm"} disabled={enviando}>
            {enviando ? "Enviando…" : lado === "paciente" ? `Enviar para ${com}` : "Enviar"}
          </button>
          <p className="hint" id="mensagem-dica">
            Depois de enviada, a mensagem não pode ser editada nem apagada.
          </p>
          {erro && (
            <p className="err" role="alert">
              {erro}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
