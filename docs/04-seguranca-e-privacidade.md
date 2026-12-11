# 04 --- Segurança e privacidade

**Versão:** 0.1\
**Status:** princípios e requisitos iniciais; revisão jurídica e técnica
especializada necessária antes de produção.

## 1. Premissa

A plataforma tratará informações potencialmente sensíveis relacionadas à
saúde. Segurança e privacidade são requisitos centrais do produto, não
funcionalidades opcionais.

## 2. Identidade e autenticação

-   Contas individuais.
-   Supabase Auth como solução inicial.
-   Sessões protegidas e fluxo seguro de recuperação de conta.
-   Verificação de e-mail conforme configuração adotada.
-   Considerar autenticação multifator quando apropriado.
-   Não usar metadados editáveis pelo usuário para decisões de
    autorização.
-   Definir processo de encerramento de conta e revogação de sessões.

## 3. Isolamento de dados

Toda tabela exposta pela API deve ter Row Level Security habilitado e
políticas específicas.

Regra conceitual de propriedade:

``` sql
USING ((SELECT auth.uid()) = user_id)
```

Para atualizações, a política deve restringir tanto as linhas que podem
ser alteradas (`USING`) quanto os valores resultantes (`WITH CHECK`).
Operações de leitura, inserção, atualização e exclusão devem ser
analisadas separadamente.

Autenticação não é sinônimo de autorização: estar logado não deve dar
acesso aos dados de outras pessoas.

## 4. Compartilhamento futuro

O modelo será baseado em concessões explícitas, limitadas e revogáveis.

Cada concessão deve definir: - quem concede; - quem recebe; - quais
categorias ou registros; - período coberto; - finalidade ou contexto, se
necessário; - início e expiração; - estado atual; - como revogar.

A relação profissional-paciente não deve liberar o histórico inteiro
automaticamente.

O acesso deve ser validado no banco e no servidor. A interface não pode
ser a única barreira.

## 5. Segredos e chaves

-   Chaves administrativas/service role nunca podem ser incluídas no
    frontend.
-   Variáveis públicas devem conter apenas valores destinados ao
    cliente.
-   Segredos ficam em variáveis de ambiente protegidas.
-   `.env` real não deve ser versionado.
-   `.env.example` deve conter nomes de variáveis e placeholders, nunca
    segredos reais.
-   Revisar logs e pipelines para evitar vazamento.

## 6. Auditoria

Registrar eventos relevantes de segurança e acesso, com minimização de
dados.

Exemplos: - concessão de acesso; - revogação; - alteração de
permissões; - acesso profissional a conteúdo compartilhado; - operações
administrativas.

Não duplicar texto de diário ou conteúdo sensível nos logs sem
necessidade.

## 7. LGPD e governança

Antes de operar com usuários reais, definir: - controlador e
operadores; - finalidade e base legal para cada tratamento; -
transparência e avisos de privacidade; - direitos dos titulares; -
processo de acesso, correção, portabilidade e exclusão quando
aplicável; - retenção e descarte; - gestão de incidentes; - contratos
com fornecedores; - transferências internacionais e localização de
dados; - avaliação de impacto quando apropriada.

Dados de saúde são dados pessoais sensíveis pela LGPD. A base legal e o
desenho de tratamento precisam de análise jurídica específica; não
presumir que consentimento seja sempre a única ou a melhor base legal.

## 8. Analytics e telemetria

-   Não enviar conteúdo de registros, emoções, notas ou relatórios para
    analytics genérico.
-   Preferir métricas técnicas e agregadas.
-   Minimizar identificadores.
-   Documentar fornecedores e retenção.
-   Desabilitar captura automática de conteúdo sensível em ferramentas
    de reprodução de sessão.

## 9. Backups e incidentes

-   Definir frequência e retenção de backups.
-   Testar restauração, não apenas criação de backup.
-   Definir responsáveis e procedimento de resposta a incidentes.
-   Ter canal de contato para problemas de privacidade.
-   Não prometer recuperação sem testar o processo.

## 10. Limites clínicos e regulatórios

A finalidade declarada e as funcionalidades efetivas podem afetar o
enquadramento regulatório. Se o produto passar a diagnosticar, prever,
recomendar ou orientar decisões clínicas, será necessária avaliação
especializada sobre eventual enquadramento como software como
dispositivo médico (SaMD) e demais obrigações.

Evitar alertas clínicos que criem expectativa de monitoramento ou
obrigação de resposta sem equipe, protocolo e capacidade operacional.

## 11. Testes mínimos antes de produção

-   Dois ou mais usuários de teste.
-   Tentativas de leitura cruzada.
-   Tentativas de alteração de `user_id`.
-   Tentativas de acesso por identificador de outro usuário.
-   Testes de expiração e revogação de compartilhamento.
-   Testes de rotas e APIs sem sessão.
-   Revisão de permissões de views, funções e Storage.
-   Verificação de que segredos não aparecem no bundle.
-   Teste de backup e restauração.

## 12. Referência técnica Supabase

Aplicar as recomendações atuais da documentação oficial do Supabase
antes da implementação. Em particular, revisar RLS em todas as tabelas
expostas, privilégios de views e funções, políticas de Storage e
exposição de chaves.
