import { describe, expect, it } from "vitest";
import { juntar, porDia, type Mensagem } from "./mensagens";

const m = (id: number, em = "2026-12-14T15:00:00Z"): Mensagem => ({ id, minha: true, texto: `m${id}`, em });

describe("mensagens", () => {
  it("junta sem repetir e na ordem, mesmo quando a resposta do envio chega antes", () => {
    expect(juntar([m(1), m(4)], [m(2), m(3), m(4)]).map((x) => x.id)).toEqual([1, 2, 3, 4]);
  });

  it("não troca a lista quando nada chegou", () => {
    const atuais = [m(1)];
    expect(juntar(atuais, [m(1)])).toBe(atuais);
  });

  it("separa pelo dia de quem lê, não pelo do servidor", () => {
    // 01:30 UTC do dia 14 ainda é 22:30 do dia 13 em São Paulo.
    const dias = porDia([m(1, "2025-12-31T12:00:00Z"), m(2, "2026-12-14T01:30:00Z"), m(3)], "America/Sao_Paulo", "2026-12-14");
    expect(dias.map((d) => d.titulo)).toEqual(["Quarta-feira, 31 de dezembro de 2025", "Ontem", "Hoje"]);
    expect(dias[1].mensagens[0].hora).toBe("22:30");
  });
});
