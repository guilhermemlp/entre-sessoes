# 12 --- Modelo diário e conceitual longitudinal

**Versão:** 0.2\
**Status:** estrutura conceitual definida; algumas decisões ainda abertas
(ver seção 5). Este documento é a referência para o modelo de dados
(`03-modelo-de-dados.md`).\
**Origem:** transcrição de
`desenho do modelo diario e conceitual longitudinal/12- desenho do modelo do diario e conceitual longitudinal.txt`,
com as imagens da mesma pasta. A seção 6 registra lacunas identificadas na
revisão de 11/12/2026 e as propostas para resolvê-las.

---

## 1. Desenho da tela diária

A tela deve ser simples de usar, sem parecer um formulário clínico. Os
blocos são independentes, opcionais e expansíveis. O usuário pode registrar
informações ao longo do dia e concluir uma síntese quando quiser.

### 1.1 Estrutura visual

Cabeçalho: data local ("Quinta-feira, 11 de dezembro"), título **Hoje**,
estado de salvamento ("Salvo parcialmente") e progresso ("3 de 8 blocos").
Texto de apoio: *"Registre o que fizer sentido. Você não precisa preencher
tudo."*

| Bloco | Pergunta | Conteúdo |
|---|---|---|
| 01 · Estado geral | Como você avalia seu estado geral neste momento? | Escala de 5 pontos: muito bom, bom, regular, ruim, muito ruim |
| 02 · Emoções | Quais emoções estiveram presentes? | Seleção múltipla (alegria, tranquilidade, ansiedade, tristeza, irritação, medo, solidão, esperança, frustração, entusiasmo, culpa, desânimo); intensidade registrada separadamente para cada emoção |
| 03 · Sono | --- | Duração e qualidade percebida; horários, despertares e detalhes opcionais |
| 04 · Energia e cognição | --- | Energia, velocidade dos pensamentos e concentração (0--10), com descrições específicas para não confundir intensidade com avaliação positiva ou negativa |
| 05 · Comportamentos e funcionamento | O que aconteceu ou mudou no seu comportamento? | Atividade física, socialização, produtividade, evitação, impulsividade, busca por estímulos, compulsão, descanso, autocuidado; frequência, intensidade, duração e contexto opcionais |
| 06 · Acontecimentos e contexto | Algo relevante aconteceu hoje? | Texto livre; cada acontecimento pode ter horário, duração, pessoas envolvidas e impacto percebido |
| 07 · Tratamento e estratégias | Houve alguma mudança relevante no cuidado ou nas estratégias? | Mudança de medicação, consulta ou terapia, estratégia pessoal, mudança de rotina; não repetir diariamente o que não mudou |
| 08 · Reflexão pessoal | Há algo que você queira registrar sobre o seu dia? | Texto livre |

Ação permanente: **Registrar algo agora** --- não é preciso esperar a
síntese diária para registrar uma emoção, um acontecimento ou uma mudança.
Rodapé: *Registro flexível · Sem preenchimento obrigatório · Salvamento
automático.*

Protótipo conceitual (os valores exibidos não são persistidos):

![Tela Hoje --- blocos 01 a 03](<desenho do modelo diario e conceitual longitudinal/visual1.png>)
![Tela Hoje --- blocos 04 a 07](<desenho do modelo diario e conceitual longitudinal/visual2.png>)
![Tela Hoje --- bloco 08 e registro pontual](<desenho do modelo diario e conceitual longitudinal/visual3.png>)

### 1.2 Regras de funcionamento da tela

- **Registro diário não é fotografia de um único instante.** O usuário pode
  indicar se está avaliando o momento atual, o dia inteiro ou um período
  específico.
- **Emoções são simultâneas.** Cada emoção selecionada recebe intensidade
  própria, e não uma intensidade geral.
- **Pensamentos acelerados não são o mesmo que pensamentos intensos.** As
  variáveis precisam de definições claras.
- **Comportamentos precisam de contexto.** Registrar impulsividade sem saber
  quando, em que situação e com qual intensidade gera análises pobres.
- **Tratamentos não precisam ser repetidos diariamente.** Mudanças e
  intervenções são registradas como eventos próprios.
- **A síntese diária não substitui os registros pontuais.** Ela reúne a
  experiência sem apagar a sequência dos acontecimentos.
- **Nenhum controle começa com valor preenchido.** *(Acrescentado na revisão
  v0.2.)* Escalas e controles deslizantes começam vazios; só é salvo o que
  a pessoa efetivamente informou. Um valor padrão salvo seria um dado
  inventado e violaria a regra "ausência não é zero".

---

## 2. Modelo conceitual longitudinal

O modelo separa três coisas, que não devem ser misturadas:

1. **O que a pessoa informou:** registros originais.
2. **O que aconteceu ao longo do tempo:** estados, eventos, mudanças e
   intervenções.
3. **O que o sistema identificou:** relações, tendências e padrões
   derivados.

### 2.1 Visão geral das entidades

