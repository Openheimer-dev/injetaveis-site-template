# Direção criativa — Nácar (template para salão de injetáveis)

> Documento de planejamento da Fase 1. Nada aqui foi copiado de outros sites: as referências serviram só para entender o que funciona no setor e o que evitar. A marca, os textos e as escolhas visuais são originais.

## 1. Conceito

**Marca fictícia:** **Nácar** — do latim *nacre* (madrepérola). É a camada iridescente que reveste a pérola: luz que muda conforme o ângulo, superfície que parece líquida e calma. A metáfora guia o site inteiro: **estética que revela, não que cobre**.

**Posicionamento:** estética injetável conduzida com escuta, precisão e respeito à expressão de cada pessoa. Um espaço para toxina botulínica, preenchimento, bioestimuladores e skinbooster — sem promessas, sem exageros e sem a estética genérica de "clínica de beleza".

**Frase de apoio (tagline):** *Estética injetável, feita com escuta.*

**Headline do hero:** *Feito para continuar sendo você.*

**Tom de voz:** calmo, culto, direto e acolhedor. Frases curtas em português do Brasil, sem jargão desnecessário, sem superlativos, sem "transformação", "resultado garantido", "sem dor", "nova você". Quando falta um dado real, aparece um placeholder visível entre colchetes (ex.: `[REGISTRO PROFISSIONAL]`).

**Por que não parecer um template de med spa:** o mercado repete "champagne + dourado + Cormorant + logo com folha". A Nácar usa **vinho profundo (oxblood)** como acento, **Instrument Serif** em escala editorial com itálico expressivo, micro-rótulos em caixa alta espaçada, numeração de seção como revista e duas sequências de movimento autorais: a **gota líquida em WebGL** no hero e a **travessia horizontal dos procedimentos**.

## 2. Paleta

| Token | Nome | Hex | Uso principal |
| --- | --- | --- | --- |
| `--bone` | Osso | `#F3EDE3` | Fundo padrão (hero, procedimentos claros, galeria) |
| `--paper` | Papel | `#FAF6EF` | Superfícies elevadas, cartões, seção de consulta |
| `--sand` | Areia | `#E4D7C5` | Fundos alternativos, FAQ, painel 02 |
| `--blush` | Argila | `#D9B8A6` | Painel 04 (Skinbooster), washes de hover |
| `--wine` | Vinho | `#5A1F2A` | Acento principal: painel 03, botões, detalhes, bloco atrás do retrato |
| `--ink` | Tinta | `#1B1413` | Texto principal e fundos escuros (Sobre, Contato, Rodapé) |
| `--champagne` | Champanhe | `#C7A467` | Só traço fino, brilho e detalhe decorativo (nunca texto pequeno) |

**Regras de contraste:** texto corrido só em `--ink` sobre fundos claros ou `--bone`/`--paper` sobre `--ink`/`--wine`. O vinho sobre osso tem contraste alto (aprox. 10:1) e o osso sobre vinho também. `--champagne` e `--blush` são decorativos. A cor da gota WebGL usa a mesma família: champanhe, blush, vinho e branco quente.

**Textura:** grão fotográfico finíssimo em overlay global (`SVG noise`, opacidade baixa) para tirar o aspecto "plástico" de tela.

## 3. Tipografia

| Papel | Fonte | Pesos | Uso |
| --- | --- | --- | --- |
| Display | **Instrument Serif** (regular e itálico) | 400 | Headlines gigantes, nomes, números de seção, palavra-marca |
| Texto e interface | **Manrope** (variável) | 300–700 | Parágrafos, botões, navegação, rótulos em caixa alta |

- **Escala display:** `clamp(3.4rem, 9.2vw, 9.5rem)` no hero; `clamp(2.5rem, 5.4vw, 5.5rem)` nas seções; itálico usado em uma palavra-chave por título (ex.: *você*, *se reconhece*, *conversa?*).
- **Corpo:** 16–19 px, entrelinha 1.6, medida máxima de 62 caracteres.
- **Micro-rótulos:** Manrope 600, 11–12 px, caixa alta, `letter-spacing: 0.18em`, com fio horizontal e índice (`01 — SOBRE`).
- **Fonte própria:** baixar `@fontsource/instrument-serif` e `@fontsource-variable/manrope` no projeto (sem chamadas ao Google Fonts em tempo de execução) e usar `font-display: swap` com preload das duas fontes principais.

