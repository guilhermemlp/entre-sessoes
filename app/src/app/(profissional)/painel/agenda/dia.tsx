"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { horasDoDia, type Compromisso, type ItemDaAgenda } from "@/lib/agenda";
import { excluirCompromisso, salvarCompromisso } from "@/lib/dados/acoes-agenda";
import type { DataISO } from "@/lib/datas";
import { enviar } from "@/lib/envio";
import { situacaoDaSessao } from "@/lib/pacientes";

type Sessao = ItemDaAgenda & { confirmada: boolean };
// O que está no formulário: um item novo (sem id) ou um que está sendo editado.
type Rascunho = { id: string | null; hora: string; titulo: string; anotacao: string };

const novo = (hora = ""): Rascunho => ({ id: null, hora, titulo: "", anotacao: "" });

// Um dia da agenda: hora por hora, o que está ocupado e o que está livre.
export function DiaDaAgenda({ data, sessoes, compromissos }: { data: DataISO; sessoes: Sessao[]; compromissos: Compromisso[] }) {
  const [form, setForm] = useState<Rascunho | null>(null);
  const [excluir, setExcluir] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const abrir = (r: Rascunho) => {
    setForm(r);
    setExcluir(null);
    setErro("");
  };

  const salvar = (r: Rascunho) =>
    iniciar(async () => {
      const resposta = await enviar(() => salvarCompromisso(r.id, data, r.hora, r.titulo, r.anotacao));
      if (!resposta.ok) return setErro(resposta.erro);
      avisar(r.id ? "Alteração salva." : "Adicionado à agenda.");
      setForm(null);
    });

  const apagar = (id: string) =>
    iniciar(async () => {
      const resposta = await enviar(() => excluirCompromisso(id));
      if (!resposta.ok) return setErro(resposta.erro);
      avisar("Excluído da agenda.");
      setExcluir(null);
    });

  const formulario = (r: Rascunho) => (
    <form
      className="confirma"
      aria-label={r.id ? "Editar" : "Novo compromisso ou nota"}
      onSubmit={(e) => {
        e.preventDefault();
        salvar(r);
      }}
    >
      <label className="campo">
        <span>O que é</span>
        <input type="text" required maxLength={120} autoFocus value={r.titulo} onChange={(e) => setForm({ ...r, titulo: e.target.value })} />
      </label>
      <label className="campo">
        <span>Horário (opcional)</span>
        <input type="time" step={300} value={r.hora} onChange={(e) => setForm({ ...r, hora: e.target.value })} />
      </label>
      <label className="campo">
        <span>Anotação (opcional)</span>
        <textarea maxLength={2000} value={r.anotacao} onChange={(e) => setForm({ ...r, anotacao: e.target.value })} />
      </label>
      <p className="hint">Só você vê. Nenhum paciente recebe.</p>
      <div className="acts">
        <button type="button" className="ghost" disabled={pendente} onClick={() => setForm(null)}>
          Cancelar
        </button>
        <button className="primary sm" disabled={pendente}>
          {pendente ? "Salvando…" : "Salvar"}
        </button>
      </div>
      <p role="status" className="err">
        {erro}
      </p>
    </form>
  );

  const item = (c: Compromisso) =>
    form?.id === c.id ? (
      <div key={c.id}>{formulario(form)}</div>
    ) : (
      <article key={c.id} className="item-dia proprio">
        <div>
          <b>{c.titulo}</b>
          <span>{c.hora ? `Compromisso às ${c.hora}` : "Nota do dia"}</span>
          {c.anotacao && <p>{c.anotacao}</p>}
        </div>
        {excluir === c.id ? (
          <div className="confirma">
            <p>Excluir “{c.titulo}”? Não dá para desfazer.</p>
            <div className="acts">
              <button type="button" className="ghost" disabled={pendente} onClick={() => setExcluir(null)}>
                Manter
              </button>
              <button type="button" className="mini warn" disabled={pendente} onClick={() => apagar(c.id)}>
                {pendente ? "Excluindo…" : "Excluir"}
              </button>
            </div>
            <p role="status" className="err">
              {erro}
            </p>
          </div>
        ) : (
          <div className="acts">
            <button type="button" className="alink" aria-label={`Editar ${c.titulo}`} onClick={() => abrir({ ...c, hora: c.hora ?? "" })}>
              Editar
            </button>
            <button
              type="button"
              className="alink"
              aria-label={`Excluir ${c.titulo}`}
              onClick={() => {
                setExcluir(c.id);
                setForm(null);
                setErro("");
              }}
            >
              Excluir
            </button>
          </div>
        )}
      </article>
    );

  const sessao = (s: Sessao) => (
    <article key={`${s.linkId}-${s.tipo}`} className="item-dia">
      <div>
        <b>{s.nome}</b>
        <span>
          {situacaoDaSessao(s.tipo, false, s.confirmada)}
          {s.hora && ` · ${s.hora}`}
        </span>
      </div>
      <Link href={`/painel/pacientes/${s.linkId}/sessoes`} className="alink" aria-label={`Abrir sessões de ${s.nome}`}>
        Abrir
      </Link>
    </article>
  );

  const semHorario = compromissos.filter((c) => !c.hora);
  const sessoesSemHorario = sessoes.filter((s) => !s.hora);
  const horas = horasDoDia([...sessoes.flatMap((s) => s.hora ?? []), ...compromissos.flatMap((c) => c.hora ?? [])]);
  // Formulário novo aparece na hora escolhida; sem hora (ou hora fora da lista), no alto.
  const horaDoForm = form && !form.id ? horas.find((h) => h.slice(0, 2) === form.hora.slice(0, 2)) : undefined;
  const noAlto = form && !form.id && !horaDoForm;

  return (
    <>
      <div className="blk">
        <div className="cabeca-bloco">
          <h3>Notas do dia</h3>
          <button type="button" className="ghost" onClick={() => abrir(novo())}>
            Adicionar
          </button>
        </div>
        {noAlto && formulario(form)}
        {sessoesSemHorario.map(sessao)}
        {semHorario.map(item)}
        {!semHorario.length && !sessoesSemHorario.length && !noAlto && <p className="empty">Nenhuma nota neste dia.</p>}
      </div>

      <div className="blk">
        <h3>Horários</h3>
        <ol className="horas">
          {horas.map((h) => {
            const nestaHora = (x: { hora: string | null }) => x.hora?.slice(0, 2) === h.slice(0, 2);
            const s = sessoes.filter(nestaHora);
            const c = compromissos.filter(nestaHora);
            const livre = !s.length && !c.length;
            return (
              <li key={h} className={livre ? "livre" : undefined}>
                <b className="hora">{h}</b>
                <div>
                  {s.map(sessao)}
                  {c.map(item)}
                  {horaDoForm === h ? (
                    formulario(form!)
                  ) : (
                    <button type="button" className="marcar" aria-label={`Adicionar às ${h}`} onClick={() => abrir(novo(h))}>
                      {livre ? "Livre · adicionar" : "Adicionar outro"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
