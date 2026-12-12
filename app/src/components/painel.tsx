"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Avisos } from "./avisos";

// Moldura do painel: navegação global e atalho para os pacientes na lateral; no celular, a navegação fica em cima.
type Props = { pacientes: { id: string; nome: string }[]; pedidos: number; naoLidas: Record<string, number>; children: ReactNode };

const NAV = [
  { href: "/painel", rotulo: "Painel", icone: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/painel/pacientes", rotulo: "Pacientes", icone: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-5 6-5s6 1 6 5M16 5a3 3 0 0 1 0 6M17 15c3 0 4 2 4 5" },
  { href: "/painel/agenda", rotulo: "Agenda", icone: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/painel/perfil", rotulo: "Perfil", icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6" },
];

export function Painel({ pacientes, pedidos, naoLidas, children }: Props) {
  const caminho = usePathname();
  const [busca, setBusca] = useState("");
  const global = NAV.some((n) => n.href === caminho);
  const daFicha = pacientes.find((p) => caminho.startsWith(`/painel/pacientes/${p.id}`));
  const achados = pacientes.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div className="pro" data-screen={global ? "list" : "sheet"} aria-label="Painel do profissional">
      <aside className="side">
        <div className="brand-pro">
          entre sessões<small>Profissional</small>
        </div>
        <nav className="nav-pro" aria-label="Seções do painel">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="atalho"
              aria-current={(n.href === "/painel" ? caminho === n.href : caminho.startsWith(n.href)) ? "page" : undefined}
            >
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d={n.icone} />
              </svg>
              {n.rotulo}
              {n.href === "/painel/agenda" && pedidos > 0 && (
                <span className="count">
                  {pedidos}
                  <span className="sr"> {pedidos === 1 ? "pedido" : "pedidos"} de mudança</span>
                </span>
              )}
            </Link>
          ))}
        </nav>
        {/* Na ficha, a lateral diz de quem é a ficha e como voltar. */}
        {daFicha ? (
          <div className="atalhos-pac">
            <Link href="/painel/pacientes" className="alink">
              ‹ Pacientes
            </Link>
            <p className="de-quem">
              <b>{daFicha.nome}</b>
              <small>Paciente</small>
            </p>
          </div>
        ) : pacientes.length > 0 && (
          <div className="atalhos-pac">
            <h2 className="side-h">Pacientes</h2>
            <label className="search">
              <span className="sr">Buscar paciente</span>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <input type="search" placeholder="Buscar paciente" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
            <nav className="plist" aria-label="Pacientes">
              {achados.length ? (
                achados.map((p) => {
                  const href = `/painel/pacientes/${p.id}`;
                  return (
                    <Link key={p.id} href={href} >
                      <span className="av" aria-hidden="true">
                        {p.nome[0]?.toUpperCase()}
                      </span>
                      <b>{p.nome}</b>
                      {naoLidas[p.id] > 0 && (
                        <span className="count">
                          {naoLidas[p.id]}
                          <span className="sr"> {naoLidas[p.id] === 1 ? "mensagem não lida" : "mensagens não lidas"}</span>
                        </span>
                      )}
                    </Link>
                  );
                })
              ) : (
                <p className="empty" style={{ padding: 8 }}>
                  Ninguém com esse nome.
                </p>
              )}
            </nav>
          </div>
        )}
      </aside>
      <main className="main">{children}</main>
      <Avisos />
    </div>
  );
}
