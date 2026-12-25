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

