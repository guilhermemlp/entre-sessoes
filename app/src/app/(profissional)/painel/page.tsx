import { Suspense } from "react";
import { BotaoSair } from "@/components/sair";
import { usuarioAtual } from "@/lib/auth/usuario";

// R2 provisória: a lista de pacientes chega no passo 2 do doc 13. O proxy só deixa entrar profissional.
export default function PainelPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<h1 className="text-3xl font-extrabold tracking-tight">Pacientes</h1>}>
        <Titulo />
      </Suspense>
      <p className="rounded-2xl bg-card p-5 text-mute">A lista de pacientes fica aqui. Em construção.</p>
      <div className="max-w-xs">
        <BotaoSair />
      </div>
    </main>
  );
}

async function Titulo() {
  const usuario = await usuarioAtual();
  return (
    <h1 className="text-3xl font-extrabold tracking-tight">
      Pacientes{usuario.nome ? <span className="block text-base font-medium text-mute">{usuario.nome}</span> : null}
    </h1>
  );
}
