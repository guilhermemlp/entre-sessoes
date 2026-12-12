"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { duracoes, faixa, horasDoDia, MINUTOS_DO_COMPROMISSO, sobrepoe, terminaAs, type Compromisso, type ItemDaAgenda } from "@/lib/agenda";
import { excluirCompromisso, salvarCompromisso } from "@/lib/dados/acoes-agenda";
import { marcarOutraSessao, salvarSessao } from "@/lib/dados/acoes-profissional";
import { fmt, type DataISO } from "@/lib/datas";
import { enviar } from "@/lib/envio";
import { situacaoDaSessao } from "@/lib/pacientes";

type Sessao = ItemDaAgenda & { confirmada: boolean };
// O que está no formulário: um item novo (sem id) ou um que está sendo editado.
// slot: a linha onde o formulário novo abriu ("" = no alto). Não muda ao trocar o horário, para o campo não pular.
type Rascunho = { id: string | null; slot: string; hora: string; minutos: number; titulo: string; anotacao: string };

const novo = (slot = ""): Rascunho => ({ id: null, slot, hora: slot, minutos: MINUTOS_DO_COMPROMISSO, titulo: "", anotacao: "" });

type Paciente = { linkId: string; nome: string; proxima: DataISO | null; minutos: number };
type Consulta = { slot: string; hora: string; linkId: string; freq: number };

const REPETIR = [
  [7, "Toda semana"],
  [14, "A cada 2 semanas"],
  [0, "Não repetir"],
] as const;

type Props = { data: DataISO; hoje: DataISO; pacientes: Paciente[]; sessoes: Sessao[]; compromissos: Compromisso[] };

