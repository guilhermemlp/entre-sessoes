# 02 --- Arquitetura técnica

**Versão:** 0.2\
**Status:** escolhas de alto nível confirmadas; detalhes de
implementação pendentes.\
**Mudança em relação à v0.1:** módulos e domínio alinhados ao modelo do
documento 12 (registro pontual e síntese diária, comportamentos,
intervenções, escalas, tempo, evidências); incluída a pendência sobre
onde as análises são executadas.

## 1. Decisões confirmadas

-   Aplicação inicial: PWA.
-   Armazenamento: centralizado, com contas individuais.
-   Plataforma de dados e autenticação: Supabase.
-   Hospedagem da aplicação: flexível, ainda não escolhida.

## 2. Arquitetura recomendada

Adotar um **monólito modular** inicialmente.

A aplicação terá uma única implantação principal e módulos separados por
domínio. Não começar com microserviços: eles acrescentariam complexidade
operacional, autenticação entre serviços, observabilidade distribuída e
custos sem benefício comprovado para o estágio inicial.

### Visão lógica

``` text
PWA (Next.js / React)
        |
        v
Camada de aplicação
- autenticação e sessão
- validação
- casos de uso
- regras de autorização
        |
        v
Supabase
- Auth
- PostgreSQL
- Row Level Security
- Storage, se necessário no futuro
```

A aplicação poderá usar Supabase diretamente em operações seguras e
protegidas por RLS, mas operações sensíveis e regras que exigem segredo
ou validação adicional devem passar pelo servidor.

## 3. Stack proposta

  Camada             Tecnologia                       Status
  ------------------ -------------------------------- -------------------------------------
  UI                 React                            Proposta
  Framework          Next.js                          Proposta
  Linguagem          TypeScript                       Proposta
  Estilos            Tailwind CSS                     Proposta
  PWA                Manifest + Service Worker        Proposta
  Banco              PostgreSQL via Supabase          Confirmado como direção
  Autenticação       Supabase Auth                    Proposta dentro da escolha Supabase
  Validação          Zod ou alternativa equivalente   Em aberto
  Testes unitários   Vitest ou alternativa            Em aberto
  Testes E2E         Playwright ou alternativa        Em aberto
  Hospedagem         Vercel, Render ou alternativa    Em aberto

As versões das dependências devem ser escolhidas e fixadas no momento da
implementação, com lockfile versionado.

## 4. Organização do repositório

Estrutura sugerida:

``` text
project/
├── docs/
├── public/
│   ├── icons/
│   └── manifest.json
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   └── (personal)/
│   ├── features/
│   │   ├── authentication/
│   │   ├── today/              # tela Hoje: síntese diária e registro pontual
│   │   ├── history/
│   │   ├── analyses/
│   │   ├── reports/
│   │   └── sharing/            # futuro
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── feedback/
│   ├── domain/
│   │   ├── records/            # sínteses, observações e entradas
│   │   ├── events/             # acontecimentos e contexto
│   │   ├── interventions/      # tratamentos e estratégias
│   │   ├── variables/          # catálogo e versões de escala
│   │   ├── time/               # occurred_at, recorded_at, fuso, data local
│   │   ├── analysis/           # séries, referência individual, achados e evidências
│   │   └── permissions/
│   ├── infrastructure/
│   │   ├── supabase/
│   │   └── repositories/
│   └── shared/
│       ├── constants/
│       ├── schemas/
│       ├── utils/
│       └── types/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── tsconfig.json
```

Não é necessário criar todas as pastas no primeiro commit. Criar módulos
quando houver funcionalidade concreta.

As `features` seguem os módulos do MVP (documento 11). Os blocos da tela
Hoje (emoções, sono, energia...) são componentes dentro de `today/`, não
módulos separados. As regras de cada tipo de dado ficam em `domain/`.

## 5. Responsabilidades

-   `app/`: rotas, layouts e composição de páginas.
-   `features/`: fluxos e funcionalidades voltadas ao usuário.
-   `domain/`: conceitos e regras independentes da interface e do
    fornecedor.
-   `infrastructure/`: acesso ao Supabase, persistência e serviços
    externos.
-   `components/`: componentes visuais reutilizáveis.
-   `shared/`: utilitários realmente compartilhados.
-   `supabase/migrations/`: evolução versionada do banco.

## 6. Organização interna de uma feature

Exemplo:

``` text
features/daily-record/
├── components/
├── hooks/
├── services/
├── schemas/
├── types/
└── index.ts
```

Evitar abstrações vazias e arquivos criados apenas para preencher
estrutura. O padrão deve crescer com o domínio.

## 7. Princípios de implementação

1.  Regras de negócio não devem ficar concentradas em componentes React.
2.  Validar dados na fronteira de entrada, no servidor e no banco
    conforme necessário.
3.  Não confiar em identificadores enviados pelo cliente para determinar
    propriedade.
4.  Separar registros originais de resultados derivados.
5.  Preservar timestamps e contexto, distinguindo quando algo aconteceu
    de quando foi registrado.
6.  Usar migrations versionadas.
7.  Manter testes para regras de domínio e autorização.
8.  Não expor segredos no bundle do navegador.
9.  Não introduzir microserviços sem necessidade demonstrada.
10. Manter o domínio o menos acoplado possível ao Supabase.

## 8. Execução das análises

O processo de inteligência longitudinal (documento 06, seção 2.1) precisa
rodar em algum lugar. Opções a avaliar:

-   no servidor da aplicação, sob demanda, quando a pessoa abre Análises;
-   em funções do banco (SQL/PL/pgSQL), para agregações simples;
-   em tarefas agendadas ou em segundo plano, para recálculos periódicos.

Critérios: volume de dados por pessoa, tempo de resposta, limites de
execução da hospedagem, custo e a exigência de que cada análise registre
versão do método e período. Decisão em aberto (doc 07). Para o MVP, as
análises descritivas provavelmente cabem sob demanda.

## 9. Backend Java

Não criar um backend Quarkus separado no MVP. Embora Java/Quarkus seja
uma alternativa tecnicamente válida, adicionaria outro serviço e mais
operação. Reavaliar se surgir necessidade concreta de processamento
independente, integrações complexas ou domínio que justifique serviço
separado.
