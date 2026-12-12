# Entre Sessões

Aplicativo web que liga o paciente ao seu psicólogo ou psiquiatra no intervalo entre as consultas. O paciente faz um registro curto por dia, e o profissional vê um resumo antes de cada sessão.

> **Em desenvolvimento.** Há uma versão de testes no ar, só com contas fictícias. Não use com pacientes reais.

## Por que existe

Entre uma sessão e outra passam dias ou semanas, e boa parte do que aconteceu se perde. Na consulta, o paciente tenta lembrar como dormiu, como esteve o humor e o que queria contar.

O Entre Sessões guarda isso no dia em que acontece. O paciente chega com os assuntos anotados, e o profissional já conhece o período.

## Para quem é

- **Pessoas em acompanhamento** com psicólogo ou psiquiatra.
- **Psicólogos e psiquiatras** que querem preparar a sessão com informações do período.

## Como funciona

1. O profissional cria a conta, confirma o e-mail com um código e gera um link de convite, que pode enviar por WhatsApp ou e-mail. O link vale 14 dias e só pode ser usado uma vez.
2. O paciente abre o link, cria a conta, vê o que será compartilhado e decide se aceita.
3. No primeiro acesso, três telas curtas de boas-vindas explicam o registro e a privacidade, e oferecem um lembrete diário.
4. O paciente registra seus dias, em cerca de 25 segundos cada, e anota o que quer conversar.
5. O profissional abre o resumo antes da sessão.

## O que já dá para fazer

**Paciente**

- Registrar sono, como acordou (de 1 a 5), humor, energia, ansiedade, remédio e escrever livremente sobre o dia (até 5.000 caracteres). Pode pular perguntas e ver, editar ou preencher dias das últimas 4 semanas.
- Responder às perguntas extras que o profissional escolheu.
- Guardar anotações "para a sessão" ou "só para mim".
- Criar um lembrete diário na própria agenda, no horário que escolher.
- Ver as próximas sessões e pedir para remarcar ou cancelar. O horário só muda quando o profissional aceita.
- Ser avisado, ao abrir o app, quando o profissional muda a sessão ou responde um pedido.
- Trocar mensagens de texto com o profissional.
- Ver quem acessa seus registros, encerrar o compartilhamento, baixar os dados (planilha ou JSON) e excluir a conta.

**Profissional**

- Começar pelo que importa no dia: pedidos de mudança, próximas sessões, a semana e os pacientes "para olhar" (sem sessão marcada, com sessão passada em aberto ou há 7 dias ou mais sem registrar).
- Ler o resumo de cada paciente: os últimos 28 dias, a comparação com as 2 semanas antes da última sessão e os assuntos que ele quer tratar.
- Escolher e criar perguntas extras para cada paciente.
- Organizar a agenda, com sessões avulsas ou que se repetem, e registrar cada sessão como realizada, falta ou cancelada. Dá para desfazer.
- Marcar várias sessões futuras por paciente, escolher quanto cada uma dura e ser avisado quando o horário já está ocupado.
- Ver a agenda no Google Agenda ou em outro calendário (veja abaixo).
- Salvar o resumo de um paciente em PDF, pela impressão do navegador.
- Trocar mensagens com cada paciente, pela ficha dele.
- Ligar a verificação em duas etapas, com um aplicativo autenticador.
- Remover um paciente do painel e excluir a própria conta. Nos dois casos, a conta e os dados do paciente continuam com ele.

Os dois podem mudar nome, e-mail e senha em Perfil, e criar outra senha se esquecerem a atual.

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

## Agenda em outro calendário

Em Perfil, o profissional cria um endereço secreto e o cola no Google Agenda ("Outras agendas", "Do URL") ou em outro aplicativo que assine calendários.

- **É só de leitura.** O que for mudado no outro calendário não volta para o app.
- **Sem nomes.** Os eventos não levam o nome do paciente, o título nem a anotação do compromisso. Dá para incluir as iniciais, se o profissional quiser.
- **Quem tem o endereço vê os horários.** Criar um novo endereço ou desligar encerra o anterior.
- **A atualização não é imediata.** Quem decide quando buscar de novo é o outro calendário. O Google pode levar até um dia.

## Mensagens

Cada compartilhamento tem uma conversa, só de texto. O paciente abre pelo menu, e o profissional, pela ficha do paciente. Um número mostra as não lidas.

- **Não é um canal de emergência.** Um aviso fixo diz que a resposta pode demorar e mostra o 188 e o 192.
- **Sem cobrança por resposta.** O app não mostra "online", "digitando" nem "visto".
- **O que foi enviado fica.** Não dá para editar nem apagar, para os dois verem sempre a mesma conversa.
- **Quando o compartilhamento termina**, ninguém envia mais nada. O paciente continua lendo, e o profissional perde o acesso. Um novo convite começa outra conversa.
- **As mensagens novas aparecem** em até 10 segundos com a conversa aberta, ou ao voltar para o app. Ainda não há aviso no celular.

## Privacidade

- **O paciente decide.** Nada é compartilhado antes do aceite, e ele pode encerrar o compartilhamento quando quiser, com efeito imediato. O aceite inclui os registros que ele já tinha feito antes do convite.
- **"Só para mim" é só do paciente.** Essas anotações nunca aparecem para o profissional. A regra é aplicada no banco de dados, não só na tela.
- **As mensagens são só dos dois.** Nenhum outro usuário do app consegue abrir a conversa, e essa regra também é aplicada no banco. Elas não têm criptografia de ponta a ponta.
- **As leituras ficam registradas.** O paciente vê quantas vezes o profissional abriu o resumo e quando foi a última.

## Segurança da conta

- **O e-mail é confirmado no cadastro**, com um código de 6 números.
- **Trocar o e-mail pede dois códigos**, um no endereço atual e outro no novo. Trocar a senha desconecta os outros aparelhos e avisa por e-mail. Se faz mais de um dia que a pessoa entrou, pede um código antes.
- **Com a verificação em duas etapas ligada**, o banco recusa qualquer leitura ou gravação feita só com a senha, mesmo fora do app. Ao ligar, aparece uma chave para guardar: é com ela que se configura outro celular se o primeiro for perdido.
- **O navegador só conversa com o próprio app.** Uma política de segurança impede carregar ou enviar dados para outros sites.

## O que o app não é

O Entre Sessões não diagnostica, não dispara alertas e não acompanha ninguém em tempo real. Ele apoia o acompanhamento, mas não substitui a consulta.

**Não é um serviço de emergência.** Se precisar de ajuda agora, ligue **188** (CVV, 24 h) ou **192** (SAMU).

## O que falta

- Notificações enviadas pelo próprio app, depois que ele for publicado. Hoje o lembrete usa a agenda do paciente.
- Confirmar com um profissional ou com o conselho, antes do uso com pacientes reais, se o profissional pode perder o acesso à conversa quando o compartilhamento termina, por causa das regras de guarda de registros.
- Conferência do registro no conselho (CRP ou CRM). Hoje o número é informado no cadastro, mas não é verificado.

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

Ele abre em <http://localhost:3000>. Os e-mails do ambiente local, com os códigos, chegam em <http://localhost:54324>.

Depois de mudar `supabase/config.jsonc` ou os modelos de e-mail, reinicie o Supabase local com `npx supabase stop` e `npx supabase start`. Os dados ficam.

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
