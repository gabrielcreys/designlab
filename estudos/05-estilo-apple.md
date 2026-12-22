# 05 · Estilo Apple (sem copiar a Apple)

Objetivo: a **sensação** (calma, precisão, materiais, movimento físico), com identidade nossa.
Não usar logotipos, nomes de produto, fotos ou textos da Apple. A paleta do design-lab é própria.

## Tipografia
- SF Pro Display (títulos) / SF Pro Text (corpo) quando o sistema tiver; senão `-apple-system`,
  Segoe UI Variable, system-ui. Inter é o substituto mais comum (use com tracking ajustado).
- Títulos grandes e **justos**: tracking −0.035 a −0.045em, entrelinha 0.95–1.05, peso 650–700.
- Corpo 17px, entrelinha 1.5, tracking −0.011em. Legendas 12–14px em tinta secundária.

## Cor
- Fundo quase-branco quente ou cinza muito claro (referência pública do getdesign.md: parchment `#f5f5f7`,
  tinta `#1d1d1f`, azul de ação `#0066cc` como **único** acento). Nossa versão: `--canvas #f6f6f3`, `--ink #17171a`,
  `--accent oklch(57% .19 255)`.
- Escuro: não é preto puro (`#0c0c0e`), superfícies sobem em degraus (`#17171a`, `#202024`).
- Cor forte só em: ação principal, estado, material em movimento.

## Materiais
- **Vidro** em navegação e controles que flutuam sobre conteúdo (barra de abas, player, sheets) — nunca em blocos de texto.
- Realce de borda de 1px (luz de cima) + sombra de 2 camadas. Ver `--glass-*` nos tokens.
- Um material por camada: não empilhar vidro sobre vidro.

## Forma
- Raios: 6 / 10 / 14 / 22 / 32 / pílula. Raios internos = raio externo − padding.
- Cantos "contínuos" (superelipse) ficam mais suaves que arco circular — em CSS dá para aproximar com raios
  maiores e `corner-shape: squircle` onde houver suporte; no shader usar superelipse n≈3.26.
- Espaço base 8. Margens generosas; o conteúdo respira.

## Movimento
- Tudo responde ao dedo em < 100 ms; pressionar = 0.97 (getdesign cita 0.95 para botões grandes).
- Molas, não durações fixas. Interrupção sempre possível (nunca travar a UI esperando animação acabar).
- Transições com origem: o que abre sai de onde foi tocado e volta para lá (View Transitions com nome).
- Respeitar Reduzir Movimento trocando viagem por fade — sem remover a resposta.

## Checklist rápido "parece Apple?"
- [ ] Um acento só, usado com parcimônia
- [ ] Título grande, justo, com muito espaço em volta
- [ ] Nada de bordas grossas; hairlines de 1px com 8–16% de opacidade
- [ ] Sombras suaves de 2 camadas
- [ ] Toque com resposta imediata e volta com mola
- [ ] Movimento conecta as telas (nada "aparece do nada")
- [ ] Escuro e claro igualmente cuidados

Fonte de tokens públicos: getdesign.md/apple/design-md (via VoltAgent/awesome-design-md; não oficial).

## O que a Apple diz de fato (HIG: Layout, Materials e Motion, lidas em 22/12/2026)
Resumo nosso das páginas oficiais, que antes não tínhamos conseguido abrir.
- **Vidro é da camada de controles.** Navegação e controles flutuam sobre o conteúdo; o conteúdo em si não é de vidro.
  Exceção: controle que o dedo está mexendo (slider, chave), só enquanto mexe.
- **Pouco vidro.** Só nas peças funcionais mais importantes.
- **Regular para texto, clear só sobre mídia rica.** Clear sobre fundo claro pede uma camada escura de 35%.
- **Sob a barra, nada de tarja opaca:** o conteúdo se desfaz na borda da rolagem.
- **Interação frequente quase não anima.** O padrão já é discreto; animação própria não pode cobrar atenção toda vez.
- **Dá para cancelar.** Ninguém espera animação acabar, menos ainda na segunda vez.
- **Sai por onde entrou.** Abriu descendo, não fecha para o lado.
- **Toque responde com mais ênfase que trackpad.** O mesmo vidro reage menos ao mouse.
- **Nada que oscile sem parar**, em especial perto de 0,2 Hz.

**Onde o showcase diverge de propósito:** a lente grande da aba Vidro fica sobre conteúdo porque o vidro é o assunto da
página. Em projeto de cliente, vale a regra.
