import type { Metadata } from "next";
import { Aparencia } from "@/components/aparencia";
import { Avisos } from "@/components/avisos";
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
import { Permissoes } from "./permissoes";
import { Encerrar } from "./privacidade";

export const metadata: Metadata = { title: "Perfil · Entre Sessões" };

// Perfil e privacidade do paciente, em seções. O do profissional fica em /painel/perfil.
export default function ContaPage() {
  return (
    <main className="pac">
      <Suspense fallback={<EsqueletoPaciente />}>
        <Conteudo />
      </Suspense>
    </main>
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
          <div className="coluna">
            <Acesso usuario={usuario} />
            <Aparencia />
            <details className="card mais">
              <summary>Como funciona</summary>
              <h4>Registro do dia</h4>
              <p className="hint">Fica em Hoje. Responda o que quiser; cada toque é salvo.</p>
              <h4>O que o profissional vê</h4>
              <p className="hint">Você escolhe, para cada um, registros, o que escreve sobre o dia e assuntos. Notas pessoais são só suas.</p>
              <h4>Sessões</h4>
              <p className="hint">Na Agenda você confirma presença, pede para remarcar ou cancelar.</p>
              <h4>Em uma emergência</h4>
              <p className="hint">O app não acompanha em tempo real. Ligue 188 (CVV, 24 h) ou 192 (SAMU).</p>
            </details>

            <section className="card" aria-labelledby="t-vinculos">
              <h3 id="t-vinculos">Profissionais e vínculos</h3>
              {ativos.length === 0 && (
                <p className="hint">Nenhum vínculo ativo. Para compartilhar, abra o convite que o seu profissional enviar.</p>
              )}
              {ativos.map((v) => (
                <Ativo key={v.id} v={v} />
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
            </section>

            <section className="card" aria-labelledby="t-veem">
              <h3 id="t-veem">O que cada um vê</h3>
              {dados.vinculos
                .filter((v) => v.ativo)
                .map((v) => (
                  <Permissoes key={v.id} vinculo={v.id} profissional={v.profissional} ve={v.ve} />
                ))}
              <div className="vinculo">
                <p>
                  <span className="tag priv">Só você</span>
                </p>
                <p className="hint">
                  Suas notas pessoais, os assuntos ainda não compartilhados e o que você desligar acima.
                  {ativos.length === 0 && " Enquanto não houver vínculo, ninguém além de você vê nada."}
                  {ativos.length > 1 && " Um profissional não vê os assuntos nem as mensagens do outro."}
                </p>
              </div>
            </section>
          </div>

          <div className="coluna">
            <section className="card" aria-labelledby="t-lembrete">
              <h3 id="t-lembrete">Lembrete</h3>
              <p className="hint">
                Um evento diário na sua agenda. Para mudar ou parar, apague o evento antigo na própria agenda.
              </p>
              <Lembrete dados={lembrete} />
            </section>

            <section className="card" aria-labelledby="t-dados">
              <h3 id="t-dados">Exportar dados</h3>
              <p className="hint">O arquivo completo inclui suas mensagens e todas as anotações, até as notas pessoais. Guarde em um lugar só seu.</p>
              <p className="hint">
                Para o app abrir sem internet, os registros da tela Hoje ficam copiados neste aparelho. Sair da conta apaga a cópia.
              </p>
              <div className="baixar">
                <a className="ghost" href="/conta/exportar?formato=csv" download>
                  Baixar planilha dos dias
                </a>
                <a className="ghost" href="/conta/exportar" download>
                  Baixar tudo (JSON)
                </a>
              </div>
            </section>

            <section className="card" aria-labelledby="t-encerrar">
              <h3 id="t-encerrar">Encerrar conta</h3>
              <p className="hint" style={{ marginBottom: 14 }}>
                Apaga a conta, tudo o que você registrou e suas conversas. Para só parar de compartilhar, use Profissionais e
                vínculos.
              </p>
              <Excluir>
                <p>
                  <b>Isso apaga sua conta, registros, anotações e mensagens, e não tem volta.</b> As conversas somem também para o
                  profissional. Se quiser guardar uma cópia, baixe seus dados antes.
                </p>
              </Excluir>
            </section>
          </div>
        </div>

        <p className="help">
          Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      </section>
      <Abas atual="perfil" dados={dados} />
      <Avisos />
    </>
  );
}

function Ativo({ v }: { v: Vinculo }) {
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
      <Encerrar vinculo={v.id} profissional={v.profissional} />
    </div>
  );
}
