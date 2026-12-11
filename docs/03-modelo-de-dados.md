# 03 --- Modelo de dados

**Versão:** 0.2\
**Status:** modelo conceitual; não executar como migration sem revisão e
sem fechar as decisões da seção 10.\
**Referência:** este documento detalha o modelo de
[`12-modelo-diario-e-longitudinal.md`](12-modelo-diario-e-longitudinal.md).
Em caso de divergência, o 12 prevalece e a divergência deve ser corrigida
aqui.

> **Mudança em relação à v0.1:** `observations` deixou de ser "uma medida"
> e passou a ser a unidade temporal que contém as entradas (emoção, métrica,
> comportamento, nota). `metric_definitions` e `emotion_definitions` foram
> unificadas em `variable_definitions` + `scale_versions`.
> `analysis_results` foi substituída por `analyses` → `findings` →
> `evidence_links`. Foram incluídas `behavior_entries`, `interventions`,
> `context_tags`, `notes` e a representação temporal com `occurred_at` e
> `recorded_at`.

## 1. Princípios

-   Todo dado pessoal tem proprietário identificável (`user_id`).
-   O modelo separa três camadas: o que a pessoa informou (registros
    originais), o que aconteceu no tempo (estados, eventos, intervenções)
    e o que o sistema identificou (análises e achados).
-   Registros originais são preservados; análises podem ser descartadas e
    recalculadas.
-   Dados ausentes não equivalem a zero. Nenhum valor padrão é gravado em
    nome da pessoa.
-   Escalas e definições são versionadas; uma mudança de escala não
    reinterpreta registros antigos.
-   Todo resultado aponta para os registros que o sustentam.
-   Não usar uma coluna JSON genérica como substituto de modelagem.
    Variáveis centrais para análise têm tipo e semântica definidos.
-   O compartilhamento futuro é representável por permissões explícitas,
    sem reconstruir o núcleo.

## 2. Representação do tempo

Toda informação registrada tem pelo menos:

| Campo | Significado |
|---|---|
| `occurred_at` | Quando a experiência aconteceu |
| `recorded_at` | Quando a pessoa registrou |
| `started_at`, `ended_at` | Início e fim, quando a informação é um intervalo (sono, um estado que durou a tarde, um tratamento) |

Regras:

-   Usar `timestamptz` para instantes reais e `date` para a data civil
    local da síntese diária.
-   Guardar o fuso horário do registro (não só o preferido do perfil), para
    reconstruir a data local mesmo que a pessoa viaje ou mude de fuso.
-   Não converter silenciosamente um registro de um dia para outro ao
    exibir em outro fuso.
-   Registros feitos depois da meia-noite sobre o dia anterior pertencem à
    data em que a experiência aconteceu, não à data do preenchimento.
-   A precisão pode variar ("durante o dia", "noite anterior"). Avaliar um
    campo de precisão temporal (instante, período do dia, dia inteiro).

## 3. Camada 1 --- Identidade e organização

### `auth.users` (Supabase)

Identidade e autenticação. Não se cria tabela própria de usuários.

### `profiles`

Relação 1:1 com `auth.users`.

Campos conceituais: `id` (= `auth.users.id`), `display_name` opcional,
`timezone`, `locale`, preferências de registro, `created_at`,
`updated_at`.

Evitar armazenar dados pessoais sem finalidade definida.

## 4. Camada 2 --- Experiência registrada

### `daily_records` --- síntese diária

Organiza os registros por data local.

Campos conceituais: `id`, `user_id`, `record_date` (date), `timezone`,
`completion_status` (por exemplo: vazio, parcial, concluído),
`created_at`, `updated_at`.

Proposta (em aberto): uma síntese por pessoa por data local
(`unique (user_id, record_date)`), com quantos registros pontuais a pessoa
quiser. Ver seção 10.

### `observations` --- unidade temporal de registro

