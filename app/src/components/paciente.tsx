import Link from "next/link";
import { AtualizarAoVoltar } from "@/components/atualizar";
import type { DadosPaciente } from "@/lib/dados/paciente";
import { proximaSessao, separarAnotacoes } from "@/lib/assuntos";
import { cap, dataLonga, fmt } from "@/lib/datas";

// Peças do app do paciente: o topo de Hoje e as abas.

export function Cabecalho({ dados }: { dados: DadosPaciente }) {
  const { hoje, hora, nome, vinculos } = dados;
  const saudacao = hora >= 5 && hora < 12 ? "Bom dia" : hora >= 12 && hora < 18 ? "Boa tarde" : "Boa noite";
  const primeiroNome = nome?.trim().split(/\s+/)[0];
  const proxima = proximaSessao(vinculos, hoje);
  return (
    <>
      <div className="hello">
        <p className="d">{cap(dataLonga(hoje))}</p>
        <h2>
          {saudacao}
          {primeiroNome ? `, ${primeiroNome}` : ""}
        </h2>
        <p className="hint">Como você está? Conte no seu ritmo.</p>
      </div>
      <Link href="/agenda" className="proxima">
        <span>
          <span className="k">Próxima sessão</span>
          {proxima ? (
            <b>
              {proxima.profissional} · {fmt(proxima.data)} às {proxima.hora}
            </b>
          ) : (
            <b>{vinculos.some((v) => v.ativo) ? "Sem data marcada" : "Sem profissional vinculado"}</b>
          )}
        </span>
        <span className="t">Ver agenda</span>
      </Link>
    </>
  );
}

export function Abas({ atual, dados }: { atual: "reg" | "notas" | "agenda" | "mensagens" | "perfil"; dados: DadosPaciente }) {
  const { naoLidas, avisos } = dados;
  const assuntos = separarAnotacoes(dados.notas, dados.vinculos).pendentes.length;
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
        Hoje
      </Link>
      <Link href="/sessao" aria-current={atual === "notas" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 4h14v12l-4 4H5z" />
          <path d="M9 9h6M9 13h4" />
        </svg>
        Preparar sessão
        {assuntos > 0 && (
          <span className="badge">
            {assuntos}
            <span className="sr"> {assuntos === 1 ? "assunto anotado" : "assuntos anotados"}</span>
          </span>
        )}
      </Link>
      <Link href="/agenda" aria-current={atual === "agenda" ? "page" : undefined}>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
        </svg>
        Agenda
        {avisos.length > 0 && (
          <span className="badge">
            {avisos.length}
            <span className="sr"> {avisos.length === 1 ? "mudança para ver" : "mudanças para ver"}</span>
          </span>
        )}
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
