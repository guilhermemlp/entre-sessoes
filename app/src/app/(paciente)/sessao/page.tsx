import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Abas } from "@/components/paciente";
import { carregarPaciente } from "@/lib/dados/paciente";
import { cap, fmt } from "@/lib/datas";
import { Preparar } from "./preparar";

export const metadata: Metadata = { title: "Preparar sessão · Entre Sessões" };

// O que a pessoa quer levar para cada sessão, separado do que é só dela.
export default function SessaoPage() {
  return (
    <div className="pac" aria-label="App do paciente">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  const dados = await carregarPaciente();
  const ativos = dados.vinculos.filter((v) => v.ativo);
  return (
    <>
      <section className="ptab">
        <div>
          <h2 className="ptitle">Preparar sessão</h2>
          <p className="hint">Anote antes de esquecer o que deseja levar para a conversa.</p>
        </div>
        <Preparar notas={dados.notas} vinculos={dados.vinculos} />
        {ativos.length > 0 && (
          <section className="card">
            <h3>{ativos.length === 1 ? "Próxima sessão" : "Próximas sessões"}</h3>
            <ul className="held">
              {ativos.map((v) => (
                <li key={v.id}>
                  {v.profissional}
                  <span>{v.data && v.data >= dados.hoje ? `${cap(fmt(v.data))} às ${v.hora}` : "Sem data marcada"}</span>
                </li>
              ))}
            </ul>
            <Link href="/agenda" className="alink">
              Ver agenda
            </Link>
          </section>
        )}
        <p className="help">
          Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      </section>
      <Abas atual="notas" dados={dados} />
    </>
  );
}
