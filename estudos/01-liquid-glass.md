# 01 · Vidro líquido (liquid glass)

> Implementação: [`lib/glass.js`](../lib/glass.js) · demo: aba **Vidro** do showcase · versão 1: [`experimentos/liquid-glass-v1`](../experimentos/liquid-glass-v1/)

## A ideia em uma frase
Vidro de verdade **desvia** a luz na borda curva (refração), separa um pouco as cores (dispersão)
e brilha onde a luz bate (especular). Vidro "fosco" de CSS (`backdrop-filter: blur`) só borra —
por isso parece genérico.

## Física (o que importa)
- **Lei de Snell:** `n1·sin θ1 = n2·sin θ2`, ar `n1 = 1`, vidro `n2 = 1.5`.
- Raio entra vertical; a inclinação da superfície na borda dá o ângulo θ1; o desvio `θ1 − θ2`
  vezes a espessura percorrida = quantos px o fundo "anda".
- **Perfil da borda** `f(x)`, x ∈ [0,1] (0 = beira, 1 = fim da curva):
  | perfil | fórmula | efeito |
  |---|---|---|
  | círculo convexo | `sqrt(1 − (1 − x)²)` | lente simples |
  | **squircle convexo** (o preferido) | `(1 − (1 − x)⁴)^(1/4)` | transição plano→curva mais suave, "Apple" |
  | côncavo | `1 − convexo(x)` | empurra raios para fora (evitar: amostra fora do elemento) |
  | lip | `mix(convexo, côncavo, smootherstep(x))` | aro elevado, centro rebaixado (bom p/ switches) |
- Convexo puxa o fundo **para o centro** → a borda mostra o que está "mais para dentro" esticado.

## Pipeline no navegador
1. Gerar num `<canvas>` o **mapa de deslocamento**: `R = 128 + dx·127`, `G = 128 + dy·127`
   (vetor normalizado pelo deslocamento máximo). Calcular 1 tabela 1D de 128 amostras e girar em volta da forma.
2. `<feImage>` carrega o mapa → `<feDisplacementMap in="SourceGraphic" scale="2·max">`.
   O `scale` converte de volta para pixels; **animar só o `scale`** é barato (o mapa fica igual).
3. **Dispersão cromática:** 3 `feDisplacementMap` com escalas `1+c`, `1`, `1−c`; cada um isola
   um canal com `feColorMatrix`; recombina com `feBlend mode="screen"`.
4. `feGaussianBlur` leve (0.5–2px) + `feColorMatrix type="saturate"` (1.3–1.6).
5. **Especular:** 2º mapa (alfa = brilho de aro, depende da normal × direção da luz, −60°) por cima com `feComposite over`.
6. Aplicar: `backdrop-filter: url(#filtro)`; filtro com `filterUnits="userSpaceOnUse"` e
   tamanho igual ao do elemento (o filtro não redimensiona sozinho → `ResizeObserver`).

## Parâmetros que funcionaram
| uso | refração | borda (bezel) | dispersão | blur | brilho |
|---|---|---|---|---|---|
| lente grande | 1.0 | 0.45 | 0.08 | 0.5 | 0.6 |
| barra/nav (pílula) | 0.8 | 0.5 | 0.05 | 2.5 | 0.5 |
| botão/switch | 1.0 | 0.5 (lip) | 0.06 | 0.2 | 0.5 |
Referência kube.io: lente (especular .5, sat 9), busca (.2, sat 4, refr .7, blur 1), slider (.4, sat 7, blur 0).

