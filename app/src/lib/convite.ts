// O código do convite dentro do que a pessoa colou: o link inteiro, a mensagem com o link ou só o código.
export const tokenDoConvite = (texto: string) => texto.toLowerCase().match(/(?<![0-9a-f])[0-9a-f]{36}(?![0-9a-f])/)?.[0] ?? null;
