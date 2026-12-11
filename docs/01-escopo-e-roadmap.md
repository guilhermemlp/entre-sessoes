# 01 --- Escopo e roadmap

**Versão:** 0.2\
**Status:** proposta de fases; escopo final do MVP ainda deve ser
validado. Módulos do MVP detalhados em
[`11-especificacao-do-mvp-e-fluxos.md`](11-especificacao-do-mvp-e-fluxos.md)
e tela de registro em
[`12-modelo-diario-e-longitudinal.md`](12-modelo-diario-e-longitudinal.md).

## 1. Estratégia

Começar com uma experiência pessoal pequena, consistente e útil.
Primeiro provar que as pessoas conseguem registrar informações sem
esforço excessivo e que o histórico oferece valor real. Depois evoluir
para compartilhamento profissional e outros serviços.

## 2. MVP pessoal --- proposta

### 2.1 Registro pessoal

Permitir registros cotidianos de dimensões como:

-   Estado geral.
-   Emoções, simultâneas, cada uma com intensidade própria.
-   Sono.
-   Energia e cognição (velocidade dos pensamentos, concentração), com
    definições claras.
-   Comportamentos e funcionamento, com contexto.
-   Acontecimentos relevantes.
-   Tratamento e estratégias (mudanças, não repetição diária) ---
    inclusão no MVP em aberto.
-   Reflexão pessoal.

Dois modos de registro: a **síntese diária**, preenchida quando a pessoa
quiser, e o **registro pontual**, a qualquer momento do dia ("Registrar
algo agora").

O registro deve ser flexível. Nem todos os campos precisam ser
preenchidos todos os dias. O produto deve evitar transformar a
experiência em uma bateria de questionários extensa.

### 2.2 Histórico longitudinal

-   Consultar registros por data.
-   Navegar por períodos.
-   Visualizar dados faltantes sem tratá-los como valor zero.
-   Editar registros preservando informações de criação e atualização.
-   Comparar períodos quando houver dados suficientes.

### 2.3 Relações e padrões

-   Explorar associações entre variáveis registradas.
-   Comparar com a referência individual da pessoa, quando houver dados
    suficientes.
-   Mostrar tamanho da amostra, período analisado e os registros que
    sustentam cada resultado.
-   Explicar limitações.
-   Evitar linguagem causal quando os dados mostram apenas associação.

### 2.4 Relatórios pessoais

-   Selecionar um período.
-   Resumir variáveis registradas.
-   Mostrar tendências e mudanças observadas.
-   Incluir contexto e acontecimentos quando selecionados.
-   Distinguir claramente relato original de cálculo automatizado.

### 2.5 Compartilhamento controlado

A arquitetura deve estar preparada para compartilhamento granular, mas a
experiência profissional completa não precisa integrar o primeiro
lançamento. Se houver compartilhamento no MVP, começar com exportação
escolhida pela pessoa ou autorização simples e limitada, após revisão de
segurança.

## 3. Fora do MVP inicial

Adiar deliberadamente:

-   Diagnóstico ou classificação automática.
-   Previsão de episódios, crises ou recaídas.
-   Alertas clínicos que impliquem obrigação de resposta.
-   Wearables e ingestão contínua de sensores.
-   IA interpretativa de registros pessoais.
-   Painel completo para clínicas.
-   Biblioteca extensa de psicoeducação.
-   Gestão institucional e faturamento.
-   Integrações complexas com prontuários.
-   Aplicativos nativos separados para iOS e Android.

## 4. Fases sugeridas

### Fase 0 --- Fundação

-   Documentação fundadora.
-   Repositório e padrões de desenvolvimento.
-   Configuração local e ambientes.
-   Autenticação.
-   Modelo de dados inicial.
-   RLS e testes de isolamento.
-   Estrutura PWA básica.

**Saída esperada:** aplicação técnica mínima, segura e testável.

### Fase 1 --- Produto pessoal

-   Tela Hoje: síntese diária e registro pontual, com salvamento
    automático.
-   Histórico.
-   Edição com histórico de correções e exclusão controlada.
-   Preferências.
-   Experiência mobile-first.

**Saída esperada:** pessoa consegue registrar e recuperar seus próprios
dados com confiabilidade.

### Fase 2 --- Inteligência longitudinal

-   Visualizações temporais (séries históricas individuais).
-   Comparações com a referência individual.
-   Associações e padrões recorrentes.
-   Mudanças de trajetória.
-   Evidências: cada resultado aponta para os registros que o sustentam.
-   Relatórios.
-   Explicações sobre limites e qualidade dos dados.

**Saída esperada:** registros começam a gerar compreensão útil, sem
extrapolações.

### Fase 3 --- Validação

-   Testes de usabilidade.
-   Entrevistas e observação de uso.
-   Medição de adesão e abandono.
-   Avaliação de utilidade percebida.
-   Revisão de linguagem e riscos.

**Saída esperada:** evidências de que o produto resolve um problema
relevante.

### Fase 4 --- Compartilhamento profissional

-   Convites e vínculos.
-   Permissões granulares.
-   Expiração e revogação.
-   Acesso profissional restrito.
-   Auditoria.
-   Relatórios compartilháveis.

**Saída esperada:** fluxo de compartilhamento seguro e compreensível.

### Fase 5 --- Expansão profissional

-   Área profissional mais completa.
-   Psicoeducação estruturada e revisada.
-   Ferramentas para clínicas ou programas.
-   Possíveis integrações institucionais.

**Saída esperada:** expansão baseada em validação e capacidade
operacional.

## 5. Critérios para avançar entre fases

Não avançar apenas porque uma funcionalidade foi implementada.
Considerar:

-   Pessoas conseguem completar o registro sem orientação constante?
-   O registro é sustentável no cotidiano?
-   O histórico é compreensível?
-   As análises são interpretadas corretamente?
-   Os usuários percebem valor suficiente para continuar?
-   A segurança foi testada?
-   Há capacidade de suporte e resposta proporcional às funcionalidades
    oferecidas?

## 6. Controle de escopo

Toda nova ideia deve responder:

1.  Qual problema do usuário resolve?
2.  É necessária para provar o valor do MVP?
3.  Aumenta risco clínico, regulatório ou de privacidade?
4.  Qual funcionalidade existente será adiada para acomodá-la?
5.  Como saberemos se funcionou?

O projeto deve priorizar conclusão e validação de um fluxo pequeno em
vez de acumular módulos incompletos.
