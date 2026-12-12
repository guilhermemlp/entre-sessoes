import { describe, expect, it } from "vitest";
import { nDias, rel } from "./datas";

const HOJE = "2026-12-12";

describe("rel", () => {
  it("diz ontem, hoje e amanhã", () => {
    expect(rel("2026-12-11", HOJE)).toBe("ontem");
    expect(rel("2026-12-12", HOJE)).toBe("hoje");
    expect(rel("2026-12-13", HOJE)).toBe("amanhã");
  });
  it("conta os dias a partir de dois", () => {
    expect(rel("2026-12-10", HOJE)).toBe("há 2 dias");
    expect(rel("2026-12-14", HOJE)).toBe("em 2 dias");
  });
});

describe("nDias", () => {
  it("usa o singular só para um dia", () => {
    expect(nDias(0)).toBe("0 dias");
    expect(nDias(1)).toBe("1 dia");
    expect(nDias(2)).toBe("2 dias");
  });
});
