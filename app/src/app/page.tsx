import Link from "next/link";

// Apresentação: a faixa do topo do protótipo, com entrar e criar conta no lugar de "abrir o app".
export default function Home() {
  return (
    <header className="top">
      <div className="in">
        <div>
          <h1>Entre Sessões</h1>
          <p>O registro diário do paciente vira um resumo para o profissional antes de cada consulta.</p>
        </div>
        <nav className="modes" aria-label="Acesso">
          <Link href="/entrar">Entrar</Link>
          <Link href="/cadastro">Criar conta</Link>
          <Link href="/cadastro/profissional">Sou profissional</Link>
        </nav>
      </div>
    </header>
  );
}
