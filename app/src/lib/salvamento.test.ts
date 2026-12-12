import { describe, expect, it } from "vitest";
import { criarSalvamento, type Situacao } from "./salvamento";

const ok = async () => ({ ok: true });
const falha = async () => ({ ok: false });
const semInternet = async () => {
  throw new TypeError("Failed to fetch");
};

function novo() {
  const vistas: Situacao[] = [];
  return { s: criarSalvamento((x) => vistas.push(x)), vistas, ultima: () => vistas.at(-1) };
}

describe("salvamento do registro", () => {
  it("mostra que está salvando e depois que salvou", async () => {
    const { s, vistas } = novo();
    await s.salvar("2026-12-12:humor", ok);
    expect(vistas).toEqual([{ tipo: "salvando" }, { tipo: "salvo", chave: "2026-12-12:humor" }]);
  });

  it("sem internet, diz que não salvou em vez de ficar salvando", async () => {
    const { s, ultima } = novo();
    await s.salvar("a", semInternet);
    expect(ultima()).toEqual({ tipo: "falhou", quantas: 1 });
  });

  it("um toque que dá certo não esconde o anterior que falhou", async () => {
    const { s, ultima } = novo();
    await s.salvar("a", falha);
    await s.salvar("b", ok);
    expect(ultima()).toEqual({ tipo: "falhou", quantas: 1 });
  });

  it("só diz que salvou quando não há mais nada em andamento", async () => {
    const { s, vistas } = novo();
    let soltar = () => {};
    const lenta = s.salvar("a", () => new Promise((r) => (soltar = () => r({ ok: true }))));
    await s.salvar("b", ok);
    expect(vistas.some((v) => v.tipo === "salvo")).toBe(false);
    soltar();
    await lenta;
    expect(vistas.at(-1)?.tipo).toBe("salvo");
  });

  it("responder de novo a mesma pergunta resolve a falha dela", async () => {
    const { s, ultima } = novo();
    await s.salvar("a", falha);
    await s.salvar("a", ok);
    expect(ultima()?.tipo).toBe("salvo");
  });

  it("a falha de uma resposta já trocada não conta", async () => {
    const { s, ultima } = novo();
    let soltar = () => {};
    const antiga = s.salvar("a", () => new Promise((r) => (soltar = () => r({ ok: false }))));
    await s.salvar("a", ok);
    soltar();
    await antiga;
    expect(ultima()?.tipo).toBe("salvo");
  });

  it("tentar de novo reenvia só o que falhou", async () => {
    const { s, ultima } = novo();
    const enviados: string[] = [];
    let rede = false;
    const gravar = (nome: string) => async () => {
      enviados.push(nome);
      return { ok: rede };
    };
    await s.salvar("a", gravar("a"));
    rede = true;
    await s.salvar("b", gravar("b"));
    await s.tentarDeNovo();
    expect(enviados).toEqual(["a", "b", "a"]);
    expect(ultima()?.tipo).toBe("salvo");
  });

  it("sabe se ainda há algo por salvar", async () => {
    const { s } = novo();
    expect(s.pendente()).toBe(false);
    await s.salvar("a", falha);
    expect(s.pendente()).toBe(true);
  });
});
