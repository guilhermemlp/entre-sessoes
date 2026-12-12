import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SEGUNDA_ETAPA } from "@/lib/auth/segunda-etapa";
import { supabaseEnv } from "@/lib/supabase/env";

// Renova a sessão do Supabase a cada requisição e grava os cookies atualizados.
// A verificação de acesso de verdade fica no servidor e na RLS; aqui é só a sessão.
export async function proxy(request: NextRequest) {
  const { url, key } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  const caminho = request.nextUrl.pathname;

  // Leva junto os cookies renovados, senão o redirecionamento perde a sessão.
  const irPara = (destino: string) => {
    const redirecionar = NextResponse.redirect(new URL(destino, request.url));
    for (const cookie of response.cookies.getAll()) redirecionar.cookies.set(cookie);
    return redirecionar;
  };

  if (!id) {
    return ROTAS_PROTEGIDAS.some((p) => noCaminho(caminho, p)) ? irPara("/entrar") : response;
  }

  // Logado chegando por um convite: vai direto para o consentimento.
  const convite = request.nextUrl.searchParams.get("convite");
  if (convite && /^[0-9a-f]{36}$/.test(convite) && ROTAS_DE_ACESSO.includes(caminho)) {
    return irPara(`/convite/${convite}`);
  }

  const ehVerificacao = caminho === SEGUNDA_ETAPA.tela;
  const ehPublica = ROTAS_DE_ACESSO.includes(caminho) || ehVerificacao;
  const ehPainel = noCaminho(caminho, "/painel") || noCaminho(caminho, "/imprimir");
  if (ehPublica || ehPainel) {
    // O papel vem do banco, lido com a sessão do próprio usuário (RLS).
    const { data: perfil, error } = await supabase.from("profiles").select("role").eq("id", id).single();
    // Ligou a verificação em duas etapas e ainda está na primeira: o banco não responde até passar da segunda.
    if (error?.code === SEGUNDA_ETAPA.falta) return ehVerificacao ? response : irPara(SEGUNDA_ETAPA.tela);
    // Papel que não carregou não é "paciente": segue, e a própria tela confere de novo ou avisa.
    if (!perfil) return response;
    if (ehPublica) return irPara(perfil.role === "professional" ? "/painel" : "/hoje");
    if (perfil.role !== "professional") return irPara("/hoje");
  }

  return response;
}

// Logado não vê a apresentação nem as telas de entrar e criar conta: vai direto para o app.
const ROTAS_DE_ACESSO = ["/", "/entrar", "/cadastro"];
const ROTAS_PROTEGIDAS = [SEGUNDA_ETAPA.tela, "/boas-vindas", "/hoje", "/sessao", "/agenda", "/mensagens", "/registros", "/conta", "/painel", "/imprimir"];

function noCaminho(caminho: string, prefixo: string) {
  return caminho === prefixo || caminho.startsWith(`${prefixo}/`);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
