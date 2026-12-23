# Créditos
Código de terceiros usado em `lib/` e projetos que serviram de referência.
Licenças lidas nos arquivos originais em 22/12/2026.

## Código e receitas com aviso obrigatório

### Libraries.dev, de Jakub Antalik (MIT)
Fonte: https://github.com/Jakubantalik/Libraries.dev (commit `d25a1ec`)

| Arquivo daqui | De onde vem | O que foi usado |
|---|---|---|
| `lib/motion.js` | `packages/liquid-gooey/src/spring.ts` | presets `snappy`, `smooth` e `bouncy`; simulação de mola em `spring()`, adaptada |
| `lib/voice.js` | `packages/voice-glow` | faixas de frequência, portão, saturação e tempos; código reescrito |

Licença da raiz e do `voice-glow`:

```text
MIT License

Copyright (c) 2026 Jakub Antalik

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Licença do pacote `liquid-gooey`:

```text
MIT License

Copyright (c) 2026 Jakub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Referências, sem código copiado
Inspiraram efeitos ou técnicas. O código daqui foi escrito à parte.

| Arquivo daqui | Referência | Licença de lá |
|---|---|---|
| `lib/metal.js` | `metal-fx`, Libraries.dev | MIT |
| `lib/wave.js` | `distortion-waves`, Libraries.dev | MIT |
| `lib/pixel.js` | `img-fx`, Libraries.dev | MIT |
| `lib/orb.js` | `thinking-orbs`, Libraries.dev | MIT |
| `lib/glass.js` | artigo da kube.io, https://kube.io/blog/liquid-glass-css-svg/ | não declarada; usada só a técnica explicada no artigo |

As fontes dos estudos estão em `estudos/fontes.md`.

Este arquivo cobre o código de terceiros. Ele não dá licença de uso do restante do repositório.
