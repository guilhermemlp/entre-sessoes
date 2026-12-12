import { beforeEach, describe, expect, it, vi } from "vitest";
import { hojeNoFuso } from "@/lib/datas";
import { bancoDeTeste, falhar } from "./banco-de-teste";

let banco: ReturnType<typeof bancoDeTeste>;
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => banco.cliente }));

const { salvarFrase, guardarAnotacao } = await import("./acoes-paciente");

const hoje = hojeNoFuso("America/Sao_Paulo");
const perfil = { corpo: { timezone: "America/Sao_Paulo" } };

// Responde como o banco responderia, com falha só no que o teste escolher.
const com = (quebra: (metodo: string, caminho: string) => boolean, frase: string | null = "Voltei a correr") =>
  bancoDeTeste(({ metodo, caminho }) => {
    if (quebra(metodo, caminho)) return falhar;
    if (caminho === "profiles") return perfil;
    if (caminho === "daily_records" && metodo === "GET") return { corpo: { id: "dia-1" } };
    if (caminho === "notes" && metodo === "GET") return { corpo: frase === null ? [] : [{ id: "nota-1" }] };
  });

describe("salvarFrase", () => {
  beforeEach(() => {
    banco = com(() => false);
  });

  it("apaga a frase quando o campo fica vazio", async () => {
    expect(await salvarFrase(hoje, "")).toEqual({ ok: true });
    expect(banco.pedidos.some((p) => p.metodo === "DELETE" && p.caminho === "notes")).toBe(true);
  });

  it("não diz que salvou quando apagar a frase falha", async () => {
    banco = com((m, c) => m === "DELETE" && c === "notes");
    expect((await salvarFrase(hoje, "")).ok).toBe(false);
  });

  it("não diz que apagou quando não conseguiu nem procurar a frase", async () => {
    banco = com((m, c) => m === "GET" && c === "notes");
    expect((await salvarFrase(hoje, "")).ok).toBe(false);
  });

  it("não diz que salvou quando o dia da frase não foi criado", async () => {
    banco = com((_, c) => c === "daily_records", null);
    expect((await salvarFrase(hoje, "Voltei a correr")).ok).toBe(false);
  });

  it("não salva em um dia calculado sem saber o fuso da pessoa", async () => {
    banco = com((_, c) => c === "profiles");
    expect((await salvarFrase(hoje, "Voltei a correr")).ok).toBe(false);
  });
});

describe("guardarAnotacao", () => {
  it("não guarda com a data errada quando o fuso não carrega", async () => {
    banco = com((_, c) => c === "profiles");
    expect((await guardarAnotacao("Trabalho", false)).ok).toBe(false);
  });
});
