import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoBloco } from "@/components/esqueleto";
import { BotaoSair } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";

export const metadata: Metadata = { title: "Conta · Entre Sessões" };

// P8, por enquanto dados de acesso e sair. Serve também ao profissional (link no painel).
export default function ContaPage() {
  return (
    <div className="pac">
      <section className="ptab">
        <h2 className="ptitle">Conta</h2>
        <Suspense fallback={<EsqueletoBloco />}>
          <Dados />
        </Suspense>
        <div className="card">
          <BotaoSair />
        </div>
        <p className="help">
          Precisa de ajuda agora? Ligue <b>188</b> (CVV, 24 h) ou <b>192</b> (SAMU).
        </p>
      </section>
    </div>
  );
}

async function Dados() {
  const usuario = await usuarioAtual();
  const voltar = usuario.papel === "professional" ? "/painel" : "/hoje";
  return (
    <>
      <div className="card">
        <p className="hint">Nome</p>
        <p style={{ fontWeight: 700 }}>{usuario.nome ?? "Sem nome"}</p>
        <p className="hint" style={{ marginTop: 10 }}>E-mail</p>
        <p style={{ fontWeight: 700 }}>{usuario.email}</p>
      </div>
      <Link href={voltar} className="link">
        ← Voltar
      </Link>
    </>
  );
}
