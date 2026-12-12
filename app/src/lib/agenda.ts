import { parse, somar, type DataISO } from "./datas";

// Contas da agenda. O banco faz a mesma conta ao aceitar um cancelamento (answer_session_request).

export type Serie = {
  proxima: DataISO | null;
  hora: string;
  freq: number; // dias entre sessões; 0 = não repete
  // Dia e horário de sempre, quando a próxima foi remarcada só desta vez.
  habitual: { data: DataISO; hora: string } | null;
};

export type Horario = { data: DataISO; hora: string };

export const segunda = (d: DataISO): DataISO => somar(-((parse(d).getDay() + 6) % 7), d);

// Primeira data da repetição que vem depois de `apos` e não está no passado.
function seguinte(base: DataISO, freq: number, apos: DataISO, hoje: DataISO): DataISO | null {
  if (freq <= 0) return null;
  let d = somar(freq, base);
  while (d <= apos || d < hoje) d = somar(freq, d);
  return d;
}

// Sessões que a repetição prevê depois da próxima, até `ate`.
export function previstas(s: Serie, ate: DataISO): Horario[] {
  if (!s.proxima || s.freq <= 0) return [];
  const hora = s.habitual?.hora ?? s.hora;
  const datas: Horario[] = [];
  for (let d = somar(s.freq, s.habitual?.data ?? s.proxima); d <= ate; d = somar(s.freq, d)) {
    if (d > s.proxima) datas.push({ data: d, hora });
  }
  return datas;
}

// Para onde a agenda vai se a próxima sessão for cancelada.
export function depoisDeCancelar(s: Serie, hoje: DataISO): Horario | null {
  if (!s.proxima) return null;
  const data = seguinte(s.habitual?.data ?? s.proxima, s.freq, s.proxima, hoje);
  return data === null ? null : { data, hora: s.habitual?.hora ?? s.hora };
}

// Para onde a agenda vai depois de uma sessão feita em `dia`.
export function depoisDeFeita(s: Serie, dia: DataISO, hoje: DataISO): Horario | null {
  const data = seguinte(s.habitual?.data ?? dia, s.freq, dia, hoje);
  return data === null ? null : { data, hora: s.habitual?.hora ?? s.hora };
}

// Linha de care_links → série.
export const paraSerie = (v: {
  next_session_on: string | null;
  next_session_time: string;
  session_every_days: number;
  regular_session_on: string | null;
  regular_session_time: string | null;
}): Serie => ({
  proxima: v.next_session_on,
  hora: v.next_session_time.slice(0, 5),
  freq: v.session_every_days,
  habitual:
    v.regular_session_on && v.regular_session_time
      ? { data: v.regular_session_on, hora: v.regular_session_time.slice(0, 5) }
      : null,
});
