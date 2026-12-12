import { describe, expect, it, vi } from "vitest";
import { bancoDeTeste, falhar } from "./banco-de-teste";

let banco: ReturnType<typeof bancoDeTeste>;
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => banco.cliente }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));

const { mudarPermissao } = await import("./acoes-privacidade");

const LINK = "e0000000-0000-0000-0000-00000000000e";

describe("mudarPermissao", () => {
  it("pede ao banco para desligar só aquela categoria daquele vínculo", async () => {
    banco = bancoDeTeste(() => ({ corpo: null }));
    expect(await mudarPermissao(LINK, "frase", false)).toEqual({ ok: true });
    expect(banco.pedidos[0]).toMatchObject({ caminho: "rpc/set_share_grant", corpo: { p_link: LINK, p_category: "day_phrase", p_on: false } });
  });

  it("não diz que mudou quando o banco não confirmou", async () => {
    banco = bancoDeTeste(() => falhar);
    expect((await mudarPermissao(LINK, "registros", false)).ok).toBe(false);
  });

  it("recusa uma categoria que não existe", async () => {
    banco = bancoDeTeste(() => ({ corpo: null }));
    expect((await mudarPermissao(LINK, "mensagens" as never, false)).ok).toBe(false);
    expect(banco.pedidos).toHaveLength(0);
  });
});
