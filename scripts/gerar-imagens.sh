#!/usr/bin/env bash
# Gera as imagens do site pelo Google Flow (gflow-cli) a partir de imagens-originais/prompts.tsv.
#
# Uso:
#   scripts/gerar-imagens.sh P1            # gera as de prioridade P1 ainda ausentes
#   scripts/gerar-imagens.sh P2            # gera as de prioridade P2 ainda ausentes
#   scripts/gerar-imagens.sh todos         # P1 e depois P2
#   scripts/gerar-imagens.sh nome-1 nome-2 # gera apenas os nomes citados
#
# Saida: imagens-originais/<nome>.jpg (original do Flow, sem edicao).
# Pula arquivos que ja existem. Registra cada tentativa em imagens-originais/geracao.log.
set -u

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORIG="$RAIZ/imagens-originais"
TSV="$ORIG/prompts.tsv"
LOG="$ORIG/geracao.log"

if [ ! -f "$TSV" ]; then
  echo "ERRO: $TSV nao existe. Rode: python3 scripts/extrair-prompts.py" >&2
  exit 1
fi

mkdir -p "$ORIG"
touch "$LOG"

# Ambiente do host (NixOS): mesmas variaveis validadas na Fase 0
export PATH="$HOME/.nix-profile/bin:$HOME/.local/bin:$PATH"
export LD_LIBRARY_PATH="/nix/store/3r57nrabqka34f0rscv7i167sivz3fly-gcc-16.2.0-lib/lib"
export PLAYWRIGHT_NODEJS_PATH="$HOME/.nix-profile/bin/node"
export CHROME_BINARY="$HOME/.nix-profile/bin/chromium"

alvo=("$@")
if [ "${#alvo[@]}" -eq 0 ]; then
  echo "Uso: $0 P1 | P2 | todos | <nome>..." >&2
  exit 1
fi

# Monta a lista de nomes respeitando a ordem do TSV (P1 primeiro na tabela)
nomes=()
if [ "${alvo[0]}" = "todos" ] || [ "${alvo[0]}" = "P1" ] || [ "${alvo[0]}" = "P2" ]; then
  # ordem: P1 antes de P2
  for prio_busca in P1 P2; do
    for filtro in "${alvo[@]}"; do
      if [ "$filtro" = "todos" ] || [ "$filtro" = "$prio_busca" ]; then
        while IFS=$'\t' read -r nome _aspect p _prompt; do
          [ "$p" = "$prio_busca" ] && nomes+=("$nome")
        done < "$TSV"
      fi
    done
  done
else
  nomes=("${alvo[@]}")
fi

falhas=0
for nome in "${nomes[@]}"; do
  linha="$(awk -F'\t' -v n="$nome" '$1==n {print; exit}' "$TSV")"
  if [ -z "$linha" ]; then
    echo "AVISO: nome desconhecido no TSV: $nome" | tee -a "$LOG"
    falhas=$((falhas + 1))
    continue
  fi
  IFS=$'\t' read -r _nome aspect _prio prompt <<< "$linha"
  saida="$ORIG/$nome.jpg"
  if [ -s "$saida" ]; then
    echo "$(TZ=America/Sao_Paulo date '+%F %T') PULADO (ja existe) $nome" | tee -a "$LOG"
    continue
  fi
  echo "==> $(TZ=America/Sao_Paulo date '+%F %T') gerando $nome (aspect $aspect, ${#prompt} chars)" | tee -a "$LOG"
  gflow image t2i "$prompt" --model nano2 --aspect "$aspect" -n 1 --out-file "$saida" >> "$LOG" 2>&1
  rc=$?
  if [ $rc -eq 0 ] && [ -s "$saida" ]; then
    echo "$(TZ=America/Sao_Paulo date '+%F %T') OK $nome (rc=0, $(stat -c%s "$saida") bytes)" | tee -a "$LOG"
  else
    echo "$(TZ=America/Sao_Paulo date '+%F %T') FALHA $nome (rc=$rc)" | tee -a "$LOG"
    falhas=$((falhas + 1))
  fi
done

echo "==> $(TZ=America/Sao_Paulo date '+%F %T') fim: ${#nomes[@]} nomes, $falhas falha(s)" | tee -a "$LOG"
[ "$falhas" -eq 0 ]
