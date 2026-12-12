"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { PacienteNaLista } from "@/lib/dados/profissional";
import { rel, type DataISO } from "@/lib/datas";

// Moldura do painel (prototipo/index.html, .pro): lateral com busca e lista, conteúdo ao lado.
// No celular, o início traz a lista de pacientes embaixo, e as outras telas ocupam tudo (data-screen).
type Props = { pacientes: PacienteNaLista[]; hoje: DataISO; pedidos: number; naoLidas: Record<string, number>; children: ReactNode };

export function Painel({ pacientes, hoje, pedidos, naoLidas, children }: Props) {
  const caminho = usePathname();
  const [busca, setBusca] = useState("");
  const inicio = caminho === "/painel";
  const achados = pacientes.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()));

  const lista = (
    <>
      <label className="search">
        <span className="sr">Buscar paciente</span>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input type="search" placeholder="Buscar paciente" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <Link href="/painel/convidar" className="primary sm novo">
        Convidar paciente
      </Link>
      <p className="side-h">Pacientes</p>
      <nav className="plist" aria-label="Pacientes">
        {achados.length ? (
          achados.map((p) => {
            const href = `/painel/pacientes/${p.id}`;
            return (
              <Link key={p.id} href={href} aria-current={caminho.startsWith(href) ? "page" : undefined}>
                <span className="av" aria-hidden="true">
                  {p.nome[0]?.toUpperCase()}
                </span>
                <b>
                  <span className="nome" title={p.nome}>
                    {p.nome}
                  </span>
                  <span>{p.proxima ? rel(p.proxima, hoje) : "sem data"}</span>
                </b>
                {p.ve.registros ? (
                  <span className={`adh${p.n < 14 ? " low" : ""}`}>
                    <i>
                      <b style={{ width: `${Math.round((p.n / 28) * 100)}%` }}></b>
                    </i>
                    {p.n}/28 dias
                  </span>
                ) : (
                  <span className="adh">não compartilha</span>
                )}
                {naoLidas[p.id] > 0 && (
                  <span className="count novas">
                    {naoLidas[p.id]}
                    <span className="sr"> {naoLidas[p.id] === 1 ? "mensagem não lida" : "mensagens não lidas"}</span>
                  </span>
                )}
              </Link>
            );
          })
        ) : (
          <p className="empty" style={{ padding: 8 }}>
            {pacientes.length ? "Ninguém com esse nome." : "Nenhum paciente ainda."}
          </p>
        )}
      </nav>
    </>
  );

  return (
    <div className="pro" data-screen={inicio ? "list" : "sheet"} aria-label="Painel do profissional">
      <aside className="side">
        <div className="brand">
          <i aria-hidden="true"></i>Entre Sessões
        </div>
        <Link href="/painel" className="atalho so-lateral" aria-current={inicio ? "page" : undefined}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
          </svg>
          Início
        </Link>
        <Link href="/painel/agenda" className="atalho" aria-current={caminho === "/painel/agenda" ? "page" : undefined}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
          </svg>
          Agenda
          {pedidos > 0 && (
            <span className="count">
              {pedidos}
              <span className="sr"> {pedidos === 1 ? "pedido" : "pedidos"} de mudança</span>
            </span>
          )}
        </Link>
        <Link href="/painel/perfil" className="atalho" aria-current={caminho === "/painel/perfil" ? "page" : undefined}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
          </svg>
          Perfil
        </Link>
        <div className="so-lateral">{lista}</div>
      </aside>
      <div className="main">
        {children}
        {inicio && <div className="embaixo">{lista}</div>}
      </div>
    </div>
  );
}
