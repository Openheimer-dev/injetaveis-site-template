# Diário de bordo — template de site para salão de injetáveis

Registro feito na hora em que cada etapa acontece. Horários no fuso do computador (America/Sao_Paulo, -03).

## Fase 0 — Preparação

### 24/12/2026 23:50 — Pasta de trabalho e ambiente
- A pasta `/home/open/Documents/Projeto Padrão/Injetaveis` já existia, vazia. A pasta com o nome sem acento (`Projeto Padrao`) não existe; adotei a pasta com acento, que é a que está aberta no OpenCode.
- O terminal do OpenCode roda dentro de um sandbox Flatpak (`org.freedesktop.platform`) que não enxerga as ferramentas do NixOS. Para usar os programas do sistema (Nix, Node, Python, Git, `gh`), os comandos são executados no host com `flatpak-spawn --host bash -lc '...'`.
- O sistema é NixOS 26.11. O `git` do host já está configurado (usuário `MIGUEL487`) e o `gh` já está autenticado na conta `MIGUEL487` com permissão de repositório.

### 24/12/2026 23:50 — Erro ao instalar o `uv` pelo instalador oficial
- **O que houve:** o `uv` não estava instalado. Baixei o instalador oficial (`astral.sh/uv`) e ele colocou o binário em `~/.local/bin/uv`. Ao rodar, o NixOS recusou: *"Could not start dynamically linked executable… NixOS cannot run dynamically linked executables intended for generic linux environments"* (código 127).
- **Causa:** o binário pronto do `uv` é compilado para Linux genérico e espera o carregador dinâmico em `/lib64/ld-linux-x86-64.so.2`, caminho que não existe no NixOS.
- **Correção:** removi os binários baixados e instalei o `uv` pelo próprio Nix, no perfil do usuário: `nix profile install nixpkgs#uv`. Resultado: `uv 0.13.10` funcionando. Foi uma instalação de usuário, não mexi em nenhuma configuração do sistema.

### 24/12/2026 23:51 — `uv tool install gflow-cli`: `libstdc++.so.6` não encontrado
- **O que houve:** a instalação do `gflow-cli` 0.122.0 terminou, mas qualquer comando `gflow` quebrava com `ImportError: libstdc++.so.6: cannot open shared object file`.
- **Causa:** o primeiro `uv tool install` usou um Python 3.14 baixado pelo próprio `uv` (build genérico). Esse Python e a biblioteca `greenlet` precisam de `libstdc++.so.6`, que no NixOS não fica nos caminhos padrão do sistema.
- **Correção:** reinstalei com `uv tool install --force --python /run/current-system/sw/bin/python3 gflow-cli` (Python do próprio NixOS) e, nas chamadas ao `gflow`, passo `LD_LIBRARY_PATH=/nix/store/3r57nrabqka34f0rscv7i167sivz3fly-gcc-16.2.0-lib/lib`. O `gflow --version` passou a responder `0.122.0`.
- **Observação:** existem três pastas `gcc-16.2.0-lib` no Nix store; uma delas é de 32 bits e causou o erro `wrong ELF class: ELFCLASS32`. Usei a de 64 bits (`3r57…`).

### 24/12/2026 23:54 — Playwright: `driver/node` não executa no NixOS
- **O que houve:** `uv tool run --from gflow-cli playwright install chromium` falhou com *"Could not start dynamically linked executable: …/playwright/driver/node"*.
- **Causa:** o pacote Python do Playwright traz um Node.js próprio compilado para Linux genérico, que procura o carregador dinâmico em `/lib64/ld-linux-x86-64.so.2`. No NixOS esse caminho aponta para o `stub-ld`, que só funciona se o `nix-ld` estiver ativado na configuração do sistema (não está). Isso é uma limitação conhecida do NixOS.
- **Correção (sem mexer no sistema):** o Playwright aceita a variável `PLAYWRIGHT_NODEJS_PATH`. Apontei para o Node do Nix (`/home/open/.nix-profile/bin/node`, v22.23.5). Com isso o driver do Playwright 1.66.1 voltou a rodar e o `playwright install chromium` baixou o Chromium 1260 e o headless shell 1260 para `~/.cache/ms-playwright`.
- **Problema que continuou:** os Chromium baixados pelo Playwright também são binários genéricos e não iniciam no NixOS pelo mesmo motivo (`stub-ld`). Testado: `chrome --version` e `chrome-headless-shell --version` retornam "Could not start dynamically linked executable".
- **Solução alternativa (também sem mexer no sistema):** o `gflow` aceita `CHROME_BINARY` apontando para qualquer navegador baseado em Chromium. Instalei o Chromium do nixpkgs no perfil do usuário (`nix profile add nixpkgs#chromium` → Chromium 159.0.8154.58, já compilado para NixOS) e passo `CHROME_BINARY=/home/open/.nix-profile/bin/chromium`. Ele roda em modo headless no teste (`--headless=new --dump-dom about:blank` devolveu o HTML).
- **O que fica pendente / decisão do usuário:** o caminho "oficial" seria ativar `nix-ld` (ou `programs.nix-ld.enable = true`) na configuração do NixOS; isso é configuração de sistema e **não foi feito**. Com as variáveis acima o fluxo deve funcionar sem essa mudança.

