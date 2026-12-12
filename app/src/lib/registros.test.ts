import { describe, expect, it } from "vitest";
import { anterior, atividadeRecente, estatistica, periodo, poucas, marcas, ausencia, redacoes, indicadores } from "./registros";
import type { Dia } from "./resumo";

const HOJE = "2026-12-28";
const d = (date: string, humor?: number): Dia => ({ date, humor, x: {}, em: date });
const registros = [d("2026-11-30", 2), d("2026-12-22", 4), d("2026-12-23", 2), d("2026-12-25"), d("2026-12-27", 3)];

describe("período", () => {
  it("conta os dias incluindo hoje", () => {
    expect(periodo("7", HOJE, "2026-12-14")).toEqual({ de: "2026-12-22", ate: HOJE, dias: 7 });
    expect(periodo("28", HOJE, "2026-12-14")).toEqual({ de: "2026-12-01", ate: HOJE, dias: 28 });
  });
  it("desde a sessão começa no dia seguinte a ela", () => {
    expect(periodo("sessao", HOJE, "2026-12-21")).toEqual({ de: "2026-12-22", ate: HOJE, dias: 7 });
    expect(periodo("sessao", HOJE, HOJE)).toEqual({ de: HOJE, ate: HOJE, dias: 1 });
  });
  it("o anterior tem o mesmo tamanho e termina na véspera", () => {
    expect(anterior(periodo("7", HOJE, HOJE))).toEqual({ de: "2026-12-15", ate: "2026-12-21", dias: 7 });
  });
});

describe("estatística", () => {
  const p = periodo("7", HOJE, HOJE);
  it("conta só as respostas do indicador no período: ausência não vira zero", () => {
    expect(estatistica(registros, (x) => x.humor, p)).toEqual({
      n: 3,
      media: 3,
      pontos: [{ date: "2026-12-22", v: 4 }, { date: "2026-12-23", v: 2 }, { date: "2026-12-27", v: 3 }],
    });
  });
  it("sem resposta, sem média", () => {
    expect(estatistica([], (x) => x.humor, p)).toEqual({ n: 0, media: null, pontos: [] });
  });
  it("menos de 5 respostas é amostra pequena", () => {
    expect([poucas(0), poucas(4), poucas(5)]).toEqual([true, true, false]);
  });
});

describe("atividade recente", () => {
  it("junta registros, assuntos e sessões, do mais novo para o mais antigo", () => {
    expect(atividadeRecente({ registros, assuntos: [{ date: "2026-12-26" }], feitas: ["2026-12-21"] }, 4)).toEqual([
      { date: "2026-12-27", texto: "Registro diário enviado" },
      { date: "2026-12-26", texto: "Assunto adicionado para a sessão" },
      { date: "2026-12-25", texto: "Registro diário enviado" },
      { date: "2026-12-23", texto: "Registro diário enviado" },
    ]);
  });
  it("diz quando o registro foi preenchido depois", () => {
    const tarde = [{ ...d("2026-12-20"), em: "2026-12-23" }];
    expect(atividadeRecente({ registros: tarde, assuntos: [], feitas: [] }, 3)[0].texto).toContain("preenchido depois");
  });
});

describe("texto da pergunta ao longo do período", () => {
  const dia = (date: string, texto?: string) => ({ date, x: {}, em: date, ...(texto ? { textos: { p1: texto } } : {}) });

  it("lista cada redação usada, com o primeiro e o último dia", () => {
    const r = [dia("2026-12-01", "Irritação"), dia("2026-12-02", "Irritação"), dia("2026-12-03"), dia("2026-12-04", "Irritabilidade")];
    expect(redacoes(r, "p1", { de: "2026-12-01", ate: "2026-12-07", dias: 7 })).toEqual([
      { texto: "Irritação", de: "2026-12-01", ate: "2026-12-02" },
      { texto: "Irritabilidade", de: "2026-12-04", ate: "2026-12-04" },
    ]);
  });

  it("ignora o que está fora do período", () => {
    const r = [dia("2026-11-01", "Irritação"), dia("2026-12-04", "Irritabilidade")];
    expect(redacoes(r, "p1", { de: "2026-12-01", ate: "2026-12-07", dias: 7 })).toHaveLength(1);
  });
});

describe("grade do gráfico", () => {
  it("marca cada ponto da escala de 1 a 5 e de 1 a 3, como no desenho", () => {
    expect(marcas({ min: 1, max: 5 })).toEqual([1, 2, 3, 4, 5]);
    expect(marcas({ min: 1, max: 3 })).toEqual([1, 2, 3]);
  });
  it("em horas de sono, pula para não encher o gráfico", () => {
    expect(marcas({ min: 0, max: 14 })).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
  });
});

describe("ausencia", () => {
  const dia = { date: "2026-12-05", x: {}, em: "2026-12-05" };

  it("sem o dia, falta o registro inteiro", () => {
    expect(ausencia(undefined, "2026-12-05")).toBe("sem registro");
  });

  it("com o dia e sem o item, falta só a resposta", () => {
    expect(ausencia(dia, "2026-12-05")).toBe("sem resposta");
  });

  it("antes de a pergunta existir, ninguém deixou de responder", () => {
    expect(ausencia(dia, "2026-12-05", { desde: "2026-12-08" })).toBe("a pergunta ainda não era feita");
  });

  it("religada depois: o período em que já houve resposta não é negado", () => {
    expect(ausencia(dia, "2026-12-05", { desde: "2026-12-08", primeira: "2026-12-01" })).toBe("sem resposta");
  });

  it("depois de desligada, a pergunta não era mais feita", () => {
    expect(ausencia(dia, "2026-12-05", { ate: "2026-12-02" })).toBe("a pergunta não era mais feita");
  });
});

describe("como acordou", () => {
  it("vai de 1 a 5, com uma palavra para cada ponto", () => {
    const i = indicadores([]).find((x) => x.k === "acordou")!;
    expect([i.min, i.max, i.palavras?.length]).toEqual([1, 5, 5]);
  });
});
