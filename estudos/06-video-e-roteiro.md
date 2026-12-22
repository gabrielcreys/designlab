# 06 · Vídeo e roteiro (motion para filmes de produto)

Base: **Cinetic v3** (Leonxlnx/cinetic, MIT) — skill de motion design para Claude Code/Codex
(roteiro → animação → cortes → trilha → export 1080p60, com o código-fonte do vídeo editável).
Instalação: `npx skills add Leonxlnx/cinetic --skill cinetic-studio`
(stack: Python + skia + FFmpeg; inclui um kit Remotion).

## Formato
- 1920×1080 a **60 fps** por padrão (vertical 1080×1920 para Reels/TikTok).
- Filme de recurso: **16–22 s**. Filme de lançamento: **22–32 s**.
- Texto central ≈ **5–8% da altura** do quadro. Nunca menos que isso em mobile.

## Ritmo
- Cada elemento tem **início, ponto mais rápido e chegada** próprios (não mover tudo junto).
- Transições de **6–18 quadros** (100–300 ms a 60 fps) ou corte seco.
- **Proteger tempo de leitura**: frase curta ≥ 1.2 s parada; regra prática = 0.3 s por palavra + 0.5 s.
- Proibido: 3 s de tela só com cursor ou "drift" sem informação.
- Um pico por filme (a revelação do produto), o resto prepara ou resolve.

## Áudio
- Web: **−15 a −14 LUFS** integrado, pico verdadeiro abaixo de **−1 dBTP**.
- Cortes no tempo da música (marcadores no beat).

## Roteiro em 6 cenas (modelo)
1. **Gancho** (0–2 s): o problema em uma imagem/frase.
2. **Tensão** (2–5 s): como é hoje, sem o produto.
3. **Virada** (5–8 s): o produto aparece (o pico; use a transição mais forte aqui — ex.: onda saindo do botão).
4. **Prova** (8–16 s): 2–3 telas reais conectadas por movimento (mesmo objeto atravessa as telas).
5. **Resultado** (16–19 s): o estado final, calmo.
6. **Chamada** (19–22 s): marca + ação, 2 s parado.

## Ferramentas relacionadas
- iArt **motion-skills** (MIT): 56 skills de motion graphics; ver `animation-principles` (curvas e molas em [03](03-motion-principios.md)).
- **Remotion** (React → vídeo) para filmes com UI real; HyperFrames/Explainer Video para estilos prontos.
- Reanimate / "Motion Design Skill": citados no X (Magdiel Silva, 4/12) — repositórios **não verificados**.

## Gravar referência de vídeo
O Claude no Chrome tem um gravador de GIF (`gif_creator`) que captura a aba durante ações. Para estudar
um vídeo de post do X: iniciar gravação → esperar quadros → exportar (o arquivo vai para Downloads;
pede autorização a cada download).
