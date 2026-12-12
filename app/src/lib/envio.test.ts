import { redirect } from "next/navigation";
import { describe, expect, it } from "vitest";
import { enviar } from "./envio";

describe("enviar", () => {
  it("devolve a resposta da ação", async () => {
    expect(await enviar(async () => ({ ok: true as const }))).toEqual({ ok: true });
  });

  it("vira uma falha com aviso quando a chamada nem responde", async () => {
    const r = await enviar(async (): Promise<{ ok: true }> => {
      throw new TypeError("Failed to fetch");
    });
    expect(r).toEqual({ ok: false, erro: "Não foi enviado. Confira a conexão e tente de novo." });
  });

  it("não engole o redirecionamento do servidor", async () => {
    await expect(enviar(async () => redirect("/painel"))).rejects.toThrow("NEXT_REDIRECT");
  });
});
