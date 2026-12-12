import { describe, expect, it } from "vitest";
import type { Serie } from "./agenda";
import { desdeASessao, diaDoTopo, motivosParaOlhar, SEM_SESSAO, type Vinculo } from "./inicio";

// 14/12/2026 é segunda.
const HOJE = "2026-12-14";
const serie = (proxima: string | null, freq = 0, hora = "15:00"): Serie => ({ proxima, hora, freq, habitual: null });
const v = (linkId: string, s: Serie, feitas: string[] = []): Vinculo => ({ linkId, nome: linkId, serie: s, feitas });

describe("dia no topo do início", () => {
  it("mostra as sessões de hoje em ordem de horário", () => {
    const r = diaDoTopo([v("bia", serie(HOJE, 0, "16:00")), v("ana", serie(HOJE, 7, "14:00")), v("caio", serie("2026-12-15"))], HOJE);
    expect(r?.data).toBe(HOJE);
    expect(r?.itens.map((i) => [i.linkId, i.hora, i.tipo])).toEqual([
      ["ana", "14:00", "marcada"],
      ["bia", "16:00", "marcada"],
    ]);
  });

  it("a sessão de hoje já feita continua no dia, depois das que faltam", () => {
    const r = diaDoTopo([v("ana", serie("2026-12-21", 7), [HOJE]), v("bia", serie(HOJE))], HOJE);
    expect(r?.itens.map((i) => [i.linkId, i.tipo])).toEqual([
      ["bia", "marcada"],
      ["ana", "feita"],
    ]);
  });

  it("sem sessão hoje, mostra o próximo dia com sessão", () => {
    const r = diaDoTopo([v("ana", serie("2026-12-18")), v("bia", serie("2026-12-16")), v("caio", serie(null))], HOJE);
    expect(r).toMatchObject({ data: "2026-12-16", itens: [{ linkId: "bia" }] });
  });

  it("sessão passada em aberto não vira próxima: vale a data prevista pela repetição", () => {
    expect(diaDoTopo([v("ana", serie("2026-12-07", 7))], HOJE)).toMatchObject({ data: HOJE, itens: [{ tipo: "prevista" }] });
    expect(diaDoTopo([v("ana", serie("2026-12-07"))], HOJE)).toBeNull();
  });
});

describe("desde a última sessão", () => {
  it("conta registros e assuntos só depois da última sessão, com o mesmo total de dias do resumo", () => {
    const r = desdeASessao(["2026-12-07", "2026-12-08", "2026-12-14"], ["2026-12-07", "2026-12-10"], "2026-12-07", HOJE);
    expect(r).toEqual({ registros: 2, dias: 7, assuntos: 1 });
  });
});

describe("para olhar", () => {
  const base = { proxima: "2026-12-18", ultimoRegistro: HOJE, aceite: "2026-10-01", hoje: HOJE };
  const textos = (x: Partial<typeof base> | { proxima: null } | { ultimoRegistro: null }) =>
    motivosParaOlhar({ ...base, ...x }).map((m) => m.texto);

  it("não lista quem tem sessão e registros recentes", () => {
    expect(textos({})).toEqual([]);
    expect(textos({ ultimoRegistro: "2026-12-08" })).toEqual([]);
  });

  it("não fala em falta de registros de quem não compartilha os registros", () => {
    expect(motivosParaOlhar({ ...base, ultimoRegistro: null, compartilhaRegistros: false })).toEqual([]);
  });

  it("lista quem está sem sessão, com sessão passada em aberto ou sem registrar", () => {
    expect(textos({ proxima: null })).toEqual(["sem sessão marcada"]);
    expect(textos({ proxima: "2026-12-11" })[0]).toMatch(/^sessão de .*11\/12 em aberto$/);
    expect(textos({ ultimoRegistro: "2026-12-07" })).toEqual(["sem registros há 7 dias"]);
  });

  it("quem nunca registrou conta a partir do aceite; além da janela lida, não inventa o número", () => {
    expect(textos({ ultimoRegistro: null, aceite: "2026-12-10" } as never)).toEqual([]);
    expect(textos({ ultimoRegistro: null, aceite: "2026-12-04" } as never)).toEqual(["sem registros há 10 dias"]);
    expect(textos({ ultimoRegistro: null })).toEqual(["sem registros há 4 semanas ou mais"]);
  });
});

describe("desdeASessao sem nenhuma sessão feita", () => {
  it("conta os assuntos anotados antes do aceite", () => {
    expect(desdeASessao([], ["2026-11-01"], "2026-12-07", HOJE, SEM_SESSAO).assuntos).toBe(1);
  });
});