### 25/12/2026 00:00 — Ambiente pronto para o login
- Resumo das variáveis usadas em todo comando `gflow`/Playwright: `PATH` com `~/.nix-profile/bin` e `~/.local/bin`; `LD_LIBRARY_PATH` com a `gcc-16.2.0-lib` de 64 bits; `PLAYWRIGHT_NODEJS_PATH=~/.nix-profile/bin/node`; `CHROME_BINARY=~/.nix-profile/bin/chromium`.
- Próximo passo: `gflow auth login --browser chrome`. Como o OAuth é feito pelo usuário, o login será aberto e o trabalho para aqui até a confirmação.

### 25/12/2026 00:02 — Login aberto (aguardando o usuário)
- Criei um script temporário em `/tmp/opencode/gflow-login.sh` (fora do projeto, com permissão 700) só para carregar as variáveis de ambiente e rodar `gflow auth login --browser chrome`.
- O comando abriu uma janela do Chromium 159 no computador (processo `chromium` visível na lista de processos do host) na página de login do Google Flow. O log fica em `/tmp/opencode/gflow-login.log`.
- Aumentei o tempo limite do login para 12 horas (`GFLOW_CLI_AUTH_LOGIN_TIMEOUT=43200`) porque o padrão de 10 minutos poderia expirar enquanto o usuário lê a mensagem e faz o login.
- **Ação do usuário:** fazer o login na janela aberta e ir até o editor do Flow carregar (caixa de prompt e projetos visíveis). O `gflow` fecha o Chromium e verifica a sessão sozinho.
- **Status:** parado aqui, aguardando confirmação do usuário. Nenhuma etapa seguinte (MCP, imagem de teste, repositório) foi iniciada.

### 25/12/2026 00:10 — Login concluído pelo usuário
- O usuário fez o login na janela aberta. O `gflow` detectou, fechou o Chromium e verificou a sessão: `Flow session verified (mi.c.openheimer@gmail.com)`.
- `gflow auth status` confirmou: perfil `mi-c-openheimer` (renomeado a partir de `default`), cookies presentes, sessão verificada.
- O script temporário de login em `/tmp/opencode` não é mais necessário.

### 25/12/2026 00:12 — Registro do MCP no OpenCode: três ajustes
- **Problema 1 — onde fica o OpenCode:** o comando `opencode` não existe no PATH. O OpenCode Desktop roda em Flatpak (`ai.opencode.opencode`) e o binário da CLI fica em `/app/main/resources/opencode-cli` (versão v2.5.1). O config global fica em `~/.var/app/ai.opencode.opencode/config/opencode/opencode.jsonc`, com os servidores em `mcp.servers`.
- **Problema 2 — o sandbox Flatpak não vê o Nix do host:** dentro do OpenCode, `uvx`, `gflow`, Node e o Chromium do Nix não existem (o `/nix` visível no sandbox é outro). Um servidor MCP local rodando `uvx` diretamente não funcionaria.
  - **Solução:** criei `scripts/gflow-mcp.sh` no projeto. Ele exporta `PATH`, `LD_LIBRARY_PATH` (libstdc++ 64 bits), `PLAYWRIGHT_NODEJS_PATH` (Node do Nix) e `CHROME_BINARY` (Chromium do Nix) e executa `uvx gflow-cli mcp run --no-spend`. Registrei o servidor com:
    `opencode-cli mcp add --global google-flow -- flatpak-spawn --host "<caminho do projeto>/scripts/gflow-mcp.sh"`.
    Assim o OpenCode (no sandbox) chama o wrapper no host via `flatpak-spawn --host`.
- **Problema 3 — handshake MCP recusado:** o OpenCode v2.5.1 usa por padrão o protocolo MCP `2026-07-28` e o servidor `gflow-cli` falhou no handshake nesse modo (`connection is serving the 2026-07-28 protocol; the initialize handshake is not accepted`).
  - **Correção:** acrescentei `"protocol": "legacy"` na entrada `google-flow` do `opencode.jsonc`. Depois disso o log do OpenCode mostrou `mcp connected server=google-flow tools=32`. O comando `opencode-cli mcp list` às vezes ainda mostra `pending` enquanto o `uvx` inicia (leva alguns segundos), mas a sessão ativa recebeu as 32 ferramentas.
- **Confirmação do modo sem gasto:** o próprio servidor avisa no stderr `[gflow] no-spend mode: generate tools not registered`, e a lista de ferramentas não inclui `gflow_generate_image` nem `gflow_generate_video`.
- Não foi preciso reiniciar o OpenCode: a configuração foi aplicada ao vivo e o servidor apareceu nesta sessão.

