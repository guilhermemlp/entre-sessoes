"use client";

import Link from "next/link";
import { useActionState } from "react";
import { criarConta, type Estado } from "@/lib/auth/acoes";
import { Botao, Campo, Mensagens } from "@/components/form";

export function FormularioCadastro() {
  const [estado, acao, carregando] = useActionState(criarConta, {} as Estado);

  return (
    <div className="flex flex-col gap-5">
      <form action={acao} className="flex flex-col gap-4">
        <Campo
          rotulo="Como quer ser chamado"
          name="nome"
          autoComplete="given-name"
          maxLength={80}
          defaultValue={estado.nome}
          required
        />
        <Campo
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={estado.email}
          required
        />
        <Campo
          rotulo="Senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          dica="Pelo menos 8 caracteres."
          required
        />
        <Mensagens erro={estado.erro} aviso={estado.aviso} />
        <Botao carregando={carregando}>{carregando ? "Criando…" : "Criar conta"}</Botao>
      </form>
      <p className="text-center text-sm text-mute">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-semibold text-brand underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
