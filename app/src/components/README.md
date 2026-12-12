# Componentes e padrões

Um componente tem o mesmo significado nas duas áreas; só a densidade muda (paciente com mais respiro, profissional mais compacto). Cores, medidas, foco e tempo de animação são as variáveis no topo de `app/globals.css`, com versão clara e escura.

## Ações

| Classe | Uso | Estados |
| --- | --- | --- |
| `.primary` (`.sm`) | A ação principal da área. Uma só. | Desabilitado fica esmaecido; enquanto envia, o texto muda ("Salvando…"). |
| `.ghost` (`.cheio`) | Ação secundária. | Idem. |
| `.mini` (`.warn`) | Ação em uma linha de lista; `.warn` é a destrutiva. | Idem. |
| `.alink` | Navegação dentro do texto. | Sublinhado. |

Ação sem volta usa dois passos, em `.confirma`, com o efeito dito antes do botão (`Excluir`, `Encerrar`, `Remover`).

## Campos

Rótulo sempre visível (`label`), nunca só o `placeholder`. Somente leitura (`readonly`) tem fundo próprio. Inválido (`aria-invalid` ou `:user-invalid`) tem borda de erro, e o texto do erro fica junto do bloco, com `role="alert"`.

## Cartões

`.card` (paciente) e `.blk` (profissional). `.card.privado` marca o que é só da pessoa. `details.card` é o bloco recolhível.

## Etiquetas

`.tag` é "Compartilhado" e `.tag.priv` é "Só você". Sempre com texto: a cor apenas reforça. Situação de sessão e de pedido também é escrita.

## Estados de tela

| Estado | Como mostrar |
| --- | --- |
| Carregando | `Esqueleto*`, mantendo a forma da tela. |
| Vazio | `.empty`, dizendo por quê e o próximo passo. |
| Falha de consulta | `NaoCarregou`, com "Tentar de novo". Nunca mostrar como vazio. |
| Falha de envio | Toda ação do navegador passa por `enviar()` (`lib/envio.ts`): sem conexão vira mensagem e o que foi digitado fica. |
| Sem internet | `public/sw.js` abre `/sem-internet` com a cópia do aparelho (`lib/copia.ts`): só o registro do paciente. Sair da conta apaga. |
| Sucesso | Texto no próprio bloco (`.status.done`); se o bloco sai da tela, `avisar()` (`avisos.tsx`, painel). |

## Gráficos

`Grafico` (uma série) e `Mapa` (28 dias). Sempre com período, quantidade de respostas, escala, legenda e uma leitura em texto. Ausência não é zero: "sem registro", "sem resposta" e "a pergunta não era feita" são coisas diferentes.
