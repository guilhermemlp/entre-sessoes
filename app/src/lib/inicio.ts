import { previstas, type Serie } from "./agenda";
import { DIAS_PARA_TRAS, dias, fmt, somar, type DataISO } from "./datas";

// Contas do início do painel. Só fatos sobre agenda e registros: nenhuma leitura clínica.

export type Vinculo = { linkId: string; nome: string; serie: Serie; feitas: DataISO[] };
export type ItemDoDia = { linkId: string; nome: string; hora: string | null; tipo: "marcada" | "prevista" | "feita" };

// Dias sem registrar a partir dos quais o paciente entra em "Para olhar".
const SILENCIO = 7;

// Primeira sessão de hoje em diante. Uma sessão passada em aberto não conta: vale a próxima da repetição.
function aSeguir({ serie: s }: Vinculo, hoje: DataISO) {
  if (!s.proxima) return null;
  if (s.proxima >= hoje) return { data: s.proxima, hora: s.hora, tipo: "marcada" as const };
  const p = previstas(s, somar(s.freq, hoje)).find((x) => x.data >= hoje);
  return p ? { ...p, tipo: "prevista" as const } : null;
}

// As sessões de hoje ou, sem nenhuma hoje, as do próximo dia com sessão.
export function diaDoTopo(vinculos: Vinculo[], hoje: DataISO): { data: DataISO; itens: ItemDoDia[] } | null {
  const todas: (ItemDoDia & { data: DataISO })[] = vinculos.flatMap((v) => {
    const base = { linkId: v.linkId, nome: v.nome };
    const s = aSeguir(v, hoje);
    return [
      ...(s ? [{ ...base, ...s }] : []),
      ...(v.feitas.includes(hoje) ? [{ ...base, data: hoje, hora: null, tipo: "feita" as const }] : []),
    ];
  });
  if (!todas.length) return null;
  const data = todas.map((i) => i.data).sort()[0];
  const itens = todas
    .filter((i) => i.data === data)
    .sort((a, b) => (a.hora ?? "99").localeCompare(b.hora ?? "99") || a.nome.localeCompare(b.nome))
    .map(({ linkId, nome, hora, tipo }) => ({ linkId, nome, hora, tipo }));
  return { data, itens };
}

// Antes da primeira sessão, todo assunto ainda está por conversar, até os anotados antes do convite.
export const SEM_SESSAO: DataISO = "2000-01-01";

// Mesma conta do resumo (resumir): o que veio depois do dia da última sessão.
export function desdeASessao(registros: DataISO[], assuntos: DataISO[], ultima: DataISO, hoje: DataISO, assuntosDesde = ultima) {
  return {
    registros: registros.filter((d) => d > ultima).length,
    dias: Math.max(1, -dias(ultima, hoje)),
    assuntos: assuntos.filter((d) => d > assuntosDesde).length,
  };
}

export type Motivo = { tipo: "sessao" | "registros"; texto: string };

// ultimoRegistro: o mais recente na janela de 28 dias (nulo: nenhum nela).
export function motivosParaOlhar(p: {
  proxima: DataISO | null;
  ultimoRegistro: DataISO | null;
  aceite: DataISO;
  hoje: DataISO;
  // Falso quando o paciente desligou os registros: não é falta de registro.
  compartilhaRegistros?: boolean;
}): Motivo[] {
  const motivos: Motivo[] = [];
  if (!p.proxima) motivos.push({ tipo: "sessao", texto: "sem sessão marcada" });
  else if (p.proxima < p.hoje) motivos.push({ tipo: "sessao", texto: `sessão de ${fmt(p.proxima)} em aberto` });

  const n = -dias(p.ultimoRegistro ?? p.aceite, p.hoje);
  if (n >= SILENCIO && p.compartilhaRegistros !== false) {
    motivos.push({ tipo: "registros", texto: `sem registros há ${n > DIAS_PARA_TRAS ? "4 semanas ou mais" : `${n} dias`}` });
  }
  return motivos;
}
