import type { Pergunta } from "@/lib/dados/paciente";
import type { DataISO } from "@/lib/datas";

// Planilha dos registros da própria pessoa: uma linha por dia, uma coluna por pergunta.

export type DiaExportado = { data: DataISO; valores: Record<string, number>; frase: string };

// "Como acordou?" tem cinco pontos, mas cada um é uma resposta com nome: sai por extenso.
export function respostaEmTexto(p: Pick<Pergunta, "tipo" | "anchors"> & { key?: string }, v: number | undefined): string {
  if (v == null) return "";
  if (p.tipo === "yes_no") return v ? "Sim" : "Não";
  if (p.tipo === "scale3" || p.tipo === "medication" || p.key === "acordou") return p.anchors?.[v - 1] ?? String(v);
  return String(v);
}

// Texto livre que começa com = + - @ viraria fórmula ao abrir no Excel: o apóstrofo impede.
export function celula(texto: string): string {
  const seguro = /^\s*[=+\-@]/.test(texto) ? `'${texto}` : texto;
  return /[";\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

// Ponto e vírgula e BOM: é como o Excel em português abre sem pedir nada.
export function planilha(perguntas: Pergunta[], dias: DiaExportado[]): string {
  const linhas = [
    ["Data", ...perguntas.map((p) => (p.tipo === "scale5" && p.key !== "acordou" ? `${p.label} (1 a 5)` : p.label)), "Sobre o dia"],
    ...dias.map((d) => [d.data, ...perguntas.map((p) => respostaEmTexto(p, d.valores[p.id])), d.frase]),
  ];
  return "﻿" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}
