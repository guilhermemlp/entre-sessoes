"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { fmt, rel, type DataISO } from "@/lib/datas";
import { filtrarPacientes, SEM_FILTRO, semProximaSessao, type Filtros, type LinhaPaciente } from "@/lib/pacientes";

// Filtros e ordem ficam guardados neste aparelho. A busca não: ela tem nome de paciente.
const CHAVE = "painel:pacientes";
const MUDOU = "painel:pacientes:mudou";

const assinar = (avisar: () => void) => {
  window.addEventListener(MUDOU, avisar);
  return () => window.removeEventListener(MUDOU, avisar);
};

function ler(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

function lido(texto: string | null): Partial<Filtros> {
  try {
    return texto ? (JSON.parse(texto) as Partial<Filtros>) : {};
  } catch {
    return {};
  }
}

export function Lista({ pacientes, hoje, pedido }: { pacientes: LinhaPaciente[]; hoje: DataISO; pedido: Partial<Filtros> | null }) {
  const guardado = useSyncExternalStore(assinar, ler, () => null);
  const [doEndereco, setDoEndereco] = useState(pedido);
  const [busca, setBusca] = useState("");
  const filtros: Filtros = { ...SEM_FILTRO, ...(doEndereco ?? lido(guardado)), busca };
  const achados = filtrarPacientes(pacientes, filtros, hoje);

  const mudar = (m: Partial<Filtros>) => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ ...filtros, ...m, busca: "" }));
    } catch {}
    setDoEndereco(null);
    window.history.replaceState(null, "", "/painel/pacientes");
    window.dispatchEvent(new Event(MUDOU));
  };
  const encerrados = filtros.vinculo === "encerrados";

  return (
    <>
      <div className="filtros">
        <label>
          <span>Buscar</span>
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome do paciente" />
        </label>
        <label>
          <span>Vínculo</span>
          <select value={filtros.vinculo} onChange={(e) => mudar({ vinculo: e.target.value as Filtros["vinculo"] })}>
            <option value="ativos">Ativos</option>
            <option value="encerrados">Encerrados</option>
          </select>
        </label>
        {!encerrados && (
          <>
            <label>
              <span>Próxima sessão</span>
              <select value={filtros.sessao} onChange={(e) => mudar({ sessao: e.target.value as Filtros["sessao"] })}>
                <option value="todas">Todas</option>
                <option value="com">Com próxima sessão</option>
                <option value="sem">Sem próxima sessão</option>
              </select>
            </label>
            <label>
              <span>Ordenar por</span>
              <select value={filtros.ordem} onChange={(e) => mudar({ ordem: e.target.value as Filtros["ordem"] })}>
                <option value="nome">Nome</option>
                <option value="proxima">Próxima sessão</option>
                <option value="pendencia">Pendência mais recente</option>
              </select>
            </label>
            <label className="ck">
              <input type="checkbox" checked={filtros.naoLidas} onChange={(e) => mudar({ naoLidas: e.target.checked })} />
              Só com mensagens não lidas
            </label>
          </>
        )}
      </div>

      <p className="hint" role="status">
        {achados.length === 1 ? "1 paciente" : `${achados.length} pacientes`}
      </p>

      {achados.length ? (
        <ul className="fichas">
          {achados.map((p) =>
            p.encerradoEm ? (
              <li key={p.id}>
                <div>
                  <b>{p.nome}</b>
                  <span>Vínculo encerrado em {fmt(p.encerradoEm)}. Registros e mensagens não aparecem mais.</span>
                </div>
              </li>
            ) : (
              <li key={p.id}>
                <Link href={`/painel/pacientes/${p.id}`}>
                  <b>{p.nome}</b>
                  <span>
                    {semProximaSessao(p, hoje) ? "Sem próxima sessão" : `Próxima sessão ${rel(p.proxima!, hoje)}, ${fmt(p.proxima!)} às ${p.hora}`}
                  </span>
                  <span>
                    {!p.registros
                      ? "Registros não compartilhados"
                      : p.ultimoRegistro
                        ? `Último registro ${rel(p.ultimoRegistro, hoje)}`
                        : "Sem registros nos últimos 28 dias"}
                  </span>
                  {p.naoLidas > 0 && <em>{p.naoLidas === 1 ? "1 mensagem não lida" : `${p.naoLidas} mensagens não lidas`}</em>}
                </Link>
              </li>
            ),
          )}
        </ul>
      ) : (
        <p className="empty">{pacientes.length ? "Ninguém com esses filtros." : "Nenhum paciente ainda."}</p>
      )}
    </>
  );
}