### 25/12/2026 00:13 — Imagem de teste pelo Flow (1 imagem)
- **Comando:** `gflow image t2i "<prompt>" --model nano2 --aspect 1:1 -n 1 --out-file explicacao/teste-flow.png`.
- **Imagem gerada:** frasco de vidro âmbar com conta-gotas sobre uma pedra de travertino bege, uma gota de sérum cristalina ao lado, luz lateral suave, fundo areia. Sem texto, sem logo, sem rótulo, sem mãos nem rostos. Aprovada na revisão visual.
- **Prompt usado (teste):** "Fotografia editorial de natureza-morta minimalista: um frasco de vidro âmbar translúcido e uma gota de sérum cristalino sobre uma pedra de travertino bege, fundo em tom areia quente, luz suave de janela vindo da lateral, sombras delicadas, estética de clínica de estética premium, foco nítido no vidro, sem texto, sem logotipo, sem rótulo."
- **Detalhe:** o `gflow` gravou o arquivo como `explicacao/teste-flow.jpg` (JPEG 1024×1024), mesmo com `--out-file …png`; o formato real é detectado pelo conteúdo. O `ls` de `.png` falhou por isso (erro de verificação, não da geração).
- **Créditos:** antes 50, depois 50 (`gflow credits list`). A geração de imagem não consumiu créditos nesta conta.
- **Pipeline validado:** driver do Playwright com Node do Nix + Chromium do Nix em modo headless + transporte direto do Flow.

### 25/12/2026 00:15 — Repositório privado e primeiro commit
- `git init -b main`, `.gitignore` criado (ignora `node_modules`, `dist`, `.env*`, perfis de navegador, cookies, sessões, tokens, logs, `storage-state`, `test-results` etc.).
- Primeiro commit `46a5e69` — "chore: prepara projeto, diário e MCP do Flow (fase 0)" com `.gitignore`, `explicacao/diario.md`, `explicacao/teste-flow.jpg` e `scripts/gflow-mcp.sh`.
- Repositório criado com `gh repo create injetaveis-site-template --private --source=. --remote=origin --push`.
- **URL:** https://github.com/Openheimer-dev/injetaveis-site-template — visibilidade confirmada: `PRIVATE` (conta `Openheimer-dev`; o `gh` estava autenticado nessa conta, não em `MIGUEL487`).
- **Fim da Fase 0.**

## Fase 1 — Referências, direção criativa e plano de imagens

### 25/12/2026 00:16 — Início da Fase 1: pesquisa de referências
- Pesquisei referências de sites e identidades do setor (busca na web por estudos de caso de clínicas de estética injetável, premiações tipo Awwwards e pins do Pinterest sobre identidade visual de clínica de estética/med spa). Nenhum layout, texto ou imagem foi copiado: o material serviu para mapear o que o setor repete (bege + dourado + serifa + folha) e o que vale adaptar (disciplina de movimento, grade editorial, textura real).
- Também conferi conteúdo de saúde para escrever com responsabilidade: materiais da Anvisa sobre preenchedores, literatura revisada sobre toxina botulínica, bioestimuladores e skinboosters, e as regras de publicidade médica do CFM (Resolução 2.336/2023 e Manual de Publicidade Médica) — sem promessa de resultado e sem antes/depois fora do formato educativo.
- Referências principais anotadas: Odyssée (Nightjar), Vendôme Clinique, Aestheva Medical Aesthetics, SA Stavrakis Aesthetics, Bryhel Cosmetic Lab, Harem Clinic; pins do Pinterest "The Clinic — Skin. Health. Wellness." (Emmanate Creative), "Minimalist Branding for a Science-Driven Medical Aesthetics Brand", "Skin Rehab" e perfis de web design para med spa. A lista com o que foi aproveitado está em `docs/direcao.md`, seção 10.

### 25/12/2026 00:18 — Direção criativa (`docs/direcao.md`)
- Marca fictícia **Nácar** (madrepérola): "estética injetável, feita com escuta"; headline do hero "Feito para continuar sendo *você*.".
- Paleta própria para fugir do clichê bege+dourado: osso `#F3EDE3`, papel `#FAF6EF`, areia `#E4D7C5`, argila `#D9B8A6`, vinho `#5A1F2A`, tinta `#1B1413`, champanhe `#C7A467` (só traço/brilho).
- Tipografia: Instrument Serif (display e itálico) + Manrope variável (texto/interface), baixadas localmente via `@fontsource` (sem chamar o Google Fonts em produção).
- Ordem das seções definida: cabeçalho fixo, hero, sobre, procedimentos (4 painéis), como funciona a consulta (4 cenas), profissional, galeria do espaço, perguntas frequentes, contato/agendamento e rodapé.
- Coreografia: GSAP + ScrollTrigger + Lenis no mesmo ticker; Three.js só na gota perolada do hero com fallback de imagem; sequência "uau" no meio da página = travessia horizontal dos 4 procedimentos (pin + scrub que solta sozinho ao fim, sem sequestrar o scroll) e troca de cenas da consulta com sticky natural; `prefers-reduced-motion` desliga tudo; mobile sem WebGL/Lenis, com toque nativo e cartões empilhados.
- Conteúdo de saúde: placeholders visíveis entre colchetes para nome, registro, cargo, bio, formação, cidade, contatos, horário, CNPJ e ano; avisos de avaliação individual e de resultado variável; sem antes/depois, depoimento, preço, prazo, número ou registro inventado.

