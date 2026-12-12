"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { ok: false; erro: string };

const UUID = /^[0-9a-f-]{36}$/;

// O banco confere que o vínculo é de quem chama. Vale na hora: o profissional deixa de ler os dados.
export async function encerrarCompartilhamento(vinculo: string): Promise<Resultado> {
  if (!UUID.test(vinculo)) return { ok: false, erro: "Não deu para encerrar. Tente de novo." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("end_sharing", { p_link: vinculo });
  return error
    ? { ok: false, erro: "Não deu para encerrar. O profissional ainda vê seus registros. Tente de novo." }
    : { ok: true };
}

// Apaga a conta e tudo o que ela tem. O que é de paciente fica com ele, se quem exclui é profissional. A palavra digitada é conferida também aqui, não só na tela.
export async function excluirConta(confirmacao: string): Promise<Resultado> {
  if (confirmacao.trim().toUpperCase() !== "EXCLUIR") return { ok: false, erro: "Digite EXCLUIR para confirmar." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { ok: false, erro: "Não deu para excluir a conta. Nada foi apagado. Tente de novo." };
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
