#!/usr/bin/env python3
"""Extrai os prompts da tabela de docs/imagens.md para gerar as imagens.

Uso: python3 scripts/extrair-prompts.py
Gera imagens-originais/prompts.tsv com: nome <TAB> proporcao_mestra <TAB> prioridade <TAB> prompt
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC = ROOT / "docs" / "imagens.md"
OUT_DIR = ROOT / "imagens-originais"
OUT = OUT_DIR / "prompts.tsv"


def main() -> int:
    text = DOC.read_text(encoding="utf-8")
    lines = text.splitlines()

    # Prioridades da secao 7 (tabela de controle)
    prio = {}
    for line in lines:
        m = re.match(r"^\|\s*(\d{2})\s*\|\s*`([a-z0-9-]+)\.webp`\s*\|\s*(P[12])\s*\|", line)
        if m:
            prio[m.group(2)] = m.group(3)

    rows = []
    for line in lines:
        if not line.startswith("| `"):
            continue
        cols = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cols) != 6:
            continue
        m_name = re.match(r"^`([a-z0-9-]+)\.webp`$", cols[0])
        if not m_name:
            continue
        name = m_name.group(1)
        m_aspect = re.search(r"\*\*mestra (\d+:\d+)\*\*", cols[3])
        if not m_aspect:
            print(f"ERRO: proporcao mestra ausente em {name}", file=sys.stderr)
            return 1
        prompt = cols[5].strip()
        if len(prompt) < 200:
            print(f"ERRO: prompt curto demais em {name} ({len(prompt)} chars)", file=sys.stderr)
            return 1
        rows.append((name, m_aspect.group(1), prio.get(name, "P2"), prompt))

    esperado = 17
    if len(rows) != esperado:
        print(f"ERRO: esperava {esperado} linhas, encontrei {len(rows)}", file=sys.stderr)
        return 1
    faltando = [r[0] for r in rows if r[0] not in prio]
    if faltando:
        print(f"ERRO: sem prioridade para {faltando}", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(exist_ok=True)
    with OUT.open("w", encoding="utf-8") as fh:
        for name, aspect, p, prompt in rows:
            prompt = re.sub(r"\s+", " ", prompt)
            assert "\t" not in prompt and "\n" not in prompt
            fh.write(f"{name}\t{aspect}\t{p}\t{prompt}\n")

    p1 = [r[0] for r in rows if r[2] == "P1"]
    p2 = [r[0] for r in rows if r[2] == "P2"]
    print(f"OK: {len(rows)} prompts extraidos ({len(p1)} P1, {len(p2)} P2)")
    print("P1:", ", ".join(p1))
    print("P2:", ", ".join(p2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
