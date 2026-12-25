import { esc, rotuloHtml, tituloHtml, hrefSeguro, externoAttrs } from '../lib/dom.js';

const seta = `
  <svg class="botao__seta" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true" focusable="false">
    <path d="M0 6h16M11 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

export function renderContato(config) {
  const { contato, marca } = config;
  const whatsapp = contato.dados.find((d) => d.tipo === 'whatsapp');
  const email = contato.dados.find((d) => d.tipo === 'email');

  const dados = contato.dados
    .map((d) => {
      if (d.href) {
        return `
          <div class="contato__dado">
            <dt>${esc(d.rotulo)}</dt>
            <dd><a class="link-texto" href="${esc(hrefSeguro(d.href))}"${externoAttrs(d.href)}>${esc(d.valor)}</a></dd>
          </div>`;
      }
      return `
          <div class="contato__dado">
            <dt>${esc(d.rotulo)}</dt>
            <dd>${esc(d.valor)}</dd>
          </div>`;
    })
    .join('\n');

  // Texto do selo ao redor do círculo (uma volta = ~53 caracteres)
  const selo = contato.seloTexto;

  return `
  <section class="contato cortina" id="contato" aria-labelledby="contato-titulo" data-contato>
    <div class="contato__brilho" aria-hidden="true" data-contato-brilho></div>

    <div class="container contato__grade">
      <div class="contato__principal">
        ${rotuloHtml(contato.indice, contato.rotulo, { claro: true })}
        ${tituloHtml(contato.headlineLinhas, { tag: 'h2', id: 'contato-titulo', classe: 'display display--secao contato__titulo' })}
        <p class="contato__texto">${esc(contato.texto)}</p>
        <div class="contato__acoes">
          ${whatsapp ? `<a class="botao botao--osso" href="${esc(hrefSeguro(whatsapp.href))}"${externoAttrs(whatsapp.href)} data-cta-whatsapp>${esc(contato.ctaWhatsapp)}${seta}</a>` : ''}
          ${email ? `<a class="botao botao--contorno" href="${esc(hrefSeguro(email.href))}">${esc(contato.ctaEmail)}</a>` : ''}
        </div>
      </div>

      <div class="contato__lado">
        <div class="contato__selo" aria-hidden="true">
          <svg class="contato__selo-svg" viewBox="0 0 200 200" data-selo>
            <defs>
              <path id="contato-selo-circulo" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" fill="none"/>
            </defs>
            <text class="contato__selo-texto"><textPath href="#contato-selo-circulo" startOffset="0">${esc(selo)}</textPath></text>
          </svg>
          <span class="contato__selo-centro" aria-hidden="true">${esc(marca.nome.slice(0, 1))}<em>·</em></span>
        </div>

        <dl class="contato__dados">
          ${dados}
        </dl>
      </div>
    </div>
  </section>`;
}

export { seta as setaHtml };
