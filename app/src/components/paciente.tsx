import Link from "next/link";
import { AlternarTema } from "@/components/aparencia";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { Folhas, Icone } from "@/components/icones";
import type { DadosPaciente } from "@/lib/dados/paciente";
import { proximaSessao, separarAnotacoes } from "@/lib/assuntos";
import { cap, dataLonga, parse } from "@/lib/datas";
import pacote from "../../package.json";

// Peças do app do paciente: o topo de Hoje e as abas.

export function Cabecalho({ dados }: { dados: DadosPaciente }) {
  const { hoje, hora, nome, vinculos } = dados;
  const saudacao = hora >= 5 && hora < 12 ? "Bom dia" : hora >= 12 && hora < 18 ? "Boa tarde" : "Boa noite";
  const partes = nome?.trim().split(/\s+/) ?? [];
  const primeiroNome = partes[0];
  const iniciais = [partes[0], partes.length > 1 ? partes.at(-1) : undefined].map((p) => p?.[0] ?? "").join("").toUpperCase();
  const proxima = proximaSessao(vinculos, hoje);
  return (
    <>
      <div className="hello">
        <Folhas className="folhas" />
        {iniciais && (
          <Link href="/conta" className="av" aria-label="Abrir o perfil">
            {iniciais}
          </Link>
        )}
        <p className="d">{cap(dataLonga(hoje))}</p>
        <h2>
          {saudacao}
          {primeiroNome ? `, ${primeiroNome}` : ""}!
        </h2>
        <p className="hint">Como você está? Conte no seu ritmo.</p>
      </div>
      <Link href="/agenda" className="proxima">
        <Icone nome="calendario" />
        <span className="quando">
          <span className="k">Próxima sessão</span>
          {proxima ? (
            <b>
              {parse(proxima.data).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })} • {proxima.hora.replace(":", "h")} com{" "}
              {proxima.profissional}
            </b>
          ) : (
            <b>{vinculos.some((v) => v.ativo) ? "Sem data marcada" : "Sem profissional vinculado"}</b>
          )}
        </span>
        <span className="t">
          <span className="so-web">Ver detalhes </span>→
        </span>
      </Link>
    </>
  );
}

export function Abas({ atual, dados }: { atual: "reg" | "notas" | "agenda" | "mensagens" | "perfil"; dados: DadosPaciente }) {
  const { naoLidas, avisos } = dados;
  const assuntos = separarAnotacoes(dados.notas, dados.vinculos).pendentes.length;
  return (
    <>
      {/* No celular o menu fica embaixo, e o nome do app vai para o alto. */}
      <span className="brand marca-topo so-celular">
        <Folhas className="marca" />
        Entre Sessões
      </span>
      <nav className="tabs" aria-label="Seções do app">
        <AtualizarAoVoltar />
        <span className="brand so-web">
          <Folhas className="marca" />Entre Sessões
        </span>
        <Link href="/hoje" aria-current={atual === "reg" ? "page" : undefined}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
          </svg>
          Hoje
        </Link>
        <Link href="/sessao" aria-current={atual === "notas" ? "page" : undefined}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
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
        <AlternarTema />
        <small className="versao so-web">v{pacote.version}</small>
      </nav>
    </>
  );
}
