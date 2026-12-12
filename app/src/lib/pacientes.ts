import type { DataISO } from "./datas";
import type { ItemDaAgenda } from "./agenda";

// A lista de pacientes do profissional: só fatos de vínculo, agenda e comunicação.

export type LinhaPaciente = {
  id: string;
  nome: string;
  proxima: DataISO | null;
  hora: string;
  ultimoRegistro: DataISO | null; // nos últimos 28 dias
  registros: boolean; // o paciente compartilha os registros
  encerradoEm: DataISO | null;
  naoLidas: number;
  pendencia: string | null; // quando chegou o pedido ou a mensagem mais recente sem resposta
};

export type Filtros = {
  busca: string;
  vinculo: "ativos" | "encerrados";
  sessao: "todas" | "com" | "sem";
  naoLidas: boolean;
  ordem: "nome" | "proxima" | "pendencia";
};

export const SEM_FILTRO: Filtros = { busca: "", vinculo: "ativos", sessao: "todas", naoLidas: false, ordem: "nome" };

export const semProximaSessao = (p: { proxima: DataISO | null }, hoje: DataISO) => !p.proxima || p.proxima < hoje;

const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filtrarPacientes(lista: LinhaPaciente[], f: Filtros, hoje: DataISO) {
  const busca = simples(f.busca);
  const porNome = (a: LinhaPaciente, b: LinhaPaciente) => a.nome.localeCompare(b.nome, "pt-BR");
  const proxima = (p: LinhaPaciente) => (semProximaSessao(p, hoje) ? "9999" : `${p.proxima}${p.hora}`);
  const ordem = {
    nome: porNome,
    proxima: (a: LinhaPaciente, b: LinhaPaciente) => proxima(a).localeCompare(proxima(b)) || porNome(a, b),
    pendencia: (a: LinhaPaciente, b: LinhaPaciente) => (b.pendencia ?? "").localeCompare(a.pendencia ?? "") || porNome(a, b),
  }[f.ordem];
  return lista
    .filter(
      (p) =>
        !!p.encerradoEm === (f.vinculo === "encerrados") &&
        simples(p.nome).includes(busca) &&
        (f.sessao === "todas" || semProximaSessao(p, hoje) === (f.sessao === "sem")) &&
        (!f.naoLidas || p.naoLidas > 0),
    )
    .sort(ordem);
}

// "Confirmada" só quando o paciente confirmou aquela data e horário.
export function situacaoDaSessao(tipo: ItemDaAgenda["tipo"], comPedido: boolean, confirmada = false) {
  if (tipo === "feita") return "Sessão feita";
  if (tipo === "faltou") return "Não compareceu";
  if (tipo === "cancelada") return "Cancelada";
  if (comPedido) return "Pedido de alteração aguardando resposta";
  if (tipo === "prevista") return "Prevista pela repetição";
  if (tipo === "futura") return "Marcada";
  return confirmada ? "Sessão confirmada" : "Aguardando confirmação";
}
