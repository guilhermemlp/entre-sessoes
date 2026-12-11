"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "./mensagens";
import { destinoDoPapel } from "./usuario";

export type Estado = {
  erro?: string;
  aviso?: string;
  // Etapa do login por código: depois de enviar, a tela pede o código.
  etapa?: "codigo";
  email?: string;
  // Devolvidos para o formulário não perder o que foi digitado quando há erro.
  nome?: string;
};

const email = z.string().trim().toLowerCase().pipe(z.email("Digite um e-mail válido."));
const senha = z.string().min(8, "A senha precisa de pelo menos 8 caracteres.").max(72);

function campo(form: FormData, nome: string) {
  const valor = form.get(nome);
  return typeof valor === "string" ? valor : "";
}

function primeiroErro(erro: z.ZodError) {
  return erro.issues[0]?.message ?? "Confira os dados.";
}

// Token de convite: só hexadecimal, para não virar redirecionamento para fora.
function conviteDe(form: FormData) {
  const t = campo(form, "convite");
  return /^[0-9a-f]{36}$/.test(t) ? t : undefined;
}

async function irParaInicio(convite?: string): Promise<never> {
  if (convite) redirect(`/convite/${convite}`);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  let papel: "patient" | "professional" = "patient";
  if (id) {
    const { data: perfil } = await supabase.from("profiles").select("role").eq("id", id).single();
    if (perfil) papel = perfil.role;
  }
  redirect(destinoDoPapel(papel));
}

export async function entrarComSenha(_: Estado, form: FormData): Promise<Estado> {
  const dados = z.object({ email, senha: z.string().min(1, "Digite a senha.") }).safeParse({
    email: campo(form, "email"),
    senha: campo(form, "senha"),
  });
  if (!dados.success) return { erro: primeiroErro(dados.error), email: campo(form, "email") };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: dados.data.email,
    password: dados.data.senha,
  });
  if (error) return { erro: mensagemDeErro(error.code), email: dados.data.email };
  return irParaInicio(conviteDe(form));
}

// Envia o código de 6 dígitos (D-021). Não cria conta: quem não tem conta usa o cadastro.
export async function enviarCodigo(_: Estado, form: FormData): Promise<Estado> {
  const dados = email.safeParse(campo(form, "email"));
  if (!dados.success) return { erro: primeiroErro(dados.error), email: campo(form, "email") };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: dados.data,
    options: { shouldCreateUser: false },
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { erro: mensagemDeErro(error.code), email: dados.data };
  }
  // A mesma resposta com ou sem conta, para não revelar quais e-mails estão cadastrados.
  return {
    etapa: "codigo",
    email: dados.data,
    aviso: "Se houver uma conta com este e-mail, o código chega em instantes.",
  };
}

export async function confirmarCodigo(_: Estado, form: FormData): Promise<Estado> {
  const dados = z
    .object({ email, codigo: z.string().trim().regex(/^\d{6}$/, "O código tem 6 números.") })
    .safeParse({ email: campo(form, "email"), codigo: campo(form, "codigo") });
  if (!dados.success) return { etapa: "codigo", email: campo(form, "email"), erro: primeiroErro(dados.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: dados.data.email,
    token: dados.data.codigo,
    type: "email",
  });
  if (error) return { etapa: "codigo", email: dados.data.email, erro: mensagemDeErro("otp_expired") };
  return irParaInicio(conviteDe(form));
}

export async function criarConta(_: Estado, form: FormData): Promise<Estado> {
  const dados = z
    .object({
      nome: z.string().trim().min(1, "Digite como quer ser chamado.").max(80, "Nome muito longo."),
      email,
      senha,
    })
    .safeParse({ nome: campo(form, "nome"), email: campo(form, "email"), senha: campo(form, "senha") });
  const digitado = { nome: campo(form, "nome"), email: campo(form, "email") };
  if (!dados.success) return { erro: primeiroErro(dados.error), ...digitado };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: dados.data.email,
    password: dados.data.senha,
    options: { data: { display_name: dados.data.nome } },
  });
  if (error) return { erro: mensagemDeErro(error.code), ...digitado };
  // Com confirmação de e-mail ligada (produção), ainda não há sessão.
  if (!data.session) return { aviso: "Conta criada. Confirme pelo e-mail que enviamos e depois entre." };
  return irParaInicio(conviteDe(form));
}

// R1: cadastro de profissional. O registro no conselho fica com verificação pendente.
export async function criarContaProfissional(_: Estado, form: FormData): Promise<Estado> {
  const dados = z
    .object({
      nome: z.string().trim().min(1, "Digite seu nome.").max(80, "Nome muito longo."),
      email,
      senha,
      conselho: z.enum(["CRP", "CRM"], "Escolha o conselho."),
      numero: z.string().trim().min(2, "Digite o número do registro.").max(20, "Número muito longo."),
      uf: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Escolha o estado."),
    })
    .safeParse({
      nome: campo(form, "nome"),
      email: campo(form, "email"),
      senha: campo(form, "senha"),
      conselho: campo(form, "conselho"),
      numero: campo(form, "numero"),
      uf: campo(form, "uf"),
    });
  const digitado = { nome: campo(form, "nome"), email: campo(form, "email") };
  if (!dados.success) return { erro: primeiroErro(dados.error), ...digitado };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: dados.data.email,
    password: dados.data.senha,
    options: { data: { display_name: dados.data.nome } },
  });
  if (error) return { erro: mensagemDeErro(error.code), ...digitado };
  if (!data.session) return { aviso: "Conta criada. Confirme pelo e-mail que enviamos e depois entre." };

  const { error: erroPapel } = await supabase.rpc("become_professional", {
    p_council: dados.data.conselho,
    p_number: dados.data.numero,
    p_state: dados.data.uf,
  });
  if (erroPapel) return { erro: "Conta criada, mas não deu para salvar o registro profissional. Tente de novo.", ...digitado };
  redirect("/painel");
}

// Encerra o login só neste aparelho (D-020). Os outros aparelhos continuam conectados.
export async function sairDaConta() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/entrar");
}