## 4. Direção de imagem

- **Luz:** luz natural suave de janela vinda da lateral esquerda, sombras longas e delicadas, temperatura quente.
- **Paleta nas fotos:** osso, areia, travertino, âmbar e caramelo, com um único detalhe em vinho profundo.
- **Mood:** revista de beleza encontra laboratório calmo. Naturezas-mortas táteis (vidro, gel, pedra, linho, água), interiores de arquitetura minimalista e, só onde faz sentido, pele e rosto humanos com textura real. Nada de stock de gente sorrindo com jaleco, nada de agulha gigante, nada de antes e depois.
- **Assinatura de movimento da marca:** a gota perolada (hero) e o gesto de "atravessar" a página na horizontal (procedimentos).
- **Regra fixa:** nenhuma imagem gerada contém texto, letra, número, logotipo, marca-d'água ou rótulo. Quando há pessoa, é imagem ilustrativa e assim permanece identificada no site e nos documentos.
- **Revisão obrigatória de cada geração:** mãos (cinco dedos, articulações e unhas naturais), rostos (proporções, olhar, dentes, orelhas), seringas (agulha reta, êmbolo alinhado, sem derreter), anatomia e objetos (sem fusões estranhas), texto acidental (zero) e aderência à luz/paleta. Imagem reprovada é gerada de novo.

Os 16 prompts completos das imagens em uso estão em [`docs/imagens.md`](./imagens.md). O hero não usa imagem nem fallback visual: seu único elemento visual é a gota 3D em Three.js (WebGL2), com frame parado em `prefers-reduced-motion` e palco vazio (só fundo e texto) sem WebGL ou se a cena não renderizar o primeiro frame em até 4 s.

## 5. Grade, layout e ritmo de cor

- Grade de 12 colunas, largura máxima de 1440 px, margens laterais `clamp(20px, 5vw, 80px)`.
- Muito espaço negativo, fios de 1 px, cantos quase retos em cartões e **botões em pílula** para contraste tátil. Numeração de seção sempre visível.
- **Ritmo de cor das cenas:** Osso (hero) → Tinta (sobre) → Osso / Areia / Vinho / Argila (procedimentos, um painel por vez) → Papel (consulta) → Osso (profissional) → Osso (galeria) → Areia (FAQ) → Tinta + brilho vinho (contato e rodapé).
- Seções escuras entram com cantos superiores arredondados (`border-radius: 40px 40px 0 0`) sobre a cena anterior, como uma página virando.

## 6. Ordem das seções e conteúdo

