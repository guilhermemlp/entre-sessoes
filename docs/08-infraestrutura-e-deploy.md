# 08 --- Infraestrutura e deploy

**Versão:** 0.1\
**Status:** princípios definidos; fornecedor de hospedagem ainda em
aberto.

## 1. Objetivo

Manter uma infraestrutura simples, econômica, segura e que possa evoluir
sem reescrever o produto.

## 2. Componentes previstos

-   Repositório Git.
-   Ambiente local de desenvolvimento.
-   Projeto Supabase para desenvolvimento.
-   Projeto Supabase separado para produção, quando houver lançamento.
-   Hospedagem da aplicação Next.js.
-   Gestão segura de variáveis de ambiente.
-   Pipeline de integração e deploy.
-   Monitoramento técnico minimizado.
-   Backups e processo de restauração.

## 3. Hospedagem

Vercel e Render são opções a avaliar, mas nenhuma está escolhida.

Comparar: - custo real e limites dos planos; - suporte a Next.js; -
facilidade de preview e deploy; - limites de execução; - regiões
disponíveis; - integração com Git; - logs e observabilidade; - política
de suspensão ou cobrança; - possibilidade de migração.

Não assumir que um plano gratuito será suficiente para produção com
dados sensíveis. Verificar termos e limites atuais antes de decidir.

## 4. Ambientes

Proposta: - local; - desenvolvimento/staging; - produção.

Não usar dados reais de saúde em desenvolvimento. Preferir dados
sintéticos. Se algum dado real for necessário para teste, exigir
processo e autorização apropriados.

## 5. Variáveis de ambiente

Manter `.env.example` com nomes e descrições das variáveis necessárias.
Não versionar `.env` real.

Segredos de servidor devem existir apenas no ambiente protegido do
servidor. Chaves públicas do Supabase podem ser usadas no cliente
conforme a documentação, desde que RLS esteja corretamente configurado.

## 6. Migrations

-   Versionar mudanças de banco.
-   Revisar SQL antes de aplicar.
-   Testar migrations em ambiente de desenvolvimento.
-   Evitar alterações manuais não registradas.
-   Planejar rollback ou correção para mudanças destrutivas.
-   Não aplicar migrations de produção sem backup e revisão.

## 7. Backups e recuperação

Definir: - frequência; - retenção; - responsabilidade; - criptografia; -
região; - objetivo de ponto de recuperação (RPO); - objetivo de tempo de
recuperação (RTO); - procedimento de restauração.

Testar restauração periodicamente. A existência de backup sem teste de
recuperação não é garantia suficiente.

## 8. Deploy

Pipeline sugerido: 1. Pull request. 2. Lint e verificação de tipos. 3.
Testes unitários e de integração. 4. Build. 5. Revisão. 6. Deploy em
preview/staging. 7. Testes de fumaça. 8. Promoção para produção.

Não publicar automaticamente mudanças sensíveis de banco sem controle e
aprovação.

## 9. Custos

Antes de escolher fornecedores, estimar: - hospedagem; - banco e
autenticação; - armazenamento; - egress/tráfego; - backups; - e-mail
transacional; - monitoramento; - domínio; - serviços externos.

Registrar custo estimado por estágio e gatilhos para revisão. Preços e
limites devem ser consultados no momento da escolha.
