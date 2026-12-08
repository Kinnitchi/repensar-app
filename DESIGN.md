# Design do Repensar

Decisões de design e movimento da tela **Registros** (a inicial), e as regras para as próximas telas seguirem o mesmo acabamento.
A referência de engenharia de design e de movimento são as skills de [Emil Kowalski](https://github.com/emilkowalski/skills) (`animate-expo`, `choreograph`, `emil-design-eng`, `apple-design`).

## Direção

Um diário calmo, não um painel. Quem abre o app pode estar num momento difícil, então a tela precisa ser legível em segundos e não pedir atenção.
O acabamento vem de tipografia, espaço e sombra. O movimento existe só onde explica alguma coisa.

- **Serifa só nos títulos** (Fraunces 600): saudação, títulos de seção e o título compacto do topo. O resto usa a fonte do sistema.
- **Sombras em camadas** no lugar de bordas: os cartões parecem papel sobre a mesa, sem linhas cinzas.
- **Uma cor de ação** (índigo `primaryDark`). Verde para "baixou", coral para "subiu", cinza para "igual".
- **A assinatura do app é o medidor antes/depois**: barra clara até o "antes", barra forte até o "depois". Se subiu, um corte fino marca onde estava o "antes".
- **O botão Ajuda nunca sai do lugar** (CVV 188 e SAMU 192). Nenhuma animação mexe nele.

## Tokens

Ficam em `src/theme/`. Uma tela nova usa estes valores em vez de números soltos.

| Arquivo         | O que tem                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `typography.ts` | `display` (saudação), `title` (seções), `body`, `callout`, `button`, `label`, `caption`, `eyebrow` e `tabularNums` para números que mudam |
| `elevation.ts`  | Sombras `card`, `pill`, `primary` e `tabBar` (strings de `boxShadow`)                                                                     |
| `motion.ts`     | Curva `easeOut` nos dois formatos do Reanimated, durações, atrasos da entrada e `pressScale`                                              |
| `colors.ts`     | Paleta Lavanda + `primarySoft`, `divider`, `track`, `meterBefore`, `meterAfter`                                                           |
| `spacing.ts`    | Espaços de 4 em 4 e raios                                                                                                                 |

No Android, uma fonte carregada pelo `useFonts` não aceita `fontWeight`: o peso já vem no nome (`Fraunces_600SemiBold`). Por isso `fonts.display` nunca é combinado com `fontWeight`.

## Movimento

Antes de animar, três perguntas: com que frequência a pessoa vê isso, o que a animação explica, e o que acontece com "Reduzir movimento" ligado.

| Onde                                         | O que faz                                                                                                | Por quê                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Toque em botões e cartões (`PressableScale`) | Encolhe para 0,97 em 120 ms, no `onPressIn`                                                              | Confirma o toque na hora. Transição CSS do Reanimated, fora da thread do JS                           |
| Cabeçalho do topo                            | A data some, o título "Registros" e o "+" aparecem quando a saudação e o botão passam por baixo da barra | Ligado à rolagem: o dedo controla, sem duração. Só `opacity` e `transform`                            |
| Luz lavanda do topo                          | Sobe junto com a saudação                                                                                | Parece impressa na página, não um fundo fixo                                                          |
| Saudação ao abrir o app                      | Título, subtítulo e botão sobem 12, 8 e 6 px, com 0, 50 e 80 ms de atraso, em 220 ms                     | Liga a tela de carregamento à tela inicial. Toca uma vez por abertura do app, não a cada troca de aba |
| Estado vazio                                 | Fade de 220 ms quando a consulta termina                                                                 | Evita que ele "estoure" na tela                                                                       |

Curva padrão: `cubic-bezier(0.23, 1, 0.32, 1)` (ease-out forte). Nada de ease-in na interface, e nada acima de 300 ms.

### O que ficou de fora, de propósito

- **Animação entre abas**: a pessoa troca de aba dezenas de vezes por dia. Qualquer animação ali vira espera.
- **Cartões entrando em cascata**: a lista é virtualizada, então as linhas montam e desmontam enquanto a pessoa rola. Uma cascata tocaria de novo a cada rolagem.
- **Medidor animado na lista**: é um dado para ler. Barras crescendo em todo cartão competem com o conteúdo.
- **Ilustração "respirando" em loop**: movimento contínuo e lento é o que mais causa enjoo em quem é sensível a movimento.
- **Vibração (haptics) nesta tela**: fica para ações que concluem algo, como salvar um registro.
- **Cartão novo deslizando para o lugar** (`itemLayoutAnimation`): com os títulos de seção presos no topo, os títulos pulariam enquanto os cartões deslizam. E o registro novo aparece quando o assistente fecha, então o fechamento do modal já mostra a mudança.

### Reduzir movimento

Com a opção ligada no aparelho, o movimento diminui, mas a resposta continua:

- o toque troca a escala por uma leve mudança de opacidade;
- a saudação aparece só com fade, sem deslocamento;
- o título compacto e o "+" do topo aparecem sem deslizar nem crescer.

### Como implementar

- Toque e estados simples (solto/apertado): transição CSS do Reanimated com `css.create`. Na versão 4.7, `transitionTimingFunction` só aceita `cubicBezier()`, não a string `"cubic-bezier(...)"`.
- Rolagem: `useAnimatedScrollHandler` + `interpolate(..., Extrapolation.CLAMP)`. Para mudar estado do React num limite (acessibilidade, toque), `useAnimatedReaction` + `scheduleOnRN`, que chama o React só quando a resposta muda.
- Entradas: `useSharedValue` + `withTiming`. Evite `entering` com `withInitialValues` ou `Keyframe`: no navegador, o Reanimated deixa esses elementos com `position: absolute` depois da animação.
- Nunca `scale(0)`: comece de 0,9 ou mais.

## Acessibilidade

- O cartão é lido como uma frase só ("Registro, 14:37. Discussão no trânsito voltando do mercado. Raiva foi de 70 para 30."). O medidor fica escondido do leitor de tela, porque a frase já diz os números. O dia vem do título da seção, que é marcado como cabeçalho.
- O "+" do topo não recebe toque nem foco enquanto está invisível.
- Os números usam algarismos de largura fixa (`tabularNums`), para não pularem de lugar.
- Contraste (WCAG AA pede 4,5:1 para texto): texto principal 14,8:1, `textMuted` 5,6:1 no fundo, índigo 5,6:1, verde 6,4:1 e coral 6,1:1 no cartão branco. O `outline` tem 3:1, o mínimo para bordas e controles.

## Como conferir uma mudança visual

1. `npm run typecheck` e `npm run lint`.
2. No emulador, teste a tela com dados de exemplo, vazia e com muitos registros.
3. Ligue "Remover animações" no Android (Configurações > Acessibilidade) e confira se nada some ou trava.
4. Aumente o tamanho da fonte do sistema e veja se o topo e a barra de abas não cortam texto.
