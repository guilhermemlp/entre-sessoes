// O que a pessoa escreveu ou tocou e ainda não foi confirmado pelo banco. Fica neste aparelho (localStorage),
// para não se perder se o app fechar sem internet; some ao ser confirmado ou ao sair da conta.

export const PREFIXO = "es:rascunho:";
const RESPOSTAS = "respostas";

export type Guarda = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
export type Resposta = { dia: string; ids: string[]; v: number };

// Função, porque o próprio acesso a window.localStorage pode falhar.
export const doAparelho = (): Guarda => window.localStorage;

export function rascunhos(dono: string, guarda: () => Guarda = doAparelho) {
  const chave = (nome: string) => `${PREFIXO}${dono}:${nome}`;

  const ler = (nome: string) => {
    try {
      return guarda().getItem(chave(nome)) ?? "";
    } catch {
      return "";
    }
  };
  const guardar = (nome: string, texto: string) => {
    try {
      if (texto) guarda().setItem(chave(nome), texto);
      else guarda().removeItem(chave(nome));
    } catch {}
  };

  const mapa = (): Record<string, Resposta> => {
    try {
      return JSON.parse(ler(RESPOSTAS) || "{}");
    } catch {
      return {};
    }
  };
  const qual = (r: Resposta) => `${r.dia}:${r.ids.join()}`;
  const trocar = (m: Record<string, Resposta>) => guardar(RESPOSTAS, Object.keys(m).length ? JSON.stringify(m) : "");

  return {
    ler,
    guardar,
    // Só apaga se o rascunho ainda é o que foi enviado.
    confirmar: (nome: string, enviado: string) => {
      if (ler(nome).trim() === enviado.trim()) guardar(nome, "");
    },
    respostas: () => Object.values(mapa()),
    esperar: (r: Resposta) => trocar({ ...mapa(), [qual(r)]: r }),
    chegou: (r: Resposta) => {
      const m = mapa();
      if (m[qual(r)]?.v !== r.v) return;
      delete m[qual(r)];
      trocar(m);
    },
  };
}

export function limparRascunhos(guarda: () => Guarda = doAparelho) {
  try {
    const g = guarda();
    const nossas = Array.from({ length: g.length }, (_, i) => g.key(i)).filter((k) => k?.startsWith(PREFIXO));
    for (const k of nossas) g.removeItem(k!);
  } catch {}
}
