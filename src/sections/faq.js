import { esc, rotuloHtml, tituloHtml } from '../lib/dom.js';

export function renderFaq(config) {
  const { faq } = config;

  const itens = faq.itens
    .map((item, i) => {
      const aberto = i === 0;
      const idBotao = `faq-pergunta-${i}`;
      const idPainel = `faq-painel-${i}`;
      return `
      <div class="faq__item${aberto ? ' aberto' : ''}" data-faq-item data-aberto="${aberto}">
        <h3 class="faq__pergunta-wrap">
          <button class="faq__botao" type="button" id="${idBotao}" aria-expanded="${aberto}" aria-controls="${idPainel}" data-faq-botao>
            <span class="faq__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <span class="faq__pergunta">${esc(item.pergunta)}</span>
            <span class="faq__icone" aria-hidden="true"><span></span><span></span></span>
          </button>
        </h3>
        <div class="faq__painel" id="${idPainel}" role="region" aria-labelledby="${idBotao}" data-faq-painel${aberto ? '' : ' hidden'}>
          <div class="faq__painel-interno"><p>${esc(item.resposta)}</p></div>
        </div>
      </div>`;
    })
    .join('\n');

  return `
  <section class="secao faq" id="duvidas" aria-labelledby="faq-titulo" data-faq>
    <div class="container faq__grade">
      <div class="faq__cabeca">
        ${rotuloHtml(faq.indice, faq.rotulo, { tinta: true })}
        ${tituloHtml(faq.headlineLinhas, { id: 'faq-titulo' })}
        <p class="faq__intro">${esc(faq.intro)}</p>
      </div>
      <div class="faq__lista" data-faq-lista>
        ${itens}
      </div>
    </div>
  </section>`;
}
