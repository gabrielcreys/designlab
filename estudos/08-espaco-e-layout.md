# 08 · Espaço e layout

> Lido em 22/12/2026 nas documentações oficiais de Apple, Material 3, Fluent 2, Carbon, Atlassian e Ant Design
> (lista do jackluos). As regras abaixo são a nossa síntese; os valores de cada marca estão na tabela.

## A ideia em uma frase
Espaço diz **o que pertence a quê** e **o que importa mais**. O acabamento caro é a repetição de poucas medidas com
motivo, não uma medida secreta.

## O que cada sistema usa
| sistema | base | escala (px) | o que levar |
|---|---|---|---|
| Fluent 2 | 4 | 2 4 6 8 10 12 16 20 24 28 32 36 40 48 52 56 | 2, 6 e 10 existem para encaixar **ícones** na grade de 4 |
| Carbon | 2/4/8 | 2 4 8 12 16 24 32 40 48 64 80 96 160 | o pai distribui o espaço (stack com `gap`); o filho não carrega margem |
| Atlassian | 8 | 0 2 4 6 8 12 16 20 24 32 40 48 64 80 | três faixas por tamanho de peça (abaixo) |
| Ant Design | 8 | múltiplos de 8, grade de 24 colunas | a calha fica fixa e a coluna estica |
| Material 3 | — | três layouts prontos | feed, lista + detalhe, painel de apoio (principal com ~2/3) |
| Apple | — | margens e áreas seguras do sistema | decidir pelo **espaço disponível**, não pelo aparelho |

Fluent, Carbon e Atlassian dizem o mesmo com outras palavras: escala curta, perto = relacionado, mais espaço em volta = mais importante.

## Nossa escala
A de `tokens/tokens.css` continua: **4 8 12 16 24 32 48 64 96 144**. Ela já cobre o essencial.
| faixa | tokens | onde |
|---|---|---|
| dentro da peça | `--s-1` a `--s-2` (4–8) | ícone ↔ texto, itens de um grupo de botões, título ↔ descrição |
| a peça | `--s-3` a `--s-5` (12–24) | padding de botão, cartão e painel; avatar ↔ texto |
| a página | `--s-6` a `--s-10` (32–144) | entre blocos, entre seções, topo da página |

**Exceções aceitas:** 2, 6 e 10 px só para ajuste óptico de ícone ou de controle em pílula. Fora disso, use o token.
**Candidatos a token novo**, se a necessidade se repetir: 40 (está nas escalas de Fluent, Carbon e Atlassian), 20 e 80
(cada um em duas delas). Não acrescentados ainda.

## Regras
1. **Espaço de dentro < espaço de fora.** O vão entre grupos é pelo menos o dobro do vão dentro do grupo.
2. **`gap` no pai**, não margem no filho.
3. **Hierarquia por espaço antes de por enfeite.** Dê mais ar ao que importa antes de pôr linha, caixa ou cor.
4. **Pule um degrau no celular**, não escale tudo: 24 vira 16, 96 vira 64.
5. **Ajuste óptico vence a régua** quando o olho reclama (ícone de play, texto em caixa alta). Comente o motivo.
6. **Alvo de toque** de 44 × 44 px (iOS e web, segundo o Fluent) ou 48 × 48 (Android), mesmo com desenho menor. O estudo 04 pedia 40.
7. **Controles não ficam no pé da janela no desktop**: ela costuma passar da borda da tela (Apple).
8. **O fundo passa por baixo** de barra e lateral; o conteúdo respeita a área segura.
9. **Conteúdo cortado de propósito** (carrossel) mostra a mesma largura dos dois lados.
10. **Texto cresce:** com fonte maior, o que estava lado a lado empilha e nada é cortado.

## Layouts de partida
| tenho | começo por | no estreito |
|---|---|---|
| muitos itens parecidos | feed em grade | uma coluna |
| lista e detalhe | dois painéis | uma tela por vez, com transição de página |
| tarefa principal e apoio | principal ~2/3 + painel | apoio vira folha ou vai para baixo |
| decisão rápida | camada sobre a tela | folha de baixo |

Cuidado com a grade de cartões iguais: feed é para **itens do mesmo tipo**. Para argumento de venda, ver `04`.

## Estado do showcase (medido, não corrigido)
Em `showcase/app.css` + `lib/effects.css`, `padding`, `margin` e `gap` usam 30 tokens e 103 valores em px escritos à mão.
Desses 103, 60 estão fora da escala: os mais comuns são 10 (11×), 14 (10×), 6 (6×) e 18 (5×). A contagem é por expressão
regular e inclui ajustes ópticos legítimos, então é um mapa de onde olhar, não uma lista de erros.

## O vídeo do post
Mostra a mesma peça mudando só uma medida: dock com vão de 4 px e maior, lista em dois respiros, três cartões dividindo
as colunas de formas diferentes. Bom formato de demo para nós: **um controle, uma medida, o efeito na hora**.

## Fontes
developer.apple.com/design/human-interface-guidelines/layout · m3.material.io/foundations/layout/canonical-examples/overview ·
fluent2.microsoft.design/layout · carbondesignsystem.com/building-blocks/foundations/spacing/overview ·
atlassian.design/foundations/spacing · ant.design/docs/spec/layout
