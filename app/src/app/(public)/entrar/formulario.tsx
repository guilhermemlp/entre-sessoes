"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { confirmarCodigo, entrarComSenha, enviarCodigo, type Estado } from "@/lib/auth/acoes";
import { Botao, BotaoSecundario, Campo, Mensagens } from "@/components/form";

type Modo = "senha" | "codigo";

export function FormularioEntrar() {
  const [modo, setModo] = useState<Modo>("senha");
  // Vindo de um convite, volta para ele depois de entrar.
  const convite = useSearchParams().get("convite") ?? undefined;

  return (
    <>
      <div className="pill" role="group" aria-label="Como entrar" style={{ marginTop: 12, gridTemplateColumns: "1fr 1fr" }}>
        <button type="button" aria-pressed={modo === "senha"} onClick={() => setModo("senha")}>
          Com senha
        </button>
        <button type="button" aria-pressed={modo === "codigo"} onClick={() => setModo("codigo")}>
          Com código
        </button>
      </div>

      {modo === "senha" ? <ComSenha convite={convite} /> : <ComCodigo convite={convite} />}

      <p className="sub" style={{ marginTop: 16 }}>
        Ainda não tem conta? <Link href={convite ? `/cadastro?convite=${convite}` : "/cadastro"}>Criar conta</Link>
      </p>
    </>
  );
}

function ComSenha({ convite }: { convite?: string }) {
  const [estado, acao, carregando] = useActionState(entrarComSenha, {} as Estado);
  return (
    <form action={acao}>
      {convite && <input type="hidden" name="convite" value={convite} />}
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={estado.email} required />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Mensagens erro={estado.erro} />
      <Botao carregando={carregando}>{carregando ? "Entrando…" : "Entrar"}</Botao>
    </form>
  );
}

function ComCodigo({ convite }: { convite?: string }) {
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
    <form action={confirmar}>
      <input type="hidden" name="email" value={enviado.email} />
      {convite && <input type="hidden" name="convite" value={convite} />}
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
