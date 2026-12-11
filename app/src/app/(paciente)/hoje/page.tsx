import Link from "next/link";
import { Suspense } from "react";
import { usuarioAtual } from "@/lib/auth/usuario";

// P5 provisória: o registro do dia chega no passo 3 do doc 13.
export default function HojePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-10">
      <Suspense fallback={<h1 className="text-3xl font-extrabold tracking-tight">Olá</h1>}>
        <Saudacao />
      </Suspense>
      <p className="rounded-2xl bg-card p-5 text-mute">O registro do dia fica aqui. Em construção.</p>
      <Link href="/conta" className="font-semibold text-brand underline-offset-4 hover:underline">
        Conta
      </Link>
    </main>
  );
}

async function Saudacao() {
  const usuario = await usuarioAtual();
  return <h1 className="text-3xl font-extrabold tracking-tight">Olá{usuario.nome ? `, ${usuario.nome}` : ""}</h1>;
}
