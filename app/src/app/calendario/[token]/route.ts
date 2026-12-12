import { arquivoDaAgenda, type AgendaExterna } from "@/lib/calendario";
import { createClient } from "@/lib/supabase/server";

// Lida pelo Google, Apple ou Outlook, sem login: quem tem o endereço secreto vê os horários, sem nome de paciente.
export async function GET(_: Request, { params }: RouteContext<"/calendario/[token]">) {
  const token = (await params).token.replace(/\.ics$/, "");
  const naoExiste = () => new Response("Agenda não encontrada.", { status: 404 });
  if (!/^[0-9a-f]{48}$/.test(token)) return naoExiste();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("calendar_feed", { p_token: token });
  // 503, e não vazio: o calendário mantém o que já tinha e tenta depois.
  if (error) return new Response("Tente mais tarde.", { status: 503 });
  if (!data) return naoExiste();
  return new Response(arquivoDaAgenda(data as unknown as AgendaExterna, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="entre-sessoes.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
