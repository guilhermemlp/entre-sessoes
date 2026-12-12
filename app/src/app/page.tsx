import { Folhas } from "@/components/icones";
import Link from "next/link";
import { EsquecerCopia } from "@/components/abrir-sem-internet";

// Página inicial pública (proposta de design, seção "Landing Page"): confiança antes de funcionalidades.
// Regra: só afirmar o que o app faz hoje. Sem depoimentos enquanto não houver reais e autorizados.
const PASSOS_PACIENTE = [
  ["Registre o dia", "Uns 25 segundos: sono, humor, energia, ansiedade e remédio. Dá para pular o que quiser."],
  ["Guarde o que quer conversar", "Anote assuntos para a próxima sessão, ou só para você."],
  ["Chegue com o caminho andado", "Seu profissional já viu um resumo dos dias entre uma sessão e outra."],
];

const PASSOS_PROFISSIONAL = [
  ["Convide o paciente", "Um link por WhatsApp ou e-mail, com as perguntas extras que fizerem sentido para o caso."],
  ["Abra o resumo antes da sessão", "Últimos 28 dias, comparação com o período anterior e os assuntos que ele quer tratar."],
  ["Ajuste ao longo do caminho", "Mude as perguntas e marque as próximas sessões pela ficha."],
];

const PRIVACIDADE = [
  ["Você vê antes de aceitar", "O convite mostra o que o profissional vai ver e o que não vai."],
  ["Notas pessoais são só suas", "O que você escreve nelas nunca aparece para o profissional."],
  ["Cada abertura fica registrada", "Quando o profissional abre o seu resumo, o acesso é anotado."],
  ["Sem vigilância", "O app não diagnostica, não dispara alertas e não acompanha em tempo real."],
];

function Passos({ itens }: { itens: string[][] }) {
  return (
    <ol className="passos">
      {itens.map(([titulo, texto]) => (
        <li key={titulo}>
          <b>{titulo}</b>
          <span>{texto}</span>
        </li>
      ))}
    </ol>
  );
}

function Escala({ nome, valor, marcado }: { nome: string; valor: string; marcado: number }) {
  return (
    <>
      <div className="q">
        <span>{nome}</span>
        <span className="val">{valor}</span>
      </div>
      <div className="amostra-seg">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n === marcado ? "on" : undefined}>
            {n}
          </i>
        ))}
      </div>
    </>
  );
}

export default function Home() {
  return (
    <div className="land">
      <EsquecerCopia />
      <header className="land-top">
        <span className="brand">
          <Folhas className="marca" />
          Entre Sessões
        </span>
        <Link href="/entrar" className="ghost">
          Entrar
        </Link>
      </header>

      <main>
        <section className="hero">
          <div>
            <h1>Mais clareza e continuidade entre uma sessão e outra</h1>
            <p className="lead">
              O paciente faz um registro curto por dia. O psicólogo ou psiquiatra vê um resumo antes de cada consulta.
            </p>
            <div className="ctas">
              <Link href="/cadastro" className="primary">
                Sou paciente
              </Link>
              <Link href="/cadastro/profissional" className="ghost">
                Sou profissional
              </Link>
            </div>
            <p className="hint">Recebeu um convite? Abra o link que o seu profissional enviou.</p>
          </div>
          <div className="amostra" role="img" aria-label="Exemplo da tela de registro diário do paciente">
            <div aria-hidden="true">
              <div className="proxima">
                <span>
                  <span className="k">Próxima sessão</span>
                  <b>Quinta, 15:00</b>
                </span>
                <span className="t">em 3 dias</span>
              </div>
              <div className="card">
                <h3>Como foi hoje?</h3>
                <Escala nome="Humor" valor="Bom" marcado={4} />
                <Escala nome="Energia" valor="Média" marcado={3} />
                <p className="status done">Salvo</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="privacidade">
          <h2 id="privacidade">Sua privacidade, de forma clara</h2>
          <ul className="grade">
            {PRIVACIDADE.map(([titulo, texto]) => (
              <li key={titulo} className="card">
                <h3>{titulo}</h3>
                <p className="hint">{texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="como">
          <h2 id="como">Como funciona</h2>
          <div className="dois">
            <div>
              <h3>Para quem faz terapia</h3>
              <Passos itens={PASSOS_PACIENTE} />
            </div>
            <div>
              <h3>Para psicólogos e psiquiatras</h3>
              <Passos itens={PASSOS_PROFISSIONAL} />
            </div>
          </div>
        </section>

        <section className="final" aria-labelledby="comecar">
          <h2 id="comecar">Comece quando quiser</h2>
          <div className="ctas">
            <Link href="/cadastro" className="primary">
              Sou paciente
            </Link>
            <Link href="/cadastro/profissional" className="ghost">
              Sou profissional
            </Link>
          </div>
        </section>
      </main>

      <footer className="land-rodape">
        <p>
          O Entre Sessões não é um serviço de emergência. Se precisar de ajuda agora, ligue <b>188</b> (CVV, 24 h) ou{" "}
          <b>192</b> (SAMU).
        </p>
      </footer>
    </div>
  );
}
