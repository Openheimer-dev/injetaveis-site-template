import { esc, rotuloHtml, tituloHtml, pictureHtml } from '../lib/dom.js';

const CHAVES_IMAGEM = ['espacoRecepcao', 'espacoDetalhe1', 'espacoSala', 'espacoDetalhe2', 'espacoLounge'];

const SIZES = {
  recepcao: '(min-width: 900px) 56vw, 78vw',
  'detalhe-01': '(min-width: 900px) 30vw, 78vw',
  sala: '(min-width: 900px) 30vw, 78vw',
  'detalhe-02': '(min-width: 900px) 32vw, 78vw',
  lounge: '(min-width: 900px) 78vw, 82vw',
};

const setaExpandir = `
  <svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true" focusable="false">
    <path d="M5 1H1v4M9 13h4V9M1 1l4.5 4.5M13 13L8.5 8.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

export function renderGaleria(config) {
  const { galeria, imagens } = config;

  const itens = galeria.itens
    .map((item, i) => {
      const img = imagens[CHAVES_IMAGEM[i]];
      return `
      <figure class="galeria__item galeria__item--${esc(item.id)}" data-galeria-item data-indice="${i}">
        <button class="galeria__botao moldura" type="button" data-galeria-abrir aria-label="${esc(galeria.rotuloAmpliar)}: ${esc(item.titulo)} — imagem ilustrativa">
          ${pictureHtml(img, { sizes: SIZES[item.id] || '78vw' })}
          <span class="galeria__cursor" aria-hidden="true">${esc(galeria.rotuloAmpliar)} ${setaExpandir}</span>
        </button>
        <figcaption class="galeria__legenda">
          <span class="galeria__legenda-cabeca"><span class="galeria__legenda-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="galeria__legenda-titulo">${esc(item.titulo)}</span></span>
          <span class="galeria__legenda-desc">${esc(item.descricao)}</span>
        </figcaption>
      </figure>`;
    })
    .join('\n');

  return `
  <section class="secao galeria" id="espaco" aria-labelledby="galeria-titulo" data-galeria>
    <div class="container">
      <header class="galeria__cabeca">
        <div class="galeria__cabeca-titulo">
          ${rotuloHtml(galeria.indice, galeria.rotulo, { tinta: true })}
          ${tituloHtml(galeria.headlineLinhas, { id: 'galeria-titulo' })}
        </div>
        <div class="galeria__cabeca-texto">
          <p class="texto-corpo">${esc(galeria.texto)}</p>
          <p class="legenda-ilustrativa">${esc(galeria.nota)}</p>
        </div>
      </header>

      <div class="galeria__grade" data-galeria-grade>
        ${itens}
      </div>
      <p class="galeria__deslize" aria-hidden="true">Deslize para ver o espaço <span>→</span></p>
    </div>

    <dialog class="lightbox" data-lightbox aria-label="Imagens ilustrativas do espaço">
      <div class="lightbox__interno">
        <button class="lightbox__botao lightbox__fechar" type="button" data-lightbox-fechar aria-label="${esc(galeria.rotuloFechar)}">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M1 1l14 14M15 1L1 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        </button>
        <button class="lightbox__botao lightbox__nav lightbox__nav--anterior" type="button" data-lightbox-anterior aria-label="${esc(galeria.rotuloAnterior)}">
          <svg viewBox="0 0 20 12" width="20" height="12" aria-hidden="true" focusable="false"><path d="M20 6H2M7 1L2 6l5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <figure class="lightbox__figura">
          <div class="lightbox__moldura">
            <img data-lightbox-img src="" alt="" width="1200" height="900" decoding="async">
          </div>
          <figcaption class="lightbox__legenda">
            <span class="lightbox__titulo" data-lightbox-titulo></span>
            <span class="lightbox__desc" data-lightbox-desc></span>
            <span class="lightbox__contador" data-lightbox-contador aria-live="polite"></span>
            <span class="lightbox__aviso legenda-ilustrativa">Imagem ilustrativa.</span>
          </figcaption>
        </figure>
        <button class="lightbox__botao lightbox__nav lightbox__nav--proxima" type="button" data-lightbox-proxima aria-label="${esc(galeria.rotuloProxima)}">
          <svg viewBox="0 0 20 12" width="20" height="12" aria-hidden="true" focusable="false"><path d="M0 6h18M13 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </dialog>
  </section>`;
}

/**
 * Comportamento da galeria: lightbox acessível (<dialog>), navegação por
 * teclado, cursor "Ampliar" no hover (desktop) e troca de imagem.
 */
export function initGaleria(config, { travarScroll, liberarScroll } = {}) {
  const secao = document.querySelector('[data-galeria]');
  const dialogo = secao?.querySelector('[data-lightbox]');
  if (!secao || !dialogo) return;

  const { galeria, imagens } = config;
  const chaves = CHAVES_IMAGEM;
  const imgEl = dialogo.querySelector('[data-lightbox-img]');
  const tituloEl = dialogo.querySelector('[data-lightbox-titulo]');
  const descEl = dialogo.querySelector('[data-lightbox-desc]');
  const contadorEl = dialogo.querySelector('[data-lightbox-contador]');
  const botoesAbrir = Array.from(secao.querySelectorAll('[data-galeria-abrir]'));
  const btnFechar = dialogo.querySelector('[data-lightbox-fechar]');
  const btnAnt = dialogo.querySelector('[data-lightbox-anterior]');
  const btnProx = dialogo.querySelector('[data-lightbox-proxima]');
  let atual = 0;

  const preencher = (indice) => {
    atual = (indice + chaves.length) % chaves.length;
    const item = galeria.itens[atual];
    const img = imagens[chaves[atual]];
    const larguras = img.larguras || [img.largura];
    imgEl.src = `${img.base}-${larguras[larguras.length - 1]}.webp`;
    imgEl.srcset = larguras.map((w) => `${img.base}-${w}.webp ${w}w`).join(', ');
    imgEl.sizes = '(min-width: 1100px) 1040px, 92vw';
    imgEl.alt = `${img.alt} (imagem ilustrativa)`;
    imgEl.width = img.largura;
    imgEl.height = img.altura;
    tituloEl.textContent = item.titulo;
    descEl.textContent = item.descricao;
    contadorEl.textContent = `${String(atual + 1).padStart(2, '0')} / ${String(chaves.length).padStart(2, '0')}`;
  };

  const abrir = (indice, origem) => {
    preencher(indice);
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    document.body.classList.add('lightbox-aberto');
    travarScroll?.();
    btnFechar.focus({ preventScroll: true });
    dialogo.dataset.origem = String(Array.from(botoesAbrir).indexOf(origem));
  };

  const fechar = () => {
    if (!dialogo.open) return;
    dialogo.close();
  };

  dialogo.addEventListener('close', () => {
    document.body.classList.remove('lightbox-aberto');
    liberarScroll?.();
    const indiceOrigem = Number(dialogo.dataset.origem);
    const origem = botoesAbrir[Number.isFinite(indiceOrigem) ? indiceOrigem : atual];
    origem?.focus({ preventScroll: true });
  });

  dialogo.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    fechar();
  });

  botoesAbrir.forEach((botao, i) => {
    botao.addEventListener('click', () => abrir(i, botao));
  });

  btnFechar.addEventListener('click', fechar);
  btnAnt.addEventListener('click', () => preencher(atual - 1));
  btnProx.addEventListener('click', () => preencher(atual + 1));

  // Clique no fundo escurecido (fora do conteúdo) fecha
  const interno = dialogo.querySelector('.lightbox__interno');
  dialogo.addEventListener('click', (ev) => {
    if (ev.target === dialogo || ev.target === interno) fechar();
  });

  dialogo.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      preencher(atual - 1);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      preencher(atual + 1);
    }
  });

  // Cursor "Ampliar" acompanhando o ponteiro (somente ponteiro fino)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    secao.querySelectorAll('[data-galeria-item]').forEach((item) => {
      const botao = item.querySelector('[data-galeria-abrir]');
      const cursor = item.querySelector('.galeria__cursor');
      if (!botao || !cursor) return;
      const posicionar = (ev) => {
        const r = botao.getBoundingClientRect();
        cursor.style.transform = `translate(${ev.clientX - r.left}px, ${ev.clientY - r.top}px) translate(-50%, -50%)`;
      };
      botao.addEventListener('pointerenter', (ev) => {
        posicionar(ev);
        cursor.classList.add('visivel');
      });
      botao.addEventListener('pointerleave', () => cursor.classList.remove('visivel'));
      botao.addEventListener('pointermove', posicionar);
    });
  }
}
