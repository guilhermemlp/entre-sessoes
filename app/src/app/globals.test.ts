import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("./globals.css", import.meta.url)), "utf8");
const escala = [...css.matchAll(/--(t-[a-z]+):([^;}]+)/g)];

describe("tipografia", () => {
  // min() com a largura: só na barra de baixo, onde cinco rótulos precisam caber lado a lado.
  it("usa só os tamanhos da escala", () => {
    const soltos = [...css.matchAll(/(?<![\w-])font-size:\s*([^;}]+)/g)].map((m) => m[1]).filter((v) => !/^(var\(--t-[a-z]+\)|min\(var\(--t-[a-z]+\),[0-9.]+vw\))$/.test(v));
    expect(soltos).toEqual([]);
    expect([...css.matchAll(/(?<![\w-])font:\s*[0-9][^;}]*/g)].map((m) => m[0])).toEqual([]);
  });

  it("a escala é curta e cresce junto com a fonte escolhida no navegador", () => {
    expect(new Set(escala.map((m) => m[1])).size).toBeLessThanOrEqual(6);
    expect(escala.map((m) => m[2]).filter((v) => !v.endsWith("rem"))).toEqual([]);
  });
});
