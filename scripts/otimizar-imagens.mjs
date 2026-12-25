#!/usr/bin/env node
// ============================================================================
//  Otimizador de imagens — Nácar
// ----------------------------------------------------------------------------
//  Lê os originais em `imagens-originais/*.jpg` (fora do git) e grava, para
//  cada um, AVIF + WebP em `public/images/<base>-<largura>.avif|.webp`:
//    • 640 px (versão leve para telas pequenas / srcset)
//    • largura mestra, sem upscale (a largura real do original, limitada a 1200)
//  Também deriva a capa de Open Graph (1200×630) a partir da recepção.
//
//  Uso (no host):  node scripts/otimizar-imagens.mjs
//  Requer ImageMagick 7 com delegados AVIF (libheif) e WebP.
// ============================================================================

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIG = join(RAIZ, 'imagens-originais');
const DEST = join(RAIZ, 'public', 'images');

const LARGURA_PEQUENA = 640;
const LARGURA_MAXIMA = 1200;
const QUALIDADE = {
  avif: 52,
  webp: 82,
  jpg: 82,
};

const MAGICK = process.env.MAGICK || (existsSync('/run/current-system/sw/bin/magick') ? '/run/current-system/sw/bin/magick' : 'magick');

function rodar(args) {
  return execFileSync(MAGICK, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function dimensoes(arquivo) {
  const saida = rodar(['identify', '-format', '%w %h', arquivo]).trim();
  const [largura, altura] = saida.split(/\s+/).map(Number);
  return { largura, altura };
}

function formatarBytes(n) {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`;
}

function converter(origem, destino, largura, tipo, qualidade) {
  const args = [origem, '-auto-orient', '-strip', '-colorspace', 'sRGB'];
  if (largura) args.push('-resize', `${largura}x`);
  args.push('-quality', String(qualidade));
  if (tipo === 'avif') args.push('-define', 'heic:speed=5');
  if (tipo === 'webp') args.push('-define', 'webp:method=6');
  args.push(destino);
  rodar(args);
  return statSync(destino).size;
}

function otimizarCapaOg() {
  const origem = join(ORIG, 'espaco-recepcao.jpg');
  if (!existsSync(origem)) return;
  const destino = join(DEST, 'og-cover.jpg');
  rodar([
    origem,
    '-auto-orient',
    '-strip',
    '-colorspace',
    'sRGB',
    '-resize',
    '1200x630^',
    '-gravity',
    'center',
    '-extent',
    '1200x630',
    '-quality',
    String(QUALIDADE.jpg),
    '-interlace',
    'Plane',
    destino,
  ]);
  console.log(`og-cover.jpg            1200×630  ${formatarBytes(statSync(destino).size)}`);
}

function principal() {
  mkdirSync(DEST, { recursive: true });
  if (!existsSync(ORIG)) {
    console.error(`Pasta de originais não encontrada: ${ORIG}`);
    process.exit(1);
  }

  const arquivos = readdirSync(ORIG)
    .filter((nome) => /\.jpe?g$/i.test(nome) && !nome.startsWith('.'))
    .sort();

  if (!arquivos.length) {
    console.error('Nenhum .jpg em imagens-originais/.');
    process.exit(1);
  }

  console.log(`ImageMagick: ${MAGICK}`);
  console.log(`Originais: ${arquivos.length} · Destino: public/images/\n`);

  const resumo = [];
  let maiorAvif = 0;
  let maiorWebp = 0;

  for (const nome of arquivos) {
    const base = nome.replace(/\.jpe?g$/i, '');
    const origem = join(ORIG, nome);
    const { largura, altura } = dimensoes(origem);
    const mestra = Math.min(largura, LARGURA_MAXIMA);
    const alturasMestra = Math.round((altura * mestra) / largura);
    const larguras = mestra > LARGURA_PEQUENA ? [LARGURA_PEQUENA, mestra] : [mestra];
    const saida = [];

    for (const w of larguras) {
      const alvo = w === mestra ? null : w;
      const alt = Math.round((altura * w) / largura);
      for (const tipo of ['avif', 'webp']) {
        const destino = join(DEST, `${base}-${w}.${tipo}`);
        const bytes = converter(origem, destino, alvo, tipo, QUALIDADE[tipo]);
        if (tipo === 'avif') maiorAvif = Math.max(maiorAvif, bytes);
        else maiorWebp = Math.max(maiorWebp, bytes);
        saida.push(`${w}.${tipo} ${formatarBytes(bytes)}`);
      }
      resumo.push({ base, w, alt });
    }
    console.log(`${base.padEnd(24)} ${String(largura).padStart(4)}×${String(altura).padEnd(4)} → mestra ${mestra}×${alturasMestra}  ·  ${saida.join('  ·  ')}`);
  }

  console.log('');
  otimizarCapaOg();

  const manifesto = resumo.map(({ base, w, alt }) => `${base}-${w}.avif|.webp ${w}×${alt}`).join('\n');
  writeFileSync(join(DEST, 'manifesto.txt'), `Arquivos gerados por scripts/otimizar-imagens.mjs a partir de imagens-originais/.\n\n${manifesto}\n\nog-cover.jpg 1200×630\n`, 'utf8');

  const avifOk = maiorAvif <= 250 * 1024;
  const webpOk = maiorWebp <= 350 * 1024;
  console.log(`\nMaior AVIF: ${formatarBytes(maiorAvif)} (meta ≤ 250 KB) ${avifOk ? '✓' : '✗'}`);
  console.log(`Maior WebP: ${formatarBytes(maiorWebp)} (meta ≤ 350 KB) ${webpOk ? '✓' : '✗'}`);
  if (!avifOk || !webpOk) process.exitCode = 2;
}

principal();
