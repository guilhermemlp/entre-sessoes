"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avisar } from "@/components/avisos";
import { criarEnderecoDaAgenda, desligarEnderecoDaAgenda } from "@/lib/dados/acoes-calendario";
import { enviar } from "@/lib/envio";

export type Ligacao = { iniciais: boolean; criada: string; lida: string | null } | null;

// A agenda no Google, na Apple ou no Outlook. Vai só daqui para lá: o que for criado lá não volta.
export function Calendario({ ligacao }: { ligacao: Ligacao }) {
  const router = useRouter();
  const [iniciais, setIniciais] = useState(ligacao?.iniciais ?? false);
  const [endereco, setEndereco] = useState("");
  const [copiado, setCopiado] = useState("");
  const [trocar, setTrocar] = useState(false);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const criar = () =>
    iniciar(async () => {
      const r = await enviar(() => criarEnderecoDaAgenda(iniciais));
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      setEndereco(`${window.location.origin}/calendario/${r.token}.ics`);
      setTrocar(false);
      router.refresh();
    });

  const desligar = () =>
    iniciar(async () => {
      const r = await enviar(desligarEnderecoDaAgenda);
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      setEndereco("");
      setTrocar(false);
      avisar("Agenda desligada. O endereço não funciona mais.");
      router.refresh();
    });

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(endereco);
      setCopiado("Copiado");
    } catch {
      setCopiado("Não foi possível copiar");
    }
    setTimeout(() => setCopiado(""), 1800);
  };

  const webcal = endereco.replace(/^https?:/, "webcal:");
  const opcao = (
    <label className="ck">
      <input type="checkbox" checked={iniciais} onChange={(e) => setIniciais(e.target.checked)} /> Mostrar as iniciais do paciente
    </label>
  );

  return (
    <div className="card" id="calendario">
      <h3>Agenda no Google ou no celular</h3>
      <p className="hint">
        Mostra suas sessões e compromissos em outro calendário. Lá aparece só “Sessão” ou “Compromisso”, sem nome de paciente nem título.
      </p>

      {endereco ? (
        <>
          <p>
            <b>Endereço criado.</b> Ele só aparece agora. Quem tiver o endereço vê seus horários: não o publique.
          </p>
          <div className="copiar">
            <input type="text" readOnly value={endereco} aria-label="Endereço da agenda" onFocus={(e) => e.target.select()} />
            <button type="button" className="ghost" onClick={copiar}>
              {copiado || "Copiar"}
            </button>
          </div>
          <div className="baixar">
            <a className="primary sm" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer">
              Adicionar ao Google Agenda
            </a>
            <a className="ghost" href={webcal}>
              iPhone, Mac ou Outlook
            </a>
          </div>
          <p className="hint">O Google decide quando atualizar, e pode levar até um dia. Para o horário do momento, vale a agenda daqui.</p>
          <button type="button" className="alink" onClick={() => setEndereco("")}>
            Concluir
          </button>
        </>
      ) : ligacao ? (
        <>
          <p>
            <span className="tag">Ligada</span> Desde {ligacao.criada}.{" "}
            {ligacao.lida ? `Última leitura: ${ligacao.lida}.` : "Nenhum calendário leu ainda."}
            {ligacao.iniciais && " Com as iniciais dos pacientes."}
          </p>
          {trocar ? (
            <div className="confirma">
              <p>Criar outro endereço? O atual para de funcionar, e você adiciona o novo no seu calendário.</p>
              {opcao}
              <div className="acts">
                <button type="button" className="ghost" disabled={pendente} onClick={() => setTrocar(false)}>
                  Cancelar
                </button>
                <button type="button" className="primary sm" disabled={pendente} onClick={criar}>
                  {pendente ? "Criando…" : "Criar outro"}
                </button>
              </div>
            </div>
          ) : (
            <div className="baixar">
              <button type="button" className="ghost" onClick={() => setTrocar(true)}>
                Criar outro endereço
              </button>
              <button type="button" className="ghost" disabled={pendente} onClick={desligar}>
                Desligar
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {opcao}
          <div className="baixar">
            <button type="button" className="primary sm" disabled={pendente} onClick={criar}>
              {pendente ? "Criando…" : "Criar endereço"}
            </button>
          </div>
        </>
      )}
      <p role="status" className="err">
        {erro}
      </p>
    </div>
  );
}
