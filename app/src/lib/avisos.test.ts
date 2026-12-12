import { describe, expect, it } from "vitest";
import { textoDoAviso } from "./avisos";

const HOJE = "2026-12-12";
const texto = (kind: string, data: object = {}) => textoDoAviso({ kind, data }, "Dra. Paula", HOJE);
const de = { from_on: "2026-12-14", from_time: "15:00:00" };
const para = { to_on: "2026-12-16", to_time: "10:30:00" };
const semDestino = { to_on: null, to_time: null };

describe("textoDoAviso", () => {
  it("diz de quando para quando a sessão mudou", () => {
    expect(texto("session_set", { ...de, ...para })).toMatch(/^Dra\. Paula mudou sua sessão de .*14\/12 às 15:00 para .*16\/12 às 10:30\.$/);
  });

  it("marcar a primeira sessão, ou depois de uma que passou, não fala em mudança", () => {
    expect(texto("session_set", { from_on: null, from_time: null, ...para })).toMatch(/marcou sua próxima sessão para .*16\/12/);
    expect(texto("session_set", { from_on: "2026-12-10", from_time: "15:00:00", ...para })).toMatch(/marcou sua próxima sessão/);
  });

  it("avisa que a sessão foi desmarcada", () => {
    expect(texto("session_set", { ...de, ...semDestino })).toMatch(/desmarcou a sessão de .*14\/12 às 15:00/);
  });

  it("diz como o pedido foi respondido", () => {
    expect(texto("request_answered", { request: "reschedule", accepted: true, ...de, ...para })).toMatch(/aceitou seu pedido\. A sessão agora é .*16\/12/);
    expect(texto("request_answered", { request: "cancel", accepted: true, ...de, ...semDestino })).toMatch(/14\/12 às 15:00 foi cancelada/);
    expect(texto("request_answered", { request: "reschedule", accepted: false, ...de, ...para })).toMatch(/não pôde aceitar.*14\/12 às 15:00 continua marcada/);
  });

  it("não mostra aviso sobre datas que já passaram", () => {
    const passou = { from_on: "2026-12-10", from_time: "15:00:00" };
    expect(texto("session_set", { ...passou, to_on: "2026-12-11", to_time: "15:00:00" })).toBeNull();
    expect(texto("session_set", { ...passou, ...semDestino })).toBeNull();
    expect(texto("request_answered", { request: "cancel", accepted: false, ...passou, ...semDestino })).toBeNull();
  });

  it("encerramento sempre aparece; tipo desconhecido, nunca", () => {
    expect(texto("sharing_ended")).toMatch(/encerrou o acompanhamento/);
    expect(texto("outro")).toBeNull();
  });
});
