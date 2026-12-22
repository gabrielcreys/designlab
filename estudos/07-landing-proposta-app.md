# 07 · Landing page, proposta, app

Estruturas que funcionam + onde entra cada efeito do design-lab. Sempre começar pelos
[tokens](../tokens/tokens.css) e pelas regras de [04 · sem cara de IA](04-anti-cara-de-ia.md).

## Landing page
1. **Hero (≤ 100dvh)** — promessa em 4–8 palavras, subtítulo de 1–2 linhas, 1 CTA forte + 1 discreto.
   Efeito: título com `.metal-text` *ou* fundo com vidro — um só.
2. **Prova imediata** — print/vídeo real do produto (não ilustração genérica).
3. **Como funciona** — 3 passos que **se conectam no scroll** (padrão `.connect` do showcase).
4. **Detalhe que encanta** — o "pico": uma interação para tocar (a onda, o vidro, o metal).
5. **Prova social real** — nomes e números verificáveis, ou nada.
6. **Preço/condições** — claro, sem asterisco escondido.
7. **CTA final + FAQ curto**.
Desempenho: LCP < 2.5 s; efeitos pesados só montam quando a seção entra na tela.

## Proposta comercial (HTML ou PDF)
1. Capa: cliente + objetivo em uma frase + data.
2. Entendimento do problema (com as palavras do cliente).
3. Proposta de solução em 3 blocos (o quê / como / resultado esperado).
4. Escopo e o que **não** está incluso.
5. Cronograma (linha do tempo simples, marcos com datas).
6. Investimento (tabela limpa, condições, validade).
7. Próximo passo (um botão/um contato).
Estilo: papel claro, 1 acento da marca do cliente, tipografia grande, muito espaço; animações só de entrada
(`.reveal`) e a troca dia/noite se for apresentada em tela. Imprimir: `@media print` sem animações.

## App (web ou mobile)
- Navegação em barra de vidro (pílula) com indicador que **desliza** entre abas (View Transitions/mola).
- Lista → detalhe com elemento compartilhado (`view-transition-name`).
- Confirmações importantes com a **onda** (pagamento, envio) — o estado novo nasce do botão.
- Sheets sobem com mola `smooth`; fecham com `--ease-exit` em 200–250 ms.
- Estados vazios e de erro desenhados; carregamento com orb/feixe só quando > 400 ms.

## HTML avulso / e-mail / one-pager
- Sem dependências; tokens inline; 1 efeito no máximo; funciona sem JS.

## Checklist de entrega (qualquer formato)
- [ ] Claro e escuro conferidos
- [ ] Celular (375 px) sem quebra
- [ ] Teclado: tudo alcançável, foco visível
- [ ] Movimento reduzido: tudo funciona
- [ ] Console sem erros; Lighthouse ≥ 90 em performance e acessibilidade
- [ ] Textos revisados (sem números inventados, microcopy específica)
