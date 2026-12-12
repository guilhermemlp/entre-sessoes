import { unstable_rethrow } from "next/navigation";

// Consulta secundária: se falhar, devolve nulo e a tela avisa o que não carregou. Nulo nunca é "vazio".
export async function opcional<T>(consulta: Promise<T>): Promise<T | null> {
  try {
    return await consulta;
  } catch (erro) {
    unstable_rethrow(erro);
    return null;
  }
}
