import { esc, splitPalavras, pictureHtml } from '../lib/dom.js';

const seta = `
  <svg class="botao__seta" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true" focusable="false">
    <path d="M0 6h16M11 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

const escudo = `
  <svg class="hero__aviso-icone" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
    <circle cx="10" cy="10" r="8.6" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M10 6.2v4.6M10 13.4v.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;

export function renderHero(config) {
  const { hero, marca, imagens, ctaAgendar } = config;
  const linhas = hero.headlineLinhas
    .map((linha) => `<span class="linha">${splitPalavras(linha)}</span>`)
    .join(' ');

  return `
  <section class="hero" id="topo" aria-labelledby="hero-titulo">
    <div class="hero__pin">
      <div class="hero__palco" data-hero>
        <div class="hero__luz" aria-hidden="true"></div>

        <div class="container hero__grade">
          <div class="hero__texto">
            <p class="hero__kicker rotulo rotulo--tinta">
              <span class="hero__kicker-parte">${esc(hero.kicker)}</span>
              <span class="hero__kicker-sep" aria-hidden="true">·</span>
              <span class="hero__cidade">${esc(hero.cidade)}</span>
            </p>

            <h1 class="display display--gigante hero__titulo" id="hero-titulo">${linhas}</h1>

            <p class="hero__paragrafo">${esc(hero.paragrafo)}</p>

            <div class="hero__acoes">
              <a class="botao botao--vinho" href="${esc(ctaAgendar.href)}">${esc(ctaAgendar.rotulo)}${seta}</a>
              <a class="link-seta hero__link" href="${esc(hero.ctaSecundario.href)}">
                ${esc(hero.ctaSecundario.rotulo)}
                <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true" focusable="false"><path d="M2 12L12 2M4 2h8v8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </a>
            </div>

            <p class="hero__aviso">${escudo}<span>${esc(hero.aviso)}</span></p>
          </div>

          <figure class="hero__gota" data-hero-gota>
            <div class="hero__gota-palco">
              <span class="hero__gota-sombra" aria-hidden="true"></span>
              <div class="hero__gota-fallback" data-gota-fallback>
                ${pictureHtml(imagens.heroGota, {
                  sizes: '(min-width: 900px) 34vw, 80vw',
                  loading: 'eager',
                  fetchpriority: 'high',
                  className: 'hero__gota-picture',
                })}
              </div>
              <div class="hero__gota-cena" data-gota-cena aria-hidden="true"></div>
            </div>
            <figcaption class="hero__gota-legenda legenda-ilustrativa">${esc(hero.imagem.legenda)}</figcaption>
          </figure>
        </div>

        <div class="hero__rodape">
          <div class="container hero__rodape-interno">
            <a class="hero__indicador" href="#sobre" aria-label="${esc(hero.indicadorRolagem)}">
              <span class="hero__indicador-linha" aria-hidden="true"></span>
              <span>${esc(hero.indicadorRolagem)}</span>
            </a>
            <span class="hero__assinatura">${esc(marca.nome)} <span aria-hidden="true">·</span> ${esc(marca.tagline)}</span>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}
