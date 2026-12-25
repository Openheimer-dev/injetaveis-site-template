import { esc, rotuloHtml, splitPalavras, pictureHtml, rich } from '../lib/dom.js';

const seta = `
  <svg class="botao__seta" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true" focusable="false">
    <path d="M0 6h16M11 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

export function renderProfissional(config) {
  const { profissional, imagens, ctaAgendar } = config;
  const nome = splitPalavras(profissional.nome);

  const formacao = profissional.formacao.map((item) => `<li>${esc(item)}</li>`).join('\n');

  return `
  <section class="secao profissional" id="profissional" aria-labelledby="profissional-titulo" data-profissional>
    <div class="container profissional__grade">
      <div class="profissional__coluna-retrato">
        <div class="profissional__visual" data-profissional-visual>
          <span class="profissional__bloco" aria-hidden="true" data-profissional-bloco></span>
          <figure class="profissional__figura" data-profissional-figura>
            <div class="profissional__moldura moldura" data-profissional-moldura>
              ${pictureHtml(imagens.profissional, { sizes: '(min-width: 900px) 40vw, 86vw' })}
            </div>
          </figure>
          <span class="profissional__aspas display" aria-hidden="true">“</span>
        </div>
        <p class="profissional__legenda legenda-ilustrativa">${esc(profissional.legenda)}</p>
      </div>

      <div class="profissional__conteudo">
        ${rotuloHtml(profissional.indice, profissional.rotulo, { tinta: true })}
        <h2 class="display profissional__nome" id="profissional-titulo">${nome}</h2>

        <div class="profissional__meta">
          <p class="profissional__cargo">${esc(profissional.cargo)}</p>
          <p class="profissional__registro">
            <span class="profissional__registro-rotulo">${esc(profissional.registroRotulo)}</span>
            <strong class="profissional__registro-valor">${esc(profissional.registro)}</strong>
          </p>
        </div>

        <p class="profissional__bio">${rich(profissional.bio)}</p>

        <div class="profissional__blocos">
          <div class="profissional__bloco-texto">
            <h3 class="profissional__bloco-rotulo">${esc(profissional.formacaoRotulo)}</h3>
            <ul class="profissional__lista">${formacao}</ul>
          </div>
          <div class="profissional__bloco-texto">
            <h3 class="profissional__bloco-rotulo">${esc(profissional.abordagemRotulo)}</h3>
            <p class="profissional__abordagem">${esc(profissional.abordagem)}</p>
          </div>
        </div>

        <a class="botao botao--vinho profissional__cta" href="${esc(ctaAgendar.href)}">${esc(ctaAgendar.rotulo)}${seta}</a>
      </div>
    </div>
  </section>`;
}
