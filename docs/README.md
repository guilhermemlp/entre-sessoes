# Plataforma de inteligência longitudinal em saúde mental

**Documentação fundadora --- versão 0.2**\
**Revisão 0.2 (11/12/2026):** documentos 01, 02, 03, 05, 06, 07, 10 e 11
alinhados ao modelo diário e longitudinal (documento 12). Os documentos
00, 04, 08 e 09 continuam na versão 0.1.\
**Status:** proposta consolidada para orientar descoberta, arquitetura e
desenvolvimento.\
**Importante:** este material registra decisões e propostas discutidas
até aqui. Não significa que infraestrutura, repositório, banco de dados
ou funcionalidades já tenham sido criados.

## Objetivo deste repositório de documentação

Concentrar a visão do produto, escopo, arquitetura, modelo de dados,
privacidade, experiência, inteligência longitudinal, decisões técnicas,
infraestrutura e estratégia de negócio em uma fonte de referência.

## Documentos

  --------------------------------------------------------------------------------------------------------
  Arquivo                                                              Conteúdo
  -------------------------------------------------------------------- -----------------------------------
  [00-visao-do-produto.md](00-visao-do-produto.md)                     Problema, proposta de valor,
                                                                       público e visão

  [01-escopo-e-roadmap.md](01-escopo-e-roadmap.md)                     MVP, fases, prioridades e itens
                                                                       adiados

  [02-arquitetura.md](02-arquitetura.md)                               Arquitetura lógica, tecnologias e
                                                                       organização do código

  [03-modelo-de-dados.md](03-modelo-de-dados.md)                       Entidades, relacionamentos e
                                                                       princípios de modelagem

  [04-seguranca-e-privacidade.md](04-seguranca-e-privacidade.md)       Identidade, autorização, RLS, LGPD
                                                                       e auditoria

  [05-experiencia-do-produto.md](05-experiencia-do-produto.md)         Experiência pessoal, fluxos e
                                                                       princípios de interface

  [06-inteligencia-longitudinal.md](06-inteligencia-longitudinal.md)   Métricas, associações,
                                                                       interpretação e limites

  [07-decisoes-tecnicas.md](07-decisoes-tecnicas.md)                   Decisões, justificativas,
                                                                       alternativas e pendências

  [08-infraestrutura-e-deploy.md](08-infraestrutura-e-deploy.md)       Ambientes, hospedagem, custos,
                                                                       backups e publicação

  [09-estrategia-de-negocio.md](09-estrategia-de-negocio.md)           Modelo de negócio, expansão e
                                                                       riscos

  [10-glossario-e-criterios.md](10-glossario-e-criterios.md)           Vocabulário, critérios de qualidade
                                                                       e aceitação

  [11-especificacao-do-mvp-e-fluxos.md](11-especificacao-do-mvp-e-fluxos.md)  Módulos do MVP, fluxo do usuário,
                                                                       blocos de registro e ordem de
                                                                       implementação

  [12-modelo-diario-e-longitudinal.md](12-modelo-diario-e-longitudinal.md)    Tela Hoje, modelo conceitual em
                                                                       camadas, tempo, evidências e
                                                                       referência individual (referência
                                                                       do modelo de dados)

  [13-telas-e-estrutura-entre-sessoes.md](13-telas-e-estrutura-entre-sessoes.md)  Proposta: telas, rotas, modelo
                                                                       mínimo e ordem de construção da
                                                                       direção Entre Sessões (paciente e
                                                                       profissional juntos)
  --------------------------------------------------------------------------------------------------------

O material de origem do documento 12 (texto original e imagens) está na
pasta `desenho do modelo diario e conceitual longitudinal/`.

## Como interpretar o status das decisões

-   **Decidido:** escolha explicitamente feita pelo responsável pelo
    projeto.
-   **Proposta:** recomendação técnica ou de produto ainda sujeita a
    confirmação.
-   **Em aberto:** decisão que precisa de informação adicional ou
    deliberação.
-   **Adiado:** item deliberadamente fora da etapa atual.
-   **A validar:** hipótese que exige teste com usuários, revisão
    técnica, científica ou jurídica.

## Decisões confirmadas até a versão 0.1

-   O armazenamento será centralizado, com contas individuais.
-   A plataforma inicial será uma PWA.
-   A arquitetura inicial adotará Supabase.
-   A hospedagem permanece flexível, a ser escolhida com base em custo e
    necessidades.
-   O projeto ainda não deve ser criado, conectado ou publicado nesta
    etapa de documentação.

## Princípio de governança da documentação

Mudanças relevantes devem atualizar este conjunto de documentos.
Decisões ainda não aprovadas não devem ser descritas como compromissos
definitivos. Quando houver divergência, registrar a decisão mais recente
e seu motivo em `07-decisoes-tecnicas.md`.

## Próximos passos sugeridos

1.  Revisar esta documentação e corrigir pressupostos.
2.  Fechar as decisões que bloqueiam o modelo de dados
    (`07-decisoes-tecnicas.md`, seção 4, itens 1 a 6): sínteses por data,
    representação de estados, tratamento no MVP, variáveis e escalas,
    comportamentos e mínimo de registros.
3.  Definir o primeiro recorte funcional do MVP.
4.  Só então criar o repositório, configurar o ambiente local e iniciar
    as migrations.
