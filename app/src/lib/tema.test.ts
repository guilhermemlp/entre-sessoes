import { describe, expect, it } from "vitest";
import { aplicarTema, lerTema, SCRIPT_DO_TEMA, type Tema } from "./tema";

function tela(salvo?: string) {
  const m = new Map(salvo ? [["es:tema", salvo]] : []);
  const raiz = { dataset: {} as Record<string, string | undefined> };
  const guarda = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  return { raiz, guarda };
}

describe("aparência", () => {
  it("sem escolha, segue o aparelho", () => {
    const { guarda } = tela();
    expect(lerTema(guarda)).toBe("auto");
  });

  it.each([
    ["claro", "light"],
    ["escuro", "dark"],
  ] as [Tema, string][])("escolher %s marca a página e fica guardado", (tema, valor) => {
    const { raiz, guarda } = tela();
    aplicarTema(tema, raiz, guarda);
    expect(raiz.dataset.theme).toBe(valor);
    expect(lerTema(guarda)).toBe(tema);
  });

  it("voltar para automática limpa a escolha", () => {
    const { raiz, guarda } = tela("claro");
    aplicarTema("auto", raiz, guarda);
    expect(raiz.dataset.theme).toBeUndefined();
    expect(lerTema(guarda)).toBe("auto");
  });

  it("o script que roda antes da tela aplica a escolha guardada", () => {
    const { raiz, guarda } = tela("claro");
    new Function("localStorage", "document", SCRIPT_DO_TEMA)(guarda, { documentElement: raiz });
    expect(raiz.dataset.theme).toBe("light");
  });
});
