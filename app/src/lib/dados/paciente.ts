import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hojeNoFuso, somar, DIAS_PARA_TRAS, type DataISO } from "@/lib/datas";
import type { Anotacao, VinculoDoPaciente } from "@/lib/assuntos";
import { oQueVe } from "@/lib/permissoes";
import { exigir } from "./exigir";
import { paraSerie, ultimaFeita, vigente } from "@/lib/agenda";
import { textoDoAviso, type Aviso } from "@/lib/avisos";

// Tudo o que o app do paciente mostra, lido com a sessão dele (RLS).

export type Pergunta = {
  id: string;
  key: string;
  tipo: "hours" | "scale3" | "scale5" | "yes_no" | "medication";
  label: string;
  short: string | null;
  lo: string | null;
  hi: string | null;
  anchors: string[] | null;
};

export type DiaRegistrado = { v: Record<string, number>; frase: string; em: DataISO };

export type DadosPaciente = {
  // Id da própria pessoa: separa os rascunhos guardados no aparelho.
  dono: string;
  nome: string | null;
  // Primeiro acesso: ainda não viu as boas-vindas.
  novo: boolean;
  hoje: DataISO;
  hora: number;
  fuso: string;
  // Ativos e encerrados, do mais antigo para o mais novo.
  vinculos: VinculoDoPaciente[];
  nucleo: Record<"sono" | "acordou" | "humor" | "energia" | "ansiedade" | "remedio", Pergunta>;
  // Perguntas extras de cada profissional ativo que pediu alguma.
  extras: { vinculo: string; profissional: string; perguntas: Pergunta[] }[];
  registros: Record<DataISO, DiaRegistrado>;
  notas: Anotacao[];
  // Mensagens recebidas e ainda não lidas, em todas as conversas.
  naoLidas: number;
  // O que o profissional mudou na agenda e a pessoa ainda não disse que viu.
  avisos: Aviso[];
};

export const SELECT_PERGUNTA =
  "id, key, kind, is_core, sort_order, archived_at, owner_id, scale_versions!variable_definitions_current_version_fk(label, short_label, low_label, high_label, anchors)";

export type LinhaPergunta = {
  id: string;
  key: string;
  kind: Pergunta["tipo"];
  is_core: boolean;
  sort_order: number;
  archived_at: string | null;
  owner_id: string | null;
  scale_versions: { label: string; short_label: string | null; low_label: string | null; high_label: string | null; anchors: string[] | null } | null;
};

export const paraPergunta = (v: LinhaPergunta): Pergunta => ({
  id: v.id,
  key: v.key,
  tipo: v.kind,
  label: v.scale_versions?.label ?? v.key,
  short: v.scale_versions?.short_label ?? null,
  lo: v.scale_versions?.low_label ?? null,
  hi: v.scale_versions?.high_label ?? null,
  anchors: v.scale_versions?.anchors ?? null,
});

