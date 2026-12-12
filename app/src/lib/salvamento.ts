// O que a tela pode dizer sobre o salvamento: "salvo" só quando tudo o que a pessoa respondeu chegou ao banco.

export type Situacao = { tipo: "salvando" } | { tipo: "salvo"; chave: string } | { tipo: "falhou"; quantas: number };

type Gravar = () => Promise<{ ok: boolean }>;
type Item = { gravar: Gravar; falhou: boolean };

export function criarSalvamento(avisar: (s: Situacao) => void) {
  // Uma entrada por resposta ainda não confirmada. Responder de novo troca a entrada, e a resposta antiga deixa de contar.
  const itens = new Map<string, Item>();

  async function salvar(chave: string, gravar: Gravar) {
    const item: Item = { gravar, falhou: false };
    itens.set(chave, item);
    avisar({ tipo: "salvando" });
    // Sem internet, a chamada nem responde: também é falha.
    const { ok } = await gravar().catch(() => ({ ok: false }));
    if (itens.get(chave) !== item) return;
    if (ok) itens.delete(chave);
    else item.falhou = true;

    const restantes = [...itens.values()];
    if (restantes.some((i) => !i.falhou)) return;
    avisar(restantes.length ? { tipo: "falhou", quantas: restantes.length } : { tipo: "salvo", chave });
  }

  return {
    salvar,
    tentarDeNovo: async () => {
      await Promise.all([...itens].filter(([, i]) => i.falhou).map(([chave, i]) => salvar(chave, i.gravar)));
    },
    pendente: () => itens.size > 0,
  };
}
