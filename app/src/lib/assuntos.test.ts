import { TUDO } from "./permissoes";
import { describe, expect, it } from "vitest";
import { iniciais, juntarNomes, profissao, proximaSessao, separarAnotacoes, type Anotacao, type VinculoDoPaciente } from "./assuntos";

const HOJE = "2026-12-12";
const camila: VinculoDoPaciente = { id: "c", profissional: "Dra. Camila", ativo: true, data: "2026-12-14", hora: "15:00", fechada: "2026-12-07T18:00:00+00:00", ve: TUDO };
const rafael: VinculoDoPaciente = { id: "r", profissional: "Dr. Rafael", ativo: true, data: "2026-12-20", hora: "09:00", fechada: null, ve: TUDO };
const antigo: VinculoDoPaciente = { id: "x", profissional: "Dr. Antigo", ativo: false, data: null, hora: "15:00", fechada: null, ve: TUDO };
const nota = (id: string, date: string, vinculo: string | null, priv = false): Anotacao => ({
  id,
  date: date.slice(0, 10),
  em: date.length > 10 ? date : `${date}T12:00:00+00:00`,
  text: id,
  priv,
  vinculo,
});

describe("iniciais e profissão", () => {
  it("usa o primeiro e o último nome", () => {
    expect(iniciais("João da Silva")).toBe("JS");
    expect(iniciais("  ana ")).toBe("A");
    expect(iniciais(null)).toBe("");
  });
  it("diz a profissão pelo conselho, sem inventar quando não sabe", () => {
    expect([profissao("CRP"), profissao("CRM"), profissao(null)]).toEqual(["Psicólogo(a)", "Médico(a)", ""]);
  });
});

describe("separarAnotacoes", () => {
  const ids = (l: Anotacao[]) => l.map((n) => n.id);

  it("separa o privado do compartilhado", () => {
    const r = separarAnotacoes([nota("a", HOJE, "c"), nota("b", HOJE, null, true)], [camila]);
    expect([ids(r.pendentes), ids(r.privadas)]).toEqual([["a"], ["b"]]);
  });

  it("a sessão feita com um profissional não tira os assuntos do outro", () => {
    const r = separarAnotacoes([nota("para camila", "2026-12-06", "c"), nota("para rafael", "2026-12-06", "r")], [camila, rafael]);
    expect(ids(r.pendentes)).toEqual(["para rafael"]);
    expect(ids(r.anteriores)).toEqual(["para camila"]);
  });

  it("no dia da sessão, vale a hora: o anotado depois dela é para a próxima", () => {
    const r = separarAnotacoes([nota("antes", "2026-12-07T14:00:00.5+00:00", "c"), nota("depois", "2026-12-07T21:30:00+00:00", "c")], [camila]);
    expect([ids(r.anteriores), ids(r.pendentes)]).toEqual([["antes"], ["depois"]]);
  });

  it("assunto de um vínculo encerrado fica entre os anteriores", () => {
    expect(ids(separarAnotacoes([nota("a", HOJE, "x")], [camila, antigo]).anteriores)).toEqual(["a"]);
  });

  it("assunto sem destinatário espera a pessoa escolher, mesmo depois de uma sessão", () => {
    const r = separarAnotacoes([nota("a", "2026-12-06", null)], [camila]);
    expect([ids(r.semDestino), ids(r.pendentes), ids(r.anteriores)]).toEqual([["a"], [], []]);
  });

  it("sem profissional, o assunto também não vai para ninguém", () => {
    expect(ids(separarAnotacoes([nota("a", "2026-01-01", null)], []).semDestino)).toEqual(["a"]);
  });
});

describe("proximaSessao", () => {
  it("é a mais próxima entre todos os profissionais", () => {
    expect(proximaSessao([rafael, camila], HOJE)?.profissional).toBe("Dra. Camila");
  });
  it("no mesmo dia, vale o horário", () => {
    expect(proximaSessao([camila, { ...rafael, data: "2026-12-14" }], HOJE)?.profissional).toBe("Dr. Rafael");
  });
  it("ignora data que já passou e vínculo encerrado", () => {
    expect(proximaSessao([{ ...camila, data: "2026-12-11" }, { ...antigo, data: "2026-12-13" }], HOJE)).toBe(null);
  });
});

describe("juntarNomes", () => {
  it("escreve um, dois ou mais nomes", () => {
    expect([juntarNomes(["A"]), juntarNomes(["A", "B"]), juntarNomes(["A", "B", "C"])]).toEqual(["A", "A e B", "A, B e C"]);
  });
});
