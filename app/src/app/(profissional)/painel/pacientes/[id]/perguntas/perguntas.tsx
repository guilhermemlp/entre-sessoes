"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import {
  criarPergunta,
  marcarPergunta,
  removerPergunta,
  renomearPergunta,
  restaurarPergunta,
} from "@/lib/dados/acoes-profissional";
import { enviar } from "@/lib/envio";
import type { Pergunta } from "@/lib/dados/paciente";

type Props = {
  linkId: string;
  nome: string;
  biblioteca: (Pergunta & { arquivada: boolean })[];
  marcadas: string[];
};

// Protótipo: aba "perguntas" de renderSheet.
export function Perguntas({ linkId, nome, biblioteca, marcadas }: Props) {
  const router = useRouter();
  const [editando, setEditando] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [removendo, setRemovendo] = useState<string | null>(null);
  const [nova, setNova] = useState("");
  const [tipo, setTipo] = useState<"scale5" | "yes_no">("scale5");
  // Cada falha aparece junto do bloco em que aconteceu.
  const [erro, setErro] = useState("");
  const [erroNova, setErroNova] = useState("");
  const [pendente, iniciar] = useTransition();

  const rodar = (acao: () => Promise<{ ok: boolean; erro?: string }>, feito: string, depois?: () => void, falhou = setErro) =>
    iniciar(async () => {
      setErro("");
      setErroNova("");
      const r = await enviar(acao);
      if (!r.ok) return falhou(r.erro ?? "");
      avisar(feito);
      depois?.();
      router.refresh();
    });

  const vivas = biblioteca.filter((p) => !p.arquivada);
  const removidas = biblioteca.filter((p) => p.arquivada);
  const ativas = marcadas.filter((id) => vivas.some((p) => p.id === id));
  const segundos = 25 + 3 * ativas.length;
  const kind = (p: Pergunta) => (p.tipo === "yes_no" ? "sim/não" : "1 a 5");

  return (
    <div className="blk">
      <h4>Neste vínculo: {nome}</h4>
      <p>
        {ativas.length
          ? vivas.filter((p) => ativas.includes(p.id)).map((p) => p.label).join(" · ")
          : "Nenhuma pergunta extra ativa."}
      </p>
      <p className="hint" style={{ marginTop: 6 }}>
        Além do núcleo igual para todos: sono, como acordou, humor, energia, ansiedade e remédio.
      </p>
      <h4 style={{ marginTop: 22 }}>Seu catálogo</h4>
      <p className="hint">
        Vale para todos os seus pacientes. Marque o que {nome} responde todo dia. Ao mudar o texto de uma pergunta, as
        respostas já dadas continuam com o texto que a pessoa leu.
      </p>
      <div className="cfg">
        {vivas.length ? (
          vivas.map((p) =>
            editando === p.id ? (
              <div className="exrow" key={p.id}>
                <input type="text" value={texto} maxLength={120} aria-label="Novo texto da pergunta" onChange={(e) => setTexto(e.target.value)} autoFocus />
                <button className="mini" disabled={pendente} onClick={() => rodar(() => renomearPergunta(linkId, p.id, texto), "Texto da pergunta salvo.", () => setEditando(null))}>
                  Salvar
                </button>
                <button className="mini" onClick={() => setEditando(null)}>
                  Cancelar
                </button>
              </div>
            ) : removendo === p.id ? (
              <div className="exrow" key={p.id}>
                <span className="ck">
                  Remover “{p.label}” da lista? As respostas já dadas continuam no mapa e no resumo.
                </span>
                <button className="mini warn" disabled={pendente} onClick={() => rodar(() => removerPergunta(linkId, p.id), "Pergunta removida da lista.", () => setRemovendo(null))}>
                  Remover
                </button>
                <button className="mini" onClick={() => setRemovendo(null)}>
                  Manter
                </button>
              </div>
            ) : (
              <div className="exrow" key={p.id}>
                <label className="ck">
                  <input
                    type="checkbox"
                    checked={marcadas.includes(p.id)}
                    disabled={pendente}
                    onChange={(e) => {
                      const ligada = e.target.checked;
                      rodar(() => marcarPergunta(linkId, p.id, ligada), ligada ? `${nome} passa a responder “${p.label}”.` : `${nome} deixa de receber “${p.label}”.`);
                    }}
                  />{" "}
                  {p.label} <span className="kind">{kind(p)}</span>
                </label>
                <button
                  className="mini"
                  aria-label={`Editar ${p.label}`}
                  onClick={() => {
                    setRemovendo(null);
                    setEditando(p.id);
                    setTexto(p.label);
                  }}
                >
                  Editar
                </button>
                <button
                  className="mini"
                  aria-label={`Remover ${p.label}`}
                  onClick={() => {
                    setEditando(null);
                    setRemovendo(p.id);
                  }}
                >
                  Remover
                </button>
              </div>
            ),
          )
        ) : (
          <p className="empty" style={{ padding: 12 }}>
            A lista está vazia. Crie uma pergunta abaixo.
          </p>
        )}
      </div>
      {erro && (
        <p className="err" role="alert">
          {erro}
        </p>
      )}
      {removidas.length ? (
        <p className="removed">
          Removidas:{" "}
          {removidas.map((p) => (
            <span key={p.id}>
              {p.label}{" "}
              <button className="mini" aria-label={`Restaurar ${p.label}`} disabled={pendente} onClick={() => rodar(() => restaurarPergunta(linkId, p.id), "Pergunta de volta à lista.")}>
                Restaurar
              </button>{" "}
            </span>
          ))}
        </p>
      ) : null}
      <p className="time">
        Com {ativas.length} {ativas.length === 1 ? "extra" : "extras"}, o registro leva cerca de <b>{segundos} segundos</b>.
        {segundos > 40 ? <span className="up"> Quanto mais longo o registro, maior o risco de a pessoa desistir.</span> : null}
      </p>
      <div className="newq">
        <label htmlFor="newQ">
          <b>Criar uma pergunta</b>
        </label>
        <input
          type="text"
          id="newQ"
          maxLength={120}
          placeholder="Ex.: Conseguiu fazer a tarefa combinada?"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
        />
        <div className="row">
          <div className="pill" role="group" aria-label="Tipo de resposta">
            <button aria-pressed={tipo === "scale5"} onClick={() => setTipo("scale5")}>
              Escala de 1 a 5
            </button>
            <button aria-pressed={tipo === "yes_no"} onClick={() => setTipo("yes_no")}>
              Sim ou não
            </button>
          </div>
          <button className="ghost" disabled={pendente} onClick={() => rodar(() => criarPergunta(linkId, nova, tipo), "Pergunta criada.", () => setNova(""), setErroNova)}>
            Adicionar pergunta
          </button>
        </div>
        {erroNova ? (
          <p className="msg err" role="alert">
            {erroNova}
          </p>
        ) : null}
      </div>
    </div>
  );
}
