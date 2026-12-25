import { esc, rich, rotuloHtml, tituloHtml, pictureHtml, splitPalavras } from '../lib/dom.js';

const CHAVES_IMAGEM = ['procToxina', 'procPreenchimento', 'procBioestimuladores', 'procSkinbooster'];

export function renderProcedimentos(config) {
  const { procedimentos, imagens } = config;

  const capa = `
      <article class="proc-slide proc-capa" data-proc-slide data-proc-capa aria-labelledby="proc-titulo" data-tema="osso">
        <div class="proc-slide__topo">
          ${rotuloHtml(procedimentos.indice, procedimentos.rotulo, { tinta: true })}
          <p class="proc-slide__aviso">${esc(procedimentos.aviso)}</p>
        </div>
        <div class="proc-capa__corpo">
          <div class="proc-capa__titulo">
            ${tituloHtml(procedimentos.headlineLinhas, { tag: 'h2', id: 'proc-titulo' })}
          </div>
          <div class="proc-capa__lado">
            <p class="proc-capa__dica">
              <span class="proc-capa__dica-seta" aria-hidden="true">
                <svg viewBox="0 0 18 30" width="16" height="27" aria-hidden="true" focusable="false"><path d="M9 1v26M2 20l7 8 7-8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </span>
              ${esc(procedimentos.dicaTravessia)}
            </p>
            <ol class="proc-capa__lista" aria-hidden="true">
              ${procedimentos.itens.map((it) => `<li><span>${esc(it.numero)}</span>${esc(it.nome)}</li>`).join('\n')}
            </ol>
          </div>
        </div>
      </article>`;

  const paineis = procedimentos.itens
    .map((item, i) => {
      const imagem = imagens[CHAVES_IMAGEM[i]];
      const idTitulo = `proc-${item.numero}`;
      const pontos = item.conversar.map((p) => `<li>${esc(p)}</li>`).join('\n');
      const nome = splitPalavras(item.nome);
      return `
      <article class="proc-slide proc-painel" data-proc-slide data-tema="${esc(item.tema)}" aria-labelledby="${idTitulo}">
        <div class="proc-slide__topo">
          ${rotuloHtml(procedimentos.indice, procedimentos.rotulo, { tinta: item.tema !== 'vinho' })}
          <p class="proc-slide__aviso">${esc(procedimentos.aviso)}</p>
        </div>
        <div class="proc-painel__corpo">
          <div class="proc-painel__texto">
            <div class="proc-painel__cabeca">
              <span class="proc-painel__numero" aria-hidden="true">${esc(item.numero)}</span>
              <h3 class="proc-painel__nome display display--secao" id="${idTitulo}">${nome}</h3>
            </div>
            <p class="proc-painel__resumo">${esc(item.resumo)}</p>
            <div class="proc-painel__blocos">
              <div class="proc-bloco">
                <h4 class="proc-bloco__rotulo">${esc(procedimentos.rotuloOQueE)}</h4>
                <p class="proc-bloco__texto">${rich(item.oQueE)}</p>
              </div>
              <div class="proc-bloco">
                <h4 class="proc-bloco__rotulo">${esc(procedimentos.rotuloConversar)}</h4>
                <ul class="proc-bloco__lista">${pontos}</ul>
              </div>
            </div>
          </div>
          <figure class="proc-painel__visual">
            <div class="proc-painel__moldura moldura" data-proc-figura>
              ${pictureHtml(imagem, { sizes: '(min-width: 1024px) 34vw, 90vw' })}
            </div>
            <figcaption class="legenda-ilustrativa">Imagem ilustrativa — ${esc(item.imagem.rotulo)}.</figcaption>
          </figure>
        </div>
      </article>`;
    })
    .join('\n');

  return `
  <section class="proc" id="procedimentos" data-proc>
    <h2 class="sr-only">Procedimentos</h2>
    <div class="proc__viewport" data-proc-viewport>
      <div class="proc__trilha" data-proc-trilha>
        ${capa}
        ${paineis}
      </div>

      <div class="proc__barra" data-proc-barra aria-hidden="true">
        <span class="proc__barra-atual" data-proc-atual>01 — Toxina botulínica</span>
        <span class="proc__barra-trilho"><span class="proc__barra-preenchimento" data-proc-preenchimento></span></span>
        <span class="proc__barra-contagem" data-proc-contagem>01 / 04</span>
      </div>
    </div>
  </section>`;
}
