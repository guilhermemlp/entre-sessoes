"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { criarConta, type Estado } from "@/lib/auth/acoes";
import { CampoSenha } from "@/components/campo-senha";
import { EtapaDoCodigo } from "@/components/codigo";
import { Botao, Campo, Mensagens } from "@/components/form";

// Cadastro de paciente. Com convite (?convite=), volta para o convite depois de criar a conta.
export function FormularioCadastro() {
  const t = useSearchParams().get("convite");
  const convite = t && /^[0-9a-f]{36}$/.test(t) ? t : undefined;
  const [estado, acao, carregando] = useActionState(criarConta, {} as Estado);

  return (
    <>
      {estado.etapa === "codigo" ? (
        <EtapaDoCodigo pedido={estado} convite={convite} cadastro dica="Não chegou? Veja também o spam. Se você já tinha conta com este e-mail, use Entrar." />
      ) : (
        <form action={acao}>
          {convite && <input type="hidden" name="convite" value={convite} />}
          <Campo rotulo="Como quer ser chamado" name="nome" autoComplete="given-name" maxLength={80} defaultValue={estado.nome} required />
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={estado.email} required />
          <CampoSenha name="senha" autoComplete="new-password" minLength={8} dica="Pelo menos 8 caracteres." required />
          <Mensagens erro={estado.erro} />
          <Botao carregando={carregando}>{carregando ? "Criando…" : "Criar conta"}</Botao>
        </form>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        Já tem conta? <Link href={convite ? `/entrar?convite=${convite}` : "/entrar"}>Entrar</Link>
      </p>
      {!convite && (
        <p className="sub" style={{ marginTop: 4 }}>
          É profissional? <Link href="/cadastro/profissional">Cadastro de profissional</Link>
        </p>
      )}
    </>
  );
}
