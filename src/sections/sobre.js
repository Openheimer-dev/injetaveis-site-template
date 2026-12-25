import { esc, rotuloHtml, tituloHtml, pictureHtml } from '../lib/dom.js';

export function renderSobre(config) {
  const { sobre, imagens } = config;

  const paragrafos = sobre.paragrafos.map((p) => `<p class="sobre__paragrafo texto-corpo cor-clara">${esc(p)}</p>`).join('\n');

  const principios = sobre.principios
    .map(
      (item, i) => `
      <li class="sobre__principio">
        <span class="sobre__principio-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="sobre__principio-titulo">${esc(item.titulo)}</h3>
        <p class="sobre__principio-texto">${esc(item.texto)}</p>
      </li>`,
    )
    .join('\n');

  return `
  <section class="secao secao--escura sobre cortina" id="sobre" aria-labelledby="sobre-titulo" data-sobre>
    <div class="sobre__marca-fundo display" aria-hidden="true" data-sobre-fundo>${esc(sobre.palavraFundo)}</div>

    <div class="container sobre__grade">
      <div class="sobre__conteudo">
        ${rotuloHtml(sobre.indice, sobre.rotulo, { claro: true })}
        ${tituloHtml(sobre.headlineLinhas, { id: 'sobre-titulo' })}
        <div class="sobre__textos">${paragrafos}</div>
        <ul class="sobre__principios" aria-label="Princípios">${principios}</ul>
      </div>

      <div class="sobre__coluna">
        <div class="sobre__visual" data-sobre-visual>
          <figure class="sobre__figura sobre__figura--principal moldura" data-sobre-figura>
            ${pictureHtml(imagens.sobrePrincipal, { sizes: '(min-width: 900px) 34vw, 86vw' })}
          </figure>
          <figure class="sobre__figura sobre__figura--secundaria moldura" data-sobre-figura>
            ${pictureHtml(imagens.sobreSecundaria, { sizes: '(min-width: 900px) 20vw, 54vw' })}
          </figure>
        </div>
        <div class="sobre__legendas">
          <p class="legenda-ilustrativa">${esc(sobre.imagemPrincipal.legenda)}</p>
          <p class="legenda-ilustrativa">${esc(sobre.imagemSecundaria.legenda)}</p>
        </div>
      </div>
    </div>
  </section>`;
}
