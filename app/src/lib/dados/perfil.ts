import { createClient } from "@/lib/supabase/server";
import { usuarioAtual } from "@/lib/auth/usuario";
import { semErro } from "./exigir";

// "CRP 123456/SP", como a pessoa informou no cadastro, e se o registro já foi conferido.
export async function carregarRegistroProfissional(): Promise<{ numero: string; conferido: boolean } | null> {
  const { id } = await usuarioAtual();
  const supabase = await createClient();
  const p = semErro(
    await supabase.from("professional_profiles").select("council, council_number, council_state, verified_at").eq("id", id).maybeSingle(),
  );
  return p ? { numero: `${p.council} ${p.council_number}/${p.council_state}`, conferido: !!p.verified_at } : null;
}
