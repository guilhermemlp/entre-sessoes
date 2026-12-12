// Estados de carregamento: blocos na forma da tela que vem (nunca spinner). Animação em globals.css (.sk).
function Bloco({ altura }: { altura: number }) {
  return <span className="sk" style={{ height: altura }} />;
}

function Carregando({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={className} role="status">
      <span className="sr">Carregando</span>
      {children}
    </div>
  );
}

export function EsqueletoPaciente() {
  return (
    <Carregando className="sk-col">
      <span className="sk l" style={{ height: 28, marginTop: 16 }} />
      <Bloco altura={84} />
      <Bloco altura={260} />
      <Bloco altura={160} />
    </Carregando>
  );
}

export function EsqueletoFicha() {
  return (
    <Carregando className="sk-ficha">
      <div className="kpis">
        {[0, 1, 2, 3].map((i) => (
          <Bloco key={i} altura={104} />
        ))}
      </div>
      <Bloco altura={120} />
      <Bloco altura={260} />
    </Carregando>
  );
}

export function EsqueletoBloco({ altura = 200 }: { altura?: number }) {
  return (
    <Carregando className="sk-ficha">
      <Bloco altura={altura} />
    </Carregando>
  );
}
