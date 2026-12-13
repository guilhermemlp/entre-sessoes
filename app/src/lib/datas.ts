// Datas locais como texto AAAA-MM-DD, igual ao protótipo. Sem hora: um dia é um dia vivido (doc 03, seção 2).

export type DataISO = string;

const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (d: Date): DataISO => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parse = (s: DataISO) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// Hoje no fuso da pessoa (perfil), não no fuso do servidor.
export function hojeNoFuso(timeZone: string, agora = new Date()): DataISO {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

export const somar = (n: number, de: DataISO): DataISO => {
  const d = parse(de);
  d.setDate(d.getDate() + n);
  return iso(d);
};

// Dias de "hoje" até s (negativo = passado).
export const dias = (s: DataISO, hoje: DataISO) => Math.round((parse(s).getTime() - parse(hoje).getTime()) / 864e5);

export const fmt = (s: DataISO) =>
  parse(s).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

export const dm = (s: DataISO) => parse(s).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

// dd/mm/aaaa
export const dmy = (s: DataISO) => parse(s).toLocaleDateString("pt-BR");

export const nDias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

export const rel = (s: DataISO, hoje: DataISO) => {
  const n = dias(s, hoje);
  return n === 0 ? "hoje" : n === 1 ? "amanhã" : n === -1 ? "ontem" : n > 1 ? `em ${nDias(n)}` : `há ${nDias(-n)}`;
};

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const dataLonga = (s: DataISO) =>
  cap(parse(s).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));

// Até quantos dias atrás o paciente registra: a janela do mapa de 28 dias.
export const DIAS_PARA_TRAS = 27;
