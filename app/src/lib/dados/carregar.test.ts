import { describe, expect, it, vi } from "vitest";
import { bancoDeTeste, falhar } from "./banco-de-teste";

// Falha de leitura nunca pode aparecer como "nada por aqui": a tela tem de dizer que não carregou.

let banco: ReturnType<typeof bancoDeTeste>;
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => banco.cliente }));
vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("next/navigation", () => ({
  // Só relança os sinais do próprio Next; os erros deste teste não são.
  unstable_rethrow: () => {},
  redirect: (para: string) => {
    throw new Error(`foi para ${para}`);
  },
  notFound: () => {
    throw new Error("não encontrado");
  },
}));

const { carregarPaciente } = await import("./paciente");
const { carregarLembrete } = await import("./lembrete");
const { carregarAgendaPaciente } = await import("./agenda");
const { carregarVinculos } = await import("./privacidade");
const { carregarBiblioteca, carregarConvites, carregarEncerrados, carregarFicha, contexto, registrarLeitura } = await import("./profissional");
const { carregarListaDePacientes } = await import("./pacientes");
const { usuarioAtual } = await import("@/lib/auth/usuario");

const LINK = "e0000000-0000-0000-0000-00000000000e";
const vinculo = {
  id: LINK, patient_id: "p", patient_name: "Ana", status: "active", consented_at: "2026-12-01T12:00:00Z",
  next_session_on: null, next_session_time: "15:00:00", session_every_days: 7,
  regular_session_on: null, regular_session_time: null, sessions: [], session_requests: [], link_questions: [], share_grants: [],
};

const com = (papel: "patient" | "professional", quebra: (caminho: string, url: URL) => boolean) =>
  bancoDeTeste(({ caminho, url }) => {
    if (quebra(caminho, url)) return falhar;
    if (caminho === "profiles") {
      const p = { display_name: "Ana", timezone: "America/Sao_Paulo", onboarded_at: "2026-12-01", role: papel, reminder_time: null };
      return { corpo: p };
    }
    if (caminho === "care_links" && papel === "professional" && url.searchParams.get("id")) return { corpo: [vinculo] };
  });

const NAO_CARREGOU = /não carreg|falhou/;