| # | Seção | O que apresenta | Dados reais vs. placeholder |
| --- | --- | --- | --- |
| 0 | **Cabeçalho fixo** | Marca, links âncora, botão "Agendar avaliação", botão de menu no mobile | — |
| 1 | **Hero** | Kicker "Estética injetável · [CIDADE]", headline "Feito para continuar sendo *você*.", parágrafo curto, CTAs "Agendar avaliação" e "Conhecer os procedimentos", gota WebGL, aviso de avaliação individual | `[CIDADE]` |
| 2 | **Sobre** | Manifesto "Beleza não se impõe. *Se reconhece*.", texto da marca, quatro princípios (Escuta, Individualidade, Transparência, Continuidade), duas imagens, legenda de imagem ilustrativa | `[CIDADE]` se aparecer |
| 3 | **Procedimentos** | Aviso de avaliação individual + 4 painéis: 01 Toxina botulínica, 02 Preenchimento, 03 Bioestimuladores, 04 Skinbooster. Cada um com título, uma frase-resumo, "O que é" e "O que conversar na avaliação" | Texto educativo genérico, sem promessa, preço ou indicação |
| 4 | **Como funciona a consulta** | 4 cenas: 01 Escuta, 02 Avaliação, 03 Plano, 04 Acompanhamento. Texto educativo + imagem por cena | — |
| 5 | **Profissional** | Retrato, nome, registro, cargo, bio, formação/titulações, legenda "imagem ilustrativa" | `[NOME DA PROFISSIONAL]`, `[REGISTRO PROFISSIONAL]`, `[CARGO / ESPECIALIDADE]`, `[BREVE BIOGRAFIA]`, `[FORMAÇÃO]`, `[TITULAÇÕES]` |
| 6 | **Galeria do espaço** | 5 imagens em grade editorial (recepção, sala, dois detalhes, lounge), legendas e lightbox acessível | Legenda "Imagens ilustrativas — substitua pelas fotos reais do espaço" |
| 7 | **Perguntas frequentes** | 8 perguntas com respostas educativas (avaliação, diferenças entre procedimentos, indicação, resultados, riscos, combinação, quem pode aplicar, agendamento) | `[TELEFONE / WHATSAPP]`, `[E-MAIL]`, `[ENDEREÇO COMPLETO]`, `[HORÁRIO DE ATENDIMENTO]`, `[NOME DA PROFISSIONAL]`, `[REGISTRO PROFISSIONAL]` |
| 8 | **Contato / agendamento** | Headline "Vamos marcar *uma conversa?*", CTAs de WhatsApp e e-mail, endereço, horário, selo circular giratório | `[TELEFONE / WHATSAPP]`, `[E-MAIL]`, `[ENDEREÇO COMPLETO]`, `[HORÁRIO DE ATENDIMENTO]` |
| 9 | **Rodapé** | Palavra-marca gigante, navegação, procedimentos, contato, aviso educativo, responsável técnica, CNPJ, crédito de imagens ilustrativas, voltar ao topo | `[ANO]`, `[CNPJ]`, `[NOME DA PROFISSIONAL]`, `[REGISTRO PROFISSIONAL]`, contatos |

**Avisos de saúde presentes no site (obrigatórios):** "Cada procedimento exige avaliação individual." e "Conteúdo informativo; resultados variam de pessoa para pessoa e não há garantia de resultado." Nenhum antes e depois, depoimento, número de pacientes, preço, prazo de resultado ou registro profissional inventado.

## 7. Coreografia de movimento

**Regra de ouro:** o scroll nunca é sequestrado. Nada de `wheel` artificial, nada de seção que "segura" o usuário. Onde há cena longa, o avanço é proporcional ao scroll normal e termina sozinho.

### Base técnica
- **GSAP 3 + ScrollTrigger** para revelações, parallax, scrub, pin e troca de cenas.
- **Lenis** para rolagem suave, rodando **no mesmo loop do ticker do GSAP**:
  ```js
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  ```
- **Three.js** só no hero, para a gota líquida perolada (shader de SDF com refração/iridescência falsas que CSS e GSAP não conseguem reproduzir), que é o único elemento visual do palco. Carregado por `import()` dinâmico em qualquer largura com WebGL2; em `prefers-reduced-motion` renderiza um único frame parado. Sem WebGL, falha ou primeiro frame que não chega em até 4 s, o hero abre só com fundo e texto — sem SVG, imagem, CSS ou canvas alternativo —; se a cena carregar depois, entra com fade de opacidade.
- **Tela de carregamento** (`src/motion/carregador.js`): só na primeira visita da sessão e só com JS. O progresso acompanha tarefas reais (fontes locais e gota 3D), com mínimo de 1,2 s e teto de 4 s; a tela só sai depois que a gota 3D renderiza o primeiro frame, e a saída expande a gota e revela o hero. Com `prefers-reduced-motion`, o carregador vira uma versão simples com fade e a mesma gota 3D do hero aparece parada.
- **Uma única fonte de verdade para o movimento:** `src/motion/index.js` inicializa Lenis + ScrollTrigger e chama os módulos de cada seção; a gota 3D é decidida à parte, em todos os tamanhos. Com `prefers-reduced-motion: reduce`, Lenis, pin, scrub, splits e timelines são desligados e a gota 3D renderiza um frame único parado; o CSS entrega tudo visível e estático.

### Seção por seção

