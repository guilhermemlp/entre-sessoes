import type { DataISO } from "./datas";

// O que o paciente prepara para as sessões: cada assunto é da sessão de um profissional, e só ele vê.

export type VinculoDoPaciente = {
  id: string;
  profissional: string;
  ativo: boolean;
  data: DataISO | null; // próxima sessão
  hora: string;
  ultima: DataISO | null; // última sessão feita
};

// vinculo nulo, sem ser privada: anotada antes de haver destinatário. Vale para todos os profissionais ativos.
export type Anotacao = { id: string; date: DataISO; text: string; priv: boolean; vinculo: string | null };

export function separarAnotacoes(notas: Anotacao[], vinculos: VinculoDoPaciente[]) {
  const ativos = vinculos.filter((v) => v.ativo);
  // Falta conversar com alguém que vê este assunto?
  const pendente = (n: Anotacao) => {
    const quemVe = n.vinculo ? ativos.filter((v) => v.id === n.vinculo) : ativos;
    if (!n.vinculo && !ativos.length) return true;
    return quemVe.some((v) => !v.ultima || n.date > v.ultima);
  };
  const assuntos = notas.filter((n) => !n.priv);
  return {
    pendentes: assuntos.filter(pendente),
    anteriores: assuntos.filter((n) => !pendente(n)),
    privadas: notas.filter((n) => n.priv),
  };
}

export function proximaSessao(vinculos: VinculoDoPaciente[], hoje: DataISO) {
  const futuras = vinculos.flatMap((v) => (v.ativo && v.data && v.data >= hoje ? [{ ...v, data: v.data }] : []));
  return futuras.sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`))[0] ?? null;
}

export const juntarNomes = (nomes: string[]) =>
  nomes.length < 2 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
