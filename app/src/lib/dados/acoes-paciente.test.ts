import { beforeEach, describe, expect, it, vi } from "vitest";
import { hojeNoFuso } from "@/lib/datas";
import { bancoDeTeste, falhar } from "./banco-de-teste";

let banco: ReturnType<typeof bancoDeTeste>;
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => banco.cliente }));

const { salvarFrase, salvarValor, guardarAnotacao, compartilharAnotacao, editarAnotacao } = await import("./acoes-paciente");

const hoje = hojeNoFuso("America/Sao_Paulo");
const perfil = { corpo: { timezone: "America/Sao_Paulo" } };

// Responde como o banco responderia, com falha só no que o teste escolher.
const com = (quebra: (metodo: string, caminho: string) => boolean, frase: string | null = "Voltei a correr") =>
  bancoDeTeste(({ metodo, caminho }) => {
    if (quebra(metodo, caminho)) return falhar;
    if (caminho === "profiles") return perfil;
    if (caminho === "daily_records" && metodo === "GET") return { corpo: { id: "dia-1" } };
    if (caminho === "notes" && metodo === "GET") return { corpo: frase === null ? [] : [{ id: "nota-1" }] };
  });

describe("salvarFrase", () => {
  beforeEach(() => {
    banco = com(() => false);
  });

  it("apaga a frase quando o campo fica vazio", async () => {
    expect(await salvarFrase(hoje, "")).toEqual({ ok: true });
    expect(banco.pedidos.some((p) => p.metodo === "DELETE" && p.caminho === "notes")).toBe(true);
  });

  it("não diz que salvou quando apagar a frase falha", async () => {
    banco = com((m, c) => m === "DELETE" && c === "notes");
    expect((await salvarFrase(hoje, "")).ok).toBe(false);
  });

  it("não diz que apagou quando não conseguiu nem procurar a frase", async () => {
    banco = com((m, c) => m === "GET" && c === "notes");
    expect((await salvarFrase(hoje, "")).ok).toBe(false);
  });

  it("não diz que salvou quando o dia da frase não foi criado", async () => {
    banco = com((_, c) => c === "daily_records", null);
    expect((await salvarFrase(hoje, "Voltei a correr")).ok).toBe(false);
  });

  it("não salva em um dia calculado sem saber o fuso da pessoa", async () => {
    banco = com((_, c) => c === "profiles");
    expect((await salvarFrase(hoje, "Voltei a correr")).ok).toBe(false);
  });
});

