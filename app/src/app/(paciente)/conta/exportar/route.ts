import type { NextRequest } from "next/server";
import { exportarDados } from "@/lib/dados/privacidade";
import { createClient } from "@/lib/supabase/server";

// Baixar os próprios dados: ?formato=csv (planilha dos dias) ou tudo em JSON.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims.sub;
  if (!uid) return new Response("Entre na sua conta para baixar os dados.", { status: 401 });

  const formato = request.nextUrl.searchParams.get("formato") === "csv" ? "csv" : "json";
  try {
    const corpo = await exportarDados(uid, formato);
    return new Response(corpo, {
      headers: {
        "Content-Type": formato === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="entre-sessoes.${formato}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Não deu para preparar o arquivo. Volte e tente de novo.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