Cada vez que a pessoa registra algo (na síntese ou em "Registrar algo
agora"), cria-se uma observação. Ela contém uma ou mais entradas.

Campos conceituais: `id`, `user_id`, `daily_record_id`, `occurred_at`,
`recorded_at`, `started_at` e `ended_at` opcionais,
`reference_period` (momento atual, dia inteiro ou período específico),
`timezone`, `source` (síntese diária ou registro pontual), `created_at`,
`updated_at`.

### `emotion_entries`

Uma linha por emoção presente na observação. Emoções são simultâneas;
cada uma tem intensidade própria.

Campos conceituais: `id`, `observation_id`, `user_id`,
`variable_definition_id`, `scale_version_id`, `intensity` opcional.

### `metric_entries`

Valores quantitativos ou escalonados (estado geral, energia, velocidade
dos pensamentos, concentração, duração e qualidade do sono).

Campos conceituais: `id`, `observation_id`, `user_id`,
`variable_definition_id`, `scale_version_id`, `value_numeric`, `unit`.

### `behavior_entries`

Comportamentos e funcionamento, com contexto.

Campos conceituais: `id`, `observation_id`, `user_id`,
`variable_definition_id`, `scale_version_id`, `frequency` opcional,
`intensity` opcional, `duration_minutes` opcional, `context` opcional.

A forma exata de frequência, intensidade e duração está em aberto (seção
10).

### `notes`

Relatos narrativos livres (reflexão pessoal).

Campos conceituais: `id`, `observation_id`, `user_id`, `body`,
`created_at`, `updated_at`.

Texto livre é o conteúdo mais sensível: nunca vai para logs nem analytics.

### `events` --- acontecimentos

Acontecimentos com contexto temporal. Podem se relacionar com várias
observações.

Campos conceituais: `id`, `user_id`, `daily_record_id` opcional,
`title`, `description`, `occurred_at`, `started_at`/`ended_at`
opcionais, `recorded_at`, `people_involved` opcional,
`perceived_impact` opcional, `intervention_id` opcional (quando o evento
registra uma mudança de tratamento).

Tabelas de ligação: `event_observations` (evento ↔ observação) e
`event_context_tags` (evento ↔ categoria).

### `context_tags`

Categorias contextuais configuráveis (trabalho, família, saúde física...).

Campos conceituais: `id`, `user_id` (nulo para categorias do sistema),
`label`, `is_active`.

### `interventions` --- tratamentos e estratégias

O que a pessoa acompanha ao longo do tempo: medicação, terapia, estratégia
pessoal, mudança de rotina. Não se repete diariamente; mudanças são
registradas como `events` ligados à intervenção.

Campos conceituais: `id`, `user_id`, `type`, `label`, `started_at`,
`ended_at` opcional, `notes` opcional, `created_at`, `updated_at`.

Dado especialmente sensível (pode revelar diagnóstico e medicação). A
inclusão do bloco no MVP está em aberto (seção 10). O produto registra
mudanças; não recomenda nem avalia tratamento.

### Estados

A camada 2 prevê "estados" (condições em determinado período). Proposta
(em aberto): representar um estado como uma observação com intervalo
(`started_at`/`ended_at`) e as entradas correspondentes, sem tabela
própria. Alternativa: tabela `state_entries`.

## 5. Catálogos e escalas

### `variable_definitions`

Catálogo das variáveis registráveis (emoções, métricas, comportamentos).

Campos conceituais: `id`, `key` (identificador estável),
`kind` (emoção, métrica ou comportamento), `label`, `description`,
`data_type`, `unit`, `is_active`.

### `scale_versions`

Definição de cada versão de escala usada por uma variável.

Campos conceituais: `id`, `variable_definition_id`, `version`, `min`,
`max`, `anchors` (texto de cada ponto ou extremo), `description`,
`valid_from`, `valid_until`.

Uma versão já usada em algum registro nunca é alterada; uma mudança cria
nova versão. Cada entrada guarda `scale_version_id` para que se saiba
qual escala estava valendo quando o valor foi registrado.

## 6. Camada 3 --- Inteligência longitudinal

### `analyses`

Uma execução de análise.

Campos conceituais: `id`, `user_id`, `analysis_type`, `period_start`,
`period_end`, `method_version`, `parameters`, `data_quality` (quantidade
de registros válidos, ausências), `generated_at`, `status`.

### `findings`

Resultados produzidos por uma análise (associação, padrão recorrente,
mudança de trajetória, comparação com a referência individual).

Campos conceituais: `id`, `analysis_id`, `user_id`, `finding_type`,
`summary`, `period_start`, `period_end`, `supporting_count`,
`classification` (descritivo, correlacional ou exploratório),
`limitations`, `previously_observed` (se o padrão já apareceu antes).

### `evidence_links`

Liga cada achado aos registros que o sustentam.

Campos conceituais: `id`, `finding_id`, `user_id`, `observation_id` ou
`event_id`, `role` opcional.

Análises e achados são recalculáveis: podem ser descartados e refeitos a
partir dos registros e da versão do método. Nunca substituem os registros.

### Referência individual

A referência construída a partir do histórico da pessoa pode ser um tipo
de análise (`analysis_type`) cujos achados guardam a faixa habitual de
cada variável. Só é exibida depois de um número mínimo de registros, a
definir (seção 10).

## 7. Correções e histórico

-   Correções são permitidas e mantêm histórico (regra estrutural do 12).
-   Proposta: tabela `record_revisions` com `table_name`, `record_id`,
    `user_id`, valor anterior, `changed_at` e motivo opcional.
-   O histórico de revisões segue a mesma RLS e a mesma política de
    exclusão dos dados originais. Excluir um dado exclui suas revisões.
-   Não sobrescrever definições de escala já usadas.

## 8. Camada 4 --- Compartilhamento (futuro)

O núcleo deve permitir incluir estas entidades sem reconstrução.

### `share_grants`

Autorização concedida pela pessoa: proprietário, destinatário,
categorias autorizadas, período coberto, início e expiração, estado,
data e motivo da revogação, versão do consentimento.

A decidir: se um achado compartilhado expõe também seus `evidence_links`
(os registros originais) ou só o resumo.

### `professional_profiles`

Identidade de profissionais, com verificação antes de atribuir status
profissional.

### `professional_patient_links`

Vínculo entre pessoa e profissional, sem conceder acesso automático aos
dados.

### `audit_logs`

Concessão, consulta sensível, alteração e revogação de acesso. Sem
conteúdo clínico desnecessário.

## 9. Relacionamentos conceituais

``` text
auth.users 1:1 profiles
profiles 1:N daily_records
daily_records 1:N observations
observations 1:N emotion_entries  ─┐
observations 1:N metric_entries   ─┼─ N:1 variable_definitions 1:N scale_versions
observations 1:N behavior_entries ─┘     (cada entrada guarda scale_version_id)
observations 1:N notes
events N:N observations           (event_observations)
events N:N context_tags           (event_context_tags)
interventions 1:N events          (mudanças de tratamento)
profiles 1:N analyses 1:N findings 1:N evidence_links ─> observations | events
profiles 1:N share_grants ─> professional_profiles   (futuro)
```

Diagrama completo: ver `12-modelo-diario-e-longitudinal.md`, seção 2.2.

## 10. Decisões em aberto

1.  Uma ou várias sínteses diárias por data? (Proposta: uma por data
    local.)
2.  "Estados" como observação com intervalo ou tabela própria?
3.  O bloco de tratamento (`interventions`) entra no MVP?
4.  Como representar frequência, intensidade e duração de comportamentos?
5.  Quais variáveis, escalas e âncoras entram no MVP?
6.  Número mínimo de registros para exibir a referência individual e as
    primeiras relações.
7.  Granularidade do histórico de correções e da auditoria.
8.  Política de retenção e exclusão.
9.  Quais dados podem entrar em relatórios exportados e compartilhados.

Não criar tabelas definitivas antes de responder pelo menos às decisões
1 a 5, que afetam a estrutura.
