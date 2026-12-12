"use client";

// O navegador gera o PDF, com o título da página como nome do arquivo.
export function Imprimir({ titulo }: { titulo: string }) {
  return (
    <button
      type="button"
      className="primary sm"
      onClick={() => {
        const antes = document.title;
        document.title = titulo;
        window.print();
        document.title = antes;
      }}
    >
      Salvar PDF ou imprimir
    </button>
  );
}
