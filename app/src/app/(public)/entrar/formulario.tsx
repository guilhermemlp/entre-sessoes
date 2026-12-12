"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { CampoSenha } from "@/components/campo-senha";
import { EtapaDoCodigo } from "@/components/codigo";
import { Botao, Campo, Mensagens } from "@/components/form";
import { entrarComSenha, enviarCodigo, type Estado } from "@/lib/auth/acoes";

type Modo = "senha" | "codigo";

export function FormularioEntrar() {
  const [modo, setModo] = useState<Modo>("senha");
  // Esqueceu a senha: o mesmo código por e-mail, e depois de entrar vai criar outra.
  const [nova, setNova] = useState(false);
  const mudar = (m: Modo, esqueceu = false) => {
    setModo(m);
    setNova(esqueceu);
  };
  // Vindo de um convite, volta para ele depois de entrar.
  const convite = useSearchParams().get("convite") ?? undefined;

  return (
    <>
      <div className="pill" role="group" aria-label="Como entrar" style={{ marginTop: 12, gridTemplateColumns: "1fr 1fr" }}>
        <button type="button" aria-pressed={modo === "senha"} onClick={() => mudar("senha")}>
          Com senha
        </button>
        <button type="button" aria-pressed={modo === "codigo"} onClick={() => mudar("codigo")}>
          Com código
        </button>
      </div>

      {modo === "senha" ? <ComSenha convite={convite} esqueci={() => mudar("codigo", true)} /> : <ComCodigo convite={convite} nova={nova} />}

      <p className="sub" style={{ marginTop: 16 }}>
        Ainda não tem conta? <Link href={convite ? `/cadastro?convite=${convite}` : "/cadastro"}>Criar conta</Link>
      </p>
    </>
  );
}

function ComSenha({ convite, esqueci }: { convite?: string; esqueci: () => void }) {
  const [estado, acao, carregando] = useActionState(entrarComSenha, {} as Estado);
  // A senha confere, mas o e-mail do cadastro ainda não foi confirmado.
  if (estado.etapa === "codigo") return <EtapaDoCodigo pedido={estado} convite={convite} cadastro />;
  return (
    <form action={acao}>
      {convite && <input type="hidden" name="convite" value={convite} />}
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={estado.email} required />
      <CampoSenha name="senha" autoComplete="current-password" required />
      <Mensagens erro={estado.erro} />
      <Botao carregando={carregando}>{carregando ? "Entrando…" : "Entrar"}</Botao>
      <p className="sub" style={{ marginTop: 10 }}>
        <button type="button" className="alink solto" onClick={esqueci}>
          Esqueci minha senha
        </button>
      </p>
    </form>
  );
}

function ComCodigo({ convite, nova }: { convite?: string; nova: boolean }) {
  const [enviado, enviar, enviando] = useActionState(enviarCodigo, {} as Estado);
  // Voltar para o pedido do código (outro e-mail).
  const [pedirDeNovo, setPedirDeNovo] = useState(false);

  if (enviado.etapa === "codigo" && !pedirDeNovo) {
    return <EtapaDoCodigo pedido={enviado} convite={convite} nova={nova} aoVoltar={() => setPedirDeNovo(true)} />;
  }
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
        dica={nova ? "Enviamos um código de 6 números. Com ele você entra e cria outra senha." : "Enviamos um código de 6 números para você entrar sem senha."}
        required
      />
      <Mensagens erro={enviado.erro} />
      <Botao carregando={enviando}>{enviando ? "Enviando…" : "Enviar código"}</Botao>
    </form>
  );
}
