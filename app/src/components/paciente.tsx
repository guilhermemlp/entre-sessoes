import Link from "next/link";
import { AtualizarAoVoltar } from "@/components/atualizar";
import type { DadosPaciente } from "@/lib/dados/paciente";
import { cap, dataLonga, fmt, rel } from "@/lib/datas";

// Peças do app do paciente, iguais às de prototipo/index.html: .hello, .sess e as abas .tabs.

// Assuntos "para a sessão" desde a última sessão (o que o profissional vai ver).
export function assuntosPendentes(d: DadosPaciente) {
  const desde = d.sessao?.ultima ?? "";
  return d.notas.filter((n) => !n.priv && n.date > desde).length;
}

export function Cabecalho({ dados }: { dados: DadosPaciente }) {
  const { hora, nome, hoje, sessao } = dados;
  const saudacao = (hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite") + (nome ? `, ${nome}` : "");
  const nt = assuntosPendentes(dados);
  return (
    <>
      <div className="hello">
        <div>
          <p className="d">{dataLonga(hoje)}</p>
          <h2>{saudacao}</h2>
        </div>
        <Link href="/conta" className="av" aria-label="Perfil">
          {(nome ?? "?")[0].toUpperCase()}
        </Link>
      </div>
      <Link href="/sessao" className="sess" style={{ textDecoration: "none" }}>
        <span>
          <span className="k">Próxima sessão</span>
          <b>{sessao?.data ? fmt(sessao.data) : "Sem data marcada"}</b>
          <span className="k">
            {sessao?.data ? `${cap(rel(sessao.data, hoje))} às ${sessao.hora}` : sessao ? "Seu profissional vai marcar" : "Sem profissional vinculado"}
          </span>
        </span>
        <span className="t">{nt ? `${nt} ${nt === 1 ? "assunto" : "assuntos"} para levar` : "Anotar assunto"}</span>
      </Link>
    </>
  );
}

export function Abas({ atual, dados }: { atual: "reg" | "notas" | "agenda" | "mensagens" | "perfil"; dados: DadosPaciente }) {
  const { naoLidas } = dados;
  return (
    <nav className="tabs" aria-label="Seções do app">
      <AtualizarAoVoltar />
      <span className="brand so-web">
        <i aria-hidden="true"></i>Entre Sessões
      </span>
      <Link href="/hoje" aria-current={atual === "reg" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16z" />
          <path d="M13 7l4 4" />
        </svg>
        Registro
      </Link>
      <Link href="/sessao" aria-current={atual === "notas" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 4h14v12l-4 4H5z" />
          <path d="M9 9h6M9 13h4" />
        </svg>
        Para a sessão<span className="badge">{assuntosPendentes(dados) || ""}</span>
      </Link>
      <Link href="/agenda" aria-current={atual === "agenda" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
        </svg>
        Agenda
      </Link>
      <Link href="/mensagens" aria-current={atual === "mensagens" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5h16v11H10l-5 4v-4H4z" />
        </svg>
        Mensagens
        {naoLidas > 0 && (
          <span className="badge">
            {naoLidas}
            <span className="sr"> não {naoLidas === 1 ? "lida" : "lidas"}</span>
          </span>
        )}
      </Link>
      <Link href="/conta" aria-current={atual === "perfil" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
        </svg>
        Perfil
      </Link>
    </nav>
  );
}
