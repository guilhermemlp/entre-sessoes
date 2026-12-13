"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { Explicacao, Icone } from "@/components/icones";
import { useRascunho } from "@/components/usar-rascunho";
import { iniciais, juntarNomes, profissao, separarAnotacoes, type Anotacao, type VinculoDoPaciente } from "@/lib/assuntos";
import { apagarAnotacao, compartilharAnotacao, editarAnotacao, guardarAnotacao, type Destino } from "@/lib/dados/acoes-paciente";
import { dmy, fmt } from "@/lib/datas";

// Sem internet a chamada nem responde: avisa e mantém o que a pessoa escreveu.
const semResposta = () => ({ ok: false as const, erro: "Não salvou. Confira a conexão e tente de novo." });

// sessoes: o cartão que fecha a coluna da direita. ajuda: a faixa do fim da tela.
type Props = { dono: string; notas: Anotacao[]; vinculos: VinculoDoPaciente[]; sessoes: ReactNode };

// Duas áreas que nunca se misturam: o que vai para a sessão de um profissional e o que é só da pessoa.
export function Preparar({ dono, notas, vinculos, sessoes }: Props) {
  const { semDestino, pendentes, anteriores, privadas } = separarAnotacoes(notas, vinculos);
  const ativos = vinculos.filter((v) => v.ativo);
  // Só recebe assunto quem a pessoa deixou ver os assuntos.
  const destinos = ativos.filter((v) => v.ve.assuntos);
  const [para, setPara] = useState<string | null>(null);
  const unico = destinos.length === 1 ? destinos[0] : null;
  const escolhido = unico ?? destinos.find((v) => v.id === para) ?? null;

  const quemVe = (n: Anotacao) => {
    if (!n.vinculo) return "Ninguém vê ainda";
    const v = vinculos.find((x) => x.id === n.vinculo);
    if (!v) return "";
    if (!v.ativo) return `Era visível para ${v.profissional} (encerrado)`;
    return v.ve.assuntos ? `Visível para ${v.profissional}` : `${v.profissional} não está vendo os assuntos`;
  };
  const detalhe = (n: Anotacao) => [`Criado em ${dmy(n.date)}`, quemVe(n)].filter(Boolean).join(" • ");
  // O ponto é verde só quando alguém vê de fato.
  const visto = (n: Anotacao) => ativos.some((v) => v.id === n.vinculo && v.ve.assuntos);

  return (
    <div className="prep-grade">
      <div className="prep-col">
        <section className="card assuntos" aria-labelledby="t-assuntos">
          <div className="cab">
            <Icone nome="conversa" />
            <h3 id="t-assuntos">Assuntos para conversar</h3>
            <span className={destinos.length ? "selo" : "selo aberto"}>
              <Icone nome="cadeado" />
              <span>{destinos.length ? "Compartilhamento controlado" : ativos.length ? "Ninguém está vendo" : "Para compartilhar"}</span>
            </span>
          </div>
          {destinos.length > 0 && (
            <div className="sobre">
              Estes assuntos podem ser vistos apenas pelo profissional selecionado.{" "}
              <Explicacao id="sobre-assuntos" sobre="Quem vê os assuntos">
                {`${juntarNomes(destinos.map((v) => v.profissional))} só vê o que você anotar para essa pessoa. Dá para editar, mudar de sessão ou apagar depois.`}
              </Explicacao>
            </div>
          )}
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
            visto={visto}
            destinos={destinos}
            vazio="Nenhum assunto anotado para a próxima sessão."
          />
          <Escrever
            dono={dono}
            campo="assunto"
            rotulo="Novo assunto"
            exemplo="O que você gostaria de conversar?"
            botao="Guardar assunto"
            destino={destinos.length && !escolhido ? null : { privada: false, vinculo: escolhido?.id ?? null }}
            faltaDestino="Escolha para qual sessão é este assunto."
            guardado={escolhido ? `Guardado. ${escolhido.profissional} já pode ver.` : "Guardado."}
            aoGuardar={() => setPara(null)}
          >
            {unico && (
              <div className="com">
                <p className="rotulo">Profissional</p>
                <div className="caixa">
                  <Pessoa vinculo={unico} />
                </div>
              </div>
            )}
            {destinos.length > 1 && <Escolher destinos={destinos} escolhido={escolhido} escolher={setPara} />}
          </Escrever>
        </section>

        <details className="card anteriores">
          <summary>
            <Icone nome="relogio" />
            <span>Assuntos de sessões anteriores{anteriores.length > 0 && ` (${anteriores.length})`}</span>
          </summary>
          {anteriores.length > 0 ? (
            <Lista notas={anteriores} detalhe={detalhe} visto={visto} vazio="" />
          ) : (
            <p className="empty">Depois de uma sessão, o que você levou fica guardado aqui.</p>
          )}
        </details>
      </div>

      <div className="prep-col">
        <section className="card privado" aria-labelledby="t-notas">
          <div className="cab">
            <Icone nome="cadeado" />
            <h3 id="t-notas">Notas pessoais</h3>
            <span className="tag priv">Só você</span>
          </div>
          <p className="hint">Nenhum profissional vê o que está aqui.</p>
          <Lista notas={privadas} detalhe={(n) => `Criado em ${dmy(n.date)}`} vazio="Nenhuma nota ainda." />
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
        {sessoes}
      </div>
    </div>
  );
}

