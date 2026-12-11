# 10 --- Glossário e critérios de qualidade

**Versão:** 0.2\
**Mudança em relação à v0.1:** "Observação" passou a significar a unidade
temporal de registro, como no modelo do documento 12. Foram incluídos os
termos do modelo diário e longitudinal.

## 1. Glossário

**Registro:** informação inserida pela pessoa.

**Síntese diária:** organização dos registros de uma data local
(`daily_records`). Reúne a experiência do dia sem apagar a sequência dos
registros pontuais.

**Registro pontual:** registro feito a qualquer momento do dia ("Registrar
algo agora"), sem esperar a síntese diária.

**Observação:** unidade temporal de registro (`observations`). Cada vez que
a pessoa registra algo, cria-se uma observação, que contém uma ou mais
entradas de emoção, métrica, comportamento ou nota.

**Entrada:** valor específico dentro de uma observação, por exemplo,
ansiedade com intensidade 8 ou energia 4/10.

**Estado:** condição que durou um período (por exemplo, "agitado durante a
tarde"), com início e fim. Forma de representação ainda em aberto.

**Comportamento:** ação ou mudança de funcionamento registrada, com
frequência, intensidade, duração e contexto opcionais.

**Evento (acontecimento):** acontecimento ou contexto relatado, com
referência temporal.

**Intervenção:** tratamento ou estratégia acompanhada ao longo do tempo
(medicação, terapia, estratégia pessoal, mudança de rotina). Suas mudanças
são registradas como eventos.

**Métrica:** variável com definição, tipo, unidade ou escala.

**Definição de variável:** item do catálogo de variáveis registráveis
(`variable_definitions`).

**Versão de escala:** definição versionada de uma escala, com intervalo e
âncoras (`scale_versions`). Cada entrada guarda a versão usada no momento
do registro.

**`occurred_at` / `recorded_at`:** quando a experiência aconteceu e quando
a pessoa a registrou. São informações distintas e ambas são preservadas.

**Análise longitudinal:** análise de observações distribuídas no tempo.

**Associação:** relação estatística ou descritiva entre variáveis; não
implica causalidade.

**Referência individual (linha de base pessoal):** referência calculada a
partir do histórico da própria pessoa, considerando variação habitual,
tendências e contexto, e exibida só quando houver dados suficientes. Não
usa médias populacionais.

**Dado derivado:** resultado calculado a partir de registros originais.

**Análise:** uma execução de cálculo sobre um período, com método e versão
identificados (`analyses`).

**Achado (finding):** resultado produzido por uma análise, como uma
associação, padrão recorrente ou mudança de trajetória. É uma observação
longitudinal verificável, nunca um diagnóstico.

**Evidência:** vínculo entre um achado e os registros que o sustentam
(`evidence_links`).

**Compartilhamento granular:** autorização limitada a destinatário,
categoria, período e finalidade.

**RLS:** Row Level Security, mecanismo do PostgreSQL/Supabase para
restringir linhas acessíveis conforme políticas.

**PWA:** Progressive Web App, aplicação web que pode oferecer
experiência instalável.

**SaMD:** Software as a Medical Device; enquadramento regulatório que
pode ser relevante dependendo da finalidade e funções do software.

## 2. Critérios de qualidade do produto

-   O registro deve ser compreensível sem treinamento.
-   Campos opcionais devem ser realmente opcionais.
-   Nenhum controle começa com valor preenchido; só é salvo o que a pessoa
    informou.
-   Dados ausentes devem ser tratados corretamente.
-   O usuário deve conseguir localizar registros antigos.
-   Gráficos devem indicar período e quantidade de dados.
-   Análises devem declarar limitações.
-   Resultados calculados devem ser distinguíveis de relatos.
-   O compartilhamento deve mostrar exatamente o que será exposto.
-   A revogação deve interromper acessos futuros conforme o modelo
    definido.
-   A interface deve funcionar em telas pequenas e grandes.

## 3. Critérios técnicos

-   TypeScript sem erros de tipo.
-   Lint e build executáveis no pipeline.
-   Migrations versionadas.
-   RLS habilitado em tabelas expostas.
-   Testes de isolamento entre usuários.
-   Nenhuma chave privilegiada no cliente.
-   Segredos ausentes do Git.
-   Backup e restauração testados antes de produção.
-   Logs sem conteúdo sensível desnecessário.
-   Dependências fixadas e lockfile versionado.

## 4. Critérios de análise

-   Mostrar amostra e período.
-   Não converter ausência em zero.
-   Não inferir causalidade a partir de correlação.
-   Não produzir conclusões clínicas automáticas.
-   Documentar método e versão.
-   Tratar alterações de escala sem reinterpretar o passado.
-   Todo achado aponta para os registros que o sustentam.
-   Informar quantos registros sustentam o achado, o período e se o padrão
    já apareceu antes.
-   Não exibir referência individual antes do mínimo de registros
    definido.
-   Preservar a diferença entre quando algo aconteceu e quando foi
    registrado.

## 5. Critério de prontidão para produção

A aplicação não deve receber dados reais de usuários até que: -
autenticação e recuperação de conta estejam testadas; - políticas de
acesso tenham sido revisadas; - testes de isolamento tenham passado; -
política de privacidade e termos estejam preparados; - backups e
restauração estejam validados; - tratamento de incidentes esteja
definido; - fornecedores e fluxo de dados estejam documentados; -
requisitos legais e regulatórios aplicáveis tenham sido avaliados.
