// Cópia da tela "Hoje" neste aparelho, para o app abrir sem internet. É dado de saúde: guarda só o que essa
// tela mostra (sem anotações) e some ao sair da conta, porque usa o mesmo prefixo dos rascunhos.

import type { DadosPaciente } from "@/lib/dados/paciente";
import { hojeNoFuso } from "@/lib/datas";
import { doAparelho, PREFIXO, type Guarda } from "@/lib/rascunho";

const CHAVE = `${PREFIXO}copia`;

export function guardarCopia(dados: DadosPaciente, guarda: () => Guarda = doAparelho) {
  try {
    guarda().setItem(CHAVE, JSON.stringify({ ...dados, notas: [], naoLidas: 0, avisos: [] }));
  } catch {}
}

export function lerCopia(agora = new Date(), guarda: () => Guarda = doAparelho): DadosPaciente | null {
  try {
    const dados = JSON.parse(guarda().getItem(CHAVE) ?? "null") as DadosPaciente | null;
    if (!dados) return null;
    const hora = new Intl.DateTimeFormat("en-GB", { timeZone: dados.fuso, hour: "numeric", hourCycle: "h23" });
    // A cópia pode ser de dias atrás: "hoje" é o de agora.
    return { ...dados, hoje: hojeNoFuso(dados.fuso, agora), hora: Number(hora.format(agora)) };
  } catch {
    return null;
  }
}

export function apagarCopia(guarda: () => Guarda = doAparelho) {
  try {
    guarda().removeItem(CHAVE);
  } catch {}
}

// Algo escrito ou tocado que o banco ainda não confirmou.
export function temEnvioPendente(guarda: () => Guarda = doAparelho) {
  try {
    const g = guarda();
    return Array.from({ length: g.length }, (_, i) => g.key(i)).some((k) => k?.startsWith(PREFIXO) && k !== CHAVE);
  } catch {
    return false;
  }
}
