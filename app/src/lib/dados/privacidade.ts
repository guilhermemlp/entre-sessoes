import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hojeNoFuso, type DataISO } from "@/lib/datas";
import { planilha } from "@/lib/exportar";
import { semErro } from "./exigir";
import { SELECT_PERGUNTA, paraPergunta, type LinhaPergunta } from "./paciente";

// Perfil e privacidade do paciente, lidos com a sessão dele (RLS).

export type Vinculo = {
  id: string;
  profissional: string;
  conselho: string | null;
  ativo: boolean;
  desde: DataISO;
  ate: DataISO | null;
  leituras: number;
  ultimaLeitura: DataISO | null;
  encerradoPor: string | null;
  // O profissional excluiu a própria conta.
  saiu: boolean;
};

export async function carregarVinculos(): Promise<Vinculo[]> {
  await io();
  const supabase = await createClient();
  const [{ data, error }, r2] = await Promise.all([
    supabase.rpc("my_care_links"),
    supabase.from("profiles").select("timezone").maybeSingle(),
  ]);
  // Sem esta lista a tela diria "ninguém vê seus registros" sem saber se é verdade.
  if (error) throw new Error("my_care_links falhou", { cause: error.code });
  const perfil = semErro(r2);
  const dia = (ts: string) => hojeNoFuso(perfil?.timezone ?? "America/Sao_Paulo", new Date(ts));
  return data.map((v) => ({
    id: v.id,
    profissional: v.professional_name ?? "Seu profissional",
    conselho: v.council,
    ativo: v.status === "active",
    desde: dia(v.consented_at),
    ate: v.ended_at ? dia(v.ended_at) : null,
    leituras: v.reads,
    ultimaLeitura: v.last_read_at ? dia(v.last_read_at) : null,
    encerradoPor: v.ended_by,
    saiu: v.professional_left,
  }));
}

// A API devolve no máximo 1000 linhas por vez. Qualquer erro interrompe: nunca um arquivo pela metade.
const PAGINA = 1000;
async function todas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { code: string } | null }>) {
  const tudo: T[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await pagina(de, de + PAGINA - 1);
    if (error || !data) throw new Error("exportação falhou", { cause: error?.code });
    tudo.push(...data);
    if (data.length < PAGINA) return tudo;
  }
}

export async function exportarDados(uid: string, formato: "json" | "csv"): Promise<string> {
  const supabase = await createClient();
  const [dias, notas, perguntas] = await Promise.all([
    todas((a, b) =>
      supabase
        .from("daily_records")
        .select("record_date, created_at, updated_at, metric_entries(variable_definition_id, value_numeric, scale_versions(version, label, low_label, high_label))")
        .eq("user_id", uid)
        .order("record_date")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase.from("notes").select("id, kind, record_date, body, created_at, care_link_id").eq("user_id", uid).order("created_at").order("id").range(a, b),
    ),
    todas((a, b) => supabase.from("variable_definitions").select(SELECT_PERGUNTA).order("is_core", { ascending: false }).order("sort_order").order("id").range(a, b)),
  ]);

  const frase = new Map(notas.filter((n) => n.kind === "day").map((n) => [n.record_date, n.body]));
  const lista = (perguntas as unknown as LinhaPergunta[]).map(paraPergunta);

  if (formato === "csv") {
    const porDia = new Map(
      dias.map((d) => [d.record_date, Object.fromEntries(d.metric_entries.map((m) => [m.variable_definition_id, m.value_numeric]))]),
    );
    const datas = [...new Set([...porDia.keys(), ...frase.keys()])].sort();
    return planilha(lista, datas.map((data) => ({ data, valores: porDia.get(data) ?? {}, frase: frase.get(data) ?? "" })));
  }

  const [{ data: perfil, error: e1 }, { data: vinculos, error: e2 }, correcoes, acessos, sessoes, pedidos, mensagens] = await Promise.all([
    supabase.from("profiles").select("display_name, timezone, reminder_time, created_at").eq("id", uid).single(),
    supabase.rpc("my_care_links"),
    todas((a, b) => supabase.from("record_revisions").select("previous_value, changed_at").eq("user_id", uid).order("id").range(a, b)),
    todas((a, b) => supabase.from("audit_logs").select("action, care_link_id, created_at").eq("patient_id", uid).order("id").range(a, b)),
    // A RLS mostra só as sessões e os pedidos dos vínculos da própria pessoa.
    todas((a, b) => supabase.from("sessions").select("care_link_id, held_on, held_time, outcome").order("held_on").order("id").range(a, b)),
    todas((a, b) =>
      supabase
        .from("session_requests")
        .select("care_link_id, kind, status, session_on, session_time, proposed_on, proposed_time, created_at, resolved_at")
        .order("created_at")
        .order("id")
        .range(a, b),
    ),
    // Só as conversas em que a pessoa é o paciente, ativas e encerradas.
    todas((a, b) =>
      supabase
        .from("messages")
        .select("care_link_id, from_patient, body, created_at, care_links!inner(patient_id)")
        .eq("care_links.patient_id", uid)
        .order("id")
        .range(a, b),
    ),
  ]);
  if (e1 || e2) throw new Error("exportação falhou", { cause: (e1 ?? e2)?.code });

  return JSON.stringify(
    {
      // Identifica o desenho do arquivo para quem for importar em outro programa.
      formato: "entre-sessoes/2",
      exportado_em: new Date().toISOString(),
      perfil,
      compartilhamentos: vinculos,
      perguntas: lista,
      registros: dias,
      anotacoes: notas,
      correcoes,
      acessos,
      sessoes_registradas: sessoes,
      pedidos_de_mudanca: pedidos,
      mensagens: mensagens.map((m) => ({
        care_link_id: m.care_link_id,
        enviada_por: m.from_patient ? "voce" : "profissional",
        texto: m.body,
        created_at: m.created_at,
      })),
    },
    null,
    2,
  );
}