describe("telas do paciente", () => {
  it("abrem normalmente para quem ainda não tem nada", async () => {
    banco = com("patient", () => false);
    expect(await carregarPaciente()).toMatchObject({ nome: "Ana", vinculos: [], extras: [], notas: [], registros: {}, naoLidas: 0, avisos: [] });
  });

  it("trazem os avisos por escrito e abrem mesmo quando eles não carregam", async () => {
    const aviso = { id: "a1", kind: "sharing_ended", care_link_id: "c", data: {} };
    banco = bancoDeTeste(({ caminho }) => {
      if (caminho === "profiles") return { corpo: { display_name: "Ana", timezone: "America/Sao_Paulo", onboarded_at: "2026-12-01" } };
      if (caminho === "rpc/my_care_links") return { corpo: [{ id: "c", professional_name: "Dra. Camila" }] };
      if (caminho === "notices") return { corpo: [aviso] };
    });
    expect((await carregarPaciente()).avisos).toEqual([{ id: "a1", texto: expect.stringContaining("Dra. Camila encerrou") }]);
    banco = com("patient", (c) => c === "notices");
    expect(await carregarPaciente()).toMatchObject({ nome: "Ana", avisos: [] });
  });

  it.each(["profiles", "care_links", "variable_definitions", "daily_records", "notes"])("avisam quando %s não carrega", async (tabela) => {
    banco = com("patient", (c) => c === tabela);
    await expect(carregarPaciente()).rejects.toThrow(NAO_CARREGOU);
  });

  it("trazem as perguntas e a sessão de todos os profissionais, com o nome de cada um", async () => {
    const extra = (id: string, owner: string) => ({
      id, key: id, kind: "yes_no", is_core: false, sort_order: 1, archived_at: null, owner_id: owner,
      scale_versions: { label: id, short_label: null, low_label: null, high_label: null, anchors: null },
    });
    const link = (id: string, data: string, pergunta: string) => ({
      ...vinculo, id, next_session_on: data, share_grants: [{ category: "daily_records", revoked_at: null }], link_questions: [{ variable_definition_id: pergunta, disabled_at: null }],
    });
    banco = bancoDeTeste(({ caminho }) => {
      if (caminho === "profiles") return { corpo: { display_name: "Ana", timezone: "America/Sao_Paulo", onboarded_at: "2026-12-01" } };
      if (caminho === "care_links") return { corpo: [link("c", "2026-12-14", "q1"), link("r", "2026-12-20", "q2")] };
      if (caminho === "rpc/my_care_links") return { corpo: [{ id: "c", professional_name: "Dra. Camila" }, { id: "r", professional_name: "Dr. Rafael" }] };
      if (caminho === "variable_definitions") return { corpo: [extra("q1", "pc"), extra("q2", "pr")] };
    });
    const d = await carregarPaciente();
    expect(d.vinculos.map((v) => [v.profissional, v.data])).toEqual([["Dra. Camila", "2026-12-14"], ["Dr. Rafael", "2026-12-20"]]);
    expect(d.extras.map((e) => [e.profissional, e.perguntas.map((p) => p.id)])).toEqual([["Dra. Camila", ["q1"]], ["Dr. Rafael", ["q2"]]]);
  });

  it("dizem o que cada profissional vê e escondem as perguntas de quem não vê os registros", async () => {
    const liga = (category: string, revoked_at: string | null = null) => ({ category, revoked_at });
    const tudo = [liga("daily_records"), liga("day_phrase"), liga("session_notes")];
    banco = bancoDeTeste(({ caminho }) => {
      if (caminho === "profiles") return { corpo: { display_name: "Ana", timezone: "America/Sao_Paulo", onboarded_at: "2026-12-01" } };
      if (caminho === "care_links")
        return {
          corpo: [
            {
              ...vinculo,
              share_grants: [liga("daily_records", "2026-12-12"), liga("day_phrase"), liga("session_notes")],
              link_questions: [{ variable_definition_id: "q1", disabled_at: null }],
            },
            { ...vinculo, id: "r", share_grants: tudo },
          ],
        };
      if (caminho === "variable_definitions")
        return { corpo: [{ id: "q1", key: "q1", kind: "yes_no", is_core: false, sort_order: 1, archived_at: null, owner_id: "pc", scale_versions: null }] };
    });
    const d = await carregarPaciente();
    expect(d.vinculos.map((v) => v.ve)).toEqual([
      { registros: false, frase: true, assuntos: true },
      { registros: true, frase: true, assuntos: true },
    ]);
    expect(d.extras).toEqual([]);
  });

  it("continuam abrindo quando só o número de não lidas falha", async () => {
    banco = com("patient", (c) => c === "rpc/my_unread_messages");
    expect((await carregarPaciente()).nome).toBe("Ana");
  });

  it.each([
    ["lembrete", carregarLembrete],
    ["agenda", carregarAgendaPaciente],
    ["privacidade", carregarVinculos],
    ["perfil", usuarioAtual],
  ])("%s avisa quando o perfil não carrega", async (_, carregar) => {
    banco = com("patient", (c) => c === "profiles");
    await expect(carregar()).rejects.toThrow(NAO_CARREGOU);
  });
});

describe("telas do profissional", () => {
  it("não mandam o profissional para o app do paciente quando o perfil não carrega", async () => {
    banco = com("professional", (c) => c === "profiles");
    await expect(contexto()).rejects.toThrow(NAO_CARREGOU);
  });

  it.each([
    ["convites", "invites", carregarConvites],
    ["encerrados", "care_links", carregarEncerrados],
    ["perguntas", "variable_definitions", carregarBiblioteca],
  ])("%s: avisa quando não carrega", async (_, tabela, carregar) => {
    banco = com("professional", (c) => c === tabela);
    await expect(carregar()).rejects.toThrow(NAO_CARREGOU);
  });

  it("a ficha abre para um paciente sem registros", async () => {
    banco = com("professional", () => false);
    expect(await carregarFicha(LINK)).toMatchObject({ nome: "Ana", registros: [], assuntos: [] });
  });

  it("a ficha diz o que o paciente deixou de compartilhar", async () => {
    banco = com("professional", () => false);
    expect((await carregarFicha(LINK)).ve).toEqual({ registros: false, frase: false, assuntos: false });
  });

  it("a ficha abre sem as anotações e diz que não carregaram, em vez de dizer que não há", async () => {
    banco = com("professional", (c) => c === "notes");
    expect(await carregarFicha(LINK)).toMatchObject({ nome: "Ana", semNotas: true, assuntos: [] });
  });

  it.each(["care_links", "daily_records", "variable_definitions"])("a ficha avisa quando %s não carrega", async (tabela) => {
    banco = com("professional", (c) => c === tabela);
    await expect(carregarFicha(LINK)).rejects.toThrow(NAO_CARREGOU);
  });
});

