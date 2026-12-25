// Utilidades de HTML/atributos compartilhadas pelas seções.

/** Escapa texto para uso seguro em HTML. */
export function esc(valor = '') {
  return String(valor)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Escapa e converte *trecho* em <em>trecho</em>. */
export function rich(texto = '') {
  return esc(texto).replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/**
 * Quebra um texto em palavras envolvidas por máscaras (para revelação).
 * Suporta itálico com *asteriscos* atravessando várias palavras.
 */
export function splitPalavras(texto = '') {
  const partes = String(texto).split(/(\*[^*]+\*)/g).filter(Boolean);
  const saida = [];
  for (const parte of partes) {
    const italico = parte.length > 1 && parte.startsWith('*') && parte.endsWith('*');
    const limpo = italico ? parte.slice(1, -1) : parte;
    for (const palavra of limpo.trim().split(/\s+/)) {
      if (!palavra) continue;
      const conteudo = italico ? `<em>${esc(palavra)}</em>` : esc(palavra);
      saida.push(`<span class="mascara-palavra"><span class="palavra">${conteudo}</span></span>`);
    }
  }
  return saida.join(' ');
}

/** Bloco de título com uma máscara por palavra. */
export function tituloHtml(linhas, { tag = 'h2', classe = 'display display--secao', id = '' } = {}) {
  const idAttr = id ? ` id="${esc(id)}"` : '';
  const conteudo = linhas
    .map((linha) => `<span class="linha">${splitPalavras(linha)}</span>`)
    .join(' ');
  return `<${tag} class="${classe}"${idAttr}>${conteudo}</${tag}>`;
}

/** Rótulo editorial: "01 — Sobre" com fio e índice. */
export function rotuloHtml(indice, rotulo, { claro = false, tinta = false } = {}) {
  const classe = claro ? 'rotulo rotulo--escuro' : tinta ? 'rotulo rotulo--tinta' : 'rotulo';
  const idx = indice ? `<span class="rotulo__indice">${esc(indice)}</span> <span aria-hidden="true">—</span> ` : '';
  return `<p class="${classe}">${idx}<span>${esc(rotulo)}</span></p>`;
}

/** Monta um <picture> progressivo (AVIF → WebP → JPG/WebP base) com srcset. */
export function pictureHtml(imagem, opcoes = {}) {
  const {
    sizes = '100vw',
    className = '',
    loading = 'lazy',
    fetchpriority = '',
    alt = null,
    decorative = false,
  } = opcoes;
  const { base, larguras, largura, altura, alt: altPadrao } = imagem;
  const lista = larguras && larguras.length ? larguras : [largura];
  const srcset = (ext) => lista.map((w) => `${base}-${w}.${ext} ${w}w`).join(', ');
  const maior = lista[lista.length - 1];
  const textoAlt = decorative ? '' : esc(alt ?? altPadrao ?? '');
  const fp = fetchpriority ? ` fetchpriority="${fetchpriority}"` : '';
  const classe = className ? ` class="${className}"` : '';

  return (
    `<picture${classe}>` +
    `<source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">` +
    `<source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}">` +
    `<img src="${base}-${maior}.webp" alt="${textoAlt}" width="${largura}" height="${altura}" loading="${loading}" decoding="async"${fp}>` +
    `</picture>`
  );
}

/** true quando o valor ainda é um placeholder entre colchetes. */
export function ehPlaceholder(valor) {
  return typeof valor === 'string' && /\[[^\]]+\]/.test(valor);
}

/**
 * Resolve um href de contato: se o link ainda for placeholder (ou vazio),
 * aponta para a própria seção de contato em vez de gerar um link quebrado.
 */
export function hrefSeguro(url, fallback = '#contato') {
  if (!url || ehPlaceholder(url)) return fallback;
  return url;
}

/** Atributo target/rel para links externos reais. */
export function externoAttrs(url) {
  if (!url || ehPlaceholder(url) || url.startsWith('#') || url.startsWith('mailto:') || url.startsWith('tel:')) return '';
  return ' target="_blank" rel="noopener noreferrer"';
}