### 25/12/2026 00:19 — Plano de imagens (`docs/imagens.md`)
- 17 imagens para gerar na Fase 2, todas com o mesmo sufixo de luz/cor/estilo (luz de janela pela esquerda, paleta osso/areia/travertino/âmbar com acento vinho, editorial, sem texto/logo/rótulo), cada uma com arquivo, seção, posição, proporção desktop/mobile, animação e prompt completo.
- Prioridade P1 (essenciais): hero, sobre-01, procedimentos (4), profissional, espaco-sala e espaco-recepcao. P2: sobre-02, consulta (4), espaco-detalhe-01/02 e espaco-lounge.
- Proporções mestras limitadas às suportadas pelo `nano2` no Flow (3:4, 4:3, 1:1, 16:9, 9:16) com recorte para o enquadramento do layout; originais em `imagens-originais/` (fora do git, adicionado ao `.gitignore`).
- Checklist de revisão por imagem (texto acidental, mãos, rostos, seringa, anatomia/objetos, direção de arte, enquadramento, registro no diário) e fallback para placeholders se a cota acabar.
- Nenhuma imagem de produção foi gerada ainda: a Fase 2 só começa após o "ok" do usuário ao plano.

### 25/12/2026 00:21 — Usuário deu "ok" ao plano
- Usuário respondeu "ok" ao plano da Fase 1. Início da Fase 2: geração das imagens pelo Flow, começando pelas de prioridade P1.

### 25/12/2026 00:21 — Ferramentas para extrair prompts e gerar imagens
- `scripts/extrair-prompts.py` lê a tabela de `docs/imagens.md` e grava `imagens-originais/prompts.tsv` (nome, proporção mestra, prioridade e prompt completo). Conferido: 17 prompts (9 P1, 8 P2), nenhum truncado.
- `scripts/gerar-imagens.sh` percorre o TSV, pula imagem já existente, chama o `gflow image t2i` com as variáveis de ambiente do host e registra tudo em `imagens-originais/geracao.log`.
- Conferido que o ImageMagick 7.1.2 do host tem delegados para AVIF (1.23.7), HEIC e WebP (libwebp 1.6.0) — será usado para otimizar na Fase 2.

### 25/12/2026 00:22 — `hero-gota-fallback` (P1) gerada e aprovada
- Primeira tentativa levou ~58 s (houve um aviso do gflow: token recusado e renovado uma vez em navegador limpo, sem custo). Saída: `imagens-originais/hero-gota-fallback.jpg`, 896×1200 (3:4), 79.745 bytes.
- Revisão visual: uma única gota translúcida perolada em formato de gota, flutuando acima de papel osso granulado, com sombra suave à direita; paleta osso/areia/âmbar; sem texto, sem letras, sem logotipo; nada de mãos, rostos ou objetos estranhos. Aprovada.
- Disparei em segundo plano a geração das demais 8 imagens P1 (`scripts/gerar-imagens.sh P1`).

### 25/12/2026 00:31 — Lote P1 concluído e revisado (9 imagens P1 aprovadas)
- O lote rodou das 00:23 às 00:30 (≈50–85 s por imagem; o `gflow` renovou o token uma vez em `hero-gota-fallback`, sem custo). Resultado: 9 nomes processados, 0 falhas (`imagens-originais/geracao.log`).
- Revisão visual de cada arquivo novo:
  - `sobre-01` (896×1200, 113 KB) — **aprovada.** Close de ombro/clavícula com gota de sérum cristalino escorrendo, pele com textura real, tecido vinho desfocado no canto; sem rosto, sem mãos, sem texto.
  - `proc-toxina` (896×1200, 145 KB) — **aprovada.** Frasco de vidro transparente sem rótulo e seringa estéril reta e única (agulha, êmbolo e corpo proporcionais), em diagonal sobre travertino, fita de seda vinho; sem mãos, sem texto.
  - `proc-preenchimento` (896×1200, 85 KB) — **aprovada.** Duas gotas cristalinas de gel sobre cerâmica creme, com um pequeno ponto vinho; fundo areia; sem texto, sem mãos.
  - `proc-bioestimuladores` (896×1200, 124 KB) — **aprovada.** Frasco âmbar conta-gotas sem rótulo com líquido dourado sobre travertino poroso; tecido vinho desfocado ao fundo; sem rótulo, sem texto.
  - `proc-skinbooster` (896×1200, 83 KB) — **aprovada.** Gotas cristalinas de tamanhos variados sobre placa de vidro fosco tom nude, com película de gel e um detalhe vinho; sem recipientes, sem texto.
  - `profissional` (896×1200, 108 KB) — **aprovada.** Retrato editorial de mulher em três quartos com olhar direto, coque baixo, blazer/jaleco claro de corte minimalista sobre blusa areia, parede osso com luz lateral; mãos fora do quadro, sem texto ou logotipo na roupa.
  - `espaco-sala` (896×1200, 120 KB) — **aprovada.** Sala de procedimento com maca estofada areia e linho osso, cadeira de madeira e palha, bancada de travertino, cortina de linho e nicho iluminado; sem letreiros nem equipamentos chamativos.
  - `espaco-recepcao` (1200×896, 125 KB) — **aprovada.** Recepção com balcão curvo em gesso osso + travertino, banco vinho, espelho orgânico de latão, vaso de cerâmica com ramos secos, paredes curvas com luz embutida; sem texto, sem telas, sem pessoas.
