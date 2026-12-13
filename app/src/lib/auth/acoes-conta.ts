"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mensagemDeErro } from "./mensagens";

// O que a pessoa muda na própria conta, depois de entrar: nome, e-mail, senha e a segunda etapa.

type Falha = { ok: false; erro: string };
type Resultado = { ok: true } | Falha;

const falha = (codigo?: string): Falha => ({ ok: false, erro: mensagemDeErro(codigo) });
const CODIGO = /^\d{6}$/;
const CODIGO_INVALIDO: Falha = { ok: false, erro: "O código tem 6 números." };
const limpo = (codigo: string) => codigo.replace(/\s/g, "");

export async function trocarNome(nome: string): Promise<Resultado> {
  const dados = z.string().trim().min(1, "Digite seu nome.").max(80, "Nome muito longo.").safeParse(nome);
  if (!dados.success) return { ok: false, erro: dados.error.issues[0].message };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) return falha();
  const { error } = await supabase.from("profiles").update({ display_name: dados.data }).eq("id", uid);
  if (error) return falha();
  revalidatePath("/", "layout");
  return { ok: true };
}

// O e-mail só muda com dois códigos: um enviado ao endereço atual e outro ao novo.
export async function pedirTrocaDeEmail(novo: string): Promise<{ ok: true; trocado: boolean; novo: string } | Falha> {
  const dados = z.string().trim().toLowerCase().pipe(z.email("Digite um e-mail válido.")).safeParse(novo);
  if (!dados.success) return { ok: false, erro: dados.error.issues[0].message };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (auth?.claims.email === dados.data) return { ok: false, erro: "Este já é o seu e-mail." };
  const { data, error } = await supabase.auth.updateUser({ email: dados.data });
  if (error) return falha(error.code);
  return { ok: true, trocado: data.user.email === dados.data, novo: dados.data };
}

// `falta` diz em qual endereço o código não conferiu. O código do atual vale uma vez só: depois dele, resta o do novo.
export async function confirmarTrocaDeEmail(
  novo: string,
  codigoAtual: string | null,
  codigoNovo: string,
): Promise<{ ok: true } | (Falha & { falta: "atual" | "novo" })> {
  if (codigoAtual !== null && !CODIGO.test(limpo(codigoAtual))) return { ...CODIGO_INVALIDO, falta: "atual" };
  if (!CODIGO.test(limpo(codigoNovo))) return { ...CODIGO_INVALIDO, falta: codigoAtual === null ? "novo" : "atual" };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const atual = auth?.claims.email;
  if (!atual) return { ...falha(), falta: "atual" };
  if (codigoAtual !== null) {
    const { error } = await supabase.auth.verifyOtp({ email: atual, token: limpo(codigoAtual), type: "email_change" });
    if (error) return { ok: false, falta: "atual", erro: `O código enviado para ${atual} expirou ou não confere.` };
  }
  const { error } = await supabase.auth.verifyOtp({ email: novo, token: limpo(codigoNovo), type: "email_change" });
  if (error) return { ok: false, falta: "novo", erro: `O código enviado para ${novo} expirou ou não confere.` };
  return { ok: true };
}

// Com o login antigo, o Supabase pede um código por e-mail antes de aceitar a senha nova (`codigo`).
export async function trocarSenha(nova: string, codigo?: string): Promise<{ ok: true } | { ok: false; erro?: string; pedeCodigo?: boolean }> {
  if (nova.length < 8) return { ok: false, erro: "A senha precisa de pelo menos 8 caracteres." };
  if (nova.length > 72) return { ok: false, erro: "Senha muito longa. Use até 72 caracteres." };
  if (codigo !== undefined && !CODIGO.test(limpo(codigo))) return CODIGO_INVALIDO;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: nova, ...(codigo && { nonce: limpo(codigo) }) });
  if (error?.code === "reauthentication_needed") {
    const { error: e2 } = await supabase.auth.reauthenticate();
    return e2 ? falha(e2.code) : { ok: false, pedeCodigo: true };
  }
  if (error) return falha(error.code);
  // Quem estiver conectado em outro aparelho precisa entrar com a senha nova.
  await supabase.auth.signOut({ scope: "others" });
  return { ok: true };
}

// Só os outros: este aparelho continua conectado. "Sair da conta" continua valendo só aqui (D-020).
export async function desconectarOutros(): Promise<{ ok: true } | Falha> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "others" });
  return error ? falha(error.code) : { ok: true };
}

export async function iniciarSegundaEtapa(): Promise<{ ok: true; fator: string; qr: string; chave: string } | Falha> {
  const supabase = await createClient();
  const { data: fatores } = await supabase.auth.mfa.listFactors();
  // Uma tentativa anterior que ficou pela metade impediria outra com o mesmo nome.
  for (const f of fatores?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Aplicativo", issuer: "Entre Sessões" });
  if (error) return falha(error.code);
  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, "");
  return { ok: true, fator: data.id, qr: `data:image/svg+xml,${encodeURIComponent(svg)}`, chave: data.totp.secret };
}

export async function confirmarSegundaEtapa(fator: string, codigo: string): Promise<Resultado> {
  if (!CODIGO.test(limpo(codigo))) return CODIGO_INVALIDO;
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator, code: limpo(codigo) });
  return error ? falha(error.code) : { ok: true };
}

// Pede o código de novo: um aparelho esquecido aberto não basta para desligar.
export async function desligarSegundaEtapa(codigo: string): Promise<Resultado> {
  if (!CODIGO.test(limpo(codigo))) return CODIGO_INVALIDO;
  const supabase = await createClient();
  const { data: fatores } = await supabase.auth.mfa.listFactors();
  const fator = fatores?.totp[0];
  if (!fator) return falha();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator.id, code: limpo(codigo) });
  if (error) return falha(error.code);
  const { error: e2 } = await supabase.auth.mfa.unenroll({ factorId: fator.id });
  return e2 ? falha(e2.code) : { ok: true };
}
