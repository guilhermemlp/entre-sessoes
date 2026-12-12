# Entre Sessões

Aplicativo web que liga o paciente ao seu psicólogo ou psiquiatra no intervalo entre as consultas. O paciente faz um registro curto por dia, e o profissional vê um resumo antes de cada sessão.

> **Em desenvolvimento.** Por enquanto, o projeto roda só em ambiente local.

## Por que existe

Entre uma sessão e outra passam dias ou semanas, e boa parte do que aconteceu se perde. Na consulta, o paciente tenta lembrar como dormiu, como esteve o humor e o que queria contar.

O Entre Sessões guarda isso no dia em que acontece. O paciente chega com os assuntos anotados, e o profissional já conhece o período.

## Para quem é

- **Pessoas em acompanhamento** com psicólogo ou psiquiatra.
- **Psicólogos e psiquiatras** que querem preparar a sessão com informações do período.

## Como funciona

1. O profissional cria a conta e gera um link de convite, que pode enviar por WhatsApp ou e-mail. O link vale 14 dias e só pode ser usado uma vez.
2. O paciente abre o link, cria a conta, vê o que será compartilhado e decide se aceita.
3. No primeiro acesso, três telas curtas de boas-vindas explicam o registro e a privacidade, e oferecem um lembrete diário.
4. O paciente registra seus dias, em cerca de 25 segundos cada, e anota o que quer conversar.
5. O profissional abre o resumo antes da sessão.

## O que já dá para fazer

**Paciente**

- Registrar sono, como acordou, humor, energia, ansiedade, remédio e uma frase sobre o dia. Pode pular perguntas e preencher dias das últimas 4 semanas.
- Responder às perguntas extras que o profissional escolheu.
- Guardar anotações "para a sessão" ou "só para mim".
- Criar um lembrete diário na própria agenda, no horário que escolher.
- Ver as próximas sessões e pedir para remarcar ou cancelar. O horário só muda quando o profissional aceita.
- Ver quem acessa seus registros, encerrar o compartilhamento, baixar os dados (planilha ou JSON) e excluir a conta.

**Profissional**

- Começar pelo que importa no dia: pedidos de mudança, próximas sessões, a semana e os pacientes "para olhar" (sem sessão marcada, com sessão passada em aberto ou há 7 dias ou mais sem registrar).
- Ler o resumo de cada paciente: os últimos 28 dias, a comparação com as 2 semanas antes da última sessão e os assuntos que ele quer tratar.
- Escolher e criar perguntas extras para cada paciente.
- Organizar a agenda, com sessões avulsas ou que se repetem.

Funciona no celular e no computador, com tema claro e escuro.

## Boas-vindas e lembrete

As boas-vindas aparecem uma única vez, no primeiro acesso do paciente, com ou sem convite. Dá para voltar e pular.

1. **Um registro curto por dia.** O que é perguntado, quanto tempo leva, e que dá para pular perguntas e preencher dias anteriores.
2. **O que é seu e o que é compartilhado.** Quem vê os registros, pelo nome do profissional quando já existe vínculo, e a diferença entre "para a sessão" e "só para mim".
3. **Quer um lembrete?** Opcional. Também fica em Perfil, para criar depois ou mudar o horário.

**Como o lembrete funciona.** O app não envia avisos. Ele prepara um evento que se repete todos os dias, e quem avisa é a agenda do paciente. Por isso, o lembrete é gratuito e não depende de servidor de notificações.

| Opção | O que acontece |
| --- | --- |
| **Google Agenda** | Abre o Google Agenda com o evento preenchido, para a pessoa salvar. O aviso segue a configuração da agenda dela |
| **iPhone ou outra agenda** | Gera um arquivo `.ics`, formato padrão de agendas como a da Apple e o Outlook, com aviso na hora marcada |

- **O texto é discreto.** O evento se chama "Seu registro de hoje" e não cita terapia, saúde nem o nome do app, porque outras pessoas podem ver a tela ou a agenda.
- **O Google recebe só o nome e o horário do evento**, e apenas se a pessoa escolher essa opção. Nenhum registro é enviado.
- **O primeiro aviso** é no mesmo dia, se o horário ainda não passou. Senão, é no dia seguinte.
- **Para mudar ou parar**, é preciso apagar o evento na própria agenda. O app não consegue alterar um evento que já foi adicionado.

## Privacidade

- **O paciente decide.** Nada é compartilhado antes do aceite, e ele pode encerrar o compartilhamento quando quiser, com efeito imediato. O aceite inclui os registros que ele já tinha feito antes do convite.
- **"Só para mim" é só do paciente.** Essas anotações nunca aparecem para o profissional. A regra é aplicada no banco de dados, não só na tela.
- **As leituras ficam registradas.** O paciente vê quantas vezes o profissional abriu o resumo e quando foi a última.

## O que o app não é

O Entre Sessões não diagnostica, não dispara alertas e não acompanha ninguém em tempo real. Ele apoia o acompanhamento, mas não substitui a consulta.

**Não é um serviço de emergência.** Se precisar de ajuda agora, ligue **188** (CVV, 24 h) ou **192** (SAMU).

## O que falta

- Notificações enviadas pelo próprio app, depois que ele for publicado. Hoje o lembrete usa a agenda do paciente.
- Mensagens entre paciente e profissional.
- Conferência do registro no conselho (CRP ou CRM). Hoje o número é informado no cadastro, mas não é verificado.
- Exclusão de conta pelo próprio profissional.

## Para desenvolver

Feito com Next.js 16, React 19, TypeScript e Supabase (PostgreSQL e autenticação).

**Você precisa de** Node.js (o projeto é desenvolvido na versão 24) e Docker em execução.

```bash
cd app
npm install
npm run db:start              # sobe o Supabase local e aplica as migrações
cp .env.example .env.local
npx supabase status           # mostra a URL e a publishable key
```

Copie os dois valores para `.env.local` e inicie o app:

```bash
npm run dev
```

Ele abre em <http://localhost:3000>.

| Comando, dentro de `app/` | Para que serve |
| --- | --- |
| `npm run typecheck` | Confere os tipos |
| `npm run lint` | Confere o estilo do código |
| `npm test` | Roda os testes unitários |
| `npm run db:test` | Testa as regras de acesso do banco |
| `npm run build` | Gera a versão de produção |
| `npx supabase migration up` | Aplica migrações novas sem apagar os dados |
| `npm run db:reset` | Recria o banco local. **Apaga todos os dados** |

### Onde fica cada coisa

```text
app/
├── src/app/          telas: (public), (paciente) e (profissional)
├── src/components/   componentes compartilhados
├── src/lib/          regras, datas, leitura e gravação de dados
└── supabase/         migrações e testes do banco
```
