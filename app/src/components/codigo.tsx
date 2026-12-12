"use client";

import { useActionState, type ComponentProps } from "react";
import { Botao, BotaoSecundario, Campo, Mensagens } from "@/components/form";
import { confirmarCodigo, enviarCodigo, reenviarCodigoDoCadastro, type Estado } from "@/lib/auth/acoes";

// Campo do código de 6 números: do e-mail ou do aplicativo autenticador.
export function CampoCodigo(props: { rotulo: string; dica?: string } & ComponentProps<"input">) {
  return <Campo name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="000000" required {...props} />;
}

type Props = {
  // Como o código foi pedido: e-mail, aviso e, quando o envio falhou, o erro.
  pedido: Estado;
  // Cadastro: o código confirma o e-mail. Senão, é o código de acesso.
  cadastro?: boolean;
  dica?: string;
  convite?: string;
  // Entrou para criar uma senha nova.
  nova?: boolean;
  aoVoltar?: () => void;
};

export function EtapaDoCodigo({ pedido, cadastro, dica = "Não chegou? Veja também o spam.", convite, nova, aoVoltar }: Props) {
  const [confirmado, confirmar, confirmando] = useActionState(confirmarCodigo, {} as Estado);
  const [reenviado, reenviar, reenviando] = useActionState(cadastro ? reenviarCodigoDoCadastro : enviarCodigo, pedido);
  return (
    <>
      <form action={confirmar}>
        <input type="hidden" name="email" value={pedido.email} />
        {convite && <input type="hidden" name="convite" value={convite} />}
        {nova && <input type="hidden" name="nova" value="1" />}
        <Mensagens erro={reenviado.erro} aviso={confirmado.erro ? undefined : reenviado.aviso} />
        <CampoCodigo
          rotulo={`Código enviado para ${pedido.email}`}
          dica={dica}
          autoFocus
        />
        <Mensagens erro={confirmado.erro} />
        <Botao carregando={confirmando}>{confirmando ? "Conferindo…" : cadastro ? "Confirmar e-mail" : "Entrar"}</Botao>
      </form>
      <form action={reenviar}>
        <input type="hidden" name="email" value={pedido.email} />
        <BotaoSecundario disabled={reenviando}>{reenviando ? "Enviando…" : "Enviar outro código"}</BotaoSecundario>
      </form>
      {aoVoltar && (
        <BotaoSecundario type="button" onClick={aoVoltar}>
          Usar outro e-mail
        </BotaoSecundario>
      )}
    </>
  );
}
