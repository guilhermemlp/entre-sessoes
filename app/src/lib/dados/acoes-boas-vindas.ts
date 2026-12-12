"use server";

import { horaValida } from "@/lib/lembrete";
import { createClient } from "@/lib/supabase/server";

async function mudarPerfil(campos: { reminder_time: string } | { onboarded_at: string }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) return false;
  const { error } = await supabase.from("profiles").update(campos).eq("id", uid);
  return !error;
}

// Guarda o horário escolhido, para o Perfil mostrar. Quem avisa é a agenda da pessoa.
export async function guardarLembrete(hora: string) {
  if (horaValida(hora)) await mudarPerfil({ reminder_time: hora });
}

// Terminar e pular dão no mesmo: as boas-vindas não aparecem de novo.
export async function concluirBoasVindas(): Promise<boolean> {
  return mudarPerfil({ onboarded_at: new Date().toISOString() });
}
