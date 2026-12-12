"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { marcarFeita } from "@/lib/dados/acoes-profissional";
import { dias, fmt, rel, type DataISO } from "@/lib/datas";

type Props = {
  linkId: string;
  nome: string;
  hoje: DataISO;
  proxima: DataISO | null;
  hora: string;
  extras: number;
  texto: string;
  naoLidas: number;
  // Nulo: registros não compartilhados. Vazio: nenhum nos últimos 180 dias.
  ultimoRegistro: DataISO | "" | null;
  children?: ReactNode;
};

// Protótipo: head(), banner() e .ptabs.
export function Cabeca({ linkId, nome, hoje, proxima, hora, extras, texto, naoLidas, ultimoRegistro, children }: Props) {
  const base = `/painel/pacientes/${linkId}`;
  const caminho = usePathname();
  const router = useRouter();
  const [copiado, setCopiado] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado("Copiado");
    } catch {
      setCopiado("Não foi possível copiar");
    }
    setTimeout(() => setCopiado(""), 1800);
  };

  const feita = () =>
    iniciar(async () => {
      const r = await marcarFeita(linkId);
      if (!r.ok) setErro(r.erro);
      else router.refresh();
    });

  const n = proxima ? dias(proxima, hoje) : null;
  const banner =
    proxima == null ? (
      <div className="banner">
        <p>Nenhuma sessão marcada com {nome}.</p>
        <div className="acts">
          <Link className="primary sm" href={`${base}/sessoes`}>
            Marcar próxima sessão
          </Link>
        </div>
      </div>
    ) : n! > 0 ? null : (
      <div className="banner">
        <p>
          {n === 0
            ? `Sessão hoje às ${hora}. Depois do atendimento, marque como feita.`
            : `A sessão de ${fmt(proxima)} já passou. Ela aconteceu?`}
          {erro ? <span className="err"> {erro}</span> : null}
        </p>
        <div className="acts">
          <button className="primary sm" onClick={feita} disabled={pendente}>
            {n === 0 ? "Marcar como feita" : "Sim, marcar como feita"}
          </button>
          <Link className="ghost" href={`${base}/sessoes`}>
            {n === 0 ? "Remarcar" : "Não, remarcar"}
          </Link>
        </div>
      </div>
    );

  const abas = [
    { href: base, label: "Resumo" },
    { href: `${base}/registros`, label: "Registros" },
    { href: `${base}/sessoes`, label: "Sessões" },
    { href: `${base}/perguntas`, label: "Perguntas", resto: " extras", count: extras },
    { href: `${base}/mensagens`, label: "Mensagens", novas: naoLidas },
  ];

  return (
    <>
      <Link href="/painel/pacientes" className="back">
        ← Pacientes
      </Link>
      <div className="shead">
        <div className="who">
          <span className="av lg" aria-hidden="true">
            {nome[0]}
          </span>
          <div>
            <h3>{nome}</h3>
            <p className="meta">
              {ultimoRegistro === null
                ? "Registros não compartilhados"
                : ultimoRegistro
                  ? `Último registro: ${rel(ultimoRegistro, hoje)}`
                  : "Sem registros nos últimos 180 dias"}{" "}
              · vínculo ativo
            </p>
            <p className="meta">
              {proxima ? `Sessão ${rel(proxima, hoje)} · ${fmt(proxima)} às ${hora}` : "Sem sessão marcada"}
              <Link className="link sm" href={`${base}/sessoes`}>
                {proxima ? "Alterar" : "Marcar"}
              </Link>
            </p>
          </div>
        </div>
        <div className="acts">
          <span className="tag">Vínculo ativo</span>
          <button className="primary sm" onClick={copiar}>
            {copiado || "Copiar resumo"}
          </button>
        </div>
      </div>
      {banner}
      {children}
      <nav className="ptabs" aria-label="Seções da ficha">
        {abas.map((a) => (
          <Link key={a.href} href={a.href} aria-current={caminho === a.href ? "page" : undefined}>
            {a.label}
            {a.resto && <span className="so-largo">{a.resto}</span>}
            {a.count != null ? <span className="count so-largo">{a.count}</span> : null}
            {a.novas ? (
              <span className="count novas">
                {a.novas}
                <span className="sr"> não {a.novas === 1 ? "lida" : "lidas"}</span>
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
    </>
  );
}