| Seção | Técnica | O que a animação faz |
| --- | --- | --- |
| **Entrada** | Carregador + GSAP timeline | Na primeira visita da sessão, a tela de carregamento (gota que enche, ondas, nome letra a letra e % real de fontes locais e gota 3D) cobre a tela e só sai depois do primeiro frame da gota, expandindo-a e chamando a revelação do hero. Depois, header e kicker surgem; linhas da headline sobem de máscaras (`overflow: hidden`) com stagger de 0,08 s e `expo.out`; parágrafo e CTAs entram por último. |
| **Hero** | ScrollTrigger scrub + Three.js | A gota perolada em WebGL2 é o único elemento visual do palco: flutua e muda de forma lentamente, e o ponteiro inclina a luz. Em `reduce` ela aparece parada; sem WebGL ou atraso além de 4 s, o palco fica sem elemento visual (só fundo e texto), e uma gota que chegue depois entra com fade. Ao rolar, a headline e o texto saem em velocidades diferentes, a gota cresce e desliza, e a seção escura "Sobre" sobe por cima com cantos arredondados (cortina). O wrapper do hero é `position: sticky` por cerca de 70 vh extras; depois libera. |
| **Sobre** | SplitText palavra a palavra + scrub | Título revela palavra por palavra; imagens abrem por `clip-path` e deslizam internamente em parallax (`yPercent` -6 → 6), a imagem menor no sentido oposto; palavra gigante "NÁCAR" ao fundo desliza na horizontal; fios se desenham. |
| **Procedimentos (sequência "uau")** | ScrollTrigger `pin` + scrub | No desktop (≥ 1024 px), a seção fixa por ~300 vh e a trilha de 4 painéis anda na horizontal conforme o scroll natural. Cada painel ocupa a tela, tem seu próprio fundo (osso, areia, vinho, argila), número gigante, título em máscara, texto e imagem com parallax interno no sentido oposto. Uma barra inferior mostra `01 — 04` e o progresso. Ao fim, o pin solta. No mobile e em `reduce`, os painéis viram cartões empilhados com revelação e parallax leve. |
| **Consulta (troca de cenas)** | CSS `position: sticky` + ScrollTrigger scrub | Palco fixo por ~320 vh: a coluna da direita cruza 4 imagens com wipe/`clip-path` e escala 1,06 → 1; a esquerda troca número, título e texto; a linha de progresso preenche e acende o nó da etapa. Sem `pin` do GSAP: o sticky natural não prende o scroll. No mobile, 4 blocos empilhados com linha vertical que se desenha. |
| **Profissional** | ScrollTrigger reveal + scrub | Retrato abre por `clip-path` de baixo para cima com parallax interno; bloco vinho atrás anda em velocidade diferente; nome e dados entram em linhas mascaradas; fio se desenha sob o nome. |
| **Galeria** | ScrollTrigger scrub + hover + `<dialog>` | Cada imagem abre por `clip-path` e anda em velocidade própria (parallax vertical de -8% a +10%). Hover desktop: imagem cresce 1,04, legenda e cursor "Ampliar" aparecem. Clique/Enter abre lightbox acessível com navegação por setas e Esc. Mobile: trilha horizontal com scroll-snap nativo e revelação por IntersectionObserver. |
| **FAQ** | SplitText + GSAP height | Título revela por palavras; cada pergunta entra com stagger. Acordeão com botão `aria-expanded`: altura animada por GSAP, ícone + gira para ×. Teclado e leitor de tela funcionam; sem JS, os itens ficam abertos. |
| **Contato** | ScrollTrigger + CSS | Headline sobe em linhas; links e dados entram escalonados; selo circular de texto gira devagar (pausa com reduced motion); brilho vinho ao fundo desloca de leve com o scroll. |
| **Rodapé** | ScrollTrigger + Lenis | Palavra-marca gigante revela letra por letra; "Voltar ao topo" usa `lenis.scrollTo(0)` (ou scroll nativo suave em `reduce`). |
| **Micro-interações** | CSS + GSAP | Botões em pílula com seta que desliza; links com sublinhado que cresce; cursor customizado ("Ampliar", "Arrastar") só em desktop com ponteiro fino. |

