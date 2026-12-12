"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { sairDaConta } from "@/lib/auth/acoes";
import type { PacienteNaLista } from "@/lib/dados/profissional";
import { rel, type DataISO } from "@/lib/datas";

// Moldura do painel (prototipo/index.html, .pro): lateral com busca e lista, conteúdo ao lado.
// No celular, a lista e a ficha se alternam (data-screen), como no protótipo.
type Props = { pacientes: PacienteNaLista[]; hoje: DataISO; pedidos: number; children: ReactNode };

export function Painel({ pacientes, hoje, pedidos, children }: Props) {
  const caminho = usePathname();
  const [busca, setBusca] = useState("");
  const lista = pacientes.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div className="pro" data-screen={caminho === "/painel" ? "list" : "sheet"} aria-label="Painel do profissional">
      <aside className="side">
        <div className="brand">
          <i aria-hidden="true"></i>Entre Sessões
        </div>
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
        <p className="side-h">Próximas sessões</p>
        <nav className="plist" aria-label="Pacientes">
          {lista.length ? (
            lista.map((p) => {
              const href = `/painel/pacientes/${p.id}`;
              return (
                <Link key={p.id} href={href} aria-current={caminho.startsWith(href) ? "page" : undefined}>
                  <span className="av" aria-hidden="true">
                    {p.nome[0]?.toUpperCase()}
                  </span>
                  <b>
                    {p.nome}
                    <span>{p.proxima ? rel(p.proxima, hoje) : "sem data"}</span>
                  </b>
                  <span className={`adh${p.n < 14 ? " low" : ""}`}>
                    <i>
                      <b style={{ width: `${Math.round((p.n / 28) * 100)}%` }}></b>
                    </i>
                    {p.n}/28 dias
                  </span>
                </Link>
              );
            })
          ) : (
            <p className="empty" style={{ padding: 8 }}>
              {pacientes.length ? "Ninguém com esse nome." : "Nenhum paciente ainda."}
            </p>
          )}
        </nav>
        <div className="rodape">
          <Link href="/conta">Conta</Link>
          <form action={sairDaConta}>
            <button>Sair da conta</button>
          </form>
        </div>
      </aside>
      <div className="main">{children}</div>
    </div>
  );
}