- Nenhuma imagem P1 precisou ser refeita. Créditos: 50 antes e 50 depois (`gflow credits list`).

### 25/12/2026 00:38 — Lote P2 concluído e revisado (8 imagens P2 aprovadas)
- Disparei `scripts/gerar-imagens.sh P2` em segundo plano (00:30–00:38; ≈50–77 s por imagem; 8 nomes, 0 falhas).
- Revisão visual:
  - `sobre-02` (1200×896, 150 KB) — **aprovada.** Natureza-morta sobre travertino: frasco âmbar conta-gotas sem rótulo, placa de pedra osso com gota de sérum, linho areia e pétala vinho; sem texto.
  - `consulta-01` (896×1200, 114 KB) — **aprovada.** Sala de consulta com mesa redonda de travertino, duas xícaras de chá, caderno aberto em branco (capa kraft) e caneta vinho; poltronas areia desfocadas e arco de gesso ao fundo; sem texto legível, sem pessoas.
  - `consulta-02` (896×1200, 132 KB) — **aprovada.** Perfil de mulher com olhos fechados e expressão serena, pele natural com sardas e linhas suaves, cabelo preso, alça osso com debrum vinho; sem mãos, sem acessórios, sem agulhas, sem texto.
  - `consulta-03` (896×1200, 170 KB) — **aprovada.** Prancheta de madeira com papel em branco, lápis apontado, espelho redondo de latão, frasco âmbar desfocado no topo, linho osso e flor seca vinho; sem texto.
  - `consulta-04` (896×1200, 155 KB) — **aprovada.** Xícara de vidro âmbar com chá e fio de vapor, espelho de latão sobre linho osso e ramo seco vinho; sem texto.
  - `espaco-detalhe-01` (1024×1024, 126 KB) — **aprovada.** Bancada de travertino com dois frascos âmbar sem rótulo, pote de cerâmica fosca, linho dobrado e flor seca vinho, sob sombra diagonal; sem texto.
  - `espaco-detalhe-02` (896×1200, 125 KB) — **aprovada.** Poltrona em bouclé areia com almofada vinho e manta de linho osso, mesa lateral de pedra bege com livro fechado sem texto e copo âmbar, arco de gesso ao fundo; sem pessoas.
  - `espaco-lounge` (1376×768, 142 KB) — **aprovada.** Lounge amplo com sofá modular claro, duas poltronas curvas areia, mesa de travertino com vaso e ramos secos, tapete de lã cru, painel curvo com luz indireta e janelas altas com cortina de linho à direita; sem texto, sem pessoas.
- Total: **17 de 17 imagens aprovadas sem refação**. Créditos conferidos ao final: **50** (a geração `nano2` não consumiu créditos).

### 25/12/2026 00:44 — Otimização das imagens e derivados
- `scripts/otimizar-imagens.mjs` (roda no host com Node + ImageMagick 7.1.2): gera AVIF (qualidade 52) e WebP (qualidade 82) em `public/images/<base>-640` e `<base>-<mestra>` (mestra = largura real do original, limitada a 1200 px, sem upscale). Originais em `imagens-originais/` continuam fora do git.
- `espaco-lounge` veio 1376×768; a mestra exportada ficou 1200×670 (proporção 16:9 preservada) e `src/config.js` foi ajustado (`largura: 1200, altura: 670`). As demais mestras: 896×1200 (retratos 3:4), 1200×896 (paisagens 4:3), 1024×1024 (quadrado).
- Pesos finais: maior AVIF 57,1 KB (meta ≤ 250 KB) e maior WebP 89,8 KB (meta ≤ 350 KB) — bem abaixo das metas. Conferi visualmente a versão WebP de `consulta-03` (qualidade preservada, sem artefatos).
- **Decisões de implementação registradas:** (1) em vez de arquivos de recorte separados por proporção, os cortes desktop/mobile são feitos por CSS (`aspect-ratio` + `object-fit: cover`) sobre a mesma mestra, como permitido em `docs/imagens.md`; (2) capa de Open Graph `public/images/og-cover.jpg` (1200×630, 71 KB) derivada da recepção, por ser a imagem mais arquitetônica e reconhecível; (3) `public/favicon.svg` com monograma “N” desenhado em SVG (traço osso sobre vinho, ponto champanhe), sem depender de fonte externa; (4) a legenda de cada imagem ilustrativa segue junto da figura (texto alternativo descreve a cena).
- Erro corrigido no script: na primeira execução os arquivos saíram como `consulta-01.jpg-640.avif` (o `basename` não removia a extensão). Corrigi para remover `.jpg` antes de montar o nome, apaguei as saídas erradas de `public/images/` e rodei de novo — 68 arquivos AVIF/WebP + `og-cover.jpg` + `manifesto.txt`.
- Commit `0215eab` — "feat: gera, revisa e otimiza as 17 imagens da marca (fase 2)", empurrado para `main`.

