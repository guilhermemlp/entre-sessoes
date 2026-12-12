type Erro = { code: string } | null;

// Uma tela vazia por erro de leitura esconderia registros, pacientes e sessões: erro sempre aparece como erro.

// Para consultas em que não achar nada é uma resposta válida (maybeSingle).
export function semErro<T>({ data, error }: { data: T; error: Erro }): T {
  if (error) throw new Error("os dados não carregaram", { cause: error.code });
  return data;
}

export function exigir<T>(resposta: { data: T; error: Erro }): NonNullable<T> {
  const data = semErro(resposta);
  if (data == null) throw new Error("os dados não carregaram");
  return data;
}
