import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Folhas, Icone } from "@/components/icones";
import { Abas } from "@/components/paciente";
import { carregarPaciente } from "@/lib/dados/paciente";
import { iniciais } from "@/lib/assuntos";
import { dmy } from "@/lib/datas";
import { Pessoa, Preparar } from "./preparar";

export const metadata: Metadata = { title: "Preparar sessão · Entre Sessões" };

// O que a pessoa quer levar para cada sessão, separado do que é só dela.
export default function SessaoPage() {
  return (
    <main className="pac" aria-label="App do paciente">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const dados = await carregarPaciente();
  const ativos = dados.vinculos.filter((v) => v.ativo);
  const letras = iniciais(dados.nome);
  return (
    <>
      <section className="ptab preparar">
        <div className="hello">
          <Folhas className="folhas" />
          {letras && (
            <Link href="/conta" className="av" aria-label="Abrir o perfil">
              {letras}
            </Link>
          )}
          <h2>Preparar sessão</h2>
          <p className="hint">Escolha o que deseja levar para a conversa.</p>
        </div>
        <Preparar
          dono={dados.dono}
          notas={dados.notas}
          vinculos={dados.vinculos}
          sessoes={
            <section className="card associada" aria-labelledby="t-sessoes">
              <div className="cab">
                <Icone nome="calendario" />
                <h3 id="t-sessoes">{ativos.length > 1 ? "Sessões associadas" : "Sessão associada"}</h3>
              </div>
              {ativos.length === 0 ? (
                <p className="empty">Você ainda não tem profissional vinculado.</p>
              ) : (
                <ul>
                  {ativos.map((v) => {
                    const marcada = v.data && v.data >= dados.hoje ? v.data : null;
                    return (
                      <li key={v.id}>
                        <Pessoa vinculo={v} />
                        <span className="quando">
                          <small>{marcada ? "Próxima sessão" : "Sem data marcada"}</small>
                          {marcada && <b>{`${dmy(marcada)} • ${v.hora.replace(":", "h")}`}</b>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Link href="/agenda" className="alink">
                Revisar agenda →
              </Link>
            </section>
          }
        />
        <p className="help">
          <Icone nome="fone" />
          <span>
            Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
          </span>
        </p>
      </section>
      <Abas atual="notas" dados={dados} />
    </>
  );
}
