import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { CartaoDeAcesso } from "@/components/form";
import { semErro } from "@/lib/dados/exigir";
import { createClient } from "@/lib/supabase/server";
import { aceitarConvite } from "./aceitar";

export const metadata: Metadata = { title: "Convite · Entre Sessões" };

// P1 → P2 → P3 (doc 13, seção 5): quem convidou, o que o app faz, criar conta, consentimento.
export default function ConvitePage({ params, searchParams }: PageProps<"/convite/[token]">) {
  return (
    <Suspense fallback={<CartaoDeAcesso titulo="Convite">{null}</CartaoDeAcesso>}>
      <Convite params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const PROBLEMA: Record<string, string> = {
  invalid: "Este link de convite não existe. Confira se copiou o link inteiro.",
  expired: "Este convite expirou. Peça um novo ao seu profissional.",
  used: "Este convite já foi usado. Se foi você, é só entrar.",
  canceled: "Este convite foi cancelado. Peça um novo ao seu profissional.",
};

async function Convite({ params, searchParams }: Pick<PageProps<"/convite/[token]">, "params" | "searchParams">) {
  await io();
  const { token } = await params;
  const { erro } = await searchParams;
  const supabase = await createClient();
  const valido = /^[0-9a-f]{36}$/.test(token);
  // Falha de conexão não pode virar "este convite não existe".
  const info = valido ? semErro(await supabase.rpc("invite_info", { p_token: token }))?.[0] : undefined;
  const status = info?.status ?? "invalid";

  if (status !== "valid") {
    return (
      <CartaoDeAcesso titulo="Convite">
        <p className="hint" style={{ marginTop: 8 }}>{PROBLEMA[status] ?? PROBLEMA.invalid}</p>
        <p className="sub" style={{ marginTop: 16 }}>
          <Link href="/entrar">Entrar</Link>
        </p>
      </CartaoDeAcesso>
    );
  }

  const quem = info?.professional_name ?? "Seu profissional";
  const { data: claims } = await supabase.auth.getClaims();
  const logado = !!claims?.claims.sub;

  return (
    <CartaoDeAcesso titulo={logado ? "Antes de começar" : `${quem} convidou você`}>
      {info?.council && <p className="hint">{info.council}</p>}
      {!logado ? (
        <>
          <p style={{ marginTop: 12 }}>
            No Entre Sessões você faz um registro diário curto, de uns 25 segundos: sono, humor, energia, ansiedade e
            remédio. Antes de cada sessão, {quem} vê um resumo desses dias.
          </p>
          <p className="help" style={{ marginTop: 14 }}>
            Você não vê gráficos nem pontuações. O app não diagnostica, não dá alertas e não acompanha em tempo real.
          </p>
          <Link href={`/cadastro?convite=${token}`} className="primary" style={{ display: "grid", placeItems: "center", marginTop: 16, textDecoration: "none" }}>
            Criar conta
          </Link>
          <p className="sub" style={{ marginTop: 14 }}>
            Já tem conta? <Link href={`/entrar?convite=${token}`}>Entrar</Link>
          </p>
        </>
      ) : (
        <>
          <p style={{ marginTop: 8 }}>
            <b>{quem} vai ver:</b>
          </p>
          <ul className="lista-consent">
            <li>seus registros diários (sono, como acordou, humor, energia, ansiedade, remédio e as perguntas pedidas);</li>
            <li>o que você escrever em “como foi o seu dia?”;</li>
            <li>os assuntos que você guardar para a sessão com {quem};</li>
            <li>os registros que você já fez antes deste convite.</li>
          </ul>
          <p style={{ marginTop: 12 }}>
            <b>Não vai ver:</b> suas notas pessoais, os assuntos que você anotou antes (a não ser que escolha compartilhar) e os assuntos e as
            mensagens de outro profissional.
          </p>
          <p className="hint" style={{ marginTop: 12 }}>
            Em Perfil, você pode desligar os registros, o que escreve sobre o dia ou os assuntos, e encerrar o compartilhamento
            quando quiser. Cada vez que {quem} abrir o seu resumo, isso fica registrado.
          </p>
          {erro && <p className="err" style={{ marginTop: 12 }}>Não deu para aceitar o convite. Tente de novo.</p>}
          <form action={aceitarConvite.bind(null, token)}>
            <button className="primary" style={{ marginTop: 16 }}>Aceitar e começar</button>
          </form>
          <Link href="/hoje" className="ghost" style={{ display: "grid", placeItems: "center", marginTop: 10, textDecoration: "none", color: "inherit" }}>
            Agora não
          </Link>
        </>
      )}
    </CartaoDeAcesso>
  );
}
