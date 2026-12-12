"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { CampoCodigo } from "@/components/codigo";
import { Botao, BotaoSecundario, Mensagens } from "@/components/form";
import { sair } from "@/components/sair";
import { verificarSegundaEtapa, type Estado } from "@/lib/auth/acoes";

export function FormularioVerificar() {
  const busca = useSearchParams();
  const convite = busca.get("convite");
  const [estado, acao, carregando] = useActionState(verificarSegundaEtapa, {} as Estado);
  const [erro, setErro] = useState("");
  return (
    <>
      <form action={acao}>
        {convite && <input type="hidden" name="convite" value={convite} />}
        {busca.get("nova") === "1" && <input type="hidden" name="nova" value="1" />}
        <CampoCodigo rotulo="Código do aplicativo autenticador" dica="Abra o aplicativo e digite os 6 números que aparecem para Entre Sessões." autoFocus />
        <Mensagens erro={estado.erro || erro} />
        <Botao carregando={carregando}>{carregando ? "Conferindo…" : "Continuar"}</Botao>
      </form>
      <BotaoSecundario type="button" onClick={async () => setErro(await sair())}>
        Entrar com outra conta
      </BotaoSecundario>
      <p className="hint" style={{ marginTop: 14 }}>
        Trocou de celular? Adicione a conta no aplicativo novo com a chave que você guardou ao ligar a verificação.
      </p>
    </>
  );
}
