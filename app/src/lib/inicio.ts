import { previstas, type ItemDaAgenda, type Serie } from "./agenda";
import { paraAProxima } from "./assuntos";
import { dias, somar, type DataISO } from "./datas";

// Contas do início do painel. Só fatos sobre agenda e registros: nenhuma leitura clínica.

export type Vinculo = { linkId: string; nome: string; serie: Serie; feitas: DataISO[] };
export type ItemDoDia = { linkId: string; nome: string; hora: string | null; tipo: Extract<ItemDaAgenda["tipo"], "marcada" | "futura" | "prevista" | "feita"> };

// Primeira sessão de hoje em diante. Uma sessão passada em aberto não conta: vale a seguinte, marcada ou prevista.
function aSeguir({ serie: s }: Vinculo, hoje: DataISO) {
  if (!s.proxima) return null;
  if (s.proxima >= hoje) return { data: s.proxima, hora: s.hora, tipo: "marcada" as const };
  const m = s.marcadas?.find((x) => x.data >= hoje);
  const p = previstas(s, somar(s.freq, hoje)).find((x) => x.data >= hoje);
  if (m && (!p || m.data < p.data)) return { data: m.data, hora: m.hora, tipo: "futura" as const };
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

// Mesma conta do resumo (resumir): os registros dos dias depois da última sessão e os assuntos anotados depois que ela terminou.
export function desdeASessao(registros: DataISO[], assuntos: string[], ultima: DataISO, hoje: DataISO, fechada: string | null) {
  return {
    registros: registros.filter((d) => d > ultima).length,
    dias: Math.max(1, -dias(ultima, hoje)),
    assuntos: assuntos.filter((em) => paraAProxima(em, fechada)).length,
  };
}
