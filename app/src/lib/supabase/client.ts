import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// Cliente para componentes que rodam no navegador. Toda leitura passa pela RLS.
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
