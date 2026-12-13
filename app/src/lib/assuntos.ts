import type { DataISO } from "./datas";
import type { Ve } from "./permissoes";

// O que o paciente prepara para as sessões: cada assunto é da sessão de um profissional, e só ele vê.

export type VinculoDoPaciente = {
  id: string;
  profissional: string;
  ativo: boolean;
  conselho?: string | null; // "CRP 06/12345"; falta nas cópias antigas guardadas no aparelho
  data: DataISO | null; // próxima sessão
  hora: string;
  fechada: string | null; // instante em que a última sessão feita terminou
  ve: Ve; // o que a pessoa deixou ligado para este profissional
};

// vinculo nulo, sem ser privada: anotada antes de haver destinatário. Ninguém vê até a pessoa escolher.
// em: o instante em que foi anotada.
export type Anotacao = { id: string; date: DataISO; em: string; text: string; priv: boolean; vinculo: string | null };

// O assunto é para a próxima sessão? Compara o instante, não o dia: o que se anota à noite, depois da sessão, é da seguinte.
// A mesma conta vale para o paciente e para o profissional: os dois precisam ver os mesmos assuntos em aberto.
export const paraAProxima = (em: string, fechada: string | null) => !fechada || Date.parse(em) > Date.parse(fechada);

export function separarAnotacoes(notas: Anotacao[], vinculos: VinculoDoPaciente[]) {
  const ativos = vinculos.filter((v) => v.ativo);
  // Falta conversar com quem vê este assunto?
  const pendente = (n: Anotacao) => ativos.some((v) => v.id === n.vinculo && paraAProxima(n.em, v.fechada));
  const assuntos = notas.filter((n) => !n.priv && n.vinculo);
  return {
    semDestino: notas.filter((n) => !n.priv && !n.vinculo),
    pendentes: assuntos.filter(pendente),
    anteriores: assuntos.filter((n) => !pendente(n)),
    privadas: notas.filter((n) => n.priv),
  };
}

export function proximaSessao(vinculos: VinculoDoPaciente[], hoje: DataISO) {
  const futuras = vinculos.flatMap((v) => (v.ativo && v.data && v.data >= hoje ? [{ ...v, data: v.data }] : []));
  return futuras.sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`))[0] ?? null;
}

// Do primeiro e do último nome.
export function iniciais(nome: string | null) {
  const partes = nome?.trim().split(/\s+/).filter(Boolean) ?? [];
  return [partes[0], partes.length > 1 ? partes.at(-1) : undefined].map((p) => p?.[0] ?? "").join("").toUpperCase();
}

// Só o que o conselho permite afirmar.
export const profissao = (conselho: string | null | undefined) =>
  conselho?.startsWith("CRP") ? "Psicólogo(a)" : conselho?.startsWith("CRM") ? "Médico(a)" : "";

export const juntarNomes = (nomes: string[]) =>
  nomes.length < 2 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
