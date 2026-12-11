# 05 --- Experiência do produto

**Versão:** 0.2\
**Status:** princípios, fluxo e protótipo conceitual da tela Hoje
definidos (ver [`12-modelo-diario-e-longitudinal.md`](12-modelo-diario-e-longitudinal.md),
seção 1); demais telas ainda sem wireframe.

## 1. Experiência prioritária

A primeira experiência será pessoal, mobile-first e acessível pelo
navegador ou instalada como PWA.

A pessoa deve conseguir registrar algo relevante sem precisar preencher
todos os campos disponíveis.

## 2. Navegação inicial proposta

-   Hoje
-   Histórico
-   Análises
-   Relatórios
-   Conta e configurações

Nomes alinhados aos módulos do MVP no documento 11. A v0.1 usava
"Relações" para a área que o 11 chama de "Análises".

A navegação deve ser simples e não antecipar módulos profissionais que
ainda não existem.

## 3. Fluxo principal

1.  A pessoa entra na conta.
2.  Acessa a área Hoje e vê o que já foi registrado no dia.
3.  Registra os blocos que fizerem sentido, na ordem que quiser.
4.  A qualquer momento do dia, usa "Registrar algo agora" para uma
    emoção, um acontecimento ou uma mudança, sem esperar a síntese.
5.  O salvamento é automático e parcial; nada precisa ser concluído.
6.  Consulta o histórico e, quando houver dados suficientes, explora
    análises e relatórios.

## 3.1 Tela Hoje

Protótipo conceitual com oito blocos independentes, opcionais e
expansíveis: estado geral, emoções, sono, energia e cognição,
comportamentos e funcionamento, acontecimentos e contexto, tratamento e
estratégias (inclusão no MVP em aberto) e reflexão pessoal. Detalhes e
imagens no documento 12, seção 1.

Regras da tela:

-   O registro não é a fotografia de um instante: a pessoa indica se
    avalia o momento atual, o dia inteiro ou um período.
-   Emoções são simultâneas; cada uma recebe intensidade própria.
-   Variáveis parecidas têm definições distintas (por exemplo,
    pensamentos acelerados não são pensamentos intensos).
-   Comportamentos aceitam contexto: quando, em que situação e com que
    intensidade.
-   Tratamentos não são repetidos diariamente; só as mudanças são
    registradas.
-   A síntese diária não substitui os registros pontuais.
-   Nenhum controle começa com valor preenchido.

Pontos a validar com usuários:

-   Termos como "compulsão", "impulsividade" e "evitação" podem soar
    clínicos; testar formulações descritivas.
-   O indicador de progresso ("3 de 8 blocos") pode criar pressão para
    completar tudo; considerar mostrar o que foi registrado em vez de
    quanto falta.

## 4. Princípios de registro

-   Baixa fricção.
-   Campos opcionais quando possível.
-   Linguagem descritiva e não patologizante.
-   Não exigir registro diário perfeito.
-   Permitir corrigir informações.
-   Mostrar claramente o que foi salvo.
-   Diferenciar ausência de informação de uma resposta neutra.
-   Evitar induzir respostas por meio de rótulos carregados.

## 5. Histórico

O histórico deve permitir: - navegação por datas; - filtros por
dimensão; - comparação de períodos; - identificação de dias sem
registro; - acesso ao contexto original; - distinção entre dado relatado
e cálculo; - ordenação pelo momento em que a experiência aconteceu, não
pelo momento do preenchimento; - indicação de registros corrigidos.

## 6. Visualizações e relatórios

As visualizações devem priorizar compreensão, não ornamentação. Mostrar
período, quantidade de observações e eventuais lacunas. Evitar gráficos
que pareçam conclusivos quando a amostra é pequena.

Cada resultado deve permitir ir até os registros que o sustentam e
informar quantos são, o período e se o padrão já apareceu antes.

Relatórios devem ser revisáveis antes de exportar ou compartilhar. O
usuário deve saber exatamente quais informações estão incluídas.

## 7. PWA e conectividade

Estratégia inicial online-first: - instalação na tela inicial; - layout
responsivo; - manifest; - service worker para recursos estáticos e
experiência básica; - mensagens claras quando não houver conexão.

Não armazenar automaticamente todo o histórico sensível no cache
offline. Um modo de rascunho offline poderá ser estudado depois, com
sincronização e tratamento de conflitos.

## 8. Acessibilidade e linguagem

-   Contraste adequado.
-   Navegação por teclado.
-   Rótulos acessíveis.
-   Alvos de toque confortáveis.
-   Não depender apenas de cor para comunicar estados.
-   Linguagem simples, respeitosa e sem diagnóstico implícito.

## 9. Experiência profissional futura

A área profissional deve ser separada visual e funcionalmente da
experiência pessoal. O profissional verá apenas o que foi autorizado,
com indicação clara do período, escopo e origem das informações.

A plataforma não deve sugerir que o profissional acompanha em tempo real
algo que não está sendo monitorado ou atendido.
