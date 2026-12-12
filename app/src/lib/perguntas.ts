import type { DadosPaciente, Pergunta } from "./dados/paciente";

// Dois profissionais podem pedir a mesma pergunta: a pessoa responde uma vez, e a resposta vale para os dois.

export type PerguntaJunta = { pergunta: Pergunta; ids: string[]; de: string[] };

const igual = (t: string | null) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s?.!]+$/, "")
    .trim();

// Só são a mesma se o texto e a escala forem os mesmos: senão o número marcado não quer dizer a mesma coisa.
const assinatura = (p: Pergunta) => JSON.stringify([p.tipo, ...[p.label, p.lo, p.hi, ...(p.anchors ?? [])].map(igual)]);

export function juntarPerguntas(extras: DadosPaciente["extras"]): PerguntaJunta[] {
  const juntas = new Map<string, PerguntaJunta>();
  for (const { profissional, perguntas } of extras) {
    for (const p of perguntas) {
      const chave = assinatura(p);
      const j = juntas.get(chave) ?? { pergunta: p, ids: [], de: [] };
      j.ids.push(p.id);
      if (!j.de.includes(profissional)) j.de.push(profissional);
      juntas.set(chave, j);
    }
  }
  return [...juntas.values()];
}