| Camada | Conteúdo |
|---|---|
| 1 --- Identidade e organização | Usuário, perfil, preferências |
| 2 --- Experiência registrada | Síntese diária, observações, estados, emoções, métricas, comportamentos, acontecimentos, intervenções |
| 3 --- Inteligência longitudinal | Séries temporais, referências individuais, associações, padrões recorrentes, mudanças de trajetória, relatórios |
| 4 --- Compartilhamento | Consentimentos, permissões, profissionais, auditoria |

A camada profissional será desenvolvida posteriormente, mas o modelo deve
permitir sua inclusão sem reconstruir o núcleo.

![Visão geral das entidades](<desenho do modelo diario e conceitual longitudinal/2.1. Visão geral das entidades.png>)

### 2.2 Relacionamento entre as entidades

![Relacionamento entre as entidades](<desenho do modelo diario e conceitual longitudinal/2.2. Relacionamento entre as entidades.png>)

Leitura do diagrama:

- O usuário possui um perfil; registra observações e eventos; organiza
  sínteses diárias; solicita análises; acompanha intervenções.
- A síntese diária agrupa observações e referencia eventos.
- Uma observação contém entradas de emoção, métrica, comportamento e notas.
- Entradas de emoção, métrica e comportamento apontam para uma definição de
  variável, que utiliza versões de escala.
- Eventos se relacionam com observações e são contextualizados por
  categorias (`context_tags`).
- Intervenções registram suas mudanças como eventos.
- Uma análise produz achados (`findings`); cada achado é fundamentado por
  vínculos de evidência (`evidence_links`), que apontam para observações e
  eventos.

### 2.3 Definição das entidades

| Entidade | Responsabilidade |
|---|---|
| `profiles` | Informações e preferências pessoais, ligadas ao `auth.users` do Supabase |
| `daily_records` | Síntese de um dia, incluindo status de preenchimento |
| `observations` | Unidade temporal de uma informação registrada |
| `emotion_entries` | Emoções identificadas e intensidade |
| `metric_entries` | Valores quantitativos ou escalonados |
| `behavior_entries` | Comportamentos, frequência e intensidade |
| `events` | Acontecimentos com contexto temporal |
| `notes` | Relatos narrativos livres |
| `variable_definitions` | Catálogo de variáveis observadas |
| `scale_versions` | Definições e versões de escalas |
| `context_tags` | Categorias contextuais configuráveis |
| `interventions` | Tratamentos e estratégias acompanhados |
| `analyses` | Execuções de análises longitudinais |
| `findings` | Resultados e observações produzidos |
| `evidence_links` | Registros que sustentam cada resultado |

Uma observação pode conter diferentes tipos de informação, mas não se deve
colocar tudo em uma coluna JSON genérica. Cada tipo preserva seus próprios
atributos e regras.

> **Nota v0.2:** o desenho original listava uma tabela `users`. Com
> Supabase, a identidade já existe em `auth.users`; não se cria uma tabela
> própria de usuários. `profiles` referencia `auth.users`.

### 2.4 Como representar o tempo

Toda informação tem pelo menos duas referências temporais distintas:

- `occurred_at`: quando a experiência aconteceu.
- `recorded_at`: quando a pessoa registrou essa experiência.

Quando a informação representa um intervalo, usam-se também `started_at` e
`ended_at`.

| Informação | Quando aconteceu | Quando foi registrada |
|---|---|---|
| Ansiedade | 10h | 10h15 |
| Acontecimento importante | 14h | 20h |
| Sono | Noite anterior | 8h |
| Reflexão sobre o dia | Durante o dia | 22h |

Isso permite reconstruir a trajetória sem confundir o momento da
experiência com o momento do preenchimento.

### 2.5 Como o sistema transforma registros em compreensão

A inteligência longitudinal não trabalha diretamente sobre respostas
desorganizadas. Ela segue um processo estruturado:

1. Registros originais
2. Normalização temporal
3. Organização por dimensões
4. Séries históricas individuais
5. Comparação com referência pessoal
6. Análise de relações e recorrências
7. Resultados e evidências
8. Apresentação ao usuário
9. Reflexão e contextualização (que gera novos registros, reiniciando o ciclo)

![Como o sistema transforma registros em compreensão](<desenho do modelo diario e conceitual longitudinal/2.5. Como o sistema transforma registros em compreensão.png>)

Exemplo: o sistema pode identificar que, em determinado período, houve
simultaneamente redução da duração do sono, aumento da energia, maior
velocidade dos pensamentos e aumento de certos comportamentos impulsivos.
Mas precisa informar quantos registros sustentam essa observação, em qual
período ela ocorreu e se o padrão já apareceu antes.

**O resultado não é um diagnóstico, mas uma observação longitudinal
verificável.**

### 2.6 Referência individual

Cada pessoa tem uma referência construída a partir do próprio histórico. O
sistema não classifica alguém como fora do padrão só porque está diferente
de uma média populacional.

A referência individual considera: histórico disponível, frequência de
registros, variação habitual, tendências recentes, mudanças persistentes, e
contexto e intervenções registradas.

