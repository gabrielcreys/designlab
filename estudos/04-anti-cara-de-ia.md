# 04 · Sem cara de IA

O que denuncia "isso foi gerado por IA" e o que fazer no lugar. Compilado de Impeccable (pbakaus),
Hallmark (Nutlope), scroll-craft (nateherkai) e do post do 观默 sobre "plástico de IA".

## Os vícios (evitar)
| vício | por que denuncia | no lugar |
|---|---|---|
| Degradê roxo→azul, texto em degradê | é o padrão de todo template | 1 acento sólido; degradê só em material (metal, vidro, onda) |
| Inter em tudo, tamanhos parecidos | sem hierarquia | fonte do sistema/SF; escala 1.25; títulos com tracking negativo (-0.035em) |
| "Eyebrow" (rótulo em CAPS espaçado) acima de **todo** título | tique de template | usar só quando o rótulo informa algo |
| Uma palavra colorida no título | clichê | peso e tamanho fazem a ênfase |
| Grade de 3 cards iguais com ícone em quadrado arredondado | "feature grid" genérica | conteúdo real, alturas e pesos diferentes, uma peça protagonista |
| Cards dentro de cards | ruído | espaço e linhas finas (hairline) separam |
| Contadores "01 / 06", "scroll ↓" | enfeite sem função | deixar o conteúdo puxar a rolagem |
| Números inventados ("+10k clientes") | mentira | só dados reais; sem dado, sem número |
| Formulário que agradece sem enviar | quebra de confiança | estados reais: enviando → enviado → erro |
| Hero que não cabe na tela | descuidado | hero ≤ 100dvh, CTA visível no primeiro olhar |
| Travessões e exclamações em excesso no texto | voz de IA | frases curtas, verbos concretos |
| Animação em tudo, ao mesmo tempo | ansiedade | um pico por tela; o resto responde, não "apresenta" |
| Sombras pesadas e cinzas | parece 2015 | sombras de 2 camadas, baixa opacidade, levemente azuladas |

## Regras positivas (o que dá "estúdio")
1. **Medida de leitura** 45–75 caracteres (`max-width: 62ch`).
2. **Espaço em base 4, ritmo 8**. Mais espaço entre seções do que dentro delas.
3. **Seis papéis de cor** no máximo (fundo, superfície, tinta, tinta 2, acento, estado) — **sem preto puro**.
4. **Duas famílias** tipográficas no máximo (texto + mono).
5. **Um pico emocional** por página (o "momento" — ex.: a onda, as telas que se encaixam).
6. **Contraste e foco**: AA no texto, `:focus-visible` sempre visível, alvos ≥ 44 px (ver `08`).
7. **Estados de verdade**: vazio, carregando, erro, sucesso — desenhados, não improvisados.
8. **Microcopy específica**: "Enviado para Marina Costa" > "Sucesso!".
9. **Fotografia/ilustração real** ou nenhuma — nada de blobs aleatórios como enfeite.
10. **Revisar no navegador** (Chrome DevTools MCP / Claude no Chrome): alinhamento, quebra no celular, console limpo.

## O que a pesquisa no X acrescentou (21/12/2026)
- **Sinais citados por várias pessoas:** gradiente e brilho roxos, três cards iguais, bounce e fade em tudo ("vira PowerPoint"),
  transição de template; na copy, "eleve sua marca", "cara de premium", prêmios e logos de cliente inventados.
- **Processo que funciona:** (1) pedir ao agente a lista de regras **antes** de montar e "onde você cairia em slop";
  (2) ancorar o conceito em nome, ofício e lugar reais; (3) HTML semântico pronto **sem** motion antes de pôr efeitos;
  (4) revisão por um **crítico novo** que não viu o plano, com nota por categoria (/jury).
- **Poucas skills:** elas repetem regras e brigam entre si. Referências: Emil (/apple-design, /review-animations),
  transitions.dev, gsap-skills; a ativa é a `design-lab`.
- **Correção desta lista:** degradê em texto é permitido quando é **material** (metal, vidro) e responde a algo
  (scroll, cursor, toque). Proibido é degradê como cor decorativa. (O título em metal do showcase fica.)

## Ferramentas para usar junto com o Claude
- `npx skills add nutlope/hallmark -g` — linter anti-slop (camadas Floor / Reflex / Finish).
- Impeccable (`npx impeccable detect`, 63 regras) — comandos *bolder, quieter, distill, typeset, animate, polish, audit*.
- DESIGN.md (VoltAgent/awesome-design-md) — arquivo de sistema de design por marca para colocar no projeto.

## Revisão em 5 passos (nosso universo)
1. **Cor:** um acento por tela. Degradê só como material que reage a algo.
2. **Forma:** três coisas iguais lado a lado é vício. Varie tamanho, ritmo ou papel.
3. **Movimento:** dois momentos por tela. Nada de fade+bounce em tudo.
4. **Copy:** frase curta, verbo no começo, um número só quando ele prova algo. Sem tricolon, sem "de verdade", sem travessão enfeitando, sem prêmio ou cliente inventado.
5. **Prova:** abra no Chrome real, no modo calmo e no claro/escuro. Se parece quebrado em qualquer um, está.

**Copy: antes → depois (padrões da auditoria)**
| antes | depois |
|---|---|
| enumeração de cinco itens no subtítulo | uma promessa concreta ("Estudos de interface com código") |
| instrução + explicação ("Role: as telas se aproximam…") | o resultado ("Três telas, um gesto.") |
| ponto e vírgula + número solto | duas frases curtas |
| botão genérico ("Ver transições") | botão que promete ("Ver a onda") |
