import type { NextRequest } from "next/server";
import { carregarLembrete } from "@/lib/dados/lembrete";
import { arquivoDeAgenda, horaValida, primeiroDia } from "@/lib/lembrete";

// Evento diário para a agenda do aparelho: ?hora=20:30.
export async function GET(request: NextRequest) {
  const hora = request.nextUrl.searchParams.get("hora") ?? "";
  if (!horaValida(hora)) return new Response("Escolha um horário válido.", { status: 400 });
  const { hoje, agora } = await carregarLembrete();
  return new Response(arquivoDeAgenda(primeiroDia(hoje, agora, hora), hora, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: o iPhone abre a tela de adicionar à agenda; no computador o arquivo é baixado.
      "Content-Disposition": 'inline; filename="lembrete.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