Deve-se evitar referência prematura: poucos registros não bastam para
estabelecer um padrão confiável.

### 2.7 Regras estruturais obrigatórias

| Regra | Decisão |
|---|---|
| Dados originais | Preservados, mesmo quando houver análises posteriores |
| Correções | Permitidas, mantendo histórico de alterações relevante |
| Ausência de registro | Nunca interpretada como valor zero |
| Escalas | Versionadas e documentadas |
| Tempo | Preservar horário, fuso e duração |
| Análises | Identificar versão do algoritmo e período utilizado |
| Evidências | Todo resultado aponta para seus dados de origem |
| Privacidade | Isolamento por usuário desde o início |
| Compartilhamento | Explícito, granular e revogável |
| Exclusão | Exclusão e políticas de retenção previstas desde a arquitetura |

---

## 3. Como os dois desenhos se conectam

A tela diária alimenta o modelo, mas não determina seus limites.

**Exemplo: a pessoa registra ansiedade.**

| Etapa | O que acontece |
|---|---|
| Tela | Seleciona ansiedade e intensidade 8/10 |
| Modelo | Cria uma observação temporal e uma entrada de emoção |
| Histórico | Relaciona essa entrada ao sono, aos acontecimentos e às demais dimensões do período |
| Inteligência | Compara a ocorrência com o histórico individual e apresenta relações sustentadas pelos registros |

---

## 4. O que está definido

- A organização da tela diária.
- Os três níveis de captura: registros pontuais, síntese diária e
  trajetória.
- As dimensões da experiência.
- A separação entre dados originais e análises derivadas.
- As entidades principais e suas relações.
- A representação temporal.
- A inteligência longitudinal e a referência individual.

## 5. Decisões ainda abertas

| # | Decisão | Proposta (não aprovada) | Status |
|---|---|---|---|
| 1 | Um único registro diário por data ou múltiplas sínteses? | Uma síntese (`daily_record`) por pessoa por data local; registros pontuais são observações vinculadas a ela, sem limite de quantidade | Em aberto |
| 2 | Quais variáveis entram na primeira versão? | Os 8 blocos da tela; decidir se o bloco 07 (tratamento) entra no MVP ou numa fase seguinte | Em aberto |
| 3 | Quais escalas e definições usar? | Definir texto, âncoras e intervalo de cada escala antes da primeira migration | Em aberto |
| 4 | Como representar duração, frequência e intensidade de comportamentos? | Campos tipados opcionais em `behavior_entries` (`frequency`, `intensity`, `duration_minutes`) e intervalo pela observação | Em aberto |
| 5 | Como calcular as primeiras relações e referências individuais? | Começar descritivo (médias, variação e contagem por período) e definir um número mínimo de registros antes de exibir uma referência | Em aberto |
| 6 | O que é "Estado" (camada 2)? | Ver seção 6, item 1 | Em aberto |

## 6. Lacunas identificadas na revisão v0.2

| # | Lacuna | Proposta |
|---|---|---|
| 1 | "Estados" aparecem na camada 2 (imagem 2.1), mas não têm entidade na tabela 2.3 nem no diagrama 2.2 | Representar um estado como uma observação com intervalo (`started_at`/`ended_at`) contendo as entradas correspondentes, sem tabela própria. Alternativa: tabela `state_entries`. Decidir antes da modelagem física |
| 2 | As entradas apontam para `variable_definitions`, não para a versão de escala usada no momento do registro | Cada entrada de emoção, métrica e comportamento guarda `scale_version_id`. Sem isso, não se sabe qual escala estava valendo quando o valor foi registrado |
| 3 | A tabela `users` duplicaria `auth.users` | Usar `auth.users` + `profiles` (já corrigido na seção 2.3) |
| 4 | A regra de correções com histórico não tem entidade | Criar uma tabela de revisões (por exemplo, `record_revisions`) com valor anterior, autor, data e motivo, sujeita à mesma RLS e à política de exclusão |
| 5 | A camada 4 não aparece no diagrama 2.2 | Indicar o ponto de ligação futuro: `share_grants` referencia o proprietário e define categorias e período; `audit_logs` registra os acessos |
| 6 | No diagrama 2.5, a leitura começa em "Resultados e evidências", mas o processo começa em "Registros originais" | Redesenhar o diagrama começando em "Registros originais" (a ordem correta está na seção 2.5) |
| 7 | No protótipo, energia, pensamentos e concentração aparecem com valores pré-preenchidos (4 e 5) | Controles começam vazios (regra acrescentada na seção 1.2) |
| 8 | A intensidade de cada emoção ainda não aparece no protótipo | Desenhar a interação de intensidade depois que a emoção é selecionada |
| 9 | Termos como "compulsão", "impulsividade" e "evitação" podem soar clínicos | Testar formulações descritivas com usuários (ver `05-experiencia-do-produto.md`, princípio de linguagem não patologizante) |
| 10 | "3 de 8 blocos" pode criar pressão para completar tudo | Avaliar em teste de usabilidade; considerar mostrar o que foi registrado em vez de quanto falta |
