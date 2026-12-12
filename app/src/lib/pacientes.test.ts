import { describe, expect, it } from "vitest";
import { filtrarPacientes, semProximaSessao, situacaoDaSessao, SEM_FILTRO, type LinhaPaciente } from "./pacientes";

const HOJE = "2026-12-14";
const p = (nome: string, o: Partial<LinhaPaciente> = {}): LinhaPaciente => ({
  id: nome, nome, proxima: "2026-12-20", hora: "15:00", ultimoRegistro: HOJE, registros: true, encerradoEm: null, naoLidas: 0, pendencia: null, ...o,
});

const lista = [
  p("Bia", { proxima: "2026-12-18", pendencia: "2026-12-10T10:00:00Z", naoLidas: 2 }),
  p("Álvaro", { proxima: null }),
  p("Caio", { proxima: "2026-12-15", pendencia: "2026-12-13T10:00:00Z" }),
  p("Duda", { proxima: null, encerradoEm: "2026-12-01" }),
];
const nomes = (f: Partial<typeof SEM_FILTRO>) => filtrarPacientes(lista, { ...SEM_FILTRO, ...f }, HOJE).map((x) => x.nome);

describe("lista de pacientes", () => {
  it("começa pelos vínculos ativos, por nome, com acento no lugar certo", () => {
    expect(nomes({})).toEqual(["Álvaro", "Bia", "Caio"]);
  });
  it("busca sem ligar para acento nem maiúscula", () => {
    expect(nomes({ busca: " alva " })).toEqual(["Álvaro"]);
  });
  it("filtra vínculos encerrados, próxima sessão e não lidas", () => {
    expect(nomes({ vinculo: "encerrados" })).toEqual(["Duda"]);
    expect(nomes({ sessao: "sem" })).toEqual(["Álvaro"]);
    expect(nomes({ sessao: "com" })).toEqual(["Bia", "Caio"]);
    expect(nomes({ naoLidas: true })).toEqual(["Bia"]);
  });
  it("ordena pela próxima sessão, com quem não tem no fim", () => {
    expect(nomes({ ordem: "proxima" })).toEqual(["Caio", "Bia", "Álvaro"]);
  });
  it("ordena pela pendência mais recente, com quem não tem no fim", () => {
    expect(nomes({ ordem: "pendencia" })).toEqual(["Caio", "Bia", "Álvaro"]);
  });
  it("data passada não é próxima sessão", () => {
    expect(semProximaSessao({ proxima: "2026-12-11" }, HOJE)).toBe(true);
    expect(semProximaSessao({ proxima: HOJE }, HOJE)).toBe(false);
  });
});

describe("situação de uma sessão do dia", () => {
  it("só diz confirmada quando o paciente confirmou aquela data e horário", () => {
    expect(situacaoDaSessao("marcada", false)).toBe("Aguardando confirmação");
    expect(situacaoDaSessao("marcada", false, true)).toBe("Sessão confirmada");
    expect(situacaoDaSessao("prevista", false)).toBe("Prevista pela repetição");
    expect(situacaoDaSessao("feita", false)).toBe("Sessão feita");
    expect(situacaoDaSessao("marcada", true)).toBe("Pedido de alteração aguardando resposta");
  });
});