## Fase 3 — Site (estrutura, seções, movimento e acessibilidade)

### 25/12/2026 01:10 — Base do projeto e montagem das seções
- Projeto criado com **Vite 8.4.6** e JavaScript puro (sem framework), com `package.json` / `package-lock.json` e `vite.config.js` (target `es2022`, `chunkSizeWarningLimit: 900`). Dependências: `gsap` 3.15.1, `lenis` 1.3.32, `three` 0.188.0, `@fontsource/instrument-serif` e `@fontsource-variable/manrope`; `playwright-core` 1.66.1 como devDependency. Scripts npm: `dev`, `build`, `preview`, `otimizar-imagens`, `qa` e `pdf`.
- **Conteúdo 100% centralizado em `src/config.js`** (497 linhas): marca, paleta, SEO/OG, navegação, CTA, interruptores de efeito, e os blocos de hero, sobre, procedimentos, consulta, profissional, galeria, FAQ, contato, rodapé e imagens. Textos com `*asteriscos*` viram itálico da fonte display; `[COLCHETES]` são placeholders visíveis.
- `index.html` criado com `lang="pt-BR"`, classe `no-js`, meta/OG/Twitter, favicon SVG, preload das 3 fontes locais e da imagem do hero em AVIF, skip link, `<noscript>` com aviso de que as seções dependem de JavaScript, `main#conteudo` com `tabindex="-1"`, 10 contêineres de seção e `<script type="module" src="/src/main.js">`.
- `src/main.js`: aplica `config.cores` como variáveis CSS em `:root`, sincroniza título/description/OG/Twitter/theme-color/canonical a partir de `config.js`, renderiza as 10 seções (cabeçalho, hero, sobre, procedimentos, consulta, profissional, espaço, dúvidas, contato, rodapé), remove `no-js`, inicia cabeçalho, FAQ, movimento e lightbox. CSS dividido em 13 arquivos (tokens, fontes, base e um por seção) e movimento em 11 módulos em `src/motion/`.
- **Decisão de acessibilidade:** as revelações são aplicadas por JS (`gsap.fromTo`/`set`), sem esconder conteúdo por CSS; com `prefers-reduced-motion: reduce`, nada é criado. Links cujo valor em `config.js` ainda tem `[COLCHETES]` apontam para `#contato`; links externos reais abrem com `target="_blank" rel="noopener noreferrer"`.

### 25/12/2026 01:12 — Movimento e coreografia
- **Rolagem suave:** Lenis somente em `min-width: 900px` sem redução de movimento, com `autoRaf: false` e um único ticker: `gsap.ticker.add((t) => lenis.raf(t * 1000))`, `lenis.on('scroll', ScrollTrigger.update)` e `ScrollTrigger.config({ ignoreMobileResize: true })` + `lagSmoothing(0)`. Em tablet/mobile a rolagem é nativa; o menu mobile usa `inert`, Esc, foco preso e trava de rolagem.
- **Hero:** pin de 200svh com palco sticky e cortina de transição (`sobre.cortina` sobe com `margin-top: -100svh`). A gota 3D em Three.js é carregada por `import('three')` dinâmico **somente** em `min-width: 900px` sem redução e com WebGL2 disponível; a classe `.com-gota-3d` é aplicada ao `[data-hero]` (não ao `<html>`), e a imagem AVIF estática permanece como fallback se o WebGL falhar. Escala da gota: `1.38` em `hero-liquid.js`.
- **Procedimentos (sequência “uau”):** em `min-width: 1024px` sem redução, um `ScrollTrigger` prende `[data-proc-viewport]` e conduz a travessia horizontal dos 4 painéis com `end: '+=' + round(distancia * 0.85)` e tween de `x: () => -distancia()`; o pin se solta sozinho no fim, sem sequestrar a rolagem. A barra inferior troca de tema (osso → areia → vinho → argila) com `color: var(--tema-texto)` e transição de cor. Abaixo de 1024px ou com redução, os 4 cartões empilham e a barra continua indicando o procedimento atual por scroll.
- **Como funciona a consulta:** no desktop, seção com 400svh e palco `position: sticky` sem pin do GSAP; as 4 etapas trocam no mesmo lugar e a imagem entra por wipe (`clip-path`), com a linha de progresso preenchendo por `scaleX`. Em tablet/mobile/redução, lista vertical de etapas com revelações leves. Corrigi a sincronia entre nó ativo, texto e imagem: a linha agora interpola entre nós em `limites = [0, 0.75, 1.75, 2.75]` e o estado é recalculado em `onUpdate` e `onRefresh`, então o nó aceso e a etapa visível contam sempre a mesma etapa.
- **Demais seções:** sobre com reveals e clip; profissional com entrada do retrato e ficha; galeria editorial em grade de 12 colunas no desktop e trilha horizontal com `scroll-snap` abaixo de 900px, com lightbox em `<dialog>` (setas, Esc, clique no fundo, foco devolvido e trava de rolagem); FAQ em acordeão acessível (`button` com `aria-expanded`/`aria-controls`, painel `hidden` fechado, altura animada, primeiro item aberto); contato e rodapé com revelações e palavra gigante “NÁCAR”.

