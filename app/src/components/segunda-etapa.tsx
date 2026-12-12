"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { CampoCodigo } from "@/components/codigo";
import { confirmarSegundaEtapa, desligarSegundaEtapa, iniciarSegundaEtapa } from "@/lib/auth/acoes-conta";
import { enviar } from "@/lib/envio";

type Passo = { tela: "parada" } | { tela: "ligar"; fator: string; qr: string; chave: string } | { tela: "desligar" };

// Verificação em duas etapas do profissional, que enxerga os dados de várias pessoas.
export function SegundaEtapa({ ligada }: { ligada: boolean }) {
  const router = useRouter();
  const [passo, setPasso] = useState<Passo>({ tela: "parada" });
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const voltar = () => {
    setPasso({ tela: "parada" });
    setCodigo("");
    setErro("");
  };
  const comecar = () =>
    iniciar(async () => {
      const r = await enviar(iniciarSegundaEtapa);
      setErro(r.ok ? "" : r.erro);
      if (r.ok) setPasso({ tela: "ligar", fator: r.fator, qr: r.qr, chave: r.chave });
    });
  const concluir = () =>
    iniciar(async () => {
      const r = await enviar(() => (passo.tela === "ligar" ? confirmarSegundaEtapa(passo.fator, codigo) : desligarSegundaEtapa(codigo)));
      if (!r.ok) return setErro(r.erro);
      avisar(passo.tela === "ligar" ? "Verificação em duas etapas ligada." : "Verificação em duas etapas desligada.");
      voltar();
      router.refresh();
    });

  return (
    <div className="card">
      <h3>Verificação em duas etapas</h3>
      <p className="hint">
        {ligada
          ? "Ligada. Ao entrar, além da senha ou do código por e-mail, o app pede o código do aplicativo autenticador."
          : "Protege os dados dos seus pacientes mesmo se alguém descobrir sua senha ou abrir seu e-mail. Você usa um aplicativo autenticador, como Google Authenticator ou Microsoft Authenticator."}
      </p>

      {passo.tela === "parada" ? (
        <>
          <button className="ghost cheio" style={{ marginTop: 14 }} disabled={pendente} onClick={ligada ? () => setPasso({ tela: "desligar" }) : comecar}>
            {pendente ? "Um instante…" : ligada ? "Desligar" : "Ligar"}
          </button>
          <p role="status" className="err">{erro}</p>
        </>
      ) : (
        <form
          className="confirma"
          onSubmit={(e) => {
            e.preventDefault();
            concluir();
          }}
        >
          {passo.tela === "ligar" && (
            <>
              <p>1. No aplicativo autenticador, adicione uma conta lendo este código.</p>
              {/* Imagem gerada na hora pelo servidor, sem arquivo para otimizar. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="qr" src={passo.qr} alt="Código QR para o aplicativo autenticador" width={200} height={200} />
              <p className="hint">
                No mesmo aparelho? Digite esta chave no aplicativo: <b className="chave">{passo.chave}</b>
              </p>
              <p>
                2. Guarde a chave em um lugar seguro, fora do celular. <b>Se perder o aparelho, é com ela que você configura outro.</b> Sem
                a chave e sem o aparelho, você fica sem acesso à conta.
              </p>
            </>
          )}
          <CampoCodigo
            rotulo={passo.tela === "ligar" ? "3. Digite o código que aparece no aplicativo" : "Código do aplicativo, para confirmar que é você"}
            name="codigo-etapa"
            autoFocus={passo.tela === "desligar"}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
          />
          <div className="acts">
            <button type="button" className="ghost" disabled={pendente} onClick={voltar}>
              Voltar
            </button>
            <button className="primary sm" disabled={pendente}>
              {pendente ? "Conferindo…" : passo.tela === "ligar" ? "Ligar" : "Desligar"}
            </button>
          </div>
          <p role="status" className="err">{erro}</p>
        </form>
      )}
    </div>
  );
}
