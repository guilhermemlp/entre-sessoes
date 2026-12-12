"use client";

import { useEffect, useState } from "react";
import type { DadosPaciente } from "@/lib/dados/paciente";
import { lerCopia } from "@/lib/copia";
import { cap, dataLonga } from "@/lib/datas";
import { Registro } from "../(paciente)/hoje/registro";

export function CopiaGuardada() {
  // undefined: ainda não olhou no aparelho.
  const [dados, setDados] = useState<DadosPaciente | null | undefined>(undefined);

  useEffect(() => {
    queueMicrotask(() => setDados(lerCopia()));
    // A conexão voltou: abre o app, que envia o que ficou guardado.
    // Carrega a página inteira de propósito: a tela veio do cache, não há navegação interna a fazer.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    const voltar = () => window.location.assign("/hoje");
    window.addEventListener("online", voltar);
    return () => window.removeEventListener("online", voltar);
  }, []);

  if (dados === undefined) return null;
  return (
    <section className="ptab hoje">
      <div className="hello">
        {dados && <p className="d">{cap(dataLonga(dados.hoje))}</p>}
        <h2>Sem internet</h2>
        <p className="hint">
          {dados
            ? "Você está vendo a cópia guardada neste aparelho. Dá para registrar o dia; o envio acontece quando a conexão voltar."
            : "Não há registros guardados neste aparelho. Conecte à internet para abrir o app."}
        </p>
      </div>
      {/* Link comum: recarrega a página inteira. */}
      <a className="ghost cheio" href="/hoje">
        Tentar abrir de novo
      </a>
      {dados && <Registro dados={dados} semInternet />}
    </section>
  );
}
