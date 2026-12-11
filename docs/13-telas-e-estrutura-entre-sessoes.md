# 13 --- Telas e estrutura inicial: Entre Sessões

**Versão:** 0.1\
**Data:** 11/12/2026\
**Status:** a direção Entre Sessões foi **decidida** em 11/12/2026
(D-019, doc 07). Telas, rotas e modelo seguem como proposta até
aprovação explícita.\
**Origem:** protótipo interativo `prototipo/index.html` e
as conversas de 11/12/2026 que levaram a ele.

## 1. O que este documento faz

Descreve as telas da primeira versão do produto, a navegação, as rotas,
o modelo de dados mínimo e a ordem de construção, para a direção chamada
**Entre Sessões**: a pessoa faz um registro diário curto e o profissional
que a acompanha vê um resumo antes de cada consulta.

Aproveita os princípios dos documentos 00 a 12 que valem para essa
direção (seção 2) e aponta onde ela diverge deles (seção 3).

## 2. O que vem dos documentos 00 a 12

| Ponto | Origem | Como entra aqui |
|---|---|---|
| PWA, Next.js + TypeScript, Supabase, monólito modular | D-002, D-003, doc 02 | Mesma base técnica, para paciente e profissional |
| RLS em toda tabela, isolamento por usuário | D-015, doc 04 | Vale também para o vínculo com o profissional |
| `occurred_at` e `recorded_at` | D-007 | O registro guarda o dia a que se refere e quando foi feito. Registro feito 2 ou mais dias depois aparece marcado para o profissional |
| Registro depois da meia-noite pertence ao dia vivido | Doc 03, seção 2 | "Ontem" e "Outro dia" na tela Hoje |
| Ausência nunca é zero | D-010 | Dia sem registro aparece como lacuna, não como valor baixo |
| Nenhum controle começa preenchido | Doc 12, seção 1.2 | **Muda o protótipo**: hoje ele repete os valores do último registro. A versão real começa vazia |
| Salvamento automático | D-017 | **Muda o protótipo**: cada toque salva; o botão "Salvar" sai |
| Escalas versionadas | D-011 | Pergunta extra já respondida pode mudar de texto, não de tipo. Mudar o tipo cria uma pergunta nova |
| Correções com histórico | D-009 | Tabela de revisões, como no doc 03 |
| Comparação com a própria pessoa, não com média populacional | D-014 | O resumo compara "desde a última sessão" com "as 2 semanas antes" |
| Todo resultado aponta para os registros de origem | D-013 | Cada número do resumo abre os dias que o sustentam |
| Compartilhamento explícito, granular e revogável; auditoria | D-015, doc 04 | O vínculo com o profissional é um consentimento que a pessoa vê e encerra |
| Texto livre nunca vai para logs nem analytics | Doc 03, doc 04 | Vale para anotações e "o que marcou o dia" |
| Sem diagnóstico, previsão nem alerta | Doc 00, seção 7 | Mantido. Não há pergunta sobre autolesão |
| Linguagem não patologizante | Doc 05 | Mantido nas perguntas e nos rótulos |

## 3. Onde esta direção diverge dos documentos 00 a 12

| Tema | Documentos 00 a 12 | Entre Sessões | Por quê |
|---|---|---|---|
| Ordem | Produto pessoal primeiro; profissional na fase 4 | Profissional e paciente juntos desde a primeira versão | Quem paga é o profissional; o valor está no resumo antes da sessão |
| Tamanho do registro | Oito blocos opcionais, emoções simultâneas, comportamentos com frequência e duração | Núcleo fixo de uns 25 segundos, mais perguntas escolhidas pelo profissional | Registro curto é o que se sustenta todo dia |
| O que a pessoa vê | Histórico, análises e relatórios pessoais | Os próprios registros, sem gráficos nem pontuações | Evita transformar o app em autoavaliação; o espaço de interpretação é a sessão |
| Quem define as perguntas | Catálogo do sistema | Catálogo do sistema mais a lista própria de cada profissional | Cada acompanhamento pede coisas diferentes |

O modelo de dados do doc 03 comporta as duas direções. As perguntas do
profissional cabem em `variable_definitions` e `scale_versions`, com um
dono (`owner_id`) quando não forem do sistema.

**Decidido (D-019, 11/12/2026):** seguir o Entre Sessões, com paciente e
profissional desde a primeira versão. Os documentos 00 a 12 continuam
valendo para princípios, segurança e modelo de dados; a ordem de fases
do doc 01 e o escopo de registro do doc 11 passam a ser referência para
uma fase posterior.

## 4. Princípios de tela

1. **Paciente no celular, profissional em qualquer tela.** O app do
   paciente é pensado para celular. O painel é pensado para computador e
   precisa funcionar bem no celular para leitura.
