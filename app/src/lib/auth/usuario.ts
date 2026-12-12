import { io } from "next/cache";
import { redirect } from "next/navigation";
import { exigir } from "@/lib/dados/exigir";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Papel = Database["public"]["Enums"]["user_role"];

export type Usuario = {
  id: string;
  email: string | null;
  nome: string | null;
  papel: Papel;
};

// Para onde a pessoa vai depois de entrar. O papel vem do banco (doc 04, seção 2).
export function destinoDoPapel(papel: Papel) {
  return papel === "professional" ? "/painel" : "/hoje";
}

// Usuário da sessão atual. Sem sessão, manda para /entrar.
// Lê cookies: quem chamar fica atrás de um <Suspense> (Cache Components).
export async function usuarioAtual(): Promise<Usuario> {
  // getClaims confere a validade do token pela hora atual: fica fora do prerender.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) redirect("/entrar");

  const perfil = exigir(await supabase.from("profiles").select("display_name, role").eq("id", id).single());

  return {
    id,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
    nome: perfil.display_name,
    papel: perfil.role,
  };
}
