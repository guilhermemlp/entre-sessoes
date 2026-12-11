# 11 --- Especificação do MVP e fluxos

**Versão:** 0.2\
**Status:** escopo do MVP proposto pelo responsável; decisões estruturais
registradas em `07-decisoes-tecnicas.md` (D-018). Blocos de registro e
modelo de dados alinhados ao
[`12-modelo-diario-e-longitudinal.md`](12-modelo-diario-e-longitudinal.md).

> **Mudança em relação à v0.1:** a lista de blocos (seção 3) passou a seguir
> o protótipo da tela Hoje do documento 12, e a tabela do modelo (seção 4)
> passou a seguir o `03-modelo-de-dados.md` v0.2. Na v0.1, `observations`
> significava texto livre; agora é a unidade temporal de registro, e o
> texto livre fica em `notes`.

## 1. MVP --- primeira versão do produto

A primeira versão deve provar uma coisa: **transformar registros cotidianos
em uma compreensão organizada da própria trajetória emocional e
comportamental.**

Não vamos começar pelo painel profissional, IA, previsão de crises ou
integrações com relógios.

O MVP terá cinco módulos:

| Módulo | Funcionalidade |
|---|---|
| Conta | Cadastro, login, recuperação de acesso e perfil |
| Hoje | Registro cotidiano de informações pessoais |
| Histórico | Consulta dos registros anteriores em linha do tempo |
| Análises | Gráficos, tendências e relações entre variáveis |
| Relatórios | Resumo organizado para reflexão e eventual consulta profissional |

## 2. Fluxo principal do usuário

1. **Criar conta e configurar perfil.** Preferências básicas, fuso horário
   e configurações iniciais.
2. **Abrir a tela Hoje.** Visualizar o estado do registro atual e iniciar
   ou continuar o preenchimento.
3. **Registrar o dia ou um momento.** Preencher os blocos que fizerem
   sentido na síntese diária, ou usar "Registrar algo agora" para registrar
   uma emoção, um acontecimento ou uma mudança assim que acontecer.
4. **Salvar.** Salvamento automático e parcial; o registro pode ser editado
   e complementado depois, com histórico de correções.
5. **Consultar histórico.** Visualizar dias anteriores, identificar
   mudanças e comparar períodos.
6. **Explorar análises.** Consultar tendências e associações entre
   variáveis, sem apresentar correlações como causas, sempre com o número de
   registros que sustentam cada resultado.
7. **Gerar relatório.** Selecionar um período e gerar um resumo dos dados
   registrados.

## 3. O que registrar inicialmente

Blocos da tela Hoje (detalhes no documento 12, seção 1):

| Bloco | Dados |
|---|---|
| 01 · Estado geral | Avaliação geral em escala de 5 pontos |
| 02 · Emoções | Uma ou várias emoções, cada uma com intensidade própria |
| 03 · Sono | Duração e qualidade percebida; horários e despertares opcionais |
| 04 · Energia e cognição | Energia, velocidade dos pensamentos e concentração |
| 05 · Comportamentos e funcionamento | Atividades, impulsividade e hábitos relevantes, com frequência, intensidade, duração e contexto opcionais |
| 06 · Acontecimentos e contexto | Eventos que marcaram o dia, com horário, pessoas envolvidas e impacto percebido |
| 07 · Tratamento e estratégias | Mudanças de medicação, consultas, estratégias pessoais e rotina --- **inclusão no MVP em aberto** |
| 08 · Reflexão pessoal | Texto livre para contextualizar |

Regras importantes: campos opcionais, emoções simultâneas, escalas
consistentes e versionadas, nenhum controle pré-preenchido, registros
editáveis e nenhuma obrigação de preencher tudo diariamente.

Não quero transformar o produto em um questionário clínico extenso. O
preenchimento precisa ser simples o suficiente para ser sustentável.

## 4. Modelo inicial de dados

Proposta para o PostgreSQL do Supabase. Os campos estão em
`03-modelo-de-dados.md`.

| Tabela | Responsabilidade |
|---|---|
| `profiles` | Dados complementares do usuário (ligados a `auth.users`) |
| `daily_records` | Síntese de cada dia, com status de preenchimento |
| `observations` | Unidade temporal de cada registro |
| `emotion_entries` | Emoções e intensidade |
| `metric_entries` | Valores de métricas e escalas |
| `behavior_entries` | Comportamentos com frequência, intensidade e duração |
| `notes` | Textos livres |
| `events` | Acontecimentos registrados |
| `context_tags` | Categorias de contexto |
| `interventions` | Tratamentos e estratégias (se o bloco 07 entrar no MVP) |
| `variable_definitions` | Catálogo das variáveis |
| `scale_versions` | Versões das escalas |
| `analyses` | Execuções de análises |
| `findings` | Resultados produzidos |
| `evidence_links` | Registros que sustentam cada resultado |

**Decisão estrutural (D-008):** os dados originais são preservados
separadamente das análises derivadas. Isso permite recalcular análises no
futuro sem alterar os registros históricos.

**Proposta (em aberto):** cada síntese diária pertence a um usuário e a uma
data, com apenas uma síntese por dia. Dentro dela, o usuário pode adicionar
quantos registros pontuais, emoções, notas e acontecimentos quiser. O
documento 12 ainda lista essa questão como aberta.

## 5. Regras técnicas que já podemos estabelecer

- Todo dado pessoal terá vínculo explícito com `user_id`.
- RLS será obrigatória nas tabelas acessíveis pelo cliente.
- Nenhum usuário poderá consultar ou modificar dados de outro.
- Toda informação guarda quando aconteceu (`occurred_at`) e quando foi
  registrada (`recorded_at`), com o fuso horário.
- Escalas e definições terão versionamento, e cada entrada guarda a versão
  usada.
- Dados não preenchidos serão tratados como ausentes, nunca como zero.
- O usuário poderá editar, exportar e solicitar exclusão dos próprios
  dados.
- As análises deverão indicar quantidade de registros, período e
  limitações, e apontar para os registros que as sustentam.

## 6. Ordem de implementação

Escopo inicial proposto:

1. Fundação Next.js + TypeScript + Supabase (Next.js ainda pendente de
   confirmação no doc 07).
2. Autenticação e isolamento de usuários.
3. Estrutura inicial do banco e políticas RLS.
4. Tela Hoje e primeiro registro funcional.
5. Histórico e edição de registros.
6. Gráficos e análises básicas.
7. Exportação de relatórios.

Antes do passo 3, fechar as decisões que bloqueiam o modelo (doc 07, seção
4, itens 1 a 6).
