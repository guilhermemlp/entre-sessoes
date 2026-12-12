import { describe, expect, it } from "vitest";
import { fmt, somar } from "./datas";
import { atrasado, resumir, resumoEmTexto, sgn, type Dia } from "./resumo";

// Os dados de exemplo da Ana, copiados de seed() em prototipo/index.html.
const HOJE = "2026-12-11";
const add = (n: number) => somar(n, HOJE);

function exemplo(): Dia[] {
  const pre = { sono: [7, 7, 8, 7, 6, 7, 8], desc: [4, 4, 4, 3, 4, 4, 4], humor: [4, 3, 4, 4, 3, 4, 3], energia: [3, 3, 4, 3, 3, 4, 3], ansiedade: [2, 2, 1, 2, 3, 2, 2], irrit: [1, 2, 1, 1, 2, 1, 1] };
  const post = { sono: [6, 6, 6, 5, 5, 4, 5], desc: [3, 3, 2, 2, 3, 2, 3], humor: [3, 3, 3, 2, 3, 3, 3], energia: [3, 4, 3, 3, 3, 4, 3], ansiedade: [3, 3, 3, 4, 4, 4, 4], irrit: [2, 2, 3, 3, 3, 3, 3] };
  const miss = [-17, -10, -3];
  const forgot = [-5, -2];
  const out: Dia[] = [];
  for (let o = -27; o <= -1; o++) {
    if (miss.includes(o)) continue;
    const p = o <= -7;
    const k = p ? (o + 28) % 7 : o + 7;
    const src = p ? pre : post;
    out.push({
      date: add(o),
      sono: src.sono[k],
      acordou: src.desc[k],
      humor: src.humor[k],
      energia: src.energia[k],
      ansiedade: src.ansiedade[k],
      remedio: forgot.includes(o) ? "esqueci" : "tomei",
      x: { irrit: src.irrit[k] },
      evento: o === -5 ? "Discussão com a chefe" : o === -1 ? "Voltei a correr" : "",
      em: add(o),
    });
  }
  return out;
}

const extras = [{ id: "irrit", label: "Irritabilidade", tipo: "scale" as const, lo: "nenhuma", hi: "muita" }];
const assuntos = [
  { date: add(-5), em: `${add(-5)}T12:00:00Z`, text: "Como dizer não no trabalho" },
  { date: add(-3), em: `${add(-3)}T12:00:00Z`, text: "Acordo às 4 h e não durmo mais" },
];

describe("resumir", () => {
  const r = resumir(exemplo(), assuntos, add(-7), HOJE, extras, `${add(-7)}T18:00:00Z`);

  it("conta os registros desde a última sessão e o período", () => {
    expect(r.since.length).toBe(5);
    expect(r.span).toBe(7);
  });

  it("calcula as médias desde a sessão e a mudança", () => {
    const sono = r.rows.find((x) => x.k === "sono")!;
    expect(sono.b).toBeCloseTo(5.2);
    expect(sono.d).not.toBeNull();
    expect(sono.d!).toBeLessThan(-1);
    expect(r.rows.map((x) => x.label)).toContain("Irritabilidade (1–5)");
  });

  it("acha doses esquecidas, dias cansados, o que marcou os dias e os assuntos", () => {
    expect(r.forgot.map((x) => x.date)).toEqual([add(-5), add(-2)]);
    expect(r.tired).toBe(3);
    expect(r.rows.map((x) => x.label)).toContain("Acordou descansado (1–5)");
    expect(r.events.map((e) => e.text)).toEqual(["Discussão com a chefe", "Voltei a correr"]);
    expect(r.topics.length).toBe(2);
  });

  it("sem dados antes, não inventa comparação", () => {
    const so = resumir(exemplo().filter((d) => d.date > add(-7)), [], add(-7), HOJE, [], null);
    expect(so.rows.find((x) => x.k === "sono")!.d).toBeNull();
  });

  it("ausência não vira zero", () => {
    const parcial: Dia[] = [{ date: add(-1), humor: 4, x: {}, em: add(-1) }];
    const p = resumir(parcial, [], add(-7), HOJE, [], null);
    expect(p.rows.find((x) => x.k === "sono")!.b).toBeNull();
    expect(p.rows.find((x) => x.k === "humor")!.b).toBe(4);
  });

  it("texto para copiar não finge que não houve registro quando não foi compartilhado", () => {
    const t = resumoEmTexto("Ana", "sex., 12/12 às 15:00", add(-7), r, { registros: false, frase: true, assuntos: false });
    expect(t).toContain("Registros diários não compartilhados");
    expect(t).toContain("Assuntos para a sessão não compartilhados");
    expect(t).not.toMatch(/registrou|Médias|Remédio|trabalho/);
  });

  it("texto para copiar segue o protótipo", () => {
    const t = resumoEmTexto("Ana", "sex., 12/12 às 15:00", add(-7), r);
    expect(t).toContain("Ana — sessão");
    expect(t).toContain("registrou 5 de 7 dias");
    expect(t).toContain("- Como dizer não no trabalho");
    expect(t).toContain("Remédio: esqueceu em 2 dia(s)");
  });
});

