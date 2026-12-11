// Página provisória. As telas seguem o doc 13 (docs/13-telas-e-estrutura-entre-sessoes.md).
export default function Home() {
  return (
    <main className="flex flex-1 flex-col justify-center bg-band px-6 py-16 text-white">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-5xl font-extrabold leading-none tracking-tight">Entre Sessões</h1>
        <p className="mt-4 text-lg opacity-90">
          O registro diário do paciente vira um resumo para o profissional antes de cada consulta.
        </p>
        <p className="mt-8 text-sm opacity-75">Em construção.</p>
      </div>
    </main>
  );
}
