import { describe, expect, it } from "vitest";
import { juntarPerguntas } from "./perguntas";
import type { Pergunta } from "./dados/paciente";

const pergunta = (id: string, label: string, outros: Partial<Pergunta> = {}): Pergunta => ({
  id,
  key: `c${id}`,
  tipo: "scale5",
  label,
  short: null,
  lo: "Nada",
  hi: "Muito",
  anchors: null,
  ...outros,
});
const de = (profissional: string, ...perguntas: Pergunta[]) => ({ vinculo: profissional, profissional, perguntas });
const resumo = (l: ReturnType<typeof juntarPerguntas>) => l.map((g) => [g.ids.join("+"), g.de.join("+")]);

describe("juntarPerguntas", () => {
  it("a mesma pergunta pedida por dois aparece uma vez", () => {
    const r = juntarPerguntas([de("Camila", pergunta("1", "Irritabilidade")), de("Rafael", pergunta("2", " irritabilidade "))]);
    expect(resumo(r)).toEqual([["1+2", "Camila+Rafael"]]);
    expect(r[0].pergunta.label).toBe("Irritabilidade");
  });

  it("ignora acento e interrogação no fim", () => {
    const r = juntarPerguntas([de("Camila", pergunta("1", "Concentração?")), de("Rafael", pergunta("2", "concentracao"))]);
    expect(r).toHaveLength(1);
  });

  it("não junta perguntas com escalas diferentes", () => {
    const r = juntarPerguntas([
      de("Camila", pergunta("1", "Irritabilidade")),
      de("Rafael", pergunta("2", "Irritabilidade", { hi: "Calma" }), pergunta("3", "Irritabilidade", { tipo: "yes_no", lo: null, hi: null })),
    ]);
    expect(r).toHaveLength(3);
  });

  it("não repete o nome de quem pediu duas iguais", () => {
    expect(resumo(juntarPerguntas([de("Camila", pergunta("1", "Apetite"), pergunta("2", "Apetite"))]))).toEqual([["1+2", "Camila"]]);
  });
});
