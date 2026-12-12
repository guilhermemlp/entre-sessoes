import { unstable_rethrow } from "next/navigation";

export const SEM_CONEXAO = "Não foi enviado. Confira a conexão e tente de novo.";

// Sem internet a chamada ao servidor nem responde e, solta, derrubaria a tela com o que foi digitado.
// Vira uma falha comum. O redirecionamento do servidor também chega como erro: esse passa.
export async function enviar<T>(acao: () => Promise<T>): Promise<T | { ok: false; erro: string; conflito?: undefined }> {
  try {
    return await acao();
  } catch (e) {
    unstable_rethrow(e);
    return { ok: false, erro: SEM_CONEXAO };
  }
}

// Carrega a página inteira. O Next guarda na memória da aba as telas já visitadas, com o que foi digitado:
// ao sair da conta, nada disso pode sobrar para a próxima pessoa.
export function abrirDoZero(caminho: string) {
  window.location.assign(caminho);
}
