import { dataLonga, hojeNoFuso, somar, type DataISO } from "./datas";

// Conversa entre paciente e profissional: ordem, junção e separação por dia. Sem leitura nem gravação.

export type Mensagem = { id: number; minha: boolean; texto: string; em: string };

export const MAXIMO = 2000;

// Junta o que já está na tela com o que chegou. A mesma mensagem pode vir pelos dois caminhos (envio e busca).
export function juntar(atuais: Mensagem[], novas: Mensagem[]): Mensagem[] {
  const ids = new Set(atuais.map((m) => m.id));
  const ineditas = novas.filter((m) => !ids.has(m.id));
  return ineditas.length ? [...atuais, ...ineditas].sort((a, b) => a.id - b.id) : atuais;
}

export type DiaDeConversa = { data: DataISO; titulo: string; mensagens: (Mensagem & { hora: string })[] };

// O dia e a hora são os do fuso de quem lê.
export function porDia(mensagens: Mensagem[], timeZone: string, hoje: DataISO): DiaDeConversa[] {
  const relogio = new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const dias: DiaDeConversa[] = [];
  for (const m of mensagens) {
    const quando = new Date(m.em);
    const data = hojeNoFuso(timeZone, quando);
    if (dias.at(-1)?.data !== data) {
      const ano = data.slice(0, 4) === hoje.slice(0, 4) ? "" : ` de ${data.slice(0, 4)}`;
      const titulo = data === hoje ? "Hoje" : data === somar(-1, hoje) ? "Ontem" : dataLonga(data) + ano;
      dias.push({ data, titulo, mensagens: [] });
    }
    dias.at(-1)!.mensagens.push({ ...m, hora: relogio.format(quando) });
  }
  return dias;
}