export async function carregarPaciente(): Promise<DadosPaciente> {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) redirect("/entrar");

  const perfil = exigir(await supabase.from("profiles").select("display_name, timezone, onboarded_at").eq("id", uid).single());
  const timezone = perfil.timezone ?? "America/Sao_Paulo";
  const agora = new Date();
  const hoje = hojeNoFuso(timezone, agora);
  const hora = Number(new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }).format(agora));
  const inicio = somar(-DIAS_PARA_TRAS, hoje);

  const [r1, r2, r3, r4, r5, r6, { data: novas }, { data: mudancas }] = await Promise.all([
    supabase
      .from("care_links")
      .select("id, status, next_session_on, next_session_time, session_every_days, regular_session_on, regular_session_time, next_is_extra, planned_sessions(on_date, at_time, is_series, regular_on, regular_time), sessions(held_on, outcome, closed_at), link_questions(variable_definition_id, disabled_at), share_grants(category, revoked_at)")
      .eq("patient_id", uid)
      .order("created_at"),
    supabase.from("variable_definitions").select(SELECT_PERGUNTA).order("sort_order"),
    supabase
      .from("daily_records")
      .select("record_date, created_at, metric_entries(variable_definition_id, value_numeric)")
      .eq("user_id", uid)
      .gte("record_date", inicio),
    supabase.from("notes").select("record_date, body").eq("user_id", uid).eq("kind", "day").gte("record_date", inicio),
    supabase
      .from("notes")
      .select("id, record_date, body, kind, created_at, care_link_id")
      .eq("user_id", uid)
      .in("kind", ["session", "private"])
      .order("record_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.rpc("my_care_links"),
    supabase.rpc("my_unread_messages"),
    supabase.from("notices").select("id, kind, care_link_id, data").eq("user_id", uid).is("read_at", null).order("created_at"),
  ]);

  // As não lidas (novas) e os avisos (mudancas) são secundários: sem eles, a tela abre do mesmo jeito.
  const links = exigir(r1);
  const perguntas = exigir(r2);
  const dias = exigir(r3);
  const frases = exigir(r4);
  const notas = exigir(r5);
  const meus = exigir(r6);
  const nomes = new Map(meus.map((l) => [l.id, l.professional_name]));
  const conselhos = new Map(meus.map((l) => [l.id, l.council]));

  const linhas = perguntas as unknown as LinhaPergunta[];
  const nucleo = Object.fromEntries(
    linhas.filter((v) => v.is_core).map((v) => [v.key, paraPergunta(v)]),
  ) as DadosPaciente["nucleo"];
  const vinculos: VinculoDoPaciente[] = links.map((l) => {
    const proxima = vigente(paraSerie(l), hoje);
    return {
      id: l.id,
      profissional: nomes.get(l.id) ?? "Seu profissional",
      ativo: l.status === "active",
      conselho: conselhos.get(l.id) ?? null,
      data: proxima?.data ?? null,
      hora: proxima?.hora ?? "",
      fechada: ultimaFeita(l.sessions)?.closed_at ?? null,
      ve: oQueVe(l.share_grants),
    };
  });
  // Extras: as que cada profissional marcou para esta pessoa e que não foram removidas da lista dele.
  const extras = vinculos.flatMap((v, i) => {
    const ligadas = new Set(links[i].link_questions.filter((q) => !q.disabled_at).map((q) => q.variable_definition_id));
    const perguntas = linhas.filter((p) => !p.is_core && !p.archived_at && ligadas.has(p.id)).map(paraPergunta);
    // Sem os registros, a resposta não chegaria a quem perguntou.
    return v.ativo && v.ve.registros && perguntas.length ? [{ vinculo: v.id, profissional: v.profissional, perguntas }] : [];
  });

  const emLocal = (ts: string) => hojeNoFuso(timezone, new Date(ts));
  const registros: Record<DataISO, DiaRegistrado> = {};
  for (const d of dias) {
    registros[d.record_date] = {
      v: Object.fromEntries(d.metric_entries.map((m) => [m.variable_definition_id, m.value_numeric])),
      frase: "",
      em: emLocal(d.created_at),
    };
  }
  for (const f of frases) {
    registros[f.record_date] ??= { v: {}, frase: "", em: f.record_date };
    registros[f.record_date].frase = f.body;
  }

  const avisos = (mudancas ?? []).flatMap((m) => {
    const texto = textoDoAviso(m, nomes.get(m.care_link_id) ?? "Seu profissional", hoje);
    return texto ? [{ id: m.id, texto }] : [];
  });

  return {
    dono: uid,
    nome: perfil.display_name,
    novo: !perfil.onboarded_at,
    hoje,
    hora,
    fuso: timezone,
    vinculos,
    nucleo,
    extras,
    registros,
    notas: notas.map((n) => ({ id: n.id, date: n.record_date, em: n.created_at, text: n.body, priv: n.kind === "private", vinculo: n.care_link_id })),
    naoLidas: (novas ?? []).reduce((t, c) => t + c.unread, 0),
    avisos,
  };
}