// Com mais de um profissional, a pessoa diz para a sessão de quem é o assunto.
function Escolher(p: { destinos: VinculoDoPaciente[]; escolhido: VinculoDoPaciente | null; escolher: (id: string) => void }) {
  const lista = useRef<HTMLDetailsElement>(null);
  return (
    <div className="com">
      <p className="rotulo">Selecionar profissional</p>
      <details
        ref={lista}
        className="escolher"
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }}
      >
        <summary className="caixa">
          {p.escolhido ? <Pessoa vinculo={p.escolhido} /> : <span className="falta">Escolha quem vai ver</span>}
        </summary>
        <div role="group" aria-label="Para a sessão com">
          {p.destinos.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={p.escolhido?.id === v.id}
              onClick={() => {
                p.escolher(v.id);
                if (lista.current) lista.current.open = false;
                lista.current?.querySelector("summary")?.focus();
              }}
            >
              <Pessoa vinculo={v} />
              <small>{v.data ? `${fmt(v.data)} às ${v.hora}` : "sem data marcada"}</small>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}

// Iniciais, nome e profissão de quem acompanha.
export function Pessoa({ vinculo }: { vinculo: VinculoDoPaciente }) {
  return (
    <span className="pessoa">
      <span className="av" aria-hidden="true">
        {iniciais(vinculo.profissional)}
      </span>
      <span>
        <b>{vinculo.profissional}</b>
        {profissao(vinculo.conselho) && <small>{profissao(vinculo.conselho)}</small>}
      </span>
    </span>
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
      <span className="campo-texto">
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
        <span className="contador" aria-hidden="true">
          {texto.length.toLocaleString("pt-BR")} / 1.000
        </span>
      </span>
      {p.children}
      <button className="primary" disabled={salvando}>
        <Icone nome="marcador" />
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
  // Alguém vê este assunto? Sem isto, a lista é a das notas pessoais.
  visto?: (n: Anotacao) => boolean;
  // Profissionais para quem o assunto ainda pode ir. Sem isto, quem vê não muda.
  destinos?: VinculoDoPaciente[];
};

function Lista({ notas, detalhe, vazio, visto, destinos = [] }: PropsDaLista) {
  if (!notas.length) return <p className="empty">{vazio}</p>;
  return (
    <ul className="notes">
      {notas.map((n) => (
        <Item
          key={n.id}
          nota={n}
          detalhe={detalhe(n)}
          ponto={visto ? (visto(n) ? "visto" : "ninguem") : "so-voce"}
          destinos={destinos.filter((v) => v.id !== n.vinculo)}
        />
      ))}
    </ul>
  );
}

type PropsDoItem = { nota: Anotacao; detalhe: string; ponto: "visto" | "ninguem" | "so-voce"; destinos: VinculoDoPaciente[] };

function Item({ nota, detalhe, ponto, destinos }: PropsDoItem) {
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
    <li className={ponto}>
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
      {modo === "ler" ? (
        // Fecha ao escolher, ao sair dele ou com Esc.
        <details
          className="menu"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
          }}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }}
        >
          <summary aria-label={`Opções: ${nota.text}`}>
            <Icone nome="mais" />
          </summary>
          <div>
            <button type="button" onClick={() => abrir("editar")}>
              Editar
            </button>
            <button type="button" onClick={() => abrir("apagar")}>
              Apagar
            </button>
            {destinos.length > 0 && (
              <button type="button" onClick={() => abrir("enviar")}>
                {nota.vinculo ? "Mudar sessão" : "Compartilhar"}
              </button>
            )}
          </div>
        </details>
      ) : (
        <div className="acts">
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
        </div>
      )}
      {erro && (
        <p className="err" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}
