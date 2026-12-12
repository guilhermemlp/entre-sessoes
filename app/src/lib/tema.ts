// Aparência: automática (segue o aparelho), clara ou escura. A escolha fica neste aparelho.

export type Tema = "auto" | "claro" | "escuro";
const CHAVE = "es:tema";
const ATRIBUTO = { claro: "light", escuro: "dark" } as const;

type Guarda = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Raiz = { dataset: Record<string, string | undefined> };

export function lerTema(guarda: Guarda): Tema {
  try {
    const v = guarda.getItem(CHAVE);
    return v === "claro" || v === "escuro" ? v : "auto";
  } catch {
    return "auto";
  }
}

export function aplicarTema(tema: Tema, raiz: Raiz, guarda: Guarda) {
  if (tema === "auto") delete raiz.dataset.theme;
  else raiz.dataset.theme = ATRIBUTO[tema];
  try {
    if (tema === "auto") guarda.removeItem(CHAVE);
    else guarda.setItem(CHAVE, tema);
  } catch {}
}

// Roda no começo da página, antes da primeira pintura, para a tela não piscar na cor errada.
export const SCRIPT_DO_TEMA = `try{var t=localStorage.getItem("${CHAVE}");if(t)document.documentElement.dataset.theme=t==="claro"?"light":"dark"}catch(e){}`;
