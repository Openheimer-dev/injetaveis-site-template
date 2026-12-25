#!/usr/bin/env bash
# Sobe o servidor MCP do Google Flow em modo SOMENTE LEITURA (--no-spend).
#
# Por que este arquivo existe:
# - Neste computador (NixOS), o gflow/uvx/Node/Chromium ficam no perfil do usuário
#   (~/.nix-profile/bin) e o gflow precisa de LD_LIBRARY_PATH para achar a libstdc++.
# - O OpenCode Desktop roda dentro de um sandbox Flatpak que não enxerga o /nix do
#   sistema. Por isso o MCP é chamado pelo OpenCode assim:
#       flatpak-spawn --host "/caminho/do/projeto/scripts/gflow-mcp.sh"
#   e este script já exporta tudo o que o gflow precisa no host.
#
# Em uma máquina Linux comum (sem Flatpak/NixOS), registre direto:
#       opencode mcp add --global google-flow -- uvx gflow-cli mcp run --no-spend
set -euo pipefail

export PATH="$HOME/.nix-profile/bin:$HOME/.local/bin:/run/current-system/sw/bin:/usr/bin:/bin"
# libstdc++ de 64 bits do NixOS (o Python do gflow e a biblioteca greenlet precisam dela).
GCC_LIB="/nix/store/3r57nrabqka34f0rscv7i167sivz3fly-gcc-16.2.0-lib/lib"
export LD_LIBRARY_PATH="${GCC_LIB}${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"

# Playwright: usa o Node do Nix como driver e o Chromium do Nix como navegador
# (os binários genéricos baixados pelo Playwright não iniciam no NixOS sem nix-ld).
if [ -x "$HOME/.nix-profile/bin/node" ]; then
  export PLAYWRIGHT_NODEJS_PATH="${PLAYWRIGHT_NODEJS_PATH:-$HOME/.nix-profile/bin/node}"
fi
if [ -x "$HOME/.nix-profile/bin/chromium" ]; then
  export CHROME_BINARY="${CHROME_BINARY:-$HOME/.nix-profile/bin/chromium}"
fi

# --no-spend: o servidor NÃO registra ferramentas que gastam créditos.
exec uvx gflow-cli mcp run --no-spend "$@"
