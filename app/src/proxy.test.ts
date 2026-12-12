import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { bancoDeTeste, falhar } from "@/lib/dados/banco-de-teste";

let banco: ReturnType<typeof bancoDeTeste>;
vi.mock("@supabase/ssr", () => ({ createServerClient: () => banco.cliente }));
vi.mock("@/lib/supabase/env", () => ({ supabaseEnv: () => ({ url: "http://banco.teste", key: "chave" }) }));
const { proxy } = await import("./proxy");

const destino = async (caminho: string) =>
  (await proxy(new NextRequest(`http://app.teste${caminho}`))).headers.get("location")?.replace("http://app.teste", "") ?? null;

describe("proxy", () => {
  it("tira o paciente do painel", async () => {
    banco = bancoDeTeste(() => ({ corpo: { role: "patient" } }));
    expect(await destino("/painel")).toBe("/hoje");
  });

  it("não manda ninguém para o app do paciente sem saber o papel", async () => {
    banco = bancoDeTeste(() => falhar);
    expect(await destino("/painel")).toBe(null);
    expect(await destino("/entrar")).toBe(null);
  });
});
