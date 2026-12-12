// Verificação em duas etapas. Quem cobra é o banco (require_second_factor), que recusa tudo com este código.
export const SEGUNDA_ETAPA = { falta: "PT403", tela: "/entrar/verificar" } as const;
