import Link from "next/link";
import { Folhas, Icone } from "@/components/icones";
import { iniciais, profissao } from "@/lib/assuntos";

// Peças comuns às telas do paciente: o topo, quem acompanha e a faixa de ajuda.

export function Topo({ titulo, texto, nome }: { titulo: string; texto: string; nome: string | null }) {
  const letras = iniciais(nome);
  return (
    <div className="hello">
      <Folhas className="folhas" />
      {letras && (
        <Link href="/conta" className="av" aria-label="Abrir o perfil">
          {letras}
        </Link>
      )}
      <h2>{titulo}</h2>
      <p className="hint">{texto}</p>
    </div>
  );
}

// Iniciais, nome e profissão de quem acompanha.
export function Pessoa({ nome, conselho }: { nome: string; conselho?: string | null }) {
  return (
    <span className="pessoa">
      <span className="av" aria-hidden="true">
        {iniciais(nome)}
      </span>
      <span>
        <b>{nome}</b>
        {profissao(conselho) && <small>{profissao(conselho)}</small>}
      </span>
    </span>
  );
}

export function Ajuda() {
  return (
    <p className="help">
      <Icone nome="fone" />
      <span>
        Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
      </span>
    </p>
  );
}
