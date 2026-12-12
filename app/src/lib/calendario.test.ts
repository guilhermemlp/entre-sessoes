import { describe, expect, it } from "vitest";
import { arquivoDaAgenda, instante, type AgendaExterna } from "./calendario";

// 18/12/2026 é sexta.
const AGORA = new Date("2026-12-12T15:00:00Z");
const link = {
  key: "k1", initials: null, session_minutes: 50,
  next_session_on: "2026-12-18", next_session_time: "14:00:00", session_every_days: 14,
  regular_session_on: null, regular_session_time: null, next_is_extra: false,
  planned_sessions: [{ on_date: "2026-12-22", at_time: "09:30:00", is_series: false, regular_on: null, regular_time: null }],
};
const agenda = (a: Partial<AgendaExterna> = {}): AgendaExterna => ({ timezone: "America/Sao_Paulo", links: [link], items: [], ...a });
const linhas = (texto: string, campo: string) => texto.split("\r\n").filter((l) => l.startsWith(`${campo}:`)).map((l) => l.slice(campo.length + 1));

describe("agenda em outro calendário", () => {
  it("converte o horário local para UTC, inclusive em fuso com horário de verão", () => {
    expect(instante("2026-12-18", "14:00", "America/Sao_Paulo").toISOString()).toBe("2026-12-18T17:00:00.000Z");
    expect(instante("2026-12-18", "22:30:00", "America/Sao_Paulo").toISOString()).toBe("2026-12-19T01:30:00.000Z");
    expect(instante("2026-07-01", "10:00", "Europe/Lisbon").toISOString()).toBe("2026-07-01T09:00:00.000Z");
    expect(instante("2026-12-01", "10:00", "Europe/Lisbon").toISOString()).toBe("2026-12-01T10:00:00.000Z");
    expect(instante("2026-03-29", "03:00", "Europe/Lisbon").toISOString()).toBe("2026-03-29T02:00:00.000Z");
  });

  it("leva a próxima, as outras marcadas e as previstas, com a duração", () => {
    const t = arquivoDaAgenda(agenda(), AGORA);
    expect(linhas(t, "DTSTART").slice(0, 3)).toEqual(["20261218T170000Z", "20261222T123000Z", "20270101T170000Z"]);
    expect(linhas(t, "DTEND")[0]).toBe("20261218T175000Z");
    expect(linhas(t, "SUMMARY").slice(0, 3)).toEqual(["Sessão", "Sessão", "Sessão (prevista)"]);
    expect(new Set(linhas(t, "UID")).size).toBe(linhas(t, "UID").length);
    expect(t.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
  });

  it("mostra iniciais só quando vierem, e nunca o título do compromisso", () => {
    const t = arquivoDaAgenda(agenda({ links: [{ ...link, initials: "A. S.", session_every_days: 0, planned_sessions: [] }], items: [{ key: "i", on_date: "2026-12-15", at_time: "08:00:00", minutes: 90 }] }), AGORA);
    expect(linhas(t, "SUMMARY")).toEqual(["Sessão · A. S.", "Compromisso"]);
    expect(linhas(t, "DTEND")[1]).toBe("20261215T123000Z");
  });

  it("sem nada marcado, é um calendário vazio e válido", () => {
    const t = arquivoDaAgenda(agenda({ links: [] }), AGORA);
    expect(t).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*END:VCALENDAR\r\n$/);
    expect(t).not.toContain("VEVENT");
  });
});
