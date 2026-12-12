import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { hojeNoFuso, somar, type DataISO } from "@/lib/datas";
import { confirmada, paraPassada, paraSerie, ultimaFeita, vigente, type SessaoPassada, type Serie } from "@/lib/agenda";
import { SEM_SESSAO } from "@/lib/inicio";
import type { Anotacao, Dia, Extra, Remedio } from "@/lib/resumo";
import { exigir, semErro } from "./exigir";
import { oQueVe, type Ve } from "@/lib/permissoes";
import { SELECT_PERGUNTA, paraPergunta, type LinhaPergunta, type Pergunta } from "./paciente";

// Dados do painel do profissional, lidos com a sessão dele: a RLS só entrega o que o paciente compartilhou.

export type PacienteNaLista = { id: string; nome: string; proxima: DataISO | null; hora: string; ultimoRegistro: DataISO | null; ve: Ve };

// O banco entrega no máximo 1.000 linhas por vez (supabase/config.jsonc): lê página por página.
const PAGINA = 1000;
async function todas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { code: string } | null }>) {
  const linhas: T[] = [];
  for (;;) {
    const p = exigir(await pagina(linhas.length, linhas.length + PAGINA - 1));
    linhas.push(...p);
    if (p.length < PAGINA) return linhas;
  }
}

export const contexto = cache(async () => {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub;
  if (!uid) redirect("/entrar");
  const perfil = exigir(await supabase.from("profiles").select("display_name, timezone, role").eq("id", uid).single());
  if (perfil.role !== "professional") redirect("/hoje");
  const timezone = perfil.timezone ?? "America/Sao_Paulo";
  return { supabase, uid, nome: perfil.display_name, timezone, hoje: hojeNoFuso(timezone) };
});

// Dias com registro de cada paciente, de `desde` até hoje, em ordem de data.
export async function carregarDiasRegistrados(pacientes: string[], desde: DataISO) {
  const { supabase } = await contexto();
  const porPaciente = new Map<string, DataISO[]>(pacientes.map((id) => [id, []]));
  if (!pacientes.length) return porPaciente;
  const linhas = await todas((de, ate) =>
    supabase
      .from("daily_records")
      .select("user_id, record_date")
      .in("user_id", pacientes)
      .gte("record_date", desde)
      .order("record_date")
      .order("user_id")
      .range(de, ate),
  );
  for (const l of linhas) porPaciente.get(l.user_id)?.push(l.record_date);
  return porPaciente;
}

// Quando cada paciente anotou um assunto para a sessão. Só o instante: o texto fica no resumo, que registra a leitura.
export async function carregarQuandoAnotou(pacientes: string[], desde: string) {
  const { supabase } = await contexto();
  const porPaciente = new Map<string, string[]>(pacientes.map((id) => [id, []]));
  if (!pacientes.length) return porPaciente;
  const linhas = await todas((de, ate) =>
    supabase
      .from("notes")
      .select("user_id, created_at")
      .eq("kind", "session")
      .in("user_id", pacientes)
      .gte("created_at", desde)
      .order("created_at")
      .order("id")
      .range(de, ate),
  );
  for (const l of linhas) porPaciente.get(l.user_id)?.push(l.created_at);
  return porPaciente;
}

// Última sessão feita. Sem nenhuma ainda, o período começa no dia do aceite do convite.
export const ultimaSessao = (feitas: DataISO[], aceite: DataISO) => [...feitas].sort().at(-1) ?? somar(-1, aceite);

// Vínculos ativos, pela próxima sessão, com o último registro dos últimos 28 dias.
export const carregarLista = cache(async () => {
  const { supabase, uid, nome, hoje } = await contexto();
  const desde = somar(-27, hoje);
  const vinculos = exigir(
    await supabase
      .from("care_links")
      .select("id, patient_id, patient_name, next_session_on, next_session_time, session_every_days, regular_session_on, regular_session_time, next_is_extra, planned_sessions(on_date, at_time, is_series, regular_on, regular_time), share_grants(category, revoked_at)")
      .eq("professional_id", uid)
      .eq("status", "active"),
  );
  const registrados = await carregarDiasRegistrados(
    vinculos.map((v) => v.patient_id),
    desde,
  );
  const pacientes: PacienteNaLista[] = vinculos
    .map((v) => ({ v, proxima: vigente(paraSerie(v), hoje) }))
    .map(({ v, proxima }) => ({
      id: v.id,
      nome: v.patient_name,
      proxima: proxima?.data ?? null,
      hora: proxima?.hora ?? "",
      ultimoRegistro: registrados.get(v.patient_id)?.at(-1) ?? null,
      ve: oQueVe(v.share_grants),
    }))
    .sort((a, b) => (a.proxima ?? "9999").localeCompare(b.proxima ?? "9999"));
  return { nome, hoje, pacientes };
});

