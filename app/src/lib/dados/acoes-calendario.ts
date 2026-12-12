"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Endereço secreto da agenda, para outro calendário ler. O banco guarda só a impressão dele: aqui é a única vez que aparece.
export async function criarEnderecoDaAgenda(iniciais: boolean): Promise<{ ok: true; token: string } | { ok: false; erro: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_calendar_feed", { p_initials: iniciais === true });
  if (error || !data) return { ok: false, erro: "O endereço não foi criado. Tente de novo." };
  revalidatePath("/painel/perfil");
  return { ok: true, token: data };
}

export async function desligarEnderecoDaAgenda(): Promise<{ ok: true } | { ok: false; erro: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  const { error } = uid ? await supabase.from("calendar_feeds").delete().eq("professional_id", uid) : { error: true };
  if (error) return { ok: false, erro: "Não deu para desligar. Tente de novo." };
  revalidatePath("/painel/perfil");
  return { ok: true };
}
