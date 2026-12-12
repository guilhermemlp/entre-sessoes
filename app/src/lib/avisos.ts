import { fmt, type DataISO } from "@/lib/datas";

// O que o banco guarda em notices: o que mudou por ação da outra pessoa. Aqui vira a frase que a pessoa lê.

export type Aviso = { id: string; texto: string };

export type LinhaDeAviso = { id: string; kind: string; care_link_id: string; data: unknown };

type Dados = {
  request?: "reschedule" | "cancel";
  accepted?: boolean;
  from_on?: DataISO | null;
  from_time?: string | null;
  to_on?: DataISO | null;
  to_time?: string | null;
};

const quando = (data: DataISO, hora?: string | null) => `${fmt(data)}${hora ? ` às ${hora.slice(0, 5)}` : ""}`;

// Nulo: o aviso já não diz nada de útil (fala só de datas que passaram).
export function textoDoAviso({ kind, data }: Pick<LinhaDeAviso, "kind" | "data">, profissional: string, hoje: DataISO): string | null {
  const d = (data ?? {}) as Dados;
  const de = d.from_on && d.from_on >= hoje ? quando(d.from_on, d.from_time) : null;
  const para = d.to_on && d.to_on >= hoje ? quando(d.to_on, d.to_time) : null;

  if (kind === "sharing_ended") return `${profissional} encerrou o acompanhamento pelo app. Seus registros continuam com você.`;

  if (kind === "session_set") {
    if (d.to_on) return para && (de ? `${profissional} mudou sua sessão de ${de} para ${para}.` : `${profissional} marcou sua próxima sessão para ${para}.`);
    return de && `${profissional} desmarcou a sessão de ${de}.`;
  }

  if (kind === "session_added") return para && `${profissional} marcou mais uma sessão: ${para}.`;
  if (kind === "session_removed") return de && `${profissional} desmarcou a sessão de ${de}.`;

  if (kind === "request_answered") {
    if (d.request === "reschedule" && d.accepted) return para && `${profissional} aceitou seu pedido. A sessão agora é ${para}.`;
    if (d.request === "cancel" && d.accepted) return de && `${profissional} aceitou seu pedido. A sessão de ${de} foi cancelada.`;
    return de && `${profissional} não pôde aceitar seu pedido. A sessão de ${de} continua marcada.`;
  }
  return null;
}