// Pacientes que encerraram o compartilhamento nos últimos 30 dias: somem da lista, e o painel diz por quê.
export const carregarEncerrados = cache(async () => {
  const { supabase, uid, timezone, hoje } = await contexto();
  const vinculos = exigir(
    await supabase
      .from("care_links")
      .select("id, patient_name, ended_at")
      .eq("professional_id", uid)
      .eq("status", "ended")
      .eq("ended_by", "patient")
      .gte("ended_at", somar(-30, hoje))
      .order("ended_at", { ascending: false }),
  );
  return vinculos.map((v) => ({ id: v.id, nome: v.patient_name, em: hojeNoFuso(timezone, new Date(v.ended_at!)) }));
});

export const carregarBiblioteca = cache(async () => {
  const { supabase, uid } = await contexto();
  const perguntas = exigir(await supabase.from("variable_definitions").select(SELECT_PERGUNTA).eq("owner_id", uid).order("sort_order"));
  return (perguntas as unknown as LinhaPergunta[]).map((v) => ({ ...paraPergunta(v), arquivada: !!v.archived_at }));
});

export const carregarConvites = cache(async () => {
  const { supabase, uid } = await contexto();
  return exigir(
    await supabase
      .from("invites")
      .select("id, token, patient_name, created_at, expires_at")
      .eq("professional_id", uid)
      .is("used_at", null)
      .is("canceled_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  );
});

export type Ficha = {
  linkId: string;
  nome: string;
  ve: Ve;
  // Frases de dias sem registro visível: aparecem quando o paciente compartilha a frase e não os registros.
  frasesSoltas: { date: DataISO; text: string }[];
  hoje: DataISO;
  proxima: DataISO | null;
  confirmada: boolean;
  // As anotações (assuntos e frases) não carregaram: não é o mesmo que não haver nenhuma.
  semNotas: boolean;
  hora: string;
  freq: 0 | 7 | 14;
  habitual: Serie["habitual"];
  minutos: number;
  avulsa: boolean;
  // Outras sessões já marcadas, depois da próxima.
  agendadas: NonNullable<Serie["marcadas"]>;
  // Só as que aconteceram, em ordem.
  feitas: DataISO[];
  // Todas as registradas, da mais nova para a mais antiga.
  passadas: SessaoPassada[];
  ultima: DataISO;
  // Quando a última feita terminou: os assuntos anotados depois são para a próxima.
  fechada: string | null;
  registros: Dia[];
  assuntos: Anotacao[];
  biblioteca: (Pergunta & { arquivada: boolean })[];
  marcadas: string[];
  extrasMostradas: Extra[];
};

const REMEDIO: Record<number, Remedio> = { 1: "tomei", 2: "esqueci", 3: "nao" };

// R4–R7: tudo de um paciente. Lê só o que o consentimento permite (RLS).
export const carregarFicha = cache(async (linkId: string): Promise<Ficha> => {
  const { supabase, uid, hoje, timezone } = await contexto();
  if (!/^[0-9a-f-]{36}$/.test(linkId)) notFound();
  const achado = await supabase
    .from("care_links")
    .select("id, patient_id, patient_name, next_session_on, next_session_time, session_every_days, regular_session_on, regular_session_time, next_is_extra, session_minutes, planned_sessions(on_date, at_time, is_series, regular_on, regular_time), confirmed_on, confirmed_time, consented_at, sessions(held_on, held_time, outcome, closed_at), link_questions(variable_definition_id, enabled_at, disabled_at), share_grants(category, revoked_at)")
    .eq("id", linkId)
    .eq("professional_id", uid)
    .eq("status", "active")
    .maybeSingle();
  const v = semErro(achado);
  if (!v) notFound();

  const feitas = v.sessions.filter((s) => s.outcome === "held").map((s) => s.held_on).sort();
  const ultima = ultimaSessao(feitas, hojeNoFuso(timezone, new Date(v.consented_at)));
  // 180 dias: o período mais longo da ficha (90) e o anterior a ele.
  const inicio = [somar(-179, hoje), somar(-14, ultima)].sort()[0];

  const [r1, biblioteca, r2, r3] = await Promise.all([
    supabase.from("variable_definitions").select("id, key").eq("is_core", true),
    carregarBiblioteca(),
    supabase
      .from("daily_records")
      .select("record_date, created_at, metric_entries(variable_definition_id, value_numeric, scale_versions(label))")
      .eq("user_id", v.patient_id)
      .gte("record_date", inicio)
      .order("record_date"),
    supabase
      .from("notes")
      .select("kind, record_date, body, created_at")
      .eq("user_id", v.patient_id)
      .in("kind", ["session", "day"])
      .gte("record_date", feitas.length ? inicio : SEM_SESSAO),
  ]);

  const dias = exigir(r2);
  const semNotas = !!r3.error;
  const notas = r3.data ?? [];

  const chave = new Map(exigir(r1).map((n) => [n.id, n.key]));
  const frase = new Map(notas.filter((n) => n.kind === "day").map((n) => [n.record_date, n.body]));
  const registros: Dia[] = dias.map((d) => {
    const dia: Dia = { date: d.record_date, x: {}, evento: frase.get(d.record_date) ?? "", em: hojeNoFuso(timezone, new Date(d.created_at)) };
    for (const m of d.metric_entries) {
      const k = chave.get(m.variable_definition_id);
      if (m.scale_versions) (dia.textos ??= {})[k ?? m.variable_definition_id] = m.scale_versions.label;
      if (k === "remedio") dia.remedio = REMEDIO[m.value_numeric];
      else if (k === "sono" || k === "acordou" || k === "humor" || k === "energia" || k === "ansiedade") dia[k] = m.value_numeric;
      else dia.x[m.variable_definition_id] = m.value_numeric;
    }
    return dia;
  });

  const marcadas = v.link_questions.filter((q) => !q.disabled_at).map((q) => q.variable_definition_id);
  // Extras do mapa e do resumo: as marcadas agora e qualquer outra com resposta na janela (protótipo: shownEx).
  const respondidas = new Set(registros.flatMap((d) => Object.keys(d.x)));
  const porId = new Map(biblioteca.map((p) => [p.id, p]));
  const doVinculo = new Map(v.link_questions.map((q) => [q.variable_definition_id, q]));
  const diaDe = (quando?: string | null) => (quando ? hojeNoFuso(timezone, new Date(quando)) : undefined);
  const paraExtra = (p: Pergunta, off: boolean): Extra => ({
    id: p.id,
    label: p.label,
    short: p.short,
    tipo: p.tipo === "yes_no" ? "yn" : "scale",
    lo: p.lo,
    hi: p.hi,
    off,
    desde: diaDe(doVinculo.get(p.id)?.enabled_at),
    ate: diaDe(doVinculo.get(p.id)?.disabled_at),
  });
  const extrasMostradas = [
    ...marcadas.map((id) => porId.get(id)).filter((p): p is NonNullable<typeof p> => !!p).map((p) => paraExtra(p, false)),
    ...biblioteca.filter((p) => !marcadas.includes(p.id) && respondidas.has(p.id)).map((p) => paraExtra(p, true)),
  ];

  const serie = paraSerie(v);
  return {
    linkId: v.id,
    nome: v.patient_name,
    ve: oQueVe(v.share_grants),
    frasesSoltas: [...frase].filter(([date]) => !registros.some((r) => r.date === date)).map(([date, text]) => ({ date, text })),
    hoje,
    proxima: v.next_session_on,
    confirmada: confirmada(v),
    semNotas,
    hora: v.next_session_time.slice(0, 5),
    freq: v.session_every_days as 0 | 7 | 14,
    habitual: serie.habitual,
    minutos: v.session_minutes,
    avulsa: !!serie.avulsa,
    agendadas: serie.marcadas ?? [],
    feitas,
    passadas: v.sessions.map(paraPassada).sort((a, b) => b.data.localeCompare(a.data)),
    ultima,
    fechada: ultimaFeita(v.sessions)?.closed_at ?? null,
    registros,
    assuntos: notas
      .filter((n) => n.kind === "session")
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((n) => ({ date: n.record_date, text: n.body, em: n.created_at })),
    biblioteca,
    marcadas,
    extrasMostradas,
  };
});

// Registra que o profissional abriu o resumo (doc 13, passo 4).
export async function registrarLeitura(linkId: string) {
  const { supabase } = await contexto();
  // Se o acesso não ficou registrado, o resumo não é mostrado: é o que foi prometido ao paciente.
  semErro(await supabase.rpc("log_summary_read", { p_link: linkId }));
}
