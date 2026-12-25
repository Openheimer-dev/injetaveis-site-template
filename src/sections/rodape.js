import { esc, hrefSeguro, externoAttrs } from '../lib/dom.js';

export function renderRodape(config) {
  const { rodape, marca, navegacao, contato, procedimentos } = config;

  const letras = Array.from(marca.palavraGigante)
    .map(
      (letra, i) =>
        `<span class="rodape__letra-mascara"><span class="rodape__letra" data-rodape-letra style="--i:${i}">${esc(letra)}</span></span>`,
    )
    .join('');

  const linksNav = navegacao
    .map((item) => `<li><a class="link-texto" href="${esc(item.href)}">${esc(item.rotulo)}</a></li>`)
    .join('\n');

  const linksProc = procedimentos.itens
    .map((item) => `<li><a class="link-texto" href="#procedimentos">${esc(item.nome)}</a></li>`)
    .join('\n');

  const dadosContato = contato.dados
    .map((d) => {
      const valor = d.href
        ? `<a class="link-texto" href="${esc(hrefSeguro(d.href))}"${externoAttrs(d.href)}>${esc(d.valor)}</a>`
        : esc(d.valor);
      return `<li><span class="rodape__rotulo">${esc(d.rotulo)}</span>${valor}</li>`;
    })
    .join('\n');

  return `
  <footer class="rodape" role="contentinfo" data-rodape aria-labelledby="rodape-titulo">
    <h2 class="sr-only" id="rodape-titulo">Rodapé — ${esc(marca.nome)}</h2>

    <div class="rodape__palavra display" aria-hidden="true" data-rodape-palavra>${letras}</div>

    <div class="container rodape__interno">
      <div class="rodape__topo">
        <div class="rodape__marca">
          <a class="marca marca--rodape" href="#topo" aria-label="${esc(marca.nome)} — voltar ao início">${esc(marca.nome)}<span class="marca__ponto" aria-hidden="true">.</span></a>
          <p class="rodape__tagline">${esc(marca.tagline)}</p>
          <p class="rodape__aviso">${esc(rodape.avisoSaude)}</p>
        </div>

        <div class="rodape__colunas">
          <nav class="rodape__coluna" aria-label="Navegação do rodapé">
            <h3 class="rodape__coluna-titulo">${esc(rodape.tituloNavegacao)}</h3>
            <ul class="rodape__lista">${linksNav}</ul>
          </nav>
          <div class="rodape__coluna">
            <h3 class="rodape__coluna-titulo">${esc(rodape.tituloProcedimentos)}</h3>
            <ul class="rodape__lista">${linksProc}</ul>
          </div>
          <div class="rodape__coluna">
            <h3 class="rodape__coluna-titulo">${esc(rodape.tituloContato)}</h3>
            <ul class="rodape__lista rodape__lista--contato">${dadosContato}</ul>
          </div>
        </div>
      </div>

      <div class="rodape__base">
        <div class="rodape__legais">
          <p>© ${esc(rodape.ano)} ${esc(marca.nome)}. ${esc(rodape.responsavelTecnica)} <span aria-hidden="true">·</span> ${esc(rodape.cnpj)}</p>
          <p class="rodape__credito">${esc(rodape.creditoImagens)}</p>
        </div>
        <a class="rodape__voltar" href="#topo" data-voltar-topo>
          <span>${esc(rodape.voltarAoTopo)}</span>
          <svg viewBox="0 0 12 18" width="11" height="17" aria-hidden="true" focusable="false"><path d="M6 17V1M1 6l5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
      </div>
    </div>
  </footer>`;
}