### Mobile (até 899 px)
- Lenis desligado: toque nativo.
- Hero com a mesma gota 3D em WebGL2 em todos os tamanhos de tela, com flutuação do shader; em `prefers-reduced-motion`, frame único parado; sem WebGL ou atraso além de 4 s, só fundo e texto, sem mídia/fallback.
- Procedimentos e consulta em cartões empilhados; galeria em trilha `scroll-snap` nativa; menu em tela cheia com foco preso e Esc.
- Revelações mais curtas, sem cursor customizado, sem parallax pesado; imagens `loading="lazy"` e `decoding="async"`.

### `prefers-reduced-motion: reduce`
- Conteúdo 100% visível e estático; rolagem nativa; sem pin, sem scrub, sem split, sem rotação; imagens ficam na posição final; o carregador vira versão simples com fade; a gota 3D do hero aparece parada (mesmo shader, frame único, sem loop/ponteiro); accordion e menu só com transição instantânea; galeria mobile vira grade vertical.

## 8. Stack e arquitetura (Fase 3)

- **Vite** + JavaScript puro (ES Modules), sem framework, para um template leve e fácil de vender.
- **Dependências:** `gsap`, `lenis`, `three`, `@fontsource/instrument-serif`, `@fontsource-variable/manrope`. Em desenvolvimento: `vite`, `playwright` (testes), `sharp` (otimização de imagem).
- **Estrutura prevista:**
  ```
  index.html
  src/config.js            ← ARQUIVO CENTRAL DE CUSTOMIZAÇÃO (marca, cores, textos, contatos, serviços, caminhos das imagens)
  src/main.js              ← monta as seções a partir do config e orquestra carregador + movimento
  src/sections/*.js        ← um módulo por seção (hero, sobre, procedimentos, consulta, profissional, galeria, faq, contato, rodape)
  src/motion/*.js          ← carregador.js, index.js (Lenis/ScrollTrigger), hero-liquid.js (Three.js), reveals.js, seções, FAQ e galeria
  src/styles/*.css         ← tokens, fontes, base, carregador, seções, responsivo, reduced-motion
  public/images/*.webp|.avif  ← 16 imagens otimizadas (nomes definidos em docs/imagens.md)
  public/_headers          ← cabeçalhos de publicação (X-Robots-Tag noindex no preview)
  scripts/                 ← utilitários (otimização de imagens, testes de qualidade, geração do PDF)
  docs/                    ← direcao.md, imagens.md
  explicacao/              ← diario.md, prints, explicacao.pdf
  ```
- **Build:** `npm run dev` para desenvolvimento, `npm run build` gera `dist/` estático (pode ser hospedado em qualquer lugar) e `npm run preview` serve o build.

## 9. Acessibilidade, performance e conformidade

- **Acessibilidade:** HTML semântico, um `<h1>`, âncoras com `scroll-margin-top`, skip link, foco visível (`:focus-visible`), menu e lightbox com foco preso e fechamento por Esc, accordion com `aria-expanded`/`aria-controls`, textos alternativos descritivos em todas as imagens, contraste AA, cursor customizado nunca substitui o foco do teclado. Com JS desligado, um `<noscript>` avisa que o site precisa de JavaScript (as seções são renderizadas a partir do config).
- **Performance:** imagens AVIF/WebP com `srcset`/`sizes`, dimensões explícitas, demais imagens `loading="lazy"`, fontes locais com subset latino e preload, hero sem imagem e sem fallback visual (gota 3D em canvas WebGL2), Three.js carregado sob demanda somente quando há WebGL2, DPR limitado a 1,75, pausa do render quando a aba ou o canvas saem de vista, `will-change` só durante animações.
- **Conformidade (área de saúde):** sem antes e depois, depoimentos, números inventados, preços, prazos, garantias ou registro profissional fictício. Placeholders visíveis entre colchetes. Aviso de avaliação individual no hero, nos procedimentos, na consulta, no FAQ e no rodapé.
- **LGPD:** o template não usa cookies de rastreamento nem coleta dados; links de contato abrem WhatsApp/e-mail. Se o cliente instalar analytics, é por conta dele.

## 10. Referências consultadas (inspiração, não cópia)