describe("lista de pacientes", () => {
  const liga = [{ category: "daily_records", revoked_at: null }];
  const banco2 = (quebra = "") =>
    bancoDeTeste(({ caminho, url }) => {
      if (caminho === quebra) return falhar;
      if (caminho === "profiles") return { corpo: { display_name: "Camila", timezone: "America/Sao_Paulo", role: "professional" } };
      if (caminho === "rpc/my_unread_messages") return { corpo: [{ care_link_id: LINK, unread: 2 }] };
      if (caminho === "messages") return { corpo: [{ created_at: "2026-12-10T10:00:00Z" }] };
      if (caminho !== "care_links") return;
      if (url.searchParams.get("status") === "eq.ended")
        return { corpo: [{ id: "x", patient_name: "Duda", ended_at: "2026-12-01T12:00:00Z" }] };
      return { corpo: [{ ...vinculo, share_grants: liga }] };
    });

  it("junta vínculos ativos e encerrados, com não lidas e a pendência mais recente", async () => {
    banco = banco2();
    const r = await carregarListaDePacientes();
    expect(r.pacientes).toMatchObject([
      { nome: "Ana", encerradoEm: null, naoLidas: 2, pendencia: "2026-12-10T10:00:00Z", registros: true },
      { nome: "Duda", encerradoEm: "2026-12-01", naoLidas: 0, pendencia: null },
    ]);
  });

  it("abre sem a contagem de não lidas e diz o que faltou", async () => {
    banco = banco2("rpc/my_unread_messages");
    const r = await carregarListaDePacientes();
    expect(r.pacientes.map((p) => p.nome)).toEqual(["Ana", "Duda"]);
    expect(r.faltou).toEqual(["as mensagens não lidas"]);
  });

  it.each(["care_links", "messages"])("avisa quando %s não carrega", async (tabela) => {
    banco = banco2(tabela);
    await expect(carregarListaDePacientes()).rejects.toThrow(NAO_CARREGOU);
  });
});

describe("ficha", () => {
  it("guarda o texto da pergunta que valia quando a resposta foi dada", async () => {
    banco = bancoDeTeste(({ caminho }) => {
      if (caminho === "profiles") return { corpo: { display_name: "Camila", timezone: "America/Sao_Paulo", role: "professional" } };
      if (caminho === "care_links") return { corpo: [vinculo] };
      if (caminho === "variable_definitions") return { corpo: [] };
      if (caminho === "daily_records")
        return {
          corpo: [
            {
              record_date: "2026-12-10",
              created_at: "2026-12-10T20:00:00Z",
              metric_entries: [{ variable_definition_id: "q1", value_numeric: 3, scale_versions: { label: "Irritação" } }],
            },
          ],
        };
    });
    expect((await carregarFicha(LINK)).registros[0].textos).toEqual({ q1: "Irritação" });
  });

  it("abre o resumo quando o acesso é registrado (a função do banco não devolve nada)", async () => {
    banco = bancoDeTeste(({ caminho }) => {
      if (caminho === "profiles") return { corpo: { display_name: "Camila", timezone: "America/Sao_Paulo", role: "professional" } };
      if (caminho === "rpc/log_summary_read") return { corpo: null };
    });
    await expect(registrarLeitura(LINK)).resolves.toBeUndefined();
  });

  it("não mostra o resumo sem registrar que ele foi aberto", async () => {
    banco = com("professional", (c) => c === "rpc/log_summary_read");
    await expect(registrarLeitura(LINK)).rejects.toThrow(NAO_CARREGOU);
  });
});