2. **Uma coisa por tela.** O paciente registra; o profissional lê. A
   configuração não aparece no meio do resumo.
3. **Ajuda sempre à mão.** CVV 188 e SAMU 192 aparecem no app do paciente,
   com o aviso de que o app não é acompanhado em tempo real.
4. **O que está salvo fica claro.** Estado de salvamento visível ("Salvo
   às 21:14").
5. **Nada de pressão.** Sem sequência de dias, sem pontuação, sem "faltam
   3 blocos".
6. **Toque confortável e acessível.** Alvos de 44 px ou mais, contraste
   adequado, nada comunicado só por cor.

## 5. Telas do paciente

Navegação por abas embaixo: **Hoje · Para a sessão · Meus registros ·
Conta**.

| # | Tela | O que faz | Estados a desenhar |
|---|---|---|---|
| P1 | Convite | Abre pelo link do profissional. Diz quem convidou, o que o app faz e o que o profissional vai ver | Convite expirado, já usado, inválido |
| P2 | Criar conta | E-mail com link de acesso ou senha | E-mail já cadastrado |
| P3 | Consentimento | Lista exatamente o que o profissional vê (registros diários, anotações "para a sessão") e o que não vê (anotações "só para mim"). Aceite registrado com versão | Recusa: a conta existe, mas sem vínculo |
| P4 | Primeiros passos | Horário do lembrete, permissão de notificação, como instalar na tela inicial (instrução própria para iPhone) | Notificação negada |
| P5 | Hoje | Data, próxima sessão, escolha do dia (hoje, ontem, outro), núcleo, perguntas extras, "algo marcou o dia?". Salva a cada toque | Vazio, parcial, completo, dia antigo, sem conexão, erro ao salvar |
| P6 | Para a sessão | Anotar assunto, marcar "só para mim", ver, editar e apagar | Lista vazia |
| P7 | Meus registros | Lista de dias com o que foi registrado, sem gráficos. Abre um dia para corrigir | Dia sem registro, registro corrigido |
| P8 | Conta | Lembrete, dados pessoais, sair | --- |
| P9 | Compartilhamento | Com quem os dados são compartilhados, desde quando, o que entra. Encerrar o vínculo | Vínculo encerrado |
| P10 | Meus dados | Exportar tudo; excluir a conta, com confirmação e explicação do que acontece | Exclusão em andamento |
| P11 | Ajuda agora | CVV 188, SAMU 192, aviso de que o app não acompanha em tempo real | --- |

**Núcleo do registro (P5):** horas de sono, como acordou (3 pontos),
humor, energia e ansiedade (1 a 5, cada ponto com uma palavra), remédio
(tomei, esqueci, não uso) e uma frase opcional. Perguntas extras: escala
de 1 a 5 ou sim/não. Todos os controles começam vazios.

## 6. Telas do profissional

Navegação lateral (no celular, lista e depois paciente): **Pacientes ·
Perguntas · Conta**. Dentro de um paciente, abas: **Resumo · Registros ·
Perguntas · Sessões**.

| # | Tela | O que faz | Estados a desenhar |
|---|---|---|---|
| R1 | Cadastro | Nome, conselho e número (CRP, CRM), e-mail, termo de uso | Verificação pendente |
| R2 | Pacientes | Lista ordenada pela próxima sessão, busca, adesão nos últimos 28 dias, situação do convite | Nenhum paciente ainda (estado vazio que leva a R3) |
| R3 | Convidar paciente | Nome, data da próxima sessão, perguntas extras iniciais. Gera link e QR para enviar por WhatsApp ou e-mail | Convite pendente, reenviar, cancelar |
| R4 | Paciente › Resumo | Números principais, "quer falar sobre", mapa de 28 dias, comparação com as 2 semanas antes, o que marcou os dias, copiar resumo, marcar sessão como feita | Sem registros desde a última sessão; vínculo encerrado |
| R5 | Paciente › Registros | Dia a dia, com o que foi respondido e quando foi preenchido. É o destino de cada número do resumo | Dia corrigido, preenchido depois |
| R6 | Paciente › Perguntas | Marcar quais perguntas da lista o paciente responde; tempo estimado do registro | --- |
| R7 | Paciente › Sessões | Marcar a próxima sessão (data, horário e repetição: toda semana, a cada 2 semanas ou sem repetição), desmarcar, marcar sessão como feita e ver as sessões feitas. Com repetição, a próxima data é sugerida ao marcar uma sessão como feita. Define o período "desde a última sessão", e o paciente vê data e horário no app | Sem sessão marcada; data passada sem marcar se aconteceu ("Ela aconteceu?" com "Sim" e "Remarcar"); sessão hoje |
| R8 | Perguntas | A lista própria: criar, editar o texto, remover e restaurar | Lista vazia |
| R9 | Conta | Perfil, assinatura, sair | Assinatura vencida |

O painel não envia alertas nem sugere acompanhamento em tempo real.

## 7. Rotas (Next.js, App Router)

``` text
src/app/
├── (public)/
│   ├── page.tsx                      # apresentação
│   ├── entrar/page.tsx               # login de paciente e profissional
│   └── convite/[token]/page.tsx      # P1 → P2 → P3
├── (paciente)/                       # layout com abas embaixo
│   ├── hoje/page.tsx                 # P5
│   ├── sessao/page.tsx               # P6
│   ├── registros/page.tsx            # P7
│   ├── registros/[data]/page.tsx     # P7, um dia
│   └── conta/
│       ├── page.tsx                  # P8
│       ├── compartilhamento/page.tsx # P9
│       └── dados/page.tsx            # P10
└── (profissional)/                   # layout com navegação lateral
    └── painel/
        ├── page.tsx                  # R2
        ├── convidar/page.tsx         # R3
        ├── perguntas/page.tsx        # R8
        ├── conta/page.tsx            # R9
        └── pacientes/[id]/
            ├── page.tsx              # R4
            ├── registros/page.tsx    # R5
            ├── perguntas/page.tsx    # R6
            └── sessoes/page.tsx      # R7
```

O papel (paciente ou profissional) vem do banco, não de metadado editável
pelo usuário (doc 04, seção 2). Uma mesma pessoa pode, no futuro, ter os
dois papéis.

## 8. Modelo de dados mínimo

Subconjunto do doc 03, com o que esta direção acrescenta.

| Tabela | Para quê | Relação com o doc 03 |
|---|---|---|
| `profiles` | Nome, fuso, horário do lembrete, papel | Igual |
| `professional_profiles` | Conselho, número, verificação | Igual (camada 4) |
| `care_links` | Vínculo profissional ↔ paciente: situação, datas, versão do consentimento | É o `professional_patient_links` |
| `share_grants` | O que o profissional vê, desde quando, revogação | Igual |
| `invites` | Token, validade, quem convidou, uso | Novo |
| `sessions` | Sessões marcadas e feitas, por vínculo | Novo |
| `daily_records` | Um por pessoa por data local, com `recorded_at` | Igual |
| `metric_entries` | Um valor por variável no dia, com `scale_version_id` | Igual |
| `variable_definitions` + `scale_versions` | Núcleo do sistema e perguntas de cada profissional (`owner_id`) | Igual, mais o dono |
| `link_questions` | Quais perguntas cada paciente responde, desde quando | Novo |
| `notes` | Anotações: "para a sessão" ou "só para mim", e a frase do dia | Igual, com um tipo |
| `record_revisions` | Histórico de correções | Igual |
| `audit_logs` | Leitura do profissional, concessão, revogação | Igual |

Fora desta primeira versão: `observations` com registro pontual,
`emotion_entries`, `behavior_entries`, `events` estruturados,
`interventions`, `analyses`, `findings`, `evidence_links`. O resumo do
profissional é calculado na hora a partir dos registros; a evidência de
cada número é a lista dos dias que ele usa.

## 9. Ordem de construção

Cada passo termina com algo que funciona de ponta a ponta.

1. **Fundação:** Next.js, TypeScript, Supabase local, autenticação, papéis,
   RLS com teste de leitura cruzada entre dois usuários, PWA básica.
2. **Convite e vínculo:** R3 → P1 → P2 → P3. Consentimento registrado.
3. **Hoje:** P5 com salvamento automático, núcleo fixo, dias anteriores.
4. **Resumo:** R4 e R5, lendo só o que o consentimento permite, com
   auditoria de leitura.
5. **Perguntas:** R8 e R6, com versão de escala.
6. **Para a sessão:** P6, separando "só para mim" no banco, não só na
   tela.
7. **Sessões:** R7, que define o período do resumo.
8. **Lembrete diário:** notificação da PWA (no iPhone, só com o app
   instalado na tela inicial).
9. **Direitos da pessoa:** P7, P9 e P10 (corrigir, encerrar vínculo,
   exportar, excluir).

Antes de usuários reais: revisão jurídica (LGPD, dados de saúde),
teste de restauração de backup e revisão das políticas RLS (doc 04,
seção 11).

## 10. Decisões em aberto

1. A pessoa pode usar o app sem profissional?
2. ~~Login: link por e-mail, senha ou os dois.~~ Decidido: senha ou código
   de 6 números por e-mail, sem link (D-021). O login só termina quando a
   pessoa toca em "Sair da conta"; fechar o app não desloga (D-020).
3. O profissional vê a frase "algo marcou o dia?" por padrão ou só se o
   paciente permitir?
4. Âncoras exatas das escalas do núcleo (doc 07, pendência 4).
5. Hospedagem (doc 07, pendência 11).
6. Nome e identidade visual ("Entre Sessões" é nome de trabalho).
