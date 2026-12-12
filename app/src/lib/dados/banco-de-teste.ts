import { createClient } from "@supabase/supabase-js";

// Só para os testes: o cliente de verdade, com uma rede em que cada caminho responde o que o teste mandar.
// Sem resposta combinada, devolve uma lista vazia. `falhar` simula o banco fora do ar naquele caminho.

export const UID = "c0000000-0000-0000-0000-00000000000c";

type Pedido = { metodo: string; caminho: string; url: URL; corpo: unknown };
type Resposta = { status?: number; corpo: unknown };

export function bancoDeTeste(responder: (p: Pedido) => Resposta | undefined) {
  const pedidos: Pedido[] = [];
  const rede: typeof fetch = async (entrada, init) => {
    const url = new URL(String(entrada));
    const p: Pedido = {
      metodo: init?.method ?? "GET",
      caminho: url.pathname.replace("/rest/v1/", ""),
      url,
      corpo: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    };
    pedidos.push(p);
    const { status = 200, corpo } = responder(p) ?? { corpo: [] };
    return new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
  };
  const cliente = createClient("http://banco.teste", "chave", { global: { fetch: rede }, auth: { persistSession: false } });
  cliente.auth.getClaims = (async () => ({ data: { claims: { sub: UID } }, error: null })) as unknown as typeof cliente.auth.getClaims;
  return { cliente, pedidos };
}

// 400 e não 5xx: o cliente repete sozinho algumas falhas de servidor, e o teste ficaria esperando.
export const falhar: Resposta = { status: 400, corpo: { code: "XX000", message: "fora do ar", details: null, hint: null } };