// Um dia da agenda: hora por hora, o que está ocupado e o que está livre.
export function DiaDaAgenda({ data, hoje, pacientes, sessoes, compromissos }: Props) {
  const [form, setForm] = useState<Rascunho | null>(null);
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  // Dia passado não recebe consulta nova.
  const podeMarcar = data >= hoje && pacientes.length > 0;
  const [excluir, setExcluir] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  // O horário está ocupado: o próximo envio marca mesmo assim. Mudar qualquer campo desfaz.
  const [ocupado, setOcupado] = useState(false);
  const [pendente, iniciar] = useTransition();

  const mudarConsulta = (c: Consulta | null) => {
    setConsulta(c);
    setOcupado(false);
    setErro("");
  };

  const abrirConsulta = (slot = "") => {
    mudarConsulta({ slot, hora: slot, linkId: "", freq: 0 });
    setForm(null);
    setExcluir(null);
  };

  const marcarConsulta = (c: Consulta, p: Paciente) =>
    iniciar(async () => {
      const resposta = await enviar(() =>
        p.proxima ? marcarOutraSessao(c.linkId, data, c.hora, ocupado) : salvarSessao(c.linkId, data, c.hora, c.freq, p.minutos, ocupado),
      );
      if (!resposta.ok) {
        setOcupado(!!resposta.conflito);
        return setErro(resposta.erro);
      }
      avisar(`Consulta com ${p.nome} marcada: ${fmt(data)} às ${c.hora}.`);
      mudarConsulta(null);
    });

  const abrir = (r: Rascunho) => {
    setConsulta(null);
    setForm(r);
    setExcluir(null);
    setErro("");
  };

  const salvar = (r: Rascunho) =>
    iniciar(async () => {
      const resposta = await enviar(() => salvarCompromisso(r.id, data, r.hora, r.minutos, r.titulo, r.anotacao));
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

  // O que já está neste dia e bate com o horário do compromisso. Só informa: sobrepor pode ser de propósito.
  const juntoCom = (r: Rascunho) =>
    !r.hora
      ? []
      : [
          ...sessoes.filter((s) => s.tipo !== "cancelada" && s.hora && sobrepoe(r, { hora: s.hora, minutos: s.minutos })).map((s) => s.nome),
          ...compromissos.filter((c) => c.id !== r.id && c.hora && sobrepoe(r, { hora: c.hora, minutos: c.minutos })).map((c) => c.titulo),
        ];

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
      {r.hora && (
        <label className="campo">
          <span>Duração</span>
          <select value={r.minutos} onChange={(e) => setForm({ ...r, minutos: Number(e.target.value) })}>
            {duracoes(r.minutos).map((m) => (
              <option key={m} value={m}>
                {m} min, até {terminaAs({ hora: r.hora, minutos: m })}
              </option>
            ))}
          </select>
        </label>
      )}
      {juntoCom(r).length > 0 && (
        <p className="troca" role="status">
          Neste horário você já tem: {juntoCom(r).join(", ")}.
        </p>
      )}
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

  const formularioDeConsulta = (c: Consulta) => {
    const quem = pacientes.find((p) => p.linkId === c.linkId);
    return (
      <form
        className="confirma"
        aria-label="Marcar consulta"
        onSubmit={(e) => {
          e.preventDefault();
          if (quem) marcarConsulta(c, quem);
        }}
      >
        <label className="campo">
          <span>Paciente</span>
          <select
            required
            autoFocus
            value={c.linkId}
            onChange={(e) => mudarConsulta({ ...c, linkId: e.target.value })}
          >
            <option value="">Escolha o paciente</option>
            {pacientes.map((p) => (
              <option key={p.linkId} value={p.linkId}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Horário</span>
          <input type="time" required step={300} value={c.hora} onChange={(e) => mudarConsulta({ ...c, hora: e.target.value })} />
        </label>
        {quem?.proxima ? (
          <p className="hint">
            {quem.nome} já tem sessão em {fmt(quem.proxima)}. Esta é mais uma, e a outra continua. Para mudar a data dela, abra Sessões na ficha.
          </p>
        ) : (
          <label className="campo">
            <span>Repetir</span>
            <select value={c.freq} onChange={(e) => mudarConsulta({ ...c, freq: Number(e.target.value) })}>
              {REPETIR.map(([v, rotulo]) => (
                <option key={v} value={v}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="hint">
          {quem ? `${quem.minutos} minutos${c.hora ? `, até ${terminaAs({ hora: c.hora, minutos: quem.minutos })}` : ""}. ${quem.nome}` : "O paciente"} vê a data e o horário no app.
        </p>
        <div className="acts">
          <button type="button" className="ghost" disabled={pendente} onClick={() => mudarConsulta(null)}>
            Cancelar
          </button>
          <button className="primary sm" disabled={pendente}>
            {pendente ? "Marcando…" : ocupado ? "Marcar mesmo assim" : "Marcar consulta"}
          </button>
        </div>
        <p role="status" className="err">
          {erro}
        </p>
      </form>
    );
  };

  const item = (c: Compromisso) =>
    form?.id === c.id ? (
      <div key={c.id}>{formulario(form)}</div>
    ) : (
      <article key={c.id} className="item-dia proprio">
        <div>
          <b>{c.titulo}</b>
          <span>{c.hora ? `Compromisso · ${faixa({ hora: c.hora, minutos: c.minutos })}` : "Nota do dia"}</span>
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
            <button type="button" className="alink" aria-label={`Editar ${c.titulo}`} onClick={() => abrir({ ...c, slot: "", hora: c.hora ?? "" })}>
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
          {s.hora && ` · ${faixa({ hora: s.hora, minutos: s.minutos })}`}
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
  const noAlto = form && !form.id && !form.slot;

  return (
    <>
      {podeMarcar && (
        <div className="marcar-consulta">
          {consulta && !consulta.slot ? (
            formularioDeConsulta(consulta)
          ) : (
            <button
              type="button"
              className="primary sm"
              onClick={() => abrirConsulta()}
            >
              Marcar consulta
            </button>
          )}
        </div>
      )}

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
            // O que começou antes e ainda ocupa esta hora.
            const ainda = [...sessoes.filter((x) => x.tipo !== "cancelada"), ...compromissos].flatMap((x) =>
              x.hora && !nestaHora(x) && x.hora < h && sobrepoe({ hora: x.hora, minutos: x.minutos }, { hora: h, minutos: 60 })
                ? [terminaAs({ hora: x.hora, minutos: x.minutos })]
                : [],
            );
            const livre = !s.some((x) => x.tipo !== "cancelada") && !c.length && !ainda.length;
            return (
              <li key={h} className={livre ? "livre" : undefined}>
                <b className="hora">{h}</b>
                <div>
                  {s.map(sessao)}
                  {c.map(item)}
                  {form && !form.id && form.slot === h ? (
                    formulario(form)
                  ) : consulta?.slot === h ? (
                    formularioDeConsulta(consulta)
                  ) : (
                    <div className="opcoes">
                      {livre && <span>Livre</span>}
                      {ainda.length > 0 && <span>Ocupado até {ainda.sort().at(-1)}</span>}
                      {podeMarcar && (
                        <button
                          type="button"
                          className="marcar"
                          aria-label={`Marcar consulta às ${h}`}
                          onClick={() => abrirConsulta(h)}
                        >
                          Marcar consulta
                        </button>
                      )}
                      <button type="button" className="marcar" aria-label={`Adicionar compromisso às ${h}`} onClick={() => abrir(novo(h))}>
                        Compromisso
                      </button>
                    </div>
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
