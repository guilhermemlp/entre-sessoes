// Ícones de traço das telas do paciente, no mesmo estilo do menu. São decoração: o texto ao lado diz o que é.

const TRACOS = {
  calendario: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  lapis: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4M12 21h9",
  cama: "M3 18V6M3 14h18v4M3 11h7v3M10 9h8a3 3 0 0 1 3 3v2M5.5 8.5h2",
  rosto: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 14.5c2 2 5 2 7 0M9 9.5v.5M15 9.5v.5",
  remedio: "M10 20a4.5 4.5 0 0 1-6-6l9-9a4.5 4.5 0 0 1 6 6zM8.5 9.5l6 6",
  lista: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1",
  conversa: "M4 5h16v11H10l-5 4v-4H4zM8 10.5h.5M12 10.5h.5M16 10.5h.5",
  cadeado: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  ok: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.5",
  sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 4l1.5 1.5M18.5 18.5L20 20M2 12h2M20 12h2M4 20l1.5-1.5M18.5 5.5L20 4",
  relogio: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  fone: "M4 18v-6a8 8 0 0 1 16 0v6M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z",
  marcador: "M7 4h10v16l-5-4-5 4z",
  mais: "M12 5v.5M12 12v.5M12 19v.5",
  pessoa: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6",
  baixar: "M12 4v11M7 11l5 5 5-5M5 20h14",
  escudo: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z",
  lua: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
} as const;

export function Icone({ nome }: { nome: keyof typeof TRACOS }) {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}

// Da mais fechada à mais aberta, uma para cada resposta de "Como acordou?".
const BOCAS = [
  "M8.5 16.5c2-3 5-3 7 0",
  "M8.5 16c2-1.5 5-1.5 7 0",
  "M8.5 15h7",
  "M8.5 14c2 2 5 2 7 0",
  "M8 13.5h8c-1 4.5-7 4.5-8 0z",
];

export function Carinha({ nivel, de }: { nivel: number; de: number }) {
  // Uma cópia antiga guardada no aparelho ainda pode ter três respostas.
  const boca = BOCAS[Math.round(((nivel - 1) * (BOCAS.length - 1)) / Math.max(1, de - 1))];
  return (
    <svg className="i carinha" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d={`M9 9.5v.5M15 9.5v.5${boca}`} />
    </svg>
  );
}

// Duas folhas: o desenho ao fundo da saudação e o símbolo ao lado do nome do app.
export function Folhas({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 120 100" aria-hidden="true">
      <path d="M58 98C28 96 8 76 4 44c32 2 54 22 54 54z" />
      <path d="M62 98C58 52 80 14 116 2c6 46-16 86-54 96z" />
    </svg>
  );
}

// O (i) ao lado de um título: abre a explicação sem sair da tela.
export function Explicacao({ id, sobre, children }: { id: string; sobre: string; children: string }) {
  return (
    <>
      <button type="button" className="info" popoverTarget={id} aria-label={`O que é: ${sobre}`}>
        <Icone nome="info" />
      </button>
      <p id={id} popover="auto" className="explica">
        {children}
      </p>
    </>
  );
}
