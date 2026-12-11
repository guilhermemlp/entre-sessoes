"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { confirmarCodigo, entrarComSenha, enviarCodigo, type Estado } from "@/lib/auth/acoes";
import { Botao, BotaoSecundario, Campo, Mensagens } from "@/components/form";

type Modo = "senha" | "codigo";

export function FormularioEntrar() {
  const [modo, setModo] = useState<Modo>("senha");

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Como entrar" className="grid grid-cols-2 gap-1 rounded-xl bg-panel p-1">
        {(["senha", "codigo"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={modo === m}
            onClick={() => setModo(m)}
            className="min-h-11 rounded-lg text-sm font-semibold text-mute aria-selected:bg-card aria-selected:text-ink aria-selected:shadow-sm"
          >
            {m === "senha" ? "Com senha" : "Com código por e-mail"}
          </button>
        ))}
      </div>

      {modo === "senha" ? <ComSenha /> : <ComCodigo />}

      <p className="text-center text-sm text-mute">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-brand underline-offset-4 hover:underline">
          Criar conta
        </Link>
      </p>
    </div>
  );
}

function ComSenha() {
  const [estado, acao, carregando] = useActionState(entrarComSenha, {} as Estado);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <Campo
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={estado.email}
        required
      />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Mensagens erro={estado.erro} />
      <Botao carregando={carregando}>{carregando ? "Entrando…" : "Entrar"}</Botao>
    </form>
  );
}

function ComCodigo() {
  const [enviado, enviar, enviando] = useActionState(enviarCodigo, {} as Estado);
  const [confirmado, confirmar, confirmando] = useActionState(confirmarCodigo, {} as Estado);
  // Voltar para o pedido do código (outro e-mail ou novo envio).
  const [pedirDeNovo, setPedirDeNovo] = useState(false);

  if (enviado.etapa !== "codigo" || pedirDeNovo) {
    return (
      <form
        action={(form) => {
          setPedirDeNovo(false);
          enviar(form);
        }}
        className="flex flex-col gap-4"
      >
        <Campo
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={enviado.email}
          dica="Enviamos um código de 6 números. Serve também se você esqueceu a senha."
          required
        />
        <Mensagens erro={enviado.erro} />
        <Botao carregando={enviando}>{enviando ? "Enviando…" : "Enviar código"}</Botao>
      </form>
    );
  }

  return (
    <form action={confirmar} className="flex flex-col gap-4">
      <input type="hidden" name="email" value={enviado.email} />
      <Mensagens aviso={confirmado.erro ? undefined : enviado.aviso} />
      <Campo
        rotulo={`Código enviado para ${enviado.email}`}
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        placeholder="000000"
        required
        autoFocus
      />
      <Mensagens erro={confirmado.erro} />
      <Botao carregando={confirmando}>{confirmando ? "Conferindo…" : "Entrar"}</Botao>
      <BotaoSecundario type="button" onClick={() => setPedirDeNovo(true)}>
        Usar outro e-mail ou pedir novo código
      </BotaoSecundario>
    </form>
  );
}
