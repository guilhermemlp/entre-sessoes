import { Children, type ReactNode } from "react";

// Lista de links do Início. Com muitos pacientes, mostra os primeiros e guarda o resto em "Mostrar mais",
// para uma seção não empurrar as outras para fora da tela.
export function ListaCurta({ maximo, children }: { maximo: number; children: ReactNode }) {
  const itens = Children.toArray(children);
  // Esconder um item só não economiza espaço: o botão ocuparia a mesma linha.
  const corte = itens.length > maximo + 1 ? maximo : itens.length;
  const resto = itens.slice(corte);
  return (
    <>
      <ul className="linhas curtas">{itens.slice(0, corte)}</ul>
      {resto.length > 0 && (
        <details className="mais">
          <summary>
            <span className="abre">Mostrar mais {resto.length}</span>
            <span className="fecha">Mostrar menos</span>
          </summary>
          <ul className="linhas curtas">{resto}</ul>
        </details>
      )}
    </>
  );
}
