# 07 --- Registro de decisões técnicas

**Versão:** 0.2\
**Status:** registro inicial, atualizado em 11/12/2026 com as decisões dos
documentos 11 e 12.

## 1. Decisões confirmadas

  -----------------------------------------------------------------------
  ID                      Decisão                 Justificativa
  ----------------------- ----------------------- -----------------------

  D-001                   Armazenamento           Viabilizar
                          centralizado com contas sincronização e
                          individuais             compartilhamento
                                                  autorizado no futuro

  D-002                   PWA como plataforma     Uma experiência
                          inicial                 instalável e responsiva
                                                  sem manter apps nativos
                                                  separados

  D-003                   Supabase como base      PostgreSQL e
                          inicial de backend      autenticação
                          gerenciado              integrados, reduzindo
                                                  operação inicial

  D-004                   Hospedagem permanece    Escolher após avaliar
                          flexível                custos, requisitos e
                                                  fluxo de deploy

  D-005                   Documentar antes de     Evitar decisões
                          criar infraestrutura    estruturais
                                                  precipitadas
  -----------------------------------------------------------------------

### 1.1 Decisões do modelo diário e longitudinal (11/12/2026)

Registradas pelo responsável no documento 12 (seção 2.7, "regras
estruturais que considero obrigatórias") e no documento 11.

| ID | Decisão | Justificativa | Origem |
|---|---|---|---|
| D-006 | O modelo separa três camadas: o que a pessoa informou, o que aconteceu no tempo e o que o sistema identificou | Impede que cálculos se confundam com relatos e permite recalcular análises | Doc 12, seção 2 |
| D-007 | Toda informação guarda `occurred_at` e `recorded_at`, e `started_at`/`ended_at` quando for intervalo | Reconstruir a trajetória sem confundir a experiência com o preenchimento | Doc 12, seção 2.4 |
| D-008 | Dados originais são preservados mesmo quando houver análises posteriores | Recalculabilidade e confiança | Doc 12, 2.7; doc 11, seção 4 |
| D-009 | Correções são permitidas, com histórico de alterações relevante | Corrigir sem perder rastreabilidade | Doc 12, 2.7 |
| D-010 | Ausência de registro nunca é interpretada como zero | Evitar análises falsas | Doc 12, 2.7 |
| D-011 | Escalas são versionadas e documentadas | Não reinterpretar o passado | Doc 12, 2.7 |
| D-012 | Análises identificam versão do algoritmo e período | Reprodutibilidade | Doc 12, 2.7 |
| D-013 | Todo resultado aponta para seus dados de origem (`evidence_links`) | Resultados verificáveis, não diagnósticos | Doc 12, 2.5 e 2.7 |
| D-014 | A comparação é feita com a referência individual da pessoa, não com médias populacionais, e só com dados suficientes | Não patologizar diferenças em relação à média | Doc 12, 2.6 |
| D-015 | Isolamento por usuário desde o início; compartilhamento explícito, granular e revogável | Privacidade como requisito | Doc 12, 2.7 |
| D-016 | Exclusão e políticas de retenção previstas desde a arquitetura | LGPD e confiança | Doc 12, 2.7 |
| D-017 | Tela Hoje com blocos independentes, opcionais e expansíveis, salvamento automático e registro pontual a qualquer momento | Baixa fricção, sem parecer formulário clínico | Doc 12, seção 1 |
| D-018 | MVP com cinco módulos: Conta, Hoje, Histórico, Análises, Relatórios; sem painel profissional, IA, previsão de crises ou wearables | Provar o valor pessoal antes de expandir | Doc 11, seção 1 |
| D-019 | (11/12/2026) Seguir a direção Entre Sessões: paciente e profissional desde a primeira versão, registro diário curto com perguntas escolhidas pelo profissional e resumo antes de cada sessão. Substitui a ordem de fases do doc 01 e o escopo do D-018 | Quem paga é o profissional e o valor está no resumo antes da sessão; registro curto se sustenta no dia a dia. Alternativa considerada: produto pessoal primeiro (D-018) | Doc 13 |
| D-020 | (11/12/2026) O login só termina quando a pessoa toca em "Sair da conta". Fechar o app, fechar o navegador, reiniciar o aparelho ou ficar dias sem abrir não desloga: sem expiração por tempo nem por inatividade (`auth.sessions` desligado no Supabase). O token de acesso dura 1 hora e é renovado sozinho; o cookie é persistente (400 dias) e se renova a cada acesso. "Sair da conta" encerra o login só no aparelho atual | O registro diário precisa abrir direto, sem pedir login toda vez. Risco aceito: quem pega o aparelho desbloqueado vê os registros; o bloqueio de tela do aparelho é a proteção | Pedido do responsável pelo projeto |
| D-021 | (11/12/2026) Entrar com e-mail e senha ou com código de 6 números enviado por e-mail; sem link mágico. O código também resolve senha esquecida. Pedir código não cria conta e a resposta é a mesma com ou sem conta. Senha com no mínimo 8 caracteres | No iPhone, o link do e-mail abre no Safari e o login ficaria fora do app instalado; o código é digitado dentro do app. A resposta igual não revela quais e-mails têm conta | Pedido do responsável pelo projeto (senha) e doc 13, seção 10 |

Consequências: o modelo de dados foi revisto
(`03-modelo-de-dados.md` v0.2); `analysis_results` foi substituída por
`analyses`, `findings` e `evidence_links`; o glossário foi atualizado.

## 2. Recomendações ainda não aprovadas em detalhe

  Tema          Recomendação                             Situação
  ------------- ---------------------------------------- -----------
  Arquitetura   Monólito modular                         Proposta
  Frontend      Next.js + React                          Proposta
  Linguagem     TypeScript                               Proposta
  UI            Tailwind CSS                             Proposta
  Backend       Next.js server-side no início            Proposta
  Testes        Vitest e Playwright ou equivalentes      Em aberto
  PWA           Online-first inicialmente                Proposta
  Organização   `features`, `domain`, `infrastructure`   Proposta

Propostas acrescentadas na revisão v0.2 (não aprovadas):

| Tema | Recomendação | Situação |
|---|---|---|
| Síntese diária | Uma `daily_record` por pessoa por data local, com registros pontuais ilimitados | Proposta (doc 11 recomenda; doc 12 deixa em aberto) |
| Identidade | Usar `auth.users` + `profiles`; não criar tabela `users` | Proposta |
| Versão de escala | Cada entrada guarda `scale_version_id` | Proposta |
| Estados | Observação com intervalo (`started_at`/`ended_at`), sem tabela própria | Em aberto |
| Histórico de correções | Tabela `record_revisions` com a mesma RLS e a mesma política de exclusão | Proposta |
| Controles da tela | Nenhum controle começa com valor preenchido | Proposta |
| Execução das análises | Definir onde o pipeline roda (servidor da aplicação, função do Postgres ou tarefa agendada) | Em aberto |

## 3. Alternativas consideradas

### Backend Java/Quarkus separado

Não recomendado para o MVP. Embora compatível com a experiência técnica
do responsável, acrescenta serviço, deploy, autenticação entre
componentes e manutenção. Reavaliar se surgir necessidade concreta.

### Microserviços

Não recomendados no início. O estágio atual não demonstra necessidade de
distribuição de serviços.

### Aplicativos nativos

Adiados. A PWA permite validar a experiência antes de investir em apps
específicos.

### Offline-first completo

Adiado. O armazenamento local de dados sensíveis exige desenho adicional
de criptografia, sincronização, conflitos e proteção do dispositivo.

## 4. Pendências prioritárias

Bloqueiam o modelo de dados:

1.  Definir se haverá uma síntese diária por data ou várias.
2.  Definir o que é "Estado": observação com intervalo ou tabela própria.
3.  Definir se o bloco de tratamento e estratégias entra no MVP.
4.  Definir variáveis, escalas e âncoras exatas do MVP.
5.  Definir como representar frequência, intensidade e duração de
    comportamentos.
6.  Definir o número mínimo de registros para exibir referência
    individual e relações.

Demais pendências:

7.  Confirmar Next.js como framework definitivo (o doc 11 já o coloca
    como passo 1 da implementação).
8.  Escolher estratégia de validação de formulários e schemas.
9.  Definir ferramenta de testes.
10. Definir onde as análises são executadas.
11. Escolher hospedagem após estimativa de custo.
12. Definir política de backup e restauração.
13. Revisar modelo de autorização e privacidade com especialista,
    incluindo dados de intervenção e a exposição de evidências em
    compartilhamentos.
14. Definir estratégia de exportação e exclusão de dados.
15. Avaliar nome e identidade visual em momento oportuno; não bloqueiam
    o início técnico.

## 5. Como atualizar este documento

Toda decisão relevante deve incluir: - identificador; - data; -
contexto; - decisão; - alternativas consideradas; - consequências; -
status.

Não transformar uma sugestão do assistente em decisão confirmada sem
aprovação explícita.
