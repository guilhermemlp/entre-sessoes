import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Icone } from "@/components/icones";
import { Abas } from "@/components/paciente";
import { Ajuda, Pessoa, Topo } from "@/components/tela";
import { carregarPaciente } from "@/lib/dados/paciente";
import { dmy } from "@/lib/datas";
import { Preparar } from "./preparar";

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
  return (
    <>
      <section className="ptab tela preparar">
        <Topo titulo="Preparar sessão" texto="Escolha o que deseja levar para a conversa." nome={dados.nome} />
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
                        <Pessoa nome={v.profissional} conselho={v.conselho} />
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
        <Ajuda />
      </section>
      <Abas atual="notas" dados={dados} />
    </>
  );
}
