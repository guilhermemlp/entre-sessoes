"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Versão do texto de consentimento mostrado em P3. Mudou o texto, muda a versão.
const VERSAO_CONSENTIMENTO = "v5-2026-12-12";

export async function aceitarConvite(token: string) {
  if (!/^[0-9a-f]{36}$/.test(token)) redirect("/hoje");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invite", { p_token: token, p_consent_version: VERSAO_CONSENTIMENTO });
  if (error) redirect(`/convite/${token}?erro=1`);
  redirect("/hoje");
}
