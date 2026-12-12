import { describe, expect, it } from "vitest";
import type { Pergunta } from "@/lib/dados/paciente";
import { celula, planilha, respostaEmTexto } from "./exportar";

const p = (id: string, tipo: Pergunta["tipo"], label: string, anchors: string[] | null = null): Pergunta => ({
  id, key: id, tipo, label, short: null, lo: null, hi: null, anchors,
});

describe("exportar", () => {
  it("escreve as respostas como a pessoa as viu", () => {
    expect(respostaEmTexto({ tipo: "yes_no", anchors: null }, 0)).toBe("Não");
    expect(respostaEmTexto({ tipo: "medication", anchors: ["Tomei", "Esqueci", "Não uso"] }, 2)).toBe("Esqueci");
    expect(respostaEmTexto({ tipo: "scale5", anchors: ["a", "b", "c", "d", "e"] }, 4)).toBe("4");
    expect(respostaEmTexto({ key: "acordou", tipo: "scale5", anchors: ["a", "b", "c", "d", "e"] }, 4)).toBe("d");
    expect(respostaEmTexto({ tipo: "hours", anchors: null }, 0)).toBe("0");
    expect(respostaEmTexto({ tipo: "hours", anchors: null }, undefined)).toBe("");
  });

  it("protege separadores, aspas e fórmulas", () => {
    expect(celula('disse "não"; saí')).toBe('"disse ""não""; saí"');
    expect(celula("linha 1\nlinha 2")).toBe('"linha 1\nlinha 2"');
    expect(celula("=1+1")).toBe("'=1+1");
    expect(celula("- briguei")).toBe("'- briguei");
  });

  it("monta uma linha por dia, com vazio no que foi pulado", () => {
    const csv = planilha(
      [p("s", "hours", "Horas de sono"), p("h", "scale5", "Humor")],
      [{ data: "2026-12-10", valores: { s: 7 }, frase: "" }, { data: "2026-12-11", valores: { s: 6, h: 3 }, frase: "Prova" }],
    );
    expect(csv).toBe(
      "﻿Data;Horas de sono;Humor (1 a 5);Sobre o dia\r\n2026-12-10;7;;\r\n2026-12-11;6;3;Prova\r\n",
    );
  });
});
