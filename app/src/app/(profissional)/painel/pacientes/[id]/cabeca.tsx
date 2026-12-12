"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { registrarSessao } from "@/lib/dados/acoes-profissional";
import type { Situacao } from "@/lib/agenda";
import { avisar } from "@/components/avisos";
import { enviar } from "@/lib/envio";
import { dias, fmt, rel, type DataISO } from "@/lib/datas";

type Props = {
  linkId: string;
  nome: string;
  hoje: DataISO;
  proxima: DataISO | null;
  hora: string;
  texto: string;
  naoLidas: number;
  // Nulo: registros não compartilhados. Vazio: nenhum nos últimos 180 dias.
  ultimoRegistro: DataISO | "" | null;
  children?: ReactNode;
};

// Protótipo: head(), banner() e .ptabs.
export function Cabeca({ linkId, nome, hoje, proxima, hora, texto, naoLidas, ultimoRegistro, children }: Props) {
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

  const registrar = (situacao: Situacao) =>
    iniciar(async () => {
      const r = await enviar(() => registrarSessao(linkId, proxima!, hora, situacao));
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      avisar(`${situacao === "held" ? "Sessão marcada como feita" : "Falta registrada"}. Para desfazer, abra Sessões.`);
      router.refresh();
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
          <button className="primary sm" onClick={() => registrar("held")} disabled={pendente}>
            {n === 0 ? "Marcar como feita" : "Sim, marcar como feita"}
          </button>
          <button className="ghost" onClick={() => registrar("missed")} disabled={pendente}>
            Não compareceu
          </button>
          <Link className="ghost" href={`${base}/sessoes`}>
            Remarcar
          </Link>
        </div>
      </div>
    );

  const abas = [
    { href: base, label: "Resumo" },
    { href: `${base}/registros`, label: "Registros" },
    { href: `${base}/sessoes`, label: "Sessões" },
    { href: `${base}/perguntas`, label: "Perguntas" },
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
          <Link className="ghost" href={`/imprimir/${linkId}`}>
            Salvar em PDF
          </Link>
          {texto && (
            <button className="primary sm" onClick={copiar}>
              {copiado || "Copiar resumo"}
            </button>
          )}
        </div>
      </div>
      {banner}
      {children}
      <nav className="ptabs ficha" aria-label="Seções da ficha">
        {abas.map((a) => (
          <Link key={a.href} href={a.href} aria-current={caminho === a.href ? "page" : undefined}>
            {a.label}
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
