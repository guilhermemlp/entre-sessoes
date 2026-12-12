import { describe, expect, it } from "vitest";
import { depoisDeCancelar, diasDaAgenda, horasDoDia, previstas, segunda, ultimaFeita, type SessaoPassada, type Serie } from "./agenda";

// 18/12/2026 é sexta. Toda semana às 15:00.
const serie: Serie = { proxima: "2026-12-18", hora: "15:00", freq: 7, habitual: null };
// A mesma sexta, remarcada só desta vez para terça, 22/12, às 10:00.
const remarcada: Serie = { proxima: "2026-12-22", hora: "10:00", freq: 7, habitual: { data: "2026-12-18", hora: "15:00" } };
const HOJE = "2026-12-11";

describe("agenda", () => {
  it("a semana começa na segunda, inclusive no domingo e na virada do ano", () => {
    expect(segunda("2026-12-18")).toBe("2026-12-14");
    expect(segunda("2026-12-20")).toBe("2026-12-14");
    expect(segunda("2026-12-14")).toBe("2026-12-14");
    expect(segunda("2027-01-02")).toBe("2026-12-28");
  });

  it("prevê as sessões da repetição", () => {
    expect(previstas(serie, "2027-01-01")).toEqual([{ data: "2026-12-25", hora: "15:00" }, { data: "2027-01-01", hora: "15:00" }]);
    expect(previstas({ ...serie, freq: 0 }, "2027-02-01")).toEqual([]);
    expect(previstas({ ...serie, proxima: null }, "2027-02-01")).toEqual([]);
  });

  it("remarcar uma vez não muda o dia das seguintes", () => {
    expect(previstas(remarcada, "2026-12-31")).toEqual([{ data: "2026-12-25", hora: "15:00" }]);
    expect(depoisDeCancelar(remarcada, HOJE)).toEqual({ data: "2026-12-25", hora: "15:00" });
  });

  it("cancelar pula datas que já passaram", () => {
    expect(depoisDeCancelar(serie, HOJE)).toEqual({ data: "2026-12-25", hora: "15:00" });
    expect(depoisDeCancelar({ ...serie, freq: 0 }, HOJE)).toBeNull();
    expect(depoisDeCancelar(serie, "2027-01-05")).toEqual({ data: "2027-01-08", hora: "15:00" });
  });
});

describe("dias da agenda", () => {
  const ana = { linkId: "a", nome: "Ana", serie, passadas: [{ data: "2026-12-11", hora: "15:00", situacao: "held" }] as SessaoPassada[] };
  const bia = { linkId: "b", nome: "Bia", serie: { ...serie, proxima: "2026-12-18", hora: "09:00", freq: 0 }, passadas: [] };

  it("junta feitas, marcadas e previstas de cada dia, em ordem de horário", () => {
    const d = diasDaAgenda([ana, bia], "2026-12-11", "2026-12-25", "2026-12-11");
    expect(d).toHaveLength(15);
    expect(d[0].itens.map((i) => i.tipo)).toEqual(["feita"]);
    expect(d[7].data).toBe("2026-12-18");
    expect(d[7].itens.map((i) => [i.nome, i.hora, i.tipo])).toEqual([["Bia", "09:00", "marcada"], ["Ana", "15:00", "marcada"]]);
    expect(d[14].itens.map((i) => i.tipo)).toEqual(["prevista"]);
  });

  it("não prevê no passado", () => {
    const d = diasDaAgenda([ana], "2026-12-25", "2026-12-25", "2026-12-26");
    expect(d[0].itens).toEqual([]);
  });
});

describe("última sessão", () => {
  it("só conta a que aconteceu", () => {
    const s = (held_on: string, outcome: "held" | "missed" | "canceled") => ({ held_on, outcome });
    expect(ultimaFeita([s("2026-12-11", "missed"), s("2026-12-04", "held"), s("2026-11-27", "held")])?.held_on).toBe("2026-12-04");
    expect(ultimaFeita([s("2026-12-11", "canceled")])).toBeNull();
  });
});

describe("horários do dia", () => {
  it("vai das 7h às 20h quando nada foge disso", () => {
    const h = horasDoDia([]);
    expect([h[0], h.at(-1), h.length]).toEqual(["07:00", "20:00", 14]);
  });

  it("estica para mostrar o que é mais cedo ou mais tarde", () => {
    const h = horasDoDia(["06:30", "22:15", "14:00"]);
    expect([h[0], h.at(-1)]).toEqual(["06:00", "22:00"]);
  });
});
