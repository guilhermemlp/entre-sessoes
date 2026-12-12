import { createClient } from "@/lib/supabase/server";
import { usuarioAtual } from "@/lib/auth/usuario";
import type { Ligacao } from "@/components/calendario";
import { contexto } from "./profissional";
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

export async function temSegundaEtapa(): Promise<boolean> {
  await usuarioAtual();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  // Não saber é diferente de "desligada": quem chama avisa que não carregou.
  if (error) throw new Error("a verificação em duas etapas não carregou", { cause: error.code });
  return data.totp.length > 0;
}

export async function carregarLigacaoDaAgenda(): Promise<Ligacao> {
  const { supabase, uid, timezone: timeZone } = await contexto();
  const l = semErro(await supabase.from("calendar_feeds").select("initials, created_at, read_at").eq("professional_id", uid).maybeSingle());
  const escrito = (quando: string, opcoes: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone, ...opcoes }).format(new Date(quando));
  return (
    l && {
      iniciais: l.initials,
      criada: escrito(l.created_at, { dateStyle: "short" }),
      lida: l.read_at && escrito(l.read_at, { dateStyle: "short", timeStyle: "short" }),
    }
  );
}
