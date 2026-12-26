// ============================================================================
//  Ponto de entrada — Nácar
// ----------------------------------------------------------------------------
//  Aplica cores e SEO de src/config.js, monta as seções e inicia comportamentos
//  (cabeçalho, FAQ, lightbox) e o movimento (src/motion/index.js).
// ============================================================================

import './styles/fontes.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/header.css';
import './styles/hero.css';
import './styles/sobre.css';
import './styles/procedimentos.css';
import './styles/consulta.css';
import './styles/profissional.css';
import './styles/galeria.css';
import './styles/faq.css';
import './styles/contato.css';
import './styles/rodape.css';
import './styles/carregador.css';

import { config } from './config.js';
import { renderHeader, initHeader } from './sections/header.js';
import { renderHero } from './sections/hero.js';
import { renderSobre } from './sections/sobre.js';
import { renderProcedimentos } from './sections/procedimentos.js';
import { renderConsulta } from './sections/consulta.js';
import { renderProfissional } from './sections/profissional.js';
import { renderGaleria, initGaleria } from './sections/galeria.js';
import { renderFaq } from './sections/faq.js';
import { renderContato } from './sections/contato.js';
import { renderRodape } from './sections/rodape.js';
import { iniciarMovimento } from './motion/index.js';
import { initFaq } from './motion/faq.js';
import { criarCarregador, carregarFontes, aguardarImagens } from './motion/carregador.js';

/** Injeta a paleta de config.cores como variáveis CSS na raiz. */
function aplicarCores(cores) {
  const raiz = document.documentElement;
  for (const [nome, valor] of Object.entries(cores)) {
    raiz.style.setProperty(`--${nome}`, valor);
  }
}

/** Mantém título, descrição e Open Graph sincronizados com src/config.js. */
function aplicarSeo() {
  const { marca, seo } = config;
  document.title = marca.tituloPagina;

  const meta = (seletor) => document.head.querySelector(seletor);
  const definir = (seletor, valor) => {
    const el = meta(seletor);
    if (el && valor) el.setAttribute('content', valor);
  };

  definir('meta[name="description"]', marca.descricaoSeo);
  definir('meta[property="og:title"]', marca.tituloPagina);
  definir('meta[property="og:description"]', marca.descricaoSeo);
  definir('meta[property="og:locale"]', seo?.locale || 'pt_BR');
  definir('meta[property="og:site_name"]', marca.nome);
  definir('meta[name="twitter:title"]', marca.tituloPagina);
  definir('meta[name="twitter:description"]', marca.descricaoSeo);
  definir('meta[name="theme-color"]', config.cores.osso);

  const base = (marca.urlPublica || '').replace(/\/+$/, '');
  const urlImagem = base ? `${base}${marca.ogImagem}` : marca.ogImagem;
  definir('meta[property="og:image"]', urlImagem);
  definir('meta[name="twitter:image"]', urlImagem);

  if (base) {
    const url = `${base}/`;
    definir('meta[property="og:url"]', url);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.append(canonical);
    }
    canonical.setAttribute('href', url);
  }
}

function montar() {
  aplicarCores(config.cores);
  aplicarSeo();

  // Primeira visita da sessão: tela de carregamento acompanha tarefas reais
  const carregador = criarCarregador(config);
  const quandoRevelar = carregador ? carregador.quandoRevelar : Promise.resolve();

  const secoes = [
    ['#cabecalho', renderHeader(config)],
    ['#hero', renderHero(config)],
    ['#sobre', renderSobre(config)],
    ['#procedimentos', renderProcedimentos(config)],
    ['#consulta', renderConsulta(config)],
    ['#profissional', renderProfissional(config)],
    ['#espaco', renderGaleria(config)],
    ['#duvidas', renderFaq(config)],
    ['#contato', renderContato(config)],
    ['#rodape', renderRodape(config)],
  ];

  for (const [seletor, html] of secoes) {
    const alvo = document.querySelector(seletor);
    if (alvo) alvo.innerHTML = html;
  }

  document.documentElement.classList.remove('no-js');

  initHeader();
  initFaq();

  const fontes = carregador ? carregarFontes() : null;
  const imagensHero = carregador ? aguardarImagens(document.querySelector('[data-hero]')) : null;

  const movimento = iniciarMovimento(config, { quandoRevelar });

  if (carregador) {
    carregador.aoFinalizar(() => movimento.liberarScroll());
    movimento.travarScroll();
    carregador.acompanhar({
      fontes,
      imagens: imagensHero,
      gota3d: movimento.quandoGota3d,
    });
  }

  initGaleria(config, movimento);
}

montar();