| Referência | O que observamos | O que levamos para a Nácar (de forma original) |
| --- | --- | --- |
| **Odyssée — Nightjar** (Awwwards SOTD, out/2026; análise em animorio.com) | Clínica em branco quente e azul-meia-noite; Lenis no ticker do GSAP; SplitText palavra a palavra; linha do tempo única; sequência de cenas calma. | A disciplina do movimento (uma curva, uma linha de progresso por cena) e a crítica de acessibilidade: aqui o `reduce` desliga tudo de verdade. |
| **Vendôme Clinique — advanced.team** | Site como editorial de revista; 3D a serviço da história. | A ideia de usar 3D só onde ele é insubstituível (a gota) e o layout com cara de revista. |
| **Aestheva Medical Aesthetics — Belle White Creative** | Instrument Serif + Manrope, branco quente, fotografia de pele real em vez de stock. | O par tipográfico e o compromisso com textura real; a paleta ganhou vinho e âmbar para não parecer "clean genérico". |
| **SA Stavrakis Aesthetics — Christy Ioannou** | Neutros quentes, tipografia editorial forte, retrato do profissional como conteúdo principal. | A seção da profissional conduzida por retrato e dados claros (com placeholders). |
| **Opal Aesthetics / Lumière Aesthetics / Face Doctors** | Estética "quiet luxury": neutros cremosos, serifas de alto contraste, calma clínica. | O clima calmo; evitamos o dourado excessivo e o script decorativo. |
| **Bryhel Cosmetic Lab — antara.studio** (Awwwards SOTD) | Timeline horizontal e galeria animada com elegância. | A inspiração para a travessia horizontal dos procedimentos, sem prender o scroll. |
| **Harem Clinic — Woetive** | Luxo cerimonial em azul profundo e champanhe. | O contraste de cenas escuras entre seções claras; trocado por tinta e vinho. |
| **Pinterest** — "The Clinic — Skin. Health. Wellness." (Emmanate Creative, pin/244320348531989444); "Minimalist Branding for a Science-Driven Medical Aesthetics Brand" (pin/581386633185983662); "Skin Rehab" (pin/840202874273052276); "Luxury Brand & Website Design Portfolio" (Sarah Shuttle); "Editorial + Typography + Grid" (Sasha Mozdir); perfis "Med Spa Website Design" (Mila Design Co., SMPLY Studio) | Moods de embalagem e identidade em tons terrosos, grids editoriais e o padrão visual repetido do setor. | A paleta terrosa e a grade editorial; o diagnóstico do que evitar (mais um med spa bege com folha e dourado). |
| **Conteúdo de saúde** — Anvisa (preenchedores e bioestimuladores; alerta sobre produtos injetáveis), revisões no PubMed/PMC e Anais Brasileiros de Dermatologia, Resolução CFM 2.336/2023 e Manual de Publicidade Médica | Diferenças entre toxina botulínica, preenchedores, bioestimuladores e skinboosters; riscos e necessidade de avaliação individual; regras de publicidade (sem promessa, sem antes e depois isolado). | A forma de escrever: educativa, sem promessa, com aviso de avaliação individual e placeholders em vez de dados inventados. |

## 11. Critérios de aceite

- [ ] Nenhum texto, número, depoimento, preço, registro ou antes/depois inventado; placeholders visíveis onde falta dado real.
- [ ] Variáveis de marca, texto, cor, contato, serviços e imagens só em `src/config.js`.
- [ ] GSAP + ScrollTrigger + Lenis no mesmo ticker; Three.js só no hero, como único elemento visual (sem imagem, SVG ou CSS de fallback); frame parado em `reduce`; sem WebGL/atraso >4 s abre só com fundo e texto e gota tardia entra com fade.
- [ ] Tela de carregamento só na primeira visita da sessão, ligada a tarefas reais (fontes e gota 3D; mín. 1,2 s / máx. 4 s), que só sai depois do primeiro frame da gota, com saída que emenda no hero, versão simples em `reduce` e ausente sem JS.
- [ ] Uma sequência "uau" no meio da página que não prende o scroll.
- [ ] `prefers-reduced-motion` respeitado em todas as seções; mobile com toque nativo e efeitos mais leves.
- [ ] Testes reais em 1920×1080, 1366×768, tablet, 390×844 e 360×800, rolando para cima e para baixo, sem erro no console, sem rolagem lateral, teclado funcionando, contraste legível e imagens pesadas com carregamento progressivo.
