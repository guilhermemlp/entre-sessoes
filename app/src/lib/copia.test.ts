import { describe, expect, it } from "vitest";
import type { DadosPaciente } from "@/lib/dados/paciente";
import { apagarCopia, guardarCopia, lerCopia, temEnvioPendente } from "./copia";
import { limparRascunhos, rascunhos } from "./rascunho";

function aparelho() {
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

const dados = {
  dono: "ana",
  fuso: "America/Sao_Paulo",
  hoje: "2026-12-10",
  hora: 9,
  registros: { "2026-12-10": { v: { p1: 4 }, frase: "dia bom", em: "2026-12-10" } },
  notas: [{ id: "n1", date: "2026-12-10", text: "nota privada", priv: true, vinculo: null }],
  naoLidas: 2,
} as unknown as DadosPaciente;

describe("cópia no aparelho", () => {
  it("volta com o dia de agora, no fuso da pessoa", () => {
    const g = aparelho();
    guardarCopia(dados, () => g);
    // 01:30 em UTC ainda é dia 11 em São Paulo.
    const copia = lerCopia(new Date("2026-12-12T01:30:00Z"), () => g);
    expect(copia?.hoje).toBe("2026-12-11");
    expect(copia?.hora).toBe(22);
    expect(copia?.registros["2026-12-10"].v).toEqual({ p1: 4 });
  });

  it("não guarda anotações, que a tela sem internet não mostra", () => {
    const g = aparelho();
    guardarCopia(dados, () => g);
    expect(lerCopia(new Date(), () => g)?.notas).toEqual([]);
    expect(g.getItem("es:rascunho:copia")).not.toContain("nota privada");
  });

  it("some ao sair da conta ou ao apagar", () => {
    const g = aparelho();
    guardarCopia(dados, () => g);
    limparRascunhos(() => g);
    expect(lerCopia(new Date(), () => g)).toBeNull();
    guardarCopia(dados, () => g);
    apagarCopia(() => g);
    expect(lerCopia(new Date(), () => g)).toBeNull();
  });

  it("avisa que há coisa por enviar, sem contar a própria cópia", () => {
    const g = aparelho();
    guardarCopia(dados, () => g);
    expect(temEnvioPendente(() => g)).toBe(false);
    rascunhos("ana", () => g).esperar({ dia: "2026-12-10", ids: ["p1"], v: 2 });
    expect(temEnvioPendente(() => g)).toBe(true);
  });

  it("sem armazenamento, ou com texto estragado, não quebra", () => {
    const bloqueado = () => {
      throw new Error("bloqueado");
    };
    guardarCopia(dados, bloqueado);
    expect(lerCopia(new Date(), bloqueado)).toBeNull();
    const g = aparelho();
    g.setItem("es:rascunho:copia", "{");
    expect(lerCopia(new Date(), () => g)).toBeNull();
  });
});
