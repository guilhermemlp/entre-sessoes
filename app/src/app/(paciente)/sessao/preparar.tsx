"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { useRascunho } from "@/components/usar-rascunho";
import { separarAnotacoes, type Anotacao, type VinculoDoPaciente } from "@/lib/assuntos";
import { apagarAnotacao, compartilharAnotacao, editarAnotacao, guardarAnotacao, type Destino } from "@/lib/dados/acoes-paciente";
import { cap, fmt } from "@/lib/datas";

// Sem internet a chamada nem responde: avisa e mantém o que a pessoa escreveu.
const semResposta = () => ({ ok: false as const, erro: "Não salvou. Confira a conexão e tente de novo." });

type Props = { dono: string; notas: Anotacao[]; vinculos: VinculoDoPaciente[] };

// Duas áreas que nunca se misturam: o que vai para a sessão de um profissional e o que é só da pessoa.
export function Preparar({ dono, notas, vinculos }: Props) {
  const { semDestino, pendentes, anteriores, privadas } = separarAnotacoes(notas, vinculos);
  const ativos = vinculos.filter((v) => v.ativo);
  // Só recebe assunto quem a pessoa deixou ver os assuntos.
  const destinos = ativos.filter((v) => v.ve.assuntos);
  const [para, setPara] = useState<string | null>(null);
  const unico = destinos.length === 1 ? destinos[0] : null;
  const escolhido = unico ?? destinos.find((v) => v.id === para) ?? null;

  const quemVe = (n: Anotacao) => {
    if (!n.vinculo) return "ninguém vê ainda";
    const v = vinculos.find((x) => x.id === n.vinculo);
    if (!v) return "";
    return `com ${v.profissional}${!v.ativo ? " (encerrado)" : v.ve.assuntos ? "" : " (não está vendo os assuntos)"}`;
  };
  const detalhe = (n: Anotacao) => [quemVe(n), fmt(n.date)].filter(Boolean).join(" · ");

  return (
    <div className="colunas">
      <section className="card" aria-labelledby="t-assuntos">
        <h3 id="t-assuntos">Assuntos para conversar</h3>
        <p>
          <span className="tag">
            {unico
              ? `Compartilhado com ${unico.profissional}`
              : destinos.length
                ? "Compartilhado com quem você escolher"
                : ativos.length
                  ? "Ninguém está vendo"
                  : "Para compartilhar"}
          </span>
        </p>
        {ativos.length === 0 && (
          <p className="hint">
            Você ainda não tem profissional vinculado. Ninguém vê o que você anotar; quando vincular um, você escolhe o que
            compartilhar.
          </p>
        )}
        {ativos.length > 0 && destinos.length === 0 && (
          <p className="hint">Você desligou os assuntos no Perfil. O que anotar aqui fica só com você até ligar de novo.</p>
        )}
        {semDestino.length > 0 && destinos.length > 0 && (
          <p className="hint">Há assuntos que ninguém vê ainda. Compartilhe os que quiser levar para uma sessão.</p>
        )}
        <Lista
          notas={[...semDestino, ...pendentes]}
          detalhe={detalhe}
          destinos={destinos}
          vazio="Nenhum assunto anotado para a próxima sessão."
        />
        <Escrever
          dono={dono}
          campo="assunto"
          rotulo="Novo assunto"
          exemplo="Ex.: quero falar sobre o trabalho"
          botao="Guardar assunto"
          destino={destinos.length && !escolhido ? null : { privada: false, vinculo: escolhido?.id ?? null }}
          faltaDestino="Escolha para qual sessão é este assunto."
          guardado={escolhido ? `Guardado. ${escolhido.profissional} já pode ver.` : "Guardado."}
          aoGuardar={() => setPara(null)}
        >
          {destinos.length > 1 && (
            <div className="escolha" role="group" aria-label="Para a sessão com">
              <p className="hint">Para a sessão com:</p>
              {destinos.map((v) => (
                <button key={v.id} type="button" aria-pressed={para === v.id} onClick={() => setPara(v.id)}>
                  <b>{v.profissional}</b>
                  <span>{v.data ? `${fmt(v.data)} às ${v.hora}` : "sem data marcada"}</span>
                </button>
              ))}
              <p className="hint">{escolhido ? `Só ${escolhido.profissional} vai ver.` : "Só quem você escolher vai ver."}</p>
            </div>
          )}
        </Escrever>
        {anteriores.length > 0 && (
          <details className="mais">
            <summary>Assuntos de sessões anteriores ({anteriores.length})</summary>
            <Lista notas={anteriores} detalhe={detalhe} vazio="" />
          </details>
        )}
      </section>

      <section className="card privado" aria-labelledby="t-notas">
        <h3 id="t-notas">Notas pessoais</h3>
        <p>
          <span className="tag priv">Só você</span>
        </p>
        <p className="hint">Nenhum profissional vê o que está aqui.</p>
        <Lista notas={privadas} detalhe={(n) => fmt(n.date)} vazio="Nenhuma nota ainda." />
        <Escrever
          dono={dono}
          campo="nota"
          rotulo="Nova nota"
          exemplo="Escreva o que quiser organizar"
          botao="Guardar nota"
          destino={{ privada: true }}
          guardado="Guardado. Só você vê."
        />
      </section>
    </div>
  );
}

