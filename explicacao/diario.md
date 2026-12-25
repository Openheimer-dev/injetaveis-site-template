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