describe("atrasado", () => {
  it("marca registro feito 2 ou mais dias depois", () => {
    expect(atrasado({ date: add(-3), x: {}, em: add(-1) })).toBe(true);
    expect(atrasado({ date: add(-1), x: {}, em: HOJE })).toBe(false);
  });
});

describe("plural no texto copiado", () => {
  it("um dia só, desde a sessão de ontem", () => {
    const ontem = add(-1);
    const dia: Dia = { date: HOJE, acordou: 2, x: { panico: 0 }, em: HOJE };
    const r = resumir([dia], [], ontem, HOJE, [{ id: "panico", label: "Pânico", tipo: "yn" }], null);
    const texto = resumoEmTexto("Ana", "hoje", ontem, r);
    expect(texto).toContain("registrou 1 de 1 dia desde");
    expect(texto).toContain("Acordou cansado(a) em 1 de 1 dia");
    expect(texto).toContain("não no único dia respondido");
    expect(texto).not.toContain("1 dias");
  });
});

describe("assuntos antes da primeira sessão", () => {
  it("aparecem mesmo quando foram anotados antes do convite", () => {
    const antigo = [{ date: add(-20), em: `${add(-20)}T12:00:00Z`, text: "Antes do convite" }];
    expect(resumir([], antigo, add(-1), HOJE, [], `${add(-1)}T18:00:00Z`).topics).toEqual([]);
    expect(resumir([], antigo, add(-1), HOJE, [], null).topics).toEqual(antigo);
  });
});

describe("sgn", () => {
  it("não põe sinal quando a mudança arredonda para zero", () => {
    expect(sgn(-0.04)).toBe("0,0");
    expect(sgn(0.04)).toBe("0,0");
    expect(sgn(0)).toBe("0,0");
  });
  it("mantém o sinal das mudanças visíveis", () => {
    expect(sgn(-0.2)).toBe("−0,2");
    expect(sgn(1)).toBe("+1,0");
  });
});

describe("vínculo ainda sem sessão feita", () => {
  // ultimaSessao é a véspera do aceite: não houve sessão nesse dia, e o texto não pode dizer que houve.
  const r = resumir(exemplo(), [], add(-7), HOJE, [], null);
  const t = resumoEmTexto("Ana", "sex., 12/12 às 15:00", add(-7), r, undefined, false);

  it("conta desde o início do acompanhamento", () => {
    expect(t).toContain(`desde o início do acompanhamento, em ${fmt(add(-6))}`);
    expect(t).not.toContain("desde a sessão");
    expect(t).not.toContain("2 semanas antes");
  });
});
