import { esc, hrefSeguro, externoAttrs } from '../lib/dom.js';

const seta = `
  <svg class="botao__seta" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true" focusable="false">
    <path d="M0 6h16M11 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

export function renderHeader(config) {
  const { marca, navegacao, ctaAgendar } = config;
  const links = navegacao
    .map(
      (item, i) =>
        `<a class="cabecalho__link" href="${esc(item.href)}"><span class="cabecalho__link-indice" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(item.rotulo)}</a>`,
    )
    .join('\n');

  const linksMenu = navegacao
    .map(
      (item, i) =>
        `<li><a class="menu-mobile__link" href="${esc(item.href)}"><span class="menu-mobile__indice" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${esc(item.rotulo)}</span></a></li>`,
    )
    .join('\n');

  const contato = config.contato.dados.find((d) => d.tipo === 'whatsapp');
  const email = config.contato.dados.find((d) => d.tipo === 'email');

  return `
  <header class="cabecalho" data-cabecalho>
    <div class="cabecalho__interno">
      <a class="marca" href="#topo" aria-label="${esc(marca.nome)} — início">${esc(marca.nome)}<span class="marca__ponto" aria-hidden="true">.</span></a>
      <nav class="cabecalho__nav" aria-label="Navegação principal">
        ${links}
      </nav>
      <div class="cabecalho__acoes">
        <a class="botao botao--vinho cabecalho__cta" href="${esc(ctaAgendar.href)}">${esc(ctaAgendar.rotulo)}${seta}</a>
        <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu-mobile" aria-label="Abrir menu">
          <span class="menu-botao__linha"></span>
          <span class="menu-botao__linha"></span>
        </button>
      </div>
    </div>
  </header>

  <div class="menu-mobile" id="menu-mobile" aria-hidden="true" inert data-menu-mobile>
    <div class="menu-mobile__topo">
      <span class="menu-mobile__rotulo">Menu</span>
      <button class="menu-mobile__fechar" type="button" aria-label="Fechar menu" data-fechar-menu>
        <span aria-hidden="true">Fechar</span>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M1 1l14 14M15 1L1 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      </button>
    </div>
    <nav class="menu-mobile__nav" aria-label="Navegação do menu">
      <ul class="menu-mobile__lista">
        ${linksMenu}
      </ul>
    </nav>
    <div class="menu-mobile__rodape">
      <a class="botao botao--osso" href="${esc(ctaAgendar.href)}">${esc(ctaAgendar.rotulo)}${seta}</a>
      <div class="menu-mobile__contatos">
        ${contato ? `<a href="${esc(hrefSeguro(contato.href))}"${externoAttrs(contato.href)}>${esc(contato.valor)}</a>` : ''}
        ${email ? `<a href="${esc(hrefSeguro(email.href))}">${esc(email.valor)}</a>` : ''}
      </div>
    </div>
  </div>`;
}

export function initHeader() {
  const cabecalho = document.querySelector('[data-cabecalho]');
  const botao = cabecalho?.querySelector('.menu-botao');
  const menu = document.querySelector('[data-menu-mobile]');
  const fechar = menu?.querySelector('[data-fechar-menu]');
  if (!cabecalho || !botao || !menu) return;

  const focoMenu = () => Array.from(menu.querySelectorAll('a[href], button:not([disabled])'));
  let aberto = false;

  const abrir = () => {
    aberto = true;
    menu.removeAttribute('inert');
    menu.setAttribute('aria-hidden', 'false');
    menu.classList.add('aberto');
    cabecalho.classList.add('menu-aberto');
    document.body.classList.add('menu-aberto');
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    window.setTimeout(() => menu.querySelector('.menu-mobile__link')?.focus(), 60);
  };

  const fecharMenu = ({ devolverFoco = true } = {}) => {
    if (!aberto) return;
    aberto = false;
    menu.classList.remove('aberto');
    menu.setAttribute('aria-hidden', 'true');
    cabecalho.classList.remove('menu-aberto');
    document.body.classList.remove('menu-aberto');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    // Só aplica inert depois da transição visual
    window.setTimeout(() => {
      if (!aberto) menu.setAttribute('inert', '');
    }, 500);
    if (devolverFoco) botao.focus({ preventScroll: true });
  };

  botao.addEventListener('click', () => (aberto ? fecharMenu() : abrir()));
  fechar?.addEventListener('click', () => fecharMenu());

  // Se a tela crescer para o layout desktop com o menu aberto, fecha
  window.matchMedia('(min-width: 1080px)').addEventListener?.('change', (ev) => {
    if (ev.matches) fecharMenu({ devolverFoco: false });
  });

  menu.addEventListener('click', (ev) => {
    const link = ev.target.closest('a[href^="#"]');
    if (link) fecharMenu({ devolverFoco: false });
  });

  document.addEventListener('keydown', (ev) => {
    if (!aberto) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      fecharMenu();
      return;
    }
    if (ev.key === 'Tab') {
      const focaveis = focoMenu();
      if (!focaveis.length) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (ev.shiftKey && document.activeElement === primeiro) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primeiro.focus();
      }
    }
  });
}
