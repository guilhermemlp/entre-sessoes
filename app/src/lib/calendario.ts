import { paraSerie, previstas } from "./agenda";
import { hojeNoFuso, somar, type DataISO } from "./datas";

// A agenda do profissional no formato iCalendar, para o Google, a Apple ou o Outlook lerem.
// O que chega aqui já vem do banco sem nome de paciente e sem título de compromisso (calendar_feed).

export type AgendaExterna = {
  timezone: string;
  links: (Parameters<typeof paraSerie>[0] & { key: string; initials: string | null; session_minutes: number })[];
  items: { key: string; on_date: DataISO; at_time: string; minutes: number }[];
};

// Até onde a repetição aparece no outro calendário.
const DIAS_A_FRENTE = 180;

// O instante em UTC de uma data e hora do fuso da pessoa.
export function instante(data: DataISO, hora: string, timeZone: string): Date {
  const alvo = Date.parse(`${data}T${hora.slice(0, 5)}:00Z`);
  const formato = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const noFuso = (t: number) => {
    const p = Object.fromEntries(formato.formatToParts(t).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
  };
  // Duas voltas: a segunda acerta quando o horário de verão começa ou termina no meio.
  let t = alvo;
  for (let i = 0; i < 2; i++) t += alvo - noFuso(t);
  return new Date(t);
}

const marca = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");

export function arquivoDaAgenda(a: AgendaExterna, agora: Date): string {
  const hoje = hojeNoFuso(a.timezone, agora);
  const evento = (chave: string, data: DataISO, hora: string, minutos: number, titulo: string, prevista = false) => {
    const inicio = instante(data, hora, a.timezone);
    return [
      "BEGIN:VEVENT",
      `UID:${chave}-${data.replaceAll("-", "")}@entre-sessoes`,
      `DTSTAMP:${marca(agora)}`,
      `DTSTART:${marca(inicio)}`,
      `DTEND:${marca(new Date(inicio.getTime() + minutos * 60_000))}`,
      `SUMMARY:${titulo}`,
      `STATUS:${prevista ? "TENTATIVE" : "CONFIRMED"}`,
      "CLASS:PRIVATE",
      "END:VEVENT",
    ];
  };
  const eventos = [
    ...a.links.flatMap((l) => {
      const s = paraSerie(l);
      const titulo = l.initials ? `Sessão · ${l.initials}` : "Sessão";
      const marcadas = [...(s.proxima ? [{ data: s.proxima, hora: s.hora }] : []), ...(s.marcadas ?? [])];
      return [
        ...marcadas.map((h) => evento(l.key, h.data, h.hora, l.session_minutes, titulo)),
        ...previstas(s, somar(DIAS_A_FRENTE, hoje))
          .filter((h) => h.data >= hoje)
          .map((h) => evento(l.key, h.data, h.hora, l.session_minutes, `${titulo} (prevista)`, true)),
      ];
    }),
    ...a.items.map((i) => evento(i.key, i.on_date, i.at_time, i.minutes, "Compromisso")),
  ];
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Entre Sessoes//Agenda//PT-BR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Entre Sessões",
      "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
      "X-PUBLISHED-TTL:PT1H",
      ...eventos.flat(),
      "END:VCALENDAR",
    ].join("\r\n") + "\r\n"
  );
}
