import { describe, expect, it } from "vitest";
import { tokenDoConvite } from "./convite";

const t = "0123456789abcdef0123456789abcdef0123";

describe("link de convite colado", () => {
  it("acha o código no link inteiro, no caminho ou sozinho", () => {
    expect(tokenDoConvite(`https://exemplo.app/convite/${t}`)).toBe(t);
    expect(tokenDoConvite(`  Entre por aqui: https://exemplo.app/convite/${t}?x=1 `)).toBe(t);
    expect(tokenDoConvite(t.toUpperCase())).toBe(t);
  });

  it("recusa o que não tem um código inteiro", () => {
    expect(tokenDoConvite("")).toBeNull();
    expect(tokenDoConvite(`https://exemplo.app/convite/${t.slice(1)}`)).toBeNull();
    expect(tokenDoConvite(`${t}a`)).toBeNull();
  });
});