function Escrever(p: {
  dono: string;
  // Nome do rascunho.
  campo: string;
  rotulo: string;
  exemplo: string;
  botao: string;
  destino: Destino | null;
  faltaDestino?: string;
  guardado: string;
  aoGuardar?: () => void;
  children?: ReactNode;
}) {
  const router = useRouter();
  const id = useId();
  const campo = useRef<HTMLTextAreaElement>(null);
  const { texto, mudar, enviado } = useRascunho(p.dono, p.campo);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();

  const guardar = () => {
    if (!texto.trim()) return campo.current?.focus();
    const { destino, guardado } = p;
    if (!destino) return setAviso({ erro: true, texto: p.faltaDestino ?? "" });
    iniciar(async () => {
      const r = await guardarAnotacao(texto, destino).catch(semResposta);
      if (!r.ok) return setAviso({ erro: true, texto: r.erro });
      setAviso({ erro: false, texto: guardado });
      enviado(texto);
      p.aoGuardar?.();
      router.refresh();
    });
  };

  return (
    <form
      className="escrever"
      onSubmit={(e) => {
        e.preventDefault();
        guardar();
      }}
    >
      <label htmlFor={id}>{p.rotulo}</label>
      <textarea
        id={id}
        ref={campo}
        maxLength={1000}
        placeholder={p.exemplo}
        value={texto}
        readOnly={salvando}
        onChange={(e) => {
          mudar(e.target.value);
          setAviso(null);
        }}
      />
      {p.children}
      <button className="primary" disabled={salvando}>
        {salvando ? "Guardando…" : p.botao}
      </button>
      <p role="status" className={aviso?.erro ? "err" : "status done"}>
        {aviso?.texto}
      </p>
    </form>
  );
}

type PropsDaLista = {
  notas: Anotacao[];
  detalhe: (n: Anotacao) => string;
  vazio: string;
  // Profissionais para quem o assunto ainda pode ir. Sem isto, quem vê não muda.
  destinos?: VinculoDoPaciente[];
};

function Lista({ notas, detalhe, vazio, destinos = [] }: PropsDaLista) {
  if (!notas.length) return <p className="empty">{vazio}</p>;
  return (
    <ul className="notes">
      {notas.map((n) => (
        <Item key={n.id} nota={n} detalhe={cap(detalhe(n))} destinos={destinos.filter((v) => v.id !== n.vinculo)} />
      ))}
    </ul>
  );
}

function Item({ nota, detalhe, destinos }: { nota: Anotacao; detalhe: string; destinos: VinculoDoPaciente[] }) {
  const router = useRouter();
  const [modo, setModo] = useState<"ler" | "editar" | "apagar" | "enviar">("ler");
  const [texto, setTexto] = useState(nota.text);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const abrir = (m: typeof modo) => {
    setTexto(nota.text);
    setErro("");
    setModo(m);
  };
  const rodar = (acao: () => ReturnType<typeof apagarAnotacao>) =>
    iniciar(async () => {
      const r = await acao().catch(semResposta);
      if (!r.ok) return setErro(r.erro);
      setModo("ler");
      router.refresh();
    });

  return (
    <li>
      {modo === "editar" ? (
        <textarea aria-label="Editar texto" autoFocus maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} />
      ) : (
        <p className="texto">{nota.text}</p>
      )}
      <small>{detalhe}</small>
      {modo === "apagar" && <p className="hint">Apagar esta anotação? Não dá para desfazer.</p>}
      {modo === "enviar" && (
        <div className="escolha" role="group" aria-label="Compartilhar com">
          <p className="hint">
            {nota.vinculo ? "Quem vê hoje deixa de ver. Passar para a sessão com:" : "Depois de compartilhar, essa pessoa passa a ver."}
          </p>
          {destinos.map((v) => (
            <button key={v.id} type="button" disabled={pendente} onClick={() => rodar(() => compartilharAnotacao(nota.id, v.id))}>
              <b>{v.profissional}</b>
              <span>{v.data ? `${fmt(v.data)} às ${v.hora}` : "sem data marcada"}</span>
            </button>
          ))}
        </div>
      )}
      <div className="acts">
        {modo === "ler" ? (
          <>
            {destinos.length > 0 && (
              <button type="button" className="alink" aria-label={`${nota.vinculo ? "Mudar sessão" : "Compartilhar"}: ${nota.text}`} onClick={() => abrir("enviar")}>
                {nota.vinculo ? "Mudar sessão" : "Compartilhar"}
              </button>
            )}
            <button type="button" className="alink" aria-label={`Editar: ${nota.text}`} onClick={() => abrir("editar")}>
              Editar
            </button>
            <button type="button" className="alink" aria-label={`Apagar: ${nota.text}`} onClick={() => abrir("apagar")}>
              Apagar
            </button>
          </>
        ) : (
          <>
            <button type="button" className="mini" disabled={pendente} onClick={() => abrir("ler")}>
              {modo === "apagar" ? "Manter" : "Cancelar"}
            </button>
            {modo === "enviar" ? null : modo === "editar" ? (
              <button type="button" className="primary sm" disabled={pendente} onClick={() => rodar(() => editarAnotacao(nota.id, texto))}>
                {pendente ? "Salvando…" : "Salvar"}
              </button>
            ) : (
              <button type="button" className="mini warn" disabled={pendente} onClick={() => rodar(() => apagarAnotacao(nota.id))}>
                {pendente ? "Apagando…" : "Apagar"}
              </button>
            )}
          </>
        )}
      </div>
      {erro && (
        <p className="err" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}
