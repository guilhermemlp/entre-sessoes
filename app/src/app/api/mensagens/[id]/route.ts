import type { NextRequest } from "next/server";
import { buscarTrecho } from "@/lib/dados/mensagens";
import { createClient } from "@/lib/supabase/server";

const SEM_CACHE = { "Cache-Control": "private, no-store" };
const vazio = (status: number) => new Response(null, { status, headers: SEM_CACHE });

// A conversa aberta consulta aqui: ?depois=<id> traz as novas; ?antes=<id>, as anteriores.
export async function GET(request: NextRequest, { params }: RouteContext<"/api/mensagens/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims.sub;
  if (!uid) return vazio(401);

  const busca = request.nextUrl.searchParams;
  const antes = busca.get("antes");
  const texto = antes ?? busca.get("depois") ?? "";
  if (!/^\d{1,15}$/.test(texto)) return vazio(400);
  try {
    const trecho = await buscarTrecho(uid, id, antes !== null ? { antes: Number(texto) } : { depois: Number(texto) });
    return trecho ? Response.json(trecho, { headers: SEM_CACHE }) : vazio(404);
  } catch {
    return vazio(500);
  }
}
