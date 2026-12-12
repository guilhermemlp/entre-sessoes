import { describe, expect, it } from "vitest";
import { arquivoDeAgenda, horaValida, linkGoogle, primeiroDia } from "./lembrete";

const HOJE = "2026-12-31";

describe("lembrete na agenda", () => {
  it("aceita só horário de verdade", () => {
    expect(["00:00", "20:30", "23:59"].every(horaValida)).toBe(true);
    expect(["24:00", "8:00", "20:60", "", "20:30\r\nX:1"].some(horaValida)).toBe(false);
  });

  it("começa hoje se o horário ainda não passou, senão amanhã", () => {
    expect(primeiroDia(HOJE, "19:59", "20:00")).toBe(HOJE);
    expect(primeiroDia(HOJE, "20:00", "20:00")).toBe("2027-01-01");
    expect(primeiroDia(HOJE, "21:00", "20:00")).toBe("2027-01-01");
  });

  it("gera um evento diário com aviso, na hora local", () => {
    const linhas = arquivoDeAgenda(HOJE, "20:30", new Date("2026-12-31T12:00:00Z")).split("\r\n");
    expect(linhas).toContain("DTSTART:20261231T203000");
    expect(linhas).toContain("DURATION:PT5M");
    expect(linhas).toContain("RRULE:FREQ=DAILY");
    expect(linhas).toContain("BEGIN:VALARM");
    expect(linhas).toContain("DTSTAMP:20261231T120000Z");
    expect(linhas.at(-1)).toBe("");
  });

  it("monta o link do Google, com fim no dia seguinte perto da meia-noite", () => {
    const p = new URL(linkGoogle(HOJE, "23:58")).searchParams;
    expect(p.get("dates")).toBe("20261231T235800/20270101T000300");
    expect(p.get("recur")).toBe("RRULE:FREQ=DAILY");
  });

  it("não fala de terapia nem do app: outras pessoas podem ver a agenda", () => {
    const tudo = arquivoDeAgenda(HOJE, "20:00", new Date()) + decodeURIComponent(linkGoogle(HOJE, "20:00"));
    expect(tudo).not.toMatch(/sess[aãoõ]|terap|psic|sa[uú]de|humor/i);
  });
});
