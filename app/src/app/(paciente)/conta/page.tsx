import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Excluir } from "@/components/excluir";
import { Lembrete } from "@/components/lembrete";
import { Abas } from "@/components/paciente";
import { Acesso } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";
import { carregarLembrete } from "@/lib/dados/lembrete";
import { carregarPaciente } from "@/lib/dados/paciente";
import { carregarVinculos, type Vinculo } from "@/lib/dados/privacidade";
import { fmt } from "@/lib/datas";
import { Encerrar } from "./privacidade";

export const metadata: Metadata = { title: "Perfil · Entre Sessões" };

// Perfil e privacidade do paciente. O do profissional fica em /painel/perfil.
export default function ContaPage() {
  return (
    <div className="pac">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  const usuario = await usuarioAtual();
  if (usuario.papel === "professional") redirect("/painel/perfil");

  const [dados, vinculos, lembrete] = await Promise.all([carregarPaciente(), carregarVinculos(), carregarLembrete()]);
  const ativos = vinculos.filter((v) => v.ativo);
  const encerrados = vinculos.filter((v) => !v.ativo);
  return (
    <>
      <section className="ptab">
        <h2 className="ptitle">Perfil e privacidade</h2>

        <div className="colunas">
          <div className="card">
            <h3>Quem vê seus registros</h3>
            {ativos.length === 0 && (
              <p className="hint">Ninguém além de você. Para compartilhar, abra o convite que o seu profissional enviar.</p>
            )}
            {ativos.map((v) => (
              <Compartilhado key={v.id} v={v} />
            ))}
            {encerrados.length > 0 && (
              <ul className="encerrados">
                {encerrados.map((v) => (
                  <li key={v.id}>
                    {v.profissional}: {v.encerradoPor === "professional" ? "encerrou" : "você encerrou"}
                    {v.ate && ` em ${fmt(v.ate)}`}
                    {v.saiu && " · conta excluída"}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="coluna">
            <div className="card">
              <h3>Lembrete</h3>
              <p className="hint">
                Um evento diário na sua agenda. Para mudar ou parar, apague o evento antigo na própria agenda.
              </p>
              <Lembrete dados={lembrete} />
            </div>

            <div className="card">
              <h3>Seus dados</h3>
              <p className="hint">O arquivo completo inclui suas mensagens e todas as anotações, até as notas pessoais. Guarde em um lugar só seu.</p>
              <div className="baixar">
                <a className="ghost" href="/conta/exportar?formato=csv" download>
                  Baixar planilha dos dias
                </a>
                <a className="ghost" href="/conta/exportar" download>
                  Baixar tudo (JSON)
                </a>
              </div>
            </div>

            <Acesso usuario={usuario} />

            <div className="card">
              <h3>Excluir conta</h3>
              <p className="hint" style={{ marginBottom: 14 }}>
                Apaga a conta, tudo o que você registrou e suas conversas.
              </p>
              <Excluir>
                <p>
                  <b>Isso apaga sua conta, registros, anotações e mensagens, e não tem volta.</b> As conversas somem também para o
                  profissional. Se quiser guardar uma cópia, baixe seus dados
                  antes.
                </p>
              </Excluir>
            </div>
          </div>
        </div>

        <p className="help">
          Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      </section>
      <Abas atual="perfil" dados={dados} />
    </>
  );
}

function Compartilhado({ v }: { v: Vinculo }) {
  return (
    <div className="vinculo">
      <p>
        <b>{v.profissional}</b>
        {v.conselho && <span className="hint"> · {v.conselho}</span>}
      </p>
      <p className="hint">
        Desde {fmt(v.desde)}.{" "}
        {v.ultimaLeitura
          ? `Abriu seu resumo ${v.leituras} ${v.leituras === 1 ? "vez" : "vezes"}, a última em ${fmt(v.ultimaLeitura)}.`
          : "Ainda não abriu seu resumo."}
      </p>
      <p className="hint">Vê seus registros diários, a frase do dia e os assuntos que você guardar para a sessão com {v.profissional}. Não vê suas notas
        pessoais, nem os assuntos e as mensagens de outro profissional.</p>
      <Encerrar vinculo={v.id} profissional={v.profissional} />
    </div>
  );
}
