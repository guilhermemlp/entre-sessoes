import { io } from "next/cache";
import { redirect } from "next/navigation";
import { hojeNoFuso, type DataISO } from "@/lib/datas";
import { HORA_PADRAO } from "@/lib/lembrete";
import { createClient } from "@/lib/supabase/server";
import { exigir } from "./exigir";

export type DadosLembrete = { hora: string; salvo: boolean; hoje: DataISO; agora: string };

export async function carregarLembrete(): Promise<DadosLembrete> {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) redirect("/entrar");
  const perfil = exigir(await supabase.from("profiles").select("timezone, reminder_time").eq("id", uid).single());
  const timeZone = perfil.timezone ?? "America/Sao_Paulo";
  const agora = new Date();
  return {
    hora: perfil.reminder_time?.slice(0, 5) ?? HORA_PADRAO,
    salvo: !!perfil.reminder_time,
    hoje: hojeNoFuso(timeZone, agora),
    agora: new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(agora),
  };
}
