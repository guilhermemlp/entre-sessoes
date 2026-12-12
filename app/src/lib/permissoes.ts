// O que um profissional vê, segundo o que a pessoa deixou ligado.

export type Ve = { registros: boolean; frase: boolean; assuntos: boolean };

export const CATEGORIAS = { registros: "daily_records", frase: "day_phrase", assuntos: "session_notes" } as const;

export const TUDO: Ve = { registros: true, frase: true, assuntos: true };

// O que aparece como não compartilhado, em palavras.
export const desligados = (ve: Ve) =>
  [!ve.registros && "registros diários", !ve.frase && "textos sobre o dia", !ve.assuntos && "assuntos para a sessão"].filter(Boolean) as string[];

export function oQueVe(grants: { category: string; revoked_at: string | null }[]): Ve {
  const ligada = (c: string) => grants.some((g) => g.category === c && !g.revoked_at);
  return { registros: ligada(CATEGORIAS.registros), frase: ligada(CATEGORIAS.frase), assuntos: ligada(CATEGORIAS.assuntos) };
}
