import { describe, expect, it } from "vitest";
import { TUDO, oQueVe } from "./permissoes";

const g = (category: "daily_records" | "day_phrase" | "session_notes", revoked_at: string | null = null) => ({ category, revoked_at });

describe("oQueVe", () => {
  it("com as três ligadas, vê tudo", () => {
    expect(oQueVe([g("daily_records"), g("day_phrase"), g("session_notes")])).toEqual(TUDO);
  });
  it("o que foi desligado não conta", () => {
    expect(oQueVe([g("daily_records", "2026-12-12"), g("day_phrase")])).toEqual({ registros: false, frase: true, assuntos: false });
  });
});