### 25/12/2026 01:14 — Ajustes visuais feitos após revisão no navegador (desktop 1920×1080)
- **Legenda do profissional:** estava sobreposta ao bloco vinho, com contraste ruim; a estrutura foi ajustada para `<div class="profissional__coluna-retrato">` envolvendo `.profissional__visual` + `.profissional__legenda`, com a legenda abaixo do bloco e espaçamentos/paddings revisados no CSS (desktop, tablet e mobile).
- **Barra de progresso dos procedimentos:** o texto ficava escuro sobre o fundo vinho do tema 03; a barra passou a herdar `color: var(--tema-texto)` com transição, garantindo contraste em todos os temas.
- **Palavra “NÁCAR” do rodapé:** o gradiente com `background-clip: text` estava no pai `.rodape__palavra`, mas as letras têm `transform` próprio; o recorte foi movido para `.rodape__letra` (o gradiente agora acompanha cada letra) e a palavra voltou a aparecer no rodapé escuro.
- Build de verificação (`npm run build`): ~0,7 s, saída de ~57 kB CSS (gzip ~12 kB), ~215 kB JS do app (gzip ~74 kB) e chunk separado do Three.js (~752 kB, só carregado sob demanda no hero desktop). Servidor de preview local em `http://127.0.0.1:4173/` servindo `dist/`.

## Fase 4 — Qualidade (QA automatizado em Chromium)

### 25/12/2026 01:40 — Script de QA e primeira rodada
- Criei `scripts/qa.mjs` com Playwright + Chromium do host, salvando `explicacao/qa-report.json` e prints em `explicacao/prints/`. Viewports: **1920×1080**, **1366×768**, **tablet 820×1180** (toque), **mobile 390×844** e **360×800** (toque/mobile). Também roda cenários `prefers-reduced-motion: reduce` em 1366 e 390, e a página com JavaScript desativado.
- O que o QA verifica de fato: erros/avisos de console, `pageerror`, requisições falhas, overflow horizontal inicial/descendo/subindo, imagens quebradas (percorrendo a página e a trilha da galeria), âncoras internas, skip link, acordeão FAQ (clique e Enter, um aberto por vez), lightbox (abrir, seta, Esc, clique fora, foco devolvido, trava de rolagem), menu mobile (abrir, Esc, link, foco, `inert`), cabeçalho ao descer/subir, contraste AA de textos visíveis, alvos de toque ≥24px, reduced-motion (sem Lenis/3D/pin/`com-movimento`), ausência de JS (aviso visível) e prints das seções principais.
- **Primeira rodada:** zero erros de console/`pageerror`/requisições falhas e zero overflow em todos os viewports; porém o relatório apontou falsos positivos do próprio teste e um ajuste real de CSS:
  1. **Rolagem até o fim:** `page.mouse.wheel` em 70 passos não chegava ao fim no headless e caía no fallback. Troquei por `rolarEmPassos()` (scroll programático em passos de 0,7× a altura, com pausas), que percorre a página real de cima a baixo e de baixo a cima.
  2. **Imagens “quebradas”:** eram variantes ocultas da consulta (`display: none` no viewport atual) e imagens lazy da galeria horizontal ainda não visitadas. O filtro passou a ignorar imagens dentro de ancestrais ocultos (`offsetParent === null`), e o QA agora percorre a trilha da galeria em passos (simulando o swipe) e confere as 5 imagens da galeria + as 17 imagens visíveis.
  3. **Contraste:** os 3 alertas no desktop eram a capa dos procedimentos em fade (`opacity: 0.2`) durante a transição do pin. A coleta passou a considerar só elementos dentro da viewport e em estado estável de cada seção; no fim, 0 ocorrências de contraste em todos os viewports.
  4. **Pin dos procedimentos:** a detecção olhava o pai errado; corrigi para verificar `[data-proc-viewport]` dentro de `.pin-spacer`. O QA confirmou pin ativo só nos dois desktops (altura de `.proc` 7608px em 1920×1080) e empilhamento em tablet/mobile/reduced.
  5. **Skip link:** o teste do primeiro Tab rodava depois de cliques no FAQ; passei a testá-lo antes de qualquer clique (foco cai em `pular-link` → Enter → `#conteudo` em `MAIN`).
  6. **Alvos de toque no rodapé:** links de contato do rodapé ficavam em 24px no limite; adicionei `display: inline-flex; align-items: center; min-height: 24px` em `.rodape__lista a` (ajuste real de CSS).
  7. Corrigi também um `ReferenceError` no resumo do QA (`v` fora de escopo) e a espera pela animação do menu mobile antes de medir.