describe("anotações", () => {
  const CAMILA = "e0000000-0000-0000-0000-00000000000e";
  const NOTA = "f0000000-0000-0000-0000-00000000000f";
  const comVinculos = (vinculos: string[], quebra = "", assuntos = true) =>
    bancoDeTeste(({ metodo, caminho }) => {
      if (caminho === quebra) return falhar;
      if (caminho === "profiles") return perfil;
      if (caminho === "care_links") return { corpo: vinculos.map((id) => ({ id, share_grants: [{ category: "session_notes", revoked_at: assuntos ? null : "2026-12-12" }] })) };
      if (caminho === "notes" && metodo === "PATCH") return { corpo: [{ id: NOTA }] };
    });
  const gravado = () => banco.pedidos.find((p) => p.caminho === "notes")?.corpo;

  it("não guarda com a data errada quando o fuso não carrega", async () => {
    banco = comVinculos([CAMILA], "profiles");
    expect((await guardarAnotacao("Trabalho", { privada: false, vinculo: CAMILA })).ok).toBe(false);
  });

  it("guarda o assunto para a sessão do profissional escolhido", async () => {
    banco = comVinculos([CAMILA]);
    expect(await guardarAnotacao(" Trabalho ", { privada: false, vinculo: CAMILA })).toEqual({ ok: true });
    expect(gravado()).toMatchObject({ kind: "session", care_link_id: CAMILA, body: "Trabalho" });
  });

  it("não compartilha sem destinatário quando há profissional", async () => {
    banco = comVinculos([CAMILA]);
    expect((await guardarAnotacao("Trabalho", { privada: false, vinculo: null })).ok).toBe(false);
    expect(gravado()).toBe(undefined);
  });

  it("não compartilha com um vínculo que não está ativo", async () => {
    banco = comVinculos([]);
    expect((await guardarAnotacao("Trabalho", { privada: false, vinculo: CAMILA })).ok).toBe(false);
  });

  it("sem profissional, guarda o assunto sem destinatário", async () => {
    banco = comVinculos([]);
    expect(await guardarAnotacao("Trabalho", { privada: false, vinculo: null })).toEqual({ ok: true });
    expect(gravado()).toMatchObject({ kind: "session", care_link_id: null });
  });

  it("não manda assunto para quem a pessoa deixou de compartilhar os assuntos", async () => {
    banco = comVinculos([CAMILA], "", false);
    expect((await guardarAnotacao("Trabalho", { privada: false, vinculo: CAMILA })).ok).toBe(false);
    expect((await compartilharAnotacao(NOTA, CAMILA)).ok).toBe(false);
    expect(gravado()).toBe(undefined);
  });

  it("com os assuntos desligados para todos, guarda sem destinatário", async () => {
    banco = comVinculos([CAMILA], "", false);
    expect(await guardarAnotacao("Trabalho", { privada: false, vinculo: null })).toEqual({ ok: true });
    expect(gravado()).toMatchObject({ care_link_id: null });
  });

  it("a nota pessoal nunca leva destinatário", async () => {
    banco = comVinculos([CAMILA]);
    expect(await guardarAnotacao("Só meu", { privada: true })).toEqual({ ok: true });
    expect(gravado()).toMatchObject({ kind: "private", care_link_id: null });
  });

  it("compartilha um assunto guardado com o profissional escolhido, com a data de hoje", async () => {
    banco = comVinculos([CAMILA]);
    expect(await compartilharAnotacao(NOTA, CAMILA)).toEqual({ ok: true });
    expect(gravado()).toEqual({ care_link_id: CAMILA, record_date: hoje });
  });

  it("não compartilha um assunto guardado com vínculo que não está ativo", async () => {
    banco = comVinculos([]);
    expect((await compartilharAnotacao(NOTA, CAMILA)).ok).toBe(false);
    expect(gravado()).toBe(undefined);
  });

  it("editar muda o texto sem mudar quem vê", async () => {
    banco = comVinculos([CAMILA]);
    expect(await editarAnotacao(NOTA, "Outro texto")).toEqual({ ok: true });
    expect(gravado()).toEqual({ body: "Outro texto" });
  });

  it("editar uma anotação que não existe mais avisa", async () => {
    banco = bancoDeTeste(() => ({ corpo: [] }));
    expect((await editarAnotacao(NOTA, "Outro texto")).ok).toBe(false);
  });
});

describe("salvarValor", () => {
  const A = "a1000000-0000-0000-0000-000000000001";
  const B = "b1000000-0000-0000-0000-000000000002";
  const comPerguntas = (achadas: string[]) =>
    bancoDeTeste(({ metodo, caminho }) => {
      if (caminho === "profiles") return perfil;
      if (caminho === "variable_definitions") return { corpo: achadas.map((id) => ({ id, current_version_id: `v-${id}` })) };
      if (caminho === "daily_records" && metodo === "GET") return { corpo: { id: "dia-1" } };
    });
  const gravado = () => banco.pedidos.filter((p) => p.caminho === "metric_entries");

  it("grava uma resposta em todas as perguntas iguais, num pedido só", async () => {
    banco = comPerguntas([A, B]);
    expect(await salvarValor(hoje, [A, B], 4)).toEqual({ ok: true });
    expect(gravado()).toHaveLength(1);
    expect(gravado()[0].corpo).toMatchObject([
      { variable_definition_id: A, scale_version_id: `v-${A}`, value_numeric: 4 },
      { variable_definition_id: B, scale_version_id: `v-${B}`, value_numeric: 4 },
    ]);
  });

  it("não grava pela metade quando uma das perguntas não é encontrada", async () => {
    banco = comPerguntas([A]);
    expect((await salvarValor(hoje, [A, B], 4)).ok).toBe(false);
    expect(gravado()).toHaveLength(0);
  });
});
