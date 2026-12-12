import { somar, type DataISO } from "./datas";

// Lembrete diário na agenda da própria pessoa. O app só gera o evento: não envia avisos.
// O texto é neutro de propósito: outras pessoas podem ver a tela ou a agenda compartilhada.
const TITULO = "Seu registro de hoje";
const MINUTOS = 5;

export const HORA_PADRAO = "20:00";

export const horaValida = (h: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

// Primeiro aviso: hoje, se o horário ainda não passou; senão, amanhã.
export const primeiroDia = (hoje: DataISO, agora: string, hora: string): DataISO => (hora > agora ? hoje : somar(1, hoje));

// Sem fuso no valor: vale a hora local de onde a pessoa estiver.
const instante = (dia: DataISO, hora: string) => `${dia.replaceAll("-", "")}T${hora.replace(":", "")}00`;

// iPhone, Outlook e outras agendas (formato iCalendar, linhas com CRLF).
export function arquivoDeAgenda(dia: DataISO, hora: string, agora: Date): string {
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Registro diario//PT-BR",
      "BEGIN:VEVENT",
      "UID:registro-diario",
      `DTSTAMP:${agora.toISOString().replace(/[-:]|\.\d+/g, "")}`,
      `DTSTART:${instante(dia, hora)}`,
      `DURATION:PT${MINUTOS}M`,
      "RRULE:FREQ=DAILY",
      `SUMMARY:${TITULO}`,
      "CLASS:PRIVATE",
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${TITULO}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n") + "\r\n"
  );
}

// Abre o Google Agenda com o evento preenchido; a pessoa confirma lá. O aviso segue o padrão da agenda dela.
export function linkGoogle(dia: DataISO, hora: string): string {
  const [h, m] = hora.split(":").map(Number);
  const fim = h * 60 + m + MINUTOS;
  const p = (n: number) => String(n).padStart(2, "0");
  const horaFim = `${p(Math.floor(fim / 60) % 24)}:${p(fim % 60)}`;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: TITULO,
    dates: `${instante(dia, hora)}/${instante(fim >= 1440 ? somar(1, dia) : dia, horaFim)}`,
    recur: "RRULE:FREQ=DAILY",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
