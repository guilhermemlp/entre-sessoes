import Link from "next/link";
import { Suspense } from "react";
import { BotaoSair } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";

// P8, por enquanto só dados de acesso e sair.
export default function ContaPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight">Conta</h1>
      <Suspense fallback={<div className="h-20 rounded-2xl bg-card" />}>
        <Dados />
      </Suspense>
      <BotaoSair />
      <Link href="/hoje" className="font-semibold text-brand underline-offset-4 hover:underline">
        Voltar para Hoje
      </Link>
    </main>
  );
}

async function Dados() {
  const usuario = await usuarioAtual();
  return (
    <dl className="grid gap-3 rounded-2xl bg-card p-5">
      <div>
        <dt className="text-sm text-mute">Nome</dt>
        <dd className="font-semibold">{usuario.nome ?? "Sem nome"}</dd>
      </div>
      <div>
        <dt className="text-sm text-mute">E-mail</dt>
        <dd className="font-semibold">{usuario.email}</dd>
      </div>
    </dl>
  );
}
