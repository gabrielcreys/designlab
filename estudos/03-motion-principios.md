# 03 · Princípios de movimento

> Tokens: [`tokens/tokens.css`](../tokens/tokens.css) · molas: [`lib/motion.js`](../lib/motion.js)

## 1. Curvas (copie daqui)
| token | curva | quando |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | respostas, entradas curtas (é a curva da frente da Distortion wave) |
| `--ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | entradas de 300–500 ms (telas, hero) |
| `--ease-exit` | `cubic-bezier(0.7, 0, 0.84, 0)` | saídas de 200–300 ms |
| `--ease-move` | `cubic-bezier(0.65, 0, 0.35, 1)` | algo muda de lugar dentro da tela (300–400 ms) |
| `--ease-reveal` | `cubic-bezier(0.77, 0, 0.175, 1)` | cortinas/máscaras com clip-path (~1 s) |
| `--ease-pop` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | confirmação, ícone que "estala" (400–600 ms) |
`linear` só para loops (rotação contínua, feixe).

## 2. Molas (sensação "iOS")
| preset | stiffness/damping/mass | uso |
|---|---|---|
| snappy | 480 / 34 / 1 | botões, toggles, chips |
| smooth | 190 / 26 / 1 | painéis, troca de tela, pílula de abas |
| bouncy | 320 / 17 / 1 | sucesso, ícones, menu gooey |
| default iArt | 300 / 30 / 1 | genérico |
Truque: simular a mola em JS e **compilar para CSS `linear()`** (`spring()` em `motion.js`) →
roda no compositor sem loop por quadro. Sem suporte a `linear()`: cair para `--ease-out`/`--ease-pop`.

## 3. Durações
- Micro (hover, cor, pressionar): **100–200 ms**. Tooltip: 125 ms ease-out a partir de scale .97.
- UI comum: **≤ 300 ms**. 180 ms parece mais responsivo que 400 ms para a mesma coisa.
- Troca de tela/painel: 300–500 ms. Hero/cortina: 700–1000 ms (raro).
- Stagger de lista: **40–80 ms por item**, teto ~700 ms no total.

## 4. Regras de toque e resposta
1. Pressionar: `scale(0.97)` na hora (`:active` ou pointerdown) — volta com mola.
2. Nunca animar de `scale(0)`: comece em ≥ 0.9 (0.93 é bom).
3. Ponto de origem: popover/menu com `transform-origin` do lado do gatilho; transições saem **do toque**.
4. Antecipação (60–120 ms, scale .95–.985) antes de um movimento grande dá causa → efeito.
5. Se um crossfade parece "sujo", some `filter: blur(2px)` durante a troca.
6. Animar **só `transform` e `opacity`** (e `filter`/`clip-path` com moderação). Nunca `width/height/top/left` em loop.

## 5. View Transitions (troca de tela sem framework)
- `document.startViewTransition(() => atualizarDOM())` (Chrome/Edge 111, Safari 18, Firefox 144).
- `view-transition-name` marca peças que viajam sozinhas (cartão → detalhe; pílula das abas).
- Estilizar `::view-transition-old(nome)` / `::view-transition-new(nome)`; direção via atributo no `<html>`.
- Entre páginas (MPA): `@view-transition { navigation: auto; }` (Chrome 126, Safari 18.2).
- Tema dia/noite: animar `clip-path: circle()` em `::view-transition-new(root)` a partir do botão (`lib/theme.js`).
- Cuidado (MDN): durante a transição o DOM antigo e novo coexistem — foco e leitores de tela.

## 6. Scroll
- **Scroll-driven animations**: `animation-timeline: view()` + `animation-range: entry 0% cover 28%`
  (roda fora da main thread). Fallback: `IntersectionObserver` adicionando `.is-in`.
- Seção "telas que se conectam": contêiner alto (220vh) + filho `position: sticky` + `view-timeline` no contêiner.
- Um pico de emoção por página (scroll-craft): não coreografe tudo.

## 7. Movimento reduzido — sem matar a experiência
- `prefers-reduced-motion: reduce` = **nada viaja**, mas estados continuam perceptíveis: fades de 120–200 ms.
- **Atenção:** muitos Windows vêm com "Efeitos de animação" desligado → o Chrome pede menos movimento
  a todos os sites (é o caso desta máquina). Em sites onde o movimento é o produto, oferecer
  um controle "Mostrar animações" (salvo em `localStorage`) e um aviso educado. Ver `setMotionPreference()`.
- Windows: Configurações → Acessibilidade → Efeitos visuais → **Efeitos de animação**.

## 8. Desempenho (checklist)
- Efeitos com loop (WebGL, canvas) **pausam fora da tela** (`IntersectionObserver`) e com a aba oculta.
- DPR do canvas limitado a 2. Um shader por efeito, um quad.
- Montar/desmontar efeitos por aba (só a aba ativa roda).
- `backdrop-filter` com refração: ≤ 2–3 por tela; nada de vidro grande em cima de vídeo.
- Medir: DevTools → Performance (CPU 4× slowdown) e "Rendering → Frame rendering stats".

Fontes: Emil Kowalski (7 practical animation tips; the magic of clip-path), iArt motion-skills
(animation-principles), MDN/Chrome View Transitions, Libraries.dev (molas e curvas), transitions.dev.

## 9. Regras de produção (pesquisa no X, 21/12/2026)
Fonte completa: `pesquisa/A-x.md`. Vídeos em `referencias/midia/` (fora do git).
| regra | número | quem |
|---|---|---|
| **Conteúdo entra aos 60% da transição**, não no fim: lê como um gesto só e entrega a tela antes | `delay = 0.6 × duração` | Edo Lunardi |
| **Direção pelo índice**: aba 3 → aba 1 desliza para a direita; Voltar inverte; filho empurra por cima; header e barra **ficam parados**; título/avatar viajam até o detalhe | — | Batuhan (/page-transitions) |
| Um `view-transition-name` repetido aborta a transição inteira; nomes só no item clicado ou `view-transition-class` | — | Batuhan, auditoria C |
| **Curva "sheet" de produção**: saída rápida, pouso longo | `cubic-bezier(0.32, 0.72, 0, 1)`, 550 ms, ripple 20 ms entre itens | greg (painel do vídeo) |
| **Origin-aware**: menu/popover cresce a partir do gatilho, nunca do centro | `transform-origin` do gatilho | Emil Kowalski |
| **Dois momentos de motion**, o resto quieto | 180–320 ms, ease-out | Felipe (Cinetic na prática) |
| **Um momento assinatura por tela** | — | /awwwards, Tran Mau Tri Tam |
| Shader/brilho **devagar, "até quase não notar"**; nunca fundo inteiro | — | Tran Mau Tri Tam |
| Vidro: **pouco desfoque, refração na borda**, dispersão só no contorno | blur 3–4,5 px só em painel transparente; barra com texto pede mais (ver `01`, "Dois vidros") | Amir Mušić |
| Texto novo entra **por máscara** (linha sobe de dentro de `overflow:hidden`) ou **de desfocado para nítido** | 0,3–0,6 s de cobertura | 7 sites (kev) |
| Vocabulário para pedir motion a um agente: stagger, direction-aware, spatial consistency, crossfade, layout animation | — | Emil (animations.dev/vocabulary) |

### Scroll (atualiza a seção 6)
- `animation-timeline: view()/scroll()` é **Baseline desde 18/12/2026** (Firefox 159). Usar sem fallback JS;
  no Firefox, declarar `animation-duration: 1ms`. "Pin" = `position: sticky` dentro de um contêiner alto.
- Padrões que dão "ação contínua": **lente nas bordas da viewport** (Colton: faixas de ~18% em cima/embaixo
  abrem em trapézio com franja RGB); **borda entre seções que se dissolve** (Codrops Seam: máscara de ruído + limiar ligado
  ao scroll); **imagens em profundidade** (Details: nascem 0,3× desfocadas no centro e voam até 1,5×);
  **avatar/logo que derrete no header** (jhey, Bogdan: gooey + `scroll()` em 0–150 px); **uma palavra por vez**;
  **fade só nas bordas** com `mask-image`; **barra de vidro que encolhe com o scroll**, não com timer.

## 10. No nosso universo: regra → módulo → como confirmar
Cada regra acima já tem peça pronta. Copie o módulo, não reescreva.
| quero | use | confirmo quando |
|---|---|---|
| troca de tela com direção e título que viaja | `transition(update,{type:'tab'})` em `lib/motion.js` + CSS `vt-tab` do showcase | nenhuma `view-transition-name` repetida; barra parada; o `<html>` volta limpo em ~1 s |
| tema que recolore tudo a partir do clique | `toggleTheme` (`lib/theme.js`) | o círculo cobre conteúdo, não só o fundo |
| confirmação que sai do dedo | `wave()` (`lib/wave.js`) | frente visível por mais de 500 ms; calmo vira crossfade |
| lente que não treme na rolagem | `glass()` com `tint:false` + `frameLoop` | nenhum quadro acima de 20 ms no scroll |
| metal que reage ao cursor | `metal()` (um contexto WebGL só) | anel ≥ 6 px; pausa fora da tela, sem recriar |
| imagem chegando | `pixelReveal()` | blocos grandes primeiro, nitidez depois; sem salto de layout |
| voz | `voiceGlow()` | `--lvl` varia; calmo vira linha quieta |
| orb pensando | `orb()` | esfera ⇄ nuvem; respira no calmo |
| scroll com ação | CSS `animation-timeline` em `showcase/app.css` | `animation-duration:1ms` presente; calmo desliga e deixa tudo legível |
| ler estudo dentro do site | `lib/markdown.js` | sumário, tabelas e código renderizam |

**Calmo não é "sem movimento".** É fade de 200 ms, mola de 260 ms sem sobra, respiração suave. Se uma demo some no calmo, está errado.
**Tempo:** toque responde em ≤100 ms; entrada 300–500 ms; saída 200–300 ms; um momento-assinatura por tela.