- **Resultado final da 2ª rodada:** `Nenhum problema automático encontrado.` Conferido no JSON: 5 viewports + 2 reduced + sem JS; 0 erros/avisos de console, 0 `pageerror`, 0 requisições falhas, 0 overflow (inicial, descida e subida), 17 imagens visíveis carregadas em cada viewport (5/5 na galeria), todas as âncoras com destino, skip link ok, FAQ ok (primeiro aberto; clique e Enter alternam e fecham os demais), lightbox ok (abre, imagem carrega, próxima troca 01→02, Esc e clique fora fecham, foco devolvido, `overflow` do body restaurado), menu mobile ok em 820/390/360 (abre com foco, `inert`, body travado; Esc fecha e devolve foco; link navega para #duvidas com alvo no topo e foco dentro), cabeçalho esconde ao descer e reaparece ao subir em 1920 e 1366, 0 falhas de contraste AA, 0 alvos pequenos, `consulta` com nó ativo = etapa visível (ambos 1 no ponto testado), reduced sem `com-movimento`/gota 3D/pin e com animações CSS desligadas, e sem JS exibindo o aviso `.aviso-js` com 0 seções montadas.
- **Revisão visual dos prints:** conferi os prints principais em `explicacao/prints/` (58 arquivos JPG): desktop 1920 e 1366 (hero, sobre, procedimentos no pin nos temas 01 e 03, consulta, profissional, galeria, FAQ, contato, rodapé), tablet 820 (procedimentos empilhados, consulta, profissional, FAQ, menu), mobile 390 e 360 (hero, sobre, procedimentos, consulta, profissional, galeria, FAQ, contato, rodapé, menu mobile), além de `reduced-1366` (hero estático) e `semjs` (aviso). Nenhum corte, sobreposição ou contraste ruim restante.
- **Limites do QA (para não superdimensionar a afirmação):** foi executado em Chromium 159 headless no Linux com renderização SwiftShader (software), não em aparelhos físicos nem em Safari/Firefox. Avisos de driver GL do SwiftShader foram registrados como aviso de ambiente e não como erro do site. Antes de publicar, recomenda-se um passe manual em aparelhos reais (iOS/Android) e nos navegadores de interesse.
- `explicacao/qa-report.json` e `explicacao/prints/` (≈3,6 MB) foram versionados como evidência do QA. Scripts temporários de verificação (`_ver*.mjs`, `_diag*.mjs`) removidos antes do commit.
- Commit `bb2549d` — "feat: monta o site Nácar com movimento e QA automatizado (fases 3 e 4)", empurrado para `main`.

## Fase 5 — PDF explicativo

### 25/12/2026 01:55 — Geração e revisão de `explicacao/explicacao.pdf`
- Criei `scripts/gerar-pdf.mjs` (script `npm run pdf`): monta um HTML A4 de **14 páginas** e imprime com o Chromium via `page.pdf()` (Playwright), usando as fontes locais (`public/fonts`), as cores da marca e os prints reais de `explicacao/prints/`. O script lê `explicacao/qa-report.json` e `dist/assets` para que os números do PDF (alturas, contagens de QA, tamanhos de build, quantidade de prints) sejam os reais do momento da geração.
- Conteúdo do PDF: capa; sumário e ficha do projeto; mapa das seções; direção criativa (paleta, tipografia, voz e conteúdo de saúde); como rodar (comandos, requisitos e estrutura de arquivos); customização de `src/config.js`; textos, contatos e checklist de placeholders; guia de imagens (tabela das 17 imagens, substituição e otimização); movimento e interação; acessibilidade e conteúdo responsável; QA com a tabela real dos 5 viewports; correções vs. falsos positivos + limites do teste; página de prints (desktop e mobile); checklist antes de publicar + onde está cada coisa.
- Conferências que o próprio script faz antes de gerar: 14 folios, 14/14 imagens carregadas, 3 fontes carregadas (`Instrument Serif`, itálico e `Manrope`) e nenhum conteúdo estourando a altura A4. Resultado: `explicacao/explicacao.pdf`, **3,13 MB, 14 páginas**.
- **Revisão visual do PDF (todas as 14 páginas):** instalei `pdfjs-dist` + `@napi-rs/canvas` em `/tmp/opencode/pdfcheck` (fora do projeto, só para inspeção) e renderizei cada página em JPG; também testei a abertura no visualizador de PDF do Chromium. Corrigi duas coisas encontradas nessa revisão: (1) um `${qtdPrints}` literal na página 11, porque o texto estava dentro de uma string simples — troquei por concatenação e adicionei uma verificação que falha se sobrar `${...}` no HTML; (2) a frase sobre `inert` nas páginas 10 e 11 dizia que o atributo ficava no restante da página, quando na verdade ele fica no menu mobile enquanto está fechado — ajustei a redação para o comportamento real. Depois disso, regerei o PDF e reconferi as páginas 10 e 11 renderizadas.
- `explicacao/explicacao.pdf` e `scripts/gerar-pdf.mjs` foram versionados. O HTML intermediário e as renderizações de inspeção ficam em `explicacao/_tmp/` (ignorado pelo git). As limitações do QA (Chromium headless com SwiftShader, sem aparelhos físicos/Safari/Firefox/leitores de tela) estão declaradas no próprio PDF.

