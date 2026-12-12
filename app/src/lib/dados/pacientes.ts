import { cache } from "react";
import { hojeNoFuso } from "@/lib/datas";
import type { LinhaPaciente } from "@/lib/pacientes";
import { carregarPedidos } from "./agenda";
import { exigir } from "./exigir";
import { contarNaoLidas } from "./mensagens";
import { carregarLista, contexto } from "./profissional";

// A tela Pacientes: vínculos ativos e encerrados. De um encerrado, só o nome e a data.
export const carregarListaDePacientes = cache(async () => {
  const { supabase, uid, timezone, hoje } = await contexto();
  const [{ pacientes }, pedidos, naoLidas, fim] = await Promise.all([
    carregarLista(),
    carregarPedidos(),
    contarNaoLidas(),
    supabase.from("care_links").select("id, patient_name, ended_at").eq("professional_id", uid).eq("status", "ended"),
  ]);
  // Quando chegou a mensagem não lida mais recente de cada conversa.
  const ultimas = new Map(
    await Promise.all(
      pacientes
        .filter((p) => naoLidas[p.id] > 0)
        .map(async (p) => {
          const r = await supabase
            .from("messages")
            .select("created_at")
            .eq("care_link_id", p.id)
            .eq("from_patient", true)
            .order("id", { ascending: false })
            .limit(1);
          return [p.id, exigir(r)[0]?.created_at ?? null] as const;
        }),
    ),
  );
  const ativos: LinhaPaciente[] = pacientes.map((p) => ({
    id: p.id,
    nome: p.nome,
    proxima: p.proxima,
    hora: p.hora,
    ultimoRegistro: p.ultimoRegistro,
    registros: p.ve.registros,
    encerradoEm: null,
    naoLidas: naoLidas[p.id] ?? 0,
    pendencia: [ultimas.get(p.id), ...pedidos.filter((q) => q.linkId === p.id).map((q) => q.criado)].filter(Boolean).sort().at(-1) ?? null,
  }));
  const encerrados: LinhaPaciente[] = exigir(fim).map((v) => ({
    id: v.id,
    nome: v.patient_name,
    proxima: null,
    hora: "",
    ultimoRegistro: null,
    registros: false,
    encerradoEm: hojeNoFuso(timezone, new Date(v.ended_at!)),
    naoLidas: 0,
    pendencia: null,
  }));
  return { hoje, pacientes: [...ativos, ...encerrados] };
});
