import { redirect } from "next/navigation";
import { describe, expect, it } from "vitest";
import { opcional } from "./opcional";

describe("consulta secundária", () => {
  it("entrega o resultado quando dá certo", async () => {
    expect(await opcional(Promise.resolve([1]))).toEqual([1]);
  });

  it("vira nulo quando falha, para a tela dizer o que não carregou sem perder o resto", async () => {
    expect(await opcional(Promise.reject(new Error("os dados não carregaram")))).toBeNull();
  });

  it("não engole o redirecionamento de quem saiu da conta", async () => {
    await expect(opcional((async () => redirect("/entrar"))())).rejects.toThrow("NEXT_REDIRECT");
  });
});
