# 02 · As transições do vídeo (Libraries.dev)

O vídeo do post (jackluos, 21/12/2026) mostra efeitos do **Libraries.dev** (Jakub Antalik, MIT).
Lemos o código-fonte do repositório `Jakubantalik/Libraries.dev` para entender a anatomia de cada um.
Nossas versões leves estão em `lib/` e na aba **Transições/Movimento** do showcase.

## O vídeo, quadro a quadro (24 s, 3 fps)
Capturado com `tools/capturar-video.py` → `referencias/midia/jackluos-libraries/folha*.png` (fora do git).
| tempo | efeito | o que se vê |
|---|---|---|
| 0.0–3.0 s | **Distortion waves** | O cartão inteiro vira um vidro iridescente desfocado (arco-íris em arco saindo do botão "Confirm"); em 0.33 s o conteúdo novo já aparece **borrado e duplicado** (dispersão); 0.67–1.33 s o **aro do cartão** fica arco-íris (amarelo/magenta/azul) e apaga devagar até ~2 s. O check verde aparece primeiro como borrão. |
| 3.0–6.0 s | **Metal** | Texto "PlanPro": "Plan" cinza fosco, "Pro" **cromado com bordas espectrais** (arco-íris fino nas curvas); o cursor passa e o reflexo acompanha. |
| 6.0–9.0 s | **Thinking orbs** | Esfera de pontos girando; depois os pontos ficam maiores e borrados (profundidade de campo); em ~8 s **se desfaz em nuvem** de pontos espalhados. |
| 9.0–12 s | **Border beam** | Caixa de prompt escura; o feixe é um **brilho difuso colorido** (verde→azul→magenta→laranja) correndo pela borda, mais forte num canto e com "vazamento" para fora. |
| 12–15 s | **Gooey** | O "+" vira uma **bolha amorfa** que se divide em 4 círculos (imagem, arquivo, pasta, ×); ao fechar, as bolhas voltam e se fundem. Há um círculo grande e escuro de fundo (halo). |
| 15–18 s | **Bot avatars** | 4 personagens 3D "felpudos" (Clover, Flower, Ghost, Square) que piscam e se esticam (squash & stretch) ao passar o mouse. |
| 18–21 s | **Voice** | Campo "Listening…" com um **arco-íris na base** que sobe e ondula com a voz (forma de colina), por dentro do campo. |
| 21–24 s | **Image** | Grade de blocos escuros piscando → a imagem surge **pixelada grossa** → refina em blocos menores → nítida (~2.5 s). |

## Distortion waves — a onda que leva uma tela para a próxima
**Anatomia (do shader original, `packages/distortion-waves/src/renderer.ts` + `model.ts`):**
1. **Antecipação** (`anticipation` 0.25–0.5 s): antes de partir, a tela é *puxada* em direção ao botão
   (`pull` 14–24 px, uma "gravidade" que solta quando a frente sai). É o que dá a sensação de causa → efeito.
2. **Frente**: uma forma (estádio/anel) cresce a partir do ponto tocado com `cubic-bezier(0.22, 1, 0.36, 1)`;
   a borda ondula (`swell` ≈ 34 pt) com duas senoides em tempos diferentes → não parece geométrica.
3. **Lente na frente**: na faixa da frente, o pixel é deslocado ao longo da normal (refração) e
   **separado em 5 amostras de espectro** (dispersão), com **desfoque progressivo** (mais forte perto da frente).
4. **Cor**: a frente carrega um degradê de paleta (misturado em **OKLab**) que fica nas **bordas** do contêiner
   (`rimWidth`, "edges" ≈ 14 pt) e some devagar.
5. Cantos "contínuos" estilo iOS: superelipse `n = 3.26` em vez de arco circular.
6. Sem WebGL 2 ou com movimento reduzido → **crossfade**.

**Nossa versão (`lib/wave.js`, DOM + CSS, sem capturar a tela):**
antecipação (scale .985 + translate para o toque, 220 ms) → clone inerte da tela antiga por cima com
`mask: radial-gradient` cujo raio é `--wave-r` (`@property` animado) → anel `conic-gradient` no espectro
`--wave-1..5` com `mix-blend-mode: plus-lighter` → anel de `backdrop-filter: blur saturate` (lente) →
elementos `[data-wave-pop]` nascem quando a frente passa (atraso ∝ distância ao toque) → bordas acendem e somem.
Uma única animação (`--wave-r`) governa tudo: barato.

## Gooey — peças que se fundem como líquido
- Silhueta numa camada com filtro **blur + matriz de contraste no alfa**
  (`feGaussianBlur σ≈9` → `feColorMatrix ... 0 0 0 22 -10`): bordas borradas viram "cola" entre formas próximas.
- **Conteúdo nítido numa camada irmã por cima**, com as mesmas transições (o texto/ícone nunca passa pelo filtro).
- No original: molas compiladas para `linear()` para DOM e SVG andarem juntos; dissolve com `feTurbulence` + `feDisplacementMap`.
- Uso: FAB que abre ações, abas que "escorrem", chips que se juntam.

## Border beam — luz que corre pela borda
- CSS puro: `conic-gradient(from var(--beam-angle), …)` num `::before` com `padding: 1.5px` e
  `mask-composite: exclude` (só a borda aparece). `@property --beam-angle` animado de 0 → 360deg.
- Um `::after` borrado (blur 14px, opacidade .45) com o mesmo cone = o halo.
- Ligar o feixe **só enquanto algo acontece** (gerando, gravando) — é sinal de estado, não decoração.

## Metal (liquid metal)
- Original: WebGL2 com o shader `liquidMetal` do **Paper Shaders** (Apache-2.0); halo que vagueia,
  reflexos nos vizinhos, cursor que amassa o anel (`useMetalBend`).
- Cromado = refletir um "céu" claro e um "horizonte" escuro com coordenadas onduladas por ruído.
  Nossa versão: `lib/metal.js` (shader próprio, anel em volta do botão, pausa fora da tela) e `.metal-text` (CSS).

## Thinking orbs
- Esfera de pontos (Fibonacci), gira e "respira"; a energia sobe enquanto pensa e cai ao terminar.
  Nossa versão: `lib/orb.js` (canvas 2D, ~180 pontos, pausa fora da tela).

## Image generation (loader que vira a imagem)
- Pixels/blocos com ruído que vão "resolvendo" até a imagem final (presets pixels-mechanic, pixels-organic, sweep-gradient).
- Versão barata para a gente: grade de quadrados com `opacity` em stagger aleatório + `clip-path` final.

## Transitions.dev (skill do mesmo autor, 20/12/2026)
Skill que lê o design system e sugere ajustes de movimento. Tokens que aparecem na prévia da skill "Polish":
`duration-fast 250ms`, `ease-smooth-out`, `scale-medium 0.97`, `blur-small 2px`, `distance-base 8px`.
Adotamos a mesma ideia: **pressionar = 0.97**, **deslocamento curto = 8px**, **blur de transição = 2px**.
