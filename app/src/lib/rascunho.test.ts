import { describe, expect, it } from "vitest";
import { limparRascunhos, rascunhos } from "./rascunho";

function aba() {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("rascunho de texto", () => {
  it("volta depois de sair da tela, e some quando é confirmado", () => {
    const g = aba();
    rascunhos("ana", () => g).guardar("assunto", "quero falar do trabalho");
    expect(rascunhos("ana", () => g).ler("assunto")).toBe("quero falar do trabalho");
    rascunhos("ana", () => g).confirmar("assunto", "quero falar do trabalho");
    expect(rascunhos("ana", () => g).ler("assunto")).toBe("");
  });

  it("confirmar um envio antigo não apaga o que foi escrito depois", () => {
    const r = rascunhos("ana", () => g);
    const g = aba();
    r.guardar("frase:2026-12-12", "texto novo");
    r.confirmar("frase:2026-12-12", "texto antigo");
    expect(r.ler("frase:2026-12-12")).toBe("texto novo");
  });

  it("uma conta não lê o rascunho de outra, e sair apaga todos", () => {
    const g = aba();
    g.setItem("outra-coisa", "fica");
    rascunhos("ana", () => g).guardar("nota", "segredo");
    expect(rascunhos("bia", () => g).ler("nota")).toBe("");
    limparRascunhos(() => g);
    expect(rascunhos("ana", () => g).ler("nota")).toBe("");
    expect(g.getItem("outra-coisa")).toBe("fica");
  });

  it("sem armazenamento no aparelho, não quebra a tela", () => {
    const r = rascunhos("ana", () => {
      throw new Error("bloqueado");
    });
    r.guardar("nota", "x");
    expect(r.ler("nota")).toBe("");
  });
});

describe("respostas do dia sem confirmação", () => {
  const humor = { dia: "2026-12-12", ids: ["p1"], v: 4 };

  it("ficam guardadas até o banco confirmar", () => {
    const g = aba();
    const r = rascunhos("ana", () => g);
    r.esperar(humor);
    expect(rascunhos("ana", () => g).respostas()).toEqual([humor]);
    r.chegou(humor);
    expect(r.respostas()).toEqual([]);
  });

  it("vale o último toque: confirmar o anterior não descarta o novo", () => {
    const g = aba();
    const r = rascunhos("ana", () => g);
    r.esperar(humor);
    r.esperar({ ...humor, v: 2 });
    r.chegou(humor);
    expect(r.respostas()).toEqual([{ ...humor, v: 2 }]);
  });
});