## Dois vidros, não um (22/12/2026)
A Apple separa duas variantes, e a biblioteca do moerat (`unzoid/liquid-glass`, MIT) publica números para elas. Os valores são de
engenharia reversa: o próprio autor diz que a equivalência pixel a pixel com o iOS não foi verificada.
| | **regular** (tem texto) | **clear** (sobre foto ou vídeo) |
|---|---|---|
| uso | barra, menu, alerta, popover | controle sobre mídia rica |
| desfoque do fundo (sigma) | 10 px (6 a 14 conforme a tinta) | 0; 3 px se for painel com texto |
| dispersão de cor | 0 | 0,22, só na borda |
| largura da borda curva | 25% do lado menor, até 20 px | 36% do lado menor, até 20 px |
| tom | clareia ou escurece o fundo e satura 1,2–1,3× | nenhum; escurecer até 35% se o fundo for claro (Apple) |

**Isto corrige a nossa regra anterior** de "3–4,5 px para todo vidro". Aquele número serve a painel transparente. Barra com
texto pede mais desfoque **e** correção de tom; lente sem texto pede quase zero. A nossa barra de abas está no meio do caminho
(`blur: 2.5`, dispersão 0,05): nem limpa como clear, nem legível como regular.

**Quatro comportamentos que fazem parecer material** (vistos no vídeo e no código):
1. **O vidro só aparece no toque.** O botão do switch e do slider é sólido em repouso, vira lente ao arrastar e volta a ser sólido.
   A Apple descreve essa mesma exceção para controles dentro do conteúdo.
2. **O texto entorta e muda de cor sob a lente.** A aba selecionada é a própria lente passando por cima dos rótulos.
3. **O vidro se adapta ao fundo.** Peça pequena vira escura sobre fundo escuro e clara sobre claro, com folga entre os dois
   limiares para não piscar, e o rótulo acompanha.
4. **A borda pega a cor vizinha** e a luz vem de cima, com um fio escuro por fora.

**Como ela faz:** copia o DOM para um worker e redesenha em WebGL2, sem `backdrop-filter` nem filtro SVG, e por isso funciona em
Chrome/Edge 111+, Safari 17+ e Firefox 117+. Custa caro: React 19 para os componentes (há API sem React), não enxerga iframe,
filtro, máscara nem mistura de cores no conteúdo, e o autor avisa que a primeira compilação pode levar segundos.
**Decisão:** continuar com o nosso `glass.js` e adotar os dois perfis e o comportamento 1. Só trocar de motor se o vidro
precisar aparecer igual no Safari e no Firefox.

## Suporte e fallback
- **Só Chromium** aplica filtro SVG em `backdrop-filter`. Safari/Firefox aceitam a sintaxe e não fazem nada.
  Detecção: marca Chromium em `userAgentData` (ou UA com `Chrome/`/`Edg/`, sem Firefox e sem `CriOS`) **e**
  `CSS.supports('backdrop-filter','url(#x)')`.
- Fallback "fosco": `backdrop-filter: blur(18px) saturate(180%)` + `background` translúcido + realce de borda
  `box-shadow: inset 0 1px .5px rgba(255,255,255,.75)`.
- Alternativa total-navegador: **WebGL** (React Bits GlassSurface, Glisse) — captura/espelha o DOM e refrata num shader.
  Mais pesado e mais complexo; use quando o vidro for o produto.

## Custos e armadilhas
- Mapa novo a cada **tamanho** novo → nunca animar width/height de vidro; anime `transform: scale`.
- Cache de mapas por tamanho (já em `glass.js`). `toDataURL` de 300×300 ≈ 1–3 ms.
- Muitos vidros grandes sobre fundo animado = GPU alta. Regra: ≤ 2–3 vidros com refração por tela.
- Bordas muito íngremes (x→0) dão "serrilhado" colorido: limitar a inclinação (`max(x, 0.03)`).

## Fontes
unzoid/liquid-glass (MIT; deriva de Glass HQ e ktiays) · Apple HIG, Materials (lida em 22/12/2026) · kube.io "Liquid Glass in the browser" · shuding/liquid-glass (SVG, MIT) · rdev/liquid-glass-react (MIT) ·
React Bits GlassSurface (WebGL2) · Glisse (kelvinzhang). Detalhes em [fontes.md](fontes.md).
