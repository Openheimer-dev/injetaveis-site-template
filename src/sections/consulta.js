import { esc, rotuloHtml, tituloHtml, pictureHtml } from '../lib/dom.js';

const CHAVES_IMAGEM = ['consulta1', 'consulta2', 'consulta3', 'consulta4'];

export function renderConsulta(config) {
  const { consulta, imagens } = config;

  const etapasDesktop = consulta.etapas
    .map(
      (etapa, i) => `
            <article class="consulta__etapa" data-consulta-etapa data-indice="${i}">
              <span class="consulta__etapa-num" aria-hidden="true">${esc(etapa.numero)}</span>
              <h3 class="consulta__etapa-titulo display">${esc(etapa.titulo)}</h3>
              <p class="consulta__etapa-texto">${esc(etapa.texto)}</p>
              <ul class="consulta__etapa-pontos">
                ${etapa.pontos.map((p) => `<li>${esc(p)}</li>`).join('\n')}
              </ul>
            </article>`,
    )
    .join('\n');

  const imagensDesktop = consulta.etapas
    .map((etapa, i) => {
      const img = imagens[CHAVES_IMAGEM[i]];
      return `
            <figure class="consulta__img moldura" data-consulta-img data-indice="${i}">
              ${pictureHtml(img, { sizes: '(min-width: 1024px) 36vw, 90vw' })}
            </figure>`;
    })
    .join('\n');

  const trilha = consulta.etapas
    .map(
      (etapa, i) => `
            <li class="consulta__no" data-consulta-no>
              <span class="consulta__no-bola"></span>
              <span class="consulta__no-num">${esc(etapa.numero)}</span>
              <span class="consulta__no-titulo">${esc(etapa.titulo)}</span>
            </li>`,
    )
    .join('\n');

  const etapasMobile = consulta.etapas
    .map((etapa, i) => {
      const img = imagens[CHAVES_IMAGEM[i]];
      return `
        <li class="consulta-m__etapa" data-consulta-m-etapa>
          <div class="consulta-m__cabeca" aria-hidden="true">
            <span class="consulta-m__num">${esc(etapa.numero)}</span>
            <span class="consulta-m__linha"></span>
          </div>
          <div class="consulta-m__corpo">
            <h3 class="consulta-m__titulo display">${esc(etapa.titulo)}</h3>
            <p class="consulta-m__texto">${esc(etapa.texto)}</p>
            <ul class="consulta-m__pontos">
              ${etapa.pontos.map((p) => `<li>${esc(p)}</li>`).join('\n')}
            </ul>
            <figure class="consulta-m__figura">
              <div class="consulta-m__moldura moldura">
                ${pictureHtml(img, { sizes: '(max-width: 1023px) 90vw, 36vw' })}
              </div>
              <figcaption class="legenda-ilustrativa">Imagem ilustrativa — ${esc(etapa.imagem.rotulo)}.</figcaption>
            </figure>
          </div>
        </li>`;
    })
    .join('\n');

  return `
  <section class="consulta" id="consulta" aria-labelledby="consulta-titulo" data-consulta>
    <h2 class="sr-only" id="consulta-titulo">${esc(consulta.rotulo)}</h2>

    <div class="consulta__desktop" data-consulta-desktop>
      <div class="consulta__palco">
        <div class="container consulta__grade">
          <div class="consulta__esquerda">
            ${rotuloHtml(consulta.indice, consulta.rotulo, { tinta: true })}
            ${tituloHtml(consulta.headlineLinhas, { tag: 'p', classe: 'display display--secao consulta__titulo' })}
            <p class="consulta__intro">${esc(consulta.intro)}</p>

            <div class="consulta__palco-textos">
              ${etapasDesktop}
            </div>

            <div class="consulta__trilha">
              <span class="consulta__trilha-base" aria-hidden="true"></span>
              <span class="consulta__trilha-fill" aria-hidden="true" data-consulta-fill></span>
              <ol class="consulta__nos" aria-hidden="true">
                ${trilha}
              </ol>
            </div>
          </div>

          <div class="consulta__direita">
            <div class="consulta__palco-imgs" data-consulta-imgs>
              ${imagensDesktop}
            </div>
            <p class="consulta__legenda legenda-ilustrativa">Imagens ilustrativas — cenas do dia a dia da consulta.</p>
          </div>
        </div>
      </div>
    </div>

    <div class="consulta__mobile">
      <div class="container">
        ${rotuloHtml(consulta.indice, consulta.rotulo, { tinta: true })}
        ${tituloHtml(consulta.headlineLinhas, { tag: 'p', classe: 'display display--secao consulta__titulo' })}
        <p class="consulta__intro">${esc(consulta.intro)}</p>
        <ol class="consulta-m__lista">
          ${etapasMobile}
        </ol>
      </div>
    </div>
  </section>`;
}
