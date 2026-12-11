// Página provisória. As telas seguem o doc 13 (docs/13-telas-e-estrutura-entre-sessoes.md).
import Link from "next/link";
export default function Home() {
  return (
    <main className="flex flex-1 flex-col justify-center bg-band px-6 py-16 text-white">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-5xl font-extrabold leading-none tracking-tight">Entre Sessões</h1>
        <p className="mt-4 text-lg opacity-90">
          O registro diário do paciente vira um resumo para o profissional antes de cada consulta.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/entrar"
            className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-semibold text-band"
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="inline-flex min-h-12 items-center rounded-xl border border-white/50 px-6 font-semibold"
          >
            Criar conta
          </Link>
        </div>
      </div>
    </main>
  );
}
