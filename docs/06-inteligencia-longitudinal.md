# 06 --- Inteligência longitudinal

**Versão:** 0.2\
**Status:** princípios metodológicos e processo definidos; métricas e
algoritmos ainda não definidos.\
**Mudança em relação à v0.1:** incorpora o processo, as evidências e a
referência individual do documento
[`12-modelo-diario-e-longitudinal.md`](12-modelo-diario-e-longitudinal.md).
A referência individual deixou de ser "possível evolução" e passou a ser
parte do modelo (D-014).

## 1. Objetivo

Transformar registros ao longo do tempo em visualizações e associações
compreensíveis, preservando a distinção entre observação, cálculo e
interpretação.

## 2. Tipos de informação

-   **Relato:** informação inserida pela pessoa.
-   **Medida:** valor registrado em escala ou unidade definida.
-   **Contexto:** acontecimento ou circunstância relatada.
-   **Cálculo:** resultado produzido por algoritmo a partir dos
    registros.
-   **Interpretação:** explicação ou hipótese, sempre identificada como
    tal.

Não apresentar cálculo como se fosse relato do usuário.

Esses tipos correspondem às três camadas do modelo (documento 12):

| Camada | Tipos |
|---|---|
| O que a pessoa informou | Relato, medida |
| O que aconteceu no tempo | Contexto (acontecimentos), estados, intervenções |
| O que o sistema identificou | Cálculo e interpretação (análises e achados) |

## 2.1 Processo: de registros a compreensão

A inteligência longitudinal não trabalha diretamente sobre respostas
desorganizadas. O processo é:

1.  Registros originais.
2.  Normalização temporal: posicionar cada registro pelo momento em que a
    experiência aconteceu (`occurred_at`), não pelo momento do
    preenchimento, respeitando fuso e intervalos.
3.  Organização por dimensões (emoções, sono, energia e cognição,
    comportamentos, acontecimentos, intervenções).
4.  Séries históricas individuais.
5.  Comparação com a referência pessoal.
6.  Análise de relações e recorrências.
7.  Resultados e evidências.
8.  Apresentação ao usuário.
9.  Reflexão e contextualização, que geram novos registros.

Onde esse processo é executado (servidor da aplicação, função no banco ou
tarefa agendada) ainda está em aberto (doc 07).

## 2.2 Evidências

Todo achado aponta para os registros que o sustentam (`evidence_links`).
A pessoa deve conseguir ir do resultado aos registros originais.

Exemplo: o sistema pode identificar que, num período, houve ao mesmo tempo
redução do sono, aumento da energia, pensamentos mais rápidos e aumento de
certos comportamentos impulsivos. O achado deve informar quantos
registros o sustentam, em que período ocorreu e se o padrão já apareceu
antes. É uma observação longitudinal verificável, não um diagnóstico.

## 3. Associações

Exemplos possíveis, sujeitos a validação e qualidade dos dados: - sono e
energia; - sono e humor; - acontecimentos e emoções; - energia e
atividade; - variações de rotina e concentração.

Uma associação observada não demonstra causalidade. O produto deve
evitar frases como "X causou Y" quando os dados apenas mostram que as
variáveis variaram juntas.

## 4. Requisitos de apresentação

Cada análise deve, quando aplicável, informar: - período analisado; -
número de registros válidos; - dados ausentes; - método utilizado; -
limitações; - versão do método; - se o resultado é descritivo,
correlacional ou exploratório; - os registros que sustentam o resultado;
- se o padrão já apareceu em períodos anteriores.

Não produzir conclusões fortes com amostras pequenas ou dados muito
incompletos.

## 5. Referência individual (linha de base pessoal)

A pessoa é comparada com o próprio histórico, não com médias
populacionais (D-014). O sistema não classifica alguém como fora do padrão
só porque está diferente de uma média.

A referência individual considera:

-   histórico disponível;
-   frequência de registros;
-   variação habitual;
-   tendências recentes;
-   mudanças persistentes;
-   contexto e intervenções registradas.

Ela exige quantidade suficiente de dados, estabilidade de definições
(mesma versão de escala) e explicação de como foi calculada. Deve-se
evitar referência prematura: poucos registros não bastam. O número mínimo
de registros antes de exibir uma referência ainda está em aberto.

Não rotular automaticamente desvios como sintomas, episódios ou risco
clínico.

## 6. Qualidade dos dados

Considerar: - frequência de registro; - regularidade; - mudanças de
escala (cada valor guarda a versão de escala usada); - valores ausentes; -
registros retroativos (diferença entre `occurred_at` e `recorded_at`); -
duplicidade; - alterações no significado das variáveis; - correções
posteriores ao registro original.

Ausência de registro não significa ausência de experiência ou
comportamento.

## 7. Relatórios

Um relatório pode combinar: - resumo do período; - evolução das
variáveis escolhidas; - acontecimentos selecionados; - associações
exploratórias; - observações escritas pela pessoa; - limitações e
lacunas.

A pessoa deve escolher o que será incluído em qualquer compartilhamento.

## 8. IA e automação

IA interpretativa fica fora do MVP. Antes de introduzi-la, será
necessário definir: - finalidade específica; - dados enviados e base
legal; - fornecedores e retenção; - avaliação de erros e vieses; -
transparência; - limites de interpretação; - revisão humana quando
aplicável.

Não usar IA para diagnóstico, previsão de crise ou recomendação de
tratamento nesta etapa.

## 9. Validação

Testar se usuários compreendem corretamente gráficos e associações. Uma
visualização tecnicamente correta ainda pode induzir interpretação
errada. A qualidade do produto depende também de comunicação e
alfabetização de dados.
