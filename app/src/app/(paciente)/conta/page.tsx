import type { Metadata } from "next";
import { Aparencia } from "@/components/aparencia";
import { Avisos } from "@/components/avisos";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { EsqueletoPaciente } from "@/components/esqueleto";
import { Excluir } from "@/components/excluir";
import { Icone } from "@/components/icones";
import { Lembrete } from "@/components/lembrete";
import { Abas } from "@/components/paciente";
import { Acesso } from "@/components/sair";
import { Ajuda, Pessoa, Topo } from "@/components/tela";
import { usuarioAtual } from "@/lib/auth/usuario";
import { carregarLembrete } from "@/lib/dados/lembrete";
import { carregarPaciente } from "@/lib/dados/paciente";
import { carregarVinculos, type Vinculo } from "@/lib/dados/privacidade";
import { fmt } from "@/lib/datas";
import type { Ve } from "@/lib/permissoes";
import { Permissoes } from "./permissoes";
import { Aparelhos, Encerrar, TenhoConvite } from "./privacidade";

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
      <section className="ptab tela conta">
        <Topo titulo="Perfil e privacidade" texto="Sua conta e quem vê o que você registra." nome={dados.nome} />

        <div className="grade2">
          <div className="grade2-col">
            <Acesso usuario={usuario} />

            <Cartao icone="escudo" titulo="Aparelhos">
              <p className="hint">Perdeu um celular ou entrou em um computador que não é seu?</p>
              <Aparelhos />
            </Cartao>

            {ativos.map((v) => (
              <Profissional key={v.id} v={v} ve={dados.vinculos.find((x) => x.id === v.id)?.ve} />
            ))}

            <Cartao icone="cadeado" titulo="Só você">
              <p className="hint">
                Suas notas pessoais, os assuntos ainda não compartilhados e o que você desligar em cada profissional.
                {ativos.length === 0 && " Enquanto não houver vínculo, ninguém além de você vê nada."}
                {ativos.length > 1 && " Um profissional não vê os assuntos nem as mensagens do outro."}
              </p>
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
            </Cartao>

            <Cartao icone="ok" titulo={ativos.length ? "Outro profissional?" : "Vincular um profissional"}>
              <p className="hint">Peça o convite a quem acompanha você. Nada é compartilhado antes de você aceitar.</p>
              <TenhoConvite />
            </Cartao>
          </div>

          <div className="grade2-col">
            <Cartao icone="relogio" titulo="Lembrete">
              <p className="hint">Um evento diário na sua agenda. Para mudar ou parar, apague o evento antigo na própria agenda.</p>
              <Lembrete dados={lembrete} />
            </Cartao>

            <Aparencia />

            <Cartao icone="baixar" titulo="Seus dados">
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
            </Cartao>

            <details className="card mais">
              <summary>Como funciona</summary>
              <h4>Registro do dia</h4>
              <p className="hint">Fica em Hoje. Responda o que quiser; cada toque é salvo.</p>
              <h4>O que o profissional vê</h4>
              <p className="hint">Você escolhe, para cada um, registros, o que escreve sobre o dia e assuntos. Notas pessoais são só suas.</p>
              <h4>Sessões</h4>
              <p className="hint">Na Agenda você confirma presença, pede para remarcar ou cancelar.</p>
              <h4>Ter o app no celular</h4>
              <p className="hint">
                No iPhone, abra no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. No Android, abra o menu do
                navegador e toque em “Instalar app”.
              </p>
              <h4>Em uma emergência</h4>
              <p className="hint">O app não acompanha em tempo real. Ligue 188 (CVV, 24 h) ou 192 (SAMU).</p>
            </details>

            <Cartao icone="info" titulo="Encerrar conta">
              <p className="hint">
                Apaga a conta, tudo o que você registrou e suas conversas. Para só parar de compartilhar, encerre o vínculo no
                cartão do profissional.
              </p>
              <Excluir>
                <p>
                  <b>Isso apaga sua conta, registros, anotações e mensagens, e não tem volta.</b> As conversas somem também para o
                  profissional. Se quiser guardar uma cópia, baixe seus dados antes.
                </p>
              </Excluir>
            </Cartao>
          </div>
        </div>

        <Ajuda />
      </section>
      <Abas atual="perfil" dados={dados} />
      <Avisos />
    </>
  );
}

function Cartao({ icone, titulo, children }: { icone: Parameters<typeof Icone>[0]["nome"]; titulo: string; children: ReactNode }) {
  return (
    <section className="card" aria-label={titulo}>
      <div className="cab">
        <Icone nome={icone} />
        <h3>{titulo}</h3>
      </div>
      {children}
    </section>
  );
}

// Um cartão por profissional: quem é, o que já abriu, o que vê e como encerrar.
function Profissional({ v, ve }: { v: Vinculo; ve?: Ve }) {
  return (
    <section className="card vinculo-card" aria-label={v.profissional}>
      <Pessoa nome={v.profissional} conselho={v.conselho} />
      <p className="hint">
        {v.conselho && `${v.conselho} · `}
        Desde {fmt(v.desde)}.{" "}
        {v.ultimaLeitura
          ? `Abriu seu resumo ${v.leituras} ${v.leituras === 1 ? "vez" : "vezes"}, a última em ${fmt(v.ultimaLeitura)}.`
          : "Ainda não abriu seu resumo."}
      </p>
      {ve && <Permissoes vinculo={v.id} profissional={v.profissional} ve={ve} />}
      <Encerrar vinculo={v.id} profissional={v.profissional} />
    </section>
  );
}
