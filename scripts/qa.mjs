// ============================================================================
//  QA — Nácar (Fase 4)
// ----------------------------------------------------------------------------
//  Roda em Chromium (Playwright) nos 5 tamanhos pedidos, rolando para baixo e
//  para cima, e verifica: console, overflow horizontal, imagens, âncoras,
//  FAQ, lightbox, menu mobile, cabeçalho, contraste AA, alvos de toque,
//  tela de carregamento (primeira visita da sessão, progresso real em rede
//  lenta, teto de 4 s, sem WebGL, reduced motion), prefers-reduced-motion e
//  ausência de JavaScript. Salva prints em explicacao/prints e o relatório
//  em explicacao/qa-report.json.
//
//  Uso (no host): CHROME_BINARY=... node scripts/qa.mjs
// ============================================================================

import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const URL = process.env.QA_URL || 'http://127.0.0.1:4173/';
const OUT = resolve('explicacao/prints');
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { nome: 'desktop-1920', width: 1920, height: 1080 },
  { nome: 'desktop-1366', width: 1366, height: 768 },
  { nome: 'tablet-820', width: 820, height: 1180, toque: true },
  { nome: 'mobile-390', width: 390, height: 844, toque: true, movel: true },
  { nome: 'mobile-360', width: 360, height: 800, toque: true, movel: true },
];

const relatorio = { executadoEm: new Date().toISOString(), url: URL, viewports: {}, carregador: {}, reduced: {}, semJs: {}, resumo: {} };

const ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// Mede no relógio da própria página quando o carregador entra e sai do DOM
const fnMetricasCarregador = () => {
  window.__metricasCarregador = { inicio: null, fim: null, duracaoMs: null };
  const m = window.__metricasCarregador;
  const marcarInicio = () => {
    if (m.inicio === null) m.inicio = performance.now();
  };
  const marcarFim = () => {
    if (m.inicio !== null && m.fim === null) {
      m.fim = performance.now();
      m.duracaoMs = Math.round(m.fim - m.inicio);
    }
  };
  // Mede no instante real da inserção/remoção (o MutationObserver só roda
  // depois que todo o script síncrono de montagem termina, o que subestimaria
  // a duração em ~150 ms).
  const prependOriginal = Element.prototype.prepend;
  Element.prototype.prepend = function prepend(...nos) {
    const resultado = prependOriginal.apply(this, nos);
    if (nos.some((n) => n?.nodeType === 1 && n.hasAttribute?.('data-carregador'))) marcarInicio();
    return resultado;
  };
  const removeOriginal = Element.prototype.remove;
  Element.prototype.remove = function remove() {
    const eraCarregador = this?.nodeType === 1 && this.hasAttribute?.('data-carregador');
    const resultado = removeOriginal.call(this);
    if (eraCarregador) marcarFim();
    return resultado;
  };
  // Rede de segurança caso o carregador seja removido por outro caminho
  const registrar = () => {
    const c = document.querySelector('[data-carregador]');
    if (c) marcarInicio();
    else marcarFim();
  };
  try {
    new MutationObserver(registrar).observe(document, { childList: true, subtree: true });
  } catch {
    // Observador indisponível: o teste ainda mede pelo DOM.
  }
  registrar();
};

// Espera o carregador sair do DOM (primeira visita de cada contexto)
async function esperarFimCarregador(page, timeout = 9000) {
  try {
    await page.waitForFunction(() => !document.querySelector('[data-carregador]'), null, { timeout });
    return true;
  } catch {
    return false;
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_BINARY, headless: true, args: ARGS });

// ---------------------------------------------------------------------------
//  Funções avaliadas dentro da página
// ---------------------------------------------------------------------------
const fnOverflow = () => {
  const doc = document.documentElement;
  const excesso = doc.scrollWidth - doc.clientWidth;
  if (excesso <= 1) return [];
  const infratores = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.right > innerWidth + 1.5 || r.left < -1.5) {
      let recortado = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) { recortado = true; break; }
      }
      if (!recortado) infratores.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').join('.')} [${Math.round(r.left)}..${Math.round(r.right)}]`);
    }
  }
  return { excesso, infratores: infratores.slice(0, 8) };
};

const fnImagens = () =>
  [...document.images]
    .filter((i) => i.getAttribute('src') || (i.currentSrc && i.closest('picture')))
    .filter((i) => !i.closest('[data-lightbox]'))
    .filter((i) => i.offsetParent !== null) // ignora variantes ocultas (ex.: consulta desktop/mobile)
    .map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: (i.currentSrc || i.src).split('/').pop() }));

const fnContraste = () => {
  const lum = (c) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const parse = (s) => {
    const m = String(s).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const comp = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const ratio = (a, b) => { const l1 = lum(a); const l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const fundoDe = (el) => {
    const camadas = [];
    for (let p = el; p; p = p.parentElement) {
      const c = parse(getComputedStyle(p).backgroundColor);
      if (c && c.a > 0) { camadas.push(c); if (c.a >= 1) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = camadas.length - 1; i >= 0; i -= 1) base = comp(camadas[i], base);
    return base;
  };
  const falhas = [];
  const vistos = new Set();
  for (const el of document.querySelectorAll('body *')) {
    const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!temTexto) continue;
    if (el.closest('[aria-hidden="true"], .sr-only, [hidden], script, style, noscript, [inert]')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    // Só mede o que está visível na viewport no momento (estado real de revelações/opacidade)
    if (r.bottom < 2 || r.top > innerHeight - 2 || r.right < 2 || r.left > innerWidth - 2) continue;
    let op = 1;
    for (let p = el; p; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity || '1');
    if (op < 0.05) continue;
    const fg0 = parse(cs.color);
    if (!fg0) continue;
    const bg = fundoDe(el);
    const fg = comp({ ...fg0, a: fg0.a * op }, bg);
    const cr = ratio(fg, bg);
    const fs = parseFloat(cs.fontSize);
    const fw = parseInt(cs.fontWeight, 10) || 400;
    const grande = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const min = grande ? 3 : 4.5;
    if (cr < min - 0.02) {
      const chave = `${el.tagName}.${String(el.className).split(' ')[0]}|${Math.round(cr * 100)}|${cs.color}`;
      if (!vistos.has(chave)) {
        vistos.add(chave);
        falhas.push({
          seletor: `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}`,
          texto: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 52),
          ratio: Math.round(cr * 100) / 100,
          minimo: min,
          cor: cs.color,
          fundo: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
          fonte: `${Math.round(fs)}px/${fw}`,
          opacidade: Math.round(op * 100) / 100,
        });
      }
    }
  }
  return falhas;
};

const fnAlvos = () => {
  const alvos = [...document.querySelectorAll('a[href], button, [role="button"]')].filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[inert], [hidden], .menu-mobile:not(.aberto), .lightbox:not([open])')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  const pequenos = [];
  for (const el of alvos) {
    const r = el.getBoundingClientRect();
    const inline = el.closest('p, li') && getComputedStyle(el).display === 'inline' && !el.classList.contains('botao');
    if (inline) continue;
    if (r.width < 24 || r.height < 24) {
      pequenos.push({ el: `${el.tagName.toLowerCase()}.${String(el.className).split(' ').join('.')}`, texto: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) });
    }
  }
  return pequenos;
};

// ---------------------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------------------
/** Rola a página em passos (como um polegar rolando), devolvendo overflow encontrado. */
async function rolarEmPassos(page, direcao, altura) {
  const achados = [];
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const passo = Math.round(altura * 0.7);
  const total = Math.ceil(max / passo) + 1;
  await page.evaluate((v) => window.scrollTo(0, v), direcao > 0 ? 0 : max);
  await page.waitForTimeout(350);
  for (let i = 1; i <= total; i += 1) {
    const y = direcao > 0 ? Math.min(max, i * passo) : Math.max(0, max - i * passo);
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(95);
    if (i % 2 === 0 || i === total) {
      const o = await page.evaluate(fnOverflow);
      if (Array.isArray(o) && o.length) achados.push(...o);
      else if (o && o.excesso > 1) achados.push(o);
    }
  }
  await page.waitForTimeout(650);
  return achados;
}

async function coletarContraste(page, mapa) {
  const falhas = await page.evaluate(fnContraste);
  for (const f of falhas) mapa.set(`${f.seletor}|${f.texto}|${f.ratio}|${f.cor}`, f);
}

async function irPara(page, y, espera = 800) {
  await page.evaluate((v) => window.scrollTo({ top: Math.max(0, v), behavior: 'instant' }), Math.round(y));
  await page.waitForTimeout(espera);
}

async function topoDe(page, seletor, offset = 0) {
  const y = await page.evaluate(([s, o]) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect().top + scrollY + o : null; }, [seletor, offset]);
  if (y !== null) await irPara(page, y);
  return y;
}

async function tirarPrint(page, nome, espera = 600) {
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${OUT}/${nome}.jpg`, type: 'jpeg', quality: 82 });
}

/** Print imediato via CDP (não espera fontes/recursos pendentes). */
async function printCdp(page, nome) {
  const client = await page.context().newCDPSession(page);
  try {
    const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(`${OUT}/${nome}.jpg`, Buffer.from(data, 'base64'));
  } finally {
    await client.detach().catch(() => {});
  }
}

// ---------------------------------------------------------------------------
//  1) Viewports principais
// ---------------------------------------------------------------------------
for (const v of VIEWPORTS) {
  const r = { nome: v.nome, tamanho: `${v.width}x${v.height}` };
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1, hasTouch: !!v.toque, isMobile: !!v.movel, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const erros = [];
  const avisos = [];
  const pageErrors = [];
  const reqFalhas = [];
  const reqFallbackGota = [];
  page.on('request', (req) => {
    if (/hero-gota-fallback|gota-fallback/i.test(req.url())) reqFallbackGota.push(req.url().split('/').pop());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text().slice(0, 200));
    else if (m.type() === 'warning' && !/GL Driver Message|WebGL-0x/.test(m.text())) avisos.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  page.on('requestfailed', (req) => reqFalhas.push(`${req.url().split('/').pop()} ${req.failure()?.errorText || ''}`));

  await page.goto(URL, { waitUntil: 'networkidle' });
  r.carregadorSaiu = await esperarFimCarregador(page);
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(1800);

  r.hero = await page.evaluate((fallbacks) => ({
    imagens: document.querySelectorAll('[data-hero] img').length,
    fallbacksNoDom: document.querySelectorAll('[data-gota-fallback], .hero__gota-fallback, .hero__gota-sombra').length,
    svgArte: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
    requisicoesFallback: fallbacks,
  }), reqFallbackGota);
  r.estadoInicial = await page.evaluate(() => ({
    noJs: document.documentElement.classList.contains('no-js'),
    comMovimento: document.documentElement.classList.contains('com-movimento'),
    gota3d: document.querySelector('[data-hero]')?.classList.contains('com-gota-3d') || false,
    canvasGota: !!document.querySelector('.hero__gota-cena canvas'),
    alturaDoc: document.documentElement.scrollHeight,
    overflowInicial: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    headerAltura: getComputedStyle(document.documentElement).getPropertyValue('--header-h').trim(),
  }));
  await tirarPrint(page, `${v.nome}-01-hero`, 500);
  const contraste = new Map();
  await coletarContraste(page, contraste);

  // ---- Pular para o conteúdo (primeiro Tab da página, antes de qualquer clique)
  await page.keyboard.press('Tab');
  r.skipLink = await page.evaluate(() => ({ foco: document.activeElement?.className || document.activeElement?.tagName, texto: document.activeElement?.textContent?.trim() }));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  r.skipLink.depoisEnter = await page.evaluate(() => ({ hash: location.hash, focoDentroDoMain: !!document.activeElement?.closest('main'), foco: `${document.activeElement?.tagName}.${document.activeElement?.className || ''}`.slice(0, 60) }));
  await irPara(page, 0, 500);

  // ---- Cabeçalho ao rolar com a roda (somente >= 900, onde ele se esconde ao descer)
  if (v.width >= 900) {
    await page.mouse.move(200, Math.round(v.height / 2));
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.wheel(0, Math.round(v.height * 0.5));
      await page.waitForTimeout(220);
    }
    await page.waitForTimeout(1000);
    r.cabecalhoAoDescer = await page.evaluate(() => ({ y: Math.round(scrollY), oculto: document.querySelector('[data-cabecalho]')?.classList.contains('cabecalho--oculto'), rolado: document.querySelector('[data-cabecalho]')?.classList.contains('cabecalho--rolado') }));
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.wheel(0, -Math.round(v.height * 0.3));
      await page.waitForTimeout(220);
    }
    await page.waitForTimeout(1000);
    r.cabecalhoAoSubir = await page.evaluate(() => ({ y: Math.round(scrollY), oculto: document.querySelector('[data-cabecalho]')?.classList.contains('cabecalho--oculto'), rolado: document.querySelector('[data-cabecalho]')?.classList.contains('cabecalho--rolado') }));
    await irPara(page, 0, 500);
    if ((await page.evaluate(() => scrollY)) > 2) await irPara(page, 0, 500);
  }

  // ---- Rolagem completa para baixo e para cima, em passos (carrega lazy e checa overflow)
  const overflowDescida = await rolarEmPassos(page, 1, v.height);
  r.fimDescida = await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return { y: Math.round(scrollY), max: Math.round(max), chegouAoFim: scrollY >= max - 4 };
  });
  await page.waitForTimeout(500);
  const overflowSubida = await rolarEmPassos(page, -1, v.height);
  r.fimSubida = await page.evaluate(() => ({ y: Math.round(scrollY) }));
  if (r.fimSubida.y > 2) await irPara(page, 0, 600);
  r.overflow = { descida: overflowDescida.slice(0, 6), subida: overflowSubida.slice(0, 6) };

  // ---- Âncoras internas (menu desktop; no mobile o teste é feito no menu)
  r.ancoras = await page.evaluate(() => {
    const links = [...document.querySelectorAll('.cabecalho__nav a[href^="#"], .rodape__lista a[href^="#"], .rodape__voltar')];
    const hrefs = [...new Set(links.map((a) => a.getAttribute('href')))];
    return { hrefs, faltando: hrefs.filter((h) => h !== '#' && !document.querySelector(h)) };
  });
  if (v.width >= 1080) {
    await page.click('.cabecalho__nav a[href="#duvidas"]');
    await page.waitForTimeout(1700);
    r.ancoraClicada = await page.evaluate(() => {
      const alvo = document.querySelector('#duvidas');
      const destaque = document.activeElement;
      return { hash: location.hash, alvoTopo: alvo ? Math.round(alvo.getBoundingClientRect().top) : null, focoDentro: !!(alvo && destaque && (alvo === destaque || alvo.contains(destaque))), foco: `${destaque?.tagName}.${destaque?.className || ''}`.slice(0, 60) };
    });
  }

  // ---- FAQ
  await topoDe(page, '.faq', 40);
  const primeiroAberto = await page.evaluate(() => document.querySelectorAll('[data-faq-item]')[0]?.dataset.aberto);
  r.faq = { inicial: { primeiroAberto } };
  const botoesFaq = page.locator('[data-faq-botao]');
  await botoesFaq.nth(1).click();
  await page.waitForTimeout(800);
  r.faq.aposAbrirSegundo = await page.evaluate(() => {
    const itens = [...document.querySelectorAll('[data-faq-item]')];
    return itens.slice(0, 3).map((i) => ({ aberto: i.dataset.aberto, aria: i.querySelector('[data-faq-botao]').getAttribute('aria-expanded'), painelOculto: i.querySelector('[data-faq-painel]').hidden, alturaPainel: Math.round(i.querySelector('[data-faq-painel]').getBoundingClientRect().height) }));
  });
  await botoesFaq.nth(2).focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  r.faq.aposEnterNoTerceiro = await page.evaluate(() => {
    const itens = [...document.querySelectorAll('[data-faq-item]')];
    return itens.slice(0, 4).map((i) => ({ aberto: i.dataset.aberto, aria: i.querySelector('[data-faq-botao]').getAttribute('aria-expanded'), painelOculto: i.querySelector('[data-faq-painel]').hidden, alturaPainel: Math.round(i.querySelector('[data-faq-painel]').getBoundingClientRect().height) }));
  });
  await coletarContraste(page, contraste);
  await botoesFaq.nth(0).click();
  await page.waitForTimeout(700);

  // ---- Lightbox
  await topoDe(page, '.galeria__grade', -160);
  const abridor = page.locator('[data-galeria-abrir]').first();
  await abridor.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await abridor.click();
  await page.waitForTimeout(500);
  const lightbox = {};
  lightbox.abriu = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]')?.open, bodyClass: document.body.classList.contains('lightbox-aberto'), focoNoDialogo: !!document.activeElement?.closest('[data-lightbox]'), contador: document.querySelector('[data-lightbox-contador]')?.textContent }));
  await page.waitForFunction(() => { const i = document.querySelector('[data-lightbox-img]'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 6000 }).catch(() => {});
  lightbox.imagem = await page.evaluate(() => { const i = document.querySelector('[data-lightbox-img]'); return { carregada: !!(i.complete && i.naturalWidth > 0), src: (i.currentSrc || '').split('/').pop(), alt: i.alt?.slice(0, 50), titulo: document.querySelector('[data-lightbox-titulo]')?.textContent, travouScroll: getComputedStyle(document.body).overflow }; });
  await page.click('[data-lightbox-proxima]');
  await page.waitForTimeout(600);
  lightbox.aposProxima = await page.evaluate(() => ({ contador: document.querySelector('[data-lightbox-contador]')?.textContent, titulo: document.querySelector('[data-lightbox-titulo]')?.textContent, src: (document.querySelector('[data-lightbox-img]')?.currentSrc || '').split('/').pop() }));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  lightbox.aposEsc = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]')?.open, bodyClass: document.body.classList.contains('lightbox-aberto'), focoDevolvido: document.activeElement?.matches('[data-galeria-abrir]'), overflowBody: getComputedStyle(document.body).overflow }));
  // clicar no fundo/interno fecha
  await abridor.click();
  await page.waitForTimeout(450);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(600);
  lightbox.aposCliqueFora = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]')?.open, bodyClass: document.body.classList.contains('lightbox-aberto') }));
  r.lightbox = lightbox;

  // ---- Menu mobile (largura < 1080)
  if (v.width < 1080) {
    await irPara(page, 0, 500);
    const menu = {};
    await page.click('.menu-botao');
    await page.waitForTimeout(1000);
    menu.abriu = await page.evaluate(() => ({
      aria: document.querySelector('.menu-botao')?.getAttribute('aria-expanded'),
      menuAberto: document.querySelector('[data-menu-mobile]')?.classList.contains('aberto'),
      inert: document.querySelector('[data-menu-mobile]')?.hasAttribute('inert'),
      bodyTravado: getComputedStyle(document.body).overflow,
      focoNoMenu: !!document.activeElement?.closest('[data-menu-mobile]'),
      larguraMenu: Math.round(document.querySelector('[data-menu-mobile]').getBoundingClientRect().width),
    }));
    await coletarContraste(page, contraste);
    await tirarPrint(page, `${v.nome}-00-menu-mobile`, 200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    menu.aposEsc = await page.evaluate(() => ({
      aria: document.querySelector('.menu-botao')?.getAttribute('aria-expanded'),
      menuAberto: document.querySelector('[data-menu-mobile]')?.classList.contains('aberto'),
      inert: document.querySelector('[data-menu-mobile]')?.hasAttribute('inert'),
      focoDevolvido: document.activeElement?.classList.contains('menu-botao'),
    }));
    // abre e navega por uma âncora
    await page.click('.menu-botao');
    await page.waitForTimeout(400);
    await page.click('.menu-mobile__link[href="#duvidas"]');
    await page.waitForTimeout(1700);
    menu.aposLink = await page.evaluate(() => {
      const alvo = document.querySelector('#duvidas');
      return {
        hash: location.hash,
        menuAberto: document.querySelector('[data-menu-mobile]')?.classList.contains('aberto'),
        aria: document.querySelector('.menu-botao')?.getAttribute('aria-expanded'),
        alvoTopo: alvo ? Math.round(alvo.getBoundingClientRect().top) : null,
        bodyOverflow: getComputedStyle(document.body).overflow,
        focoDentro: !!(document.activeElement && alvo && (alvo === document.activeElement || alvo.contains(document.activeElement))),
      };
    });
    r.menuMobile = menu;
  }

  // ---- Prints das seções (e coleta de contraste no estado visível de cada uma)
  const secao = async (nome, seletor, offset, espera = 1150) => {
    await topoDe(page, seletor, offset);
    await page.waitForTimeout(espera);
    await coletarContraste(page, contraste);
    await tirarPrint(page, `${v.nome}-${nome}`, 100);
  };

  await irPara(page, 0, 700);
  await coletarContraste(page, contraste);
  await tirarPrint(page, `${v.nome}-01b-hero`, 200);

  await secao('02-sobre', '.sobre', 0);

  const procInfo = await page.evaluate(() => {
    const proc = document.querySelector('.proc');
    const vp = document.querySelector('[data-proc-viewport]');
    const pin = !!vp && vp.parentElement?.classList.contains('pin-spacer');
    return {
      top: proc.getBoundingClientRect().top + scrollY,
      pin,
      altura: proc.getBoundingClientRect().height,
      viewportH: vp ? vp.getBoundingClientRect().height : 0,
      slidesVisiveis: [...document.querySelectorAll('[data-proc-slide]')].filter((s) => s.offsetParent !== null).length,
    };
  });
  r.procedimentos = procInfo;
  if (procInfo.pin) {
    // Painéis alinham exatamente com a viewport em p = 0.25, 0.5, 0.75 e 1
    await irPara(page, procInfo.top + (procInfo.altura - procInfo.viewportH) * 0.25, 1200);
    r.procedimentos.estadoNoPin = await page.evaluate(() => ({
      y: Math.round(scrollY),
      atual: document.querySelector('[data-proc-atual]')?.textContent,
      contagem: document.querySelector('[data-proc-contagem]')?.textContent,
      temaBarra: document.querySelector('[data-proc-barra]')?.dataset.tema,
      visivelBarra: document.querySelector('[data-proc-barra]')?.classList.contains('visivel'),
      corBarra: getComputedStyle(document.querySelector('[data-proc-barra]')).color,
      capaOpacity: getComputedStyle(document.querySelector('.proc-capa__corpo')).opacity,
    }));
    await page.waitForTimeout(300);
    await coletarContraste(page, contraste);
    await tirarPrint(page, `${v.nome}-03-procedimentos-painel`, 100);
    await irPara(page, procInfo.top + (procInfo.altura - procInfo.viewportH) * 0.75, 1300);
    r.procedimentos.estadoNoPin2 = await page.evaluate(() => ({
      atual: document.querySelector('[data-proc-atual]')?.textContent,
      contagem: document.querySelector('[data-proc-contagem]')?.textContent,
      temaBarra: document.querySelector('[data-proc-barra]')?.dataset.tema,
      corBarra: getComputedStyle(document.querySelector('[data-proc-barra]')).color,
    }));
    await page.waitForTimeout(300);
    await coletarContraste(page, contraste);
    await tirarPrint(page, `${v.nome}-03b-procedimentos-painel3`, 100);
  } else {
    await secao('03-procedimentos-painel', '.proc-painel', -90, 1100);
    r.procedimentos.estadoEmpilhado = await page.evaluate(() => ({
      atual: document.querySelector('[data-proc-atual]')?.textContent,
      corBarra: getComputedStyle(document.querySelector('[data-proc-barra]')).color,
      slidesVisiveis: [...document.querySelectorAll('[data-proc-slide]')].filter((s) => s.offsetParent !== null).length,
    }));
  }

  const consultaInfo = await page.evaluate(() => {
    const d = document.querySelector('.consulta__desktop');
    const m = document.querySelector('.consulta__mobile');
    const cs = (el) => (el ? getComputedStyle(el).display : null);
    return { desktopDisplay: cs(d), mobileDisplay: cs(m), desktopTop: d ? d.getBoundingClientRect().top + scrollY : null, desktopAltura: d?.getBoundingClientRect().height || 0, mobileTop: m ? m.getBoundingClientRect().top + scrollY : null };
  });
  r.consulta = consultaInfo;
  if (consultaInfo.desktopDisplay !== 'none' && consultaInfo.desktopAltura > 0) {
    await irPara(page, consultaInfo.desktopTop + consultaInfo.desktopAltura * 0.3, 1200);
    r.consulta.estado = await page.evaluate(() => ({
      etapaVisivel: [...document.querySelectorAll('.consulta__etapa')].findIndex((e) => parseFloat(getComputedStyle(e).opacity) > 0.5),
      nodeAtivo: [...document.querySelectorAll('[data-consulta-no]')].findIndex((n) => n.classList.contains('ativo')),
      fill: getComputedStyle(document.querySelector('.consulta__trilha-fill')).transform,
    }));
    await coletarContraste(page, contraste);
    await tirarPrint(page, `${v.nome}-04-consulta`, 100);
  } else {
    await secao('04-consulta', '.consulta__mobile', -30);
  }

  await secao('05-profissional', '.profissional', 0);
  await secao('06-galeria', '.galeria', -20);
  // Percorre a galeria inteira (trilha horizontal com swipe ou grade até a última peça) para carregar as lazy
  r.galeria = await page.evaluate(async () => {
    const g = document.querySelector('.galeria__grade');
    const rolavel = getComputedStyle(g).overflowX !== 'visible' && g.scrollWidth > g.clientWidth + 4;
    if (rolavel) {
      const passo = Math.max(120, Math.round(g.clientWidth * 0.75));
      for (let x = passo; x < g.scrollWidth - g.clientWidth; x += passo) {
        g.scrollTo({ left: x, behavior: 'instant' });
        await new Promise((resolve) => setTimeout(resolve, 260));
      }
      g.scrollTo({ left: g.scrollWidth, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 600));
    } else {
      const itens = [...document.querySelectorAll('[data-galeria-item]')];
      itens[itens.length - 1].scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
    const imgs = [...document.querySelectorAll('.galeria__grade img')].map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: (i.currentSrc || i.src).split('/').pop() }));
    return { rolavel, scrollWidth: g.scrollWidth, clientWidth: g.clientWidth, imagensGaleria: imgs };
  });
  if (r.galeria.rolavel) {
    await page.evaluate(() => document.querySelector('.galeria__grade').scrollTo({ left: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
  }
  await secao('07-faq', '.faq', -20);
  await secao('08-contato', '.contato', -20);

  await irPara(page, 999999, 1100);
  await coletarContraste(page, contraste);
  await tirarPrint(page, `${v.nome}-09-rodape`, 100);

  // Todas as imagens visíveis já foram visitadas (topo → rodapé + swipe da galeria)
  const imgs = await page.evaluate(fnImagens);
  r.imagens = { total: imgs.length, quebradas: imgs.filter((i) => !i.ok).map((i) => i.src) };

  // ---- Contraste e alvos de toque
  r.contraste = [...contraste.values()];
  r.alvosPequenos = v.toque ? await page.evaluate(fnAlvos) : [];

  r.console = { erros: [...new Set(erros)], avisos: [...new Set(avisos)].slice(0, 5), pageErrors: [...new Set(pageErrors)], requisicoesFalhas: [...new Set(reqFalhas)] };
  relatorio.viewports[v.nome] = r;
  await ctx.close();
  console.log(`[ok] ${v.nome} concluído`);
}

// ---------------------------------------------------------------------------
//  2) prefers-reduced-motion: reduce
// ---------------------------------------------------------------------------
for (const cfg of [{ nome: 'reduced-1366', width: 1366, height: 768 }, { nome: 'reduced-390', width: 390, height: 844, movel: true }]) {
  const r = {};
  const ctx = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: 1, hasTouch: !!cfg.movel, isMobile: !!cfg.movel, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => erros.push(String(e.message).slice(0, 160)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  r.carregadorSaiu = await esperarFimCarregador(page);
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(1400);
  r.estado = await page.evaluate(() => {
    const cs = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).display : null; };
    const primeiroPainel = document.querySelector('.proc-painel__nome .palavra');
    const botaoMenu = document.querySelector('.menu-botao');
    return {
      comMovimento: document.documentElement.classList.contains('com-movimento'),
      gota3d: document.querySelector('[data-hero]')?.classList.contains('com-gota-3d') || false,
      pinSpacer: !!document.querySelector('.pin-spacer'),
      consultaDesktop: cs('.consulta__desktop'),
      consultaMobile: cs('.consulta__mobile'),
      heroPin: cs('.hero__pin'),
      transformPalavra: primeiroPainel ? getComputedStyle(primeiroPainel).transform : null,
      opacityPalavra: primeiroPainel ? getComputedStyle(primeiroPainel).opacity : null,
      animacoesCss: document.getAnimations().map((a) => a.animationName).filter(Boolean),
      menuVisivel: botaoMenu ? getComputedStyle(botaoMenu).display !== 'none' : null,
      docH: document.documentElement.scrollHeight,
      heroImagens: document.querySelectorAll('[data-hero] img').length,
      heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
      heroArteOpacidade: getComputedStyle(document.querySelector('[data-gota-arte]')).opacity,
    };
  });
  // FAQ precisa funcionar sem animação
  await topoDe(page, '.faq', 30);
  await page.locator('[data-faq-botao]').nth(1).click();
  await page.waitForTimeout(250);
  r.faq = await page.evaluate(() => [...document.querySelectorAll('[data-faq-item]')].slice(0, 3).map((i) => ({ aberto: i.dataset.aberto, oculto: i.querySelector('[data-faq-painel]').hidden, altura: Math.round(i.querySelector('[data-faq-painel]').getBoundingClientRect().height) })));
  // imagens + overflow rolando até o fim
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const overflow = await rolarEmPassos(page, 1, cfg.height);
  await page.waitForTimeout(900);
  const imgs = await page.evaluate(fnImagens);
  r.imagens = { total: imgs.length, quebradas: imgs.filter((i) => !i.ok).map((i) => i.src) };
  r.overflow = overflow.slice(0, 4);
  r.contraste = await page.evaluate(fnContraste);
  r.erros = [...new Set(erros)];
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await tirarPrint(page, `${cfg.nome}-01-hero`, 400);
  relatorio.reduced[cfg.nome] = r;
  await ctx.close();
  console.log(`[ok] ${cfg.nome} concluído`);
}

// ---------------------------------------------------------------------------
//  3) Sem JavaScript
// ---------------------------------------------------------------------------
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  relatorio.semJs = await page.evaluate(() => ({
    avisoVisivel: !!document.querySelector('.aviso-js') && document.querySelector('.aviso-js').getBoundingClientRect().height > 0,
    textoAviso: document.querySelector('.aviso-js')?.textContent.trim().replace(/\s+/g, ' ').slice(0, 140),
    secoesMontadas: document.querySelectorAll('main section').length,
    carregadorAusente: !document.querySelector('[data-carregador]'),
  }));
  await tirarPrint(page, 'semjs-1366-01', 300);
  await ctx.close();
  console.log('[ok] sem JS concluído');
}

// ---------------------------------------------------------------------------
//  4) Tela de carregamento (primeira visita, progresso real, teto, sem WebGL,
//     reduced motion e rede lenta)
// ---------------------------------------------------------------------------
{
  // (a) Desktop: a gota 3D fica presa numa rede simulada; o progresso não
  //     avança até a tarefa real terminar. Depois recarrega na mesma sessão.
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx.addInitScript(fnMetricasCarregador);
  const page = await ctx.newPage();
  const erros = [];
  const avisos = [];
  const pageErrors = [];
  const reqFallback = [];
  let reqThree = 0;
  let liberar3d;
  const portao3d = new Promise((resolve) => { liberar3d = resolve; });
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text().slice(0, 200));
    else if (m.type() === 'warning' && !/GL Driver Message|WebGL-0x/.test(m.text())) avisos.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  page.on('request', (req) => {
    if (/hero-gota-fallback|gota-fallback/i.test(req.url())) reqFallback.push(req.url().split('/').pop());
    if (/three\.module-.*\.js$/.test(req.url())) reqThree += 1;
  });
  await page.route(/three\.module-.*\.js$/, async (route) => {
    await portao3d;
    await route.continue().catch(() => {});
  });

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const apareceu = await page.waitForSelector('[data-carregador]', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  const lerInicial = () => page.evaluate(() => {
    const c = document.querySelector('[data-carregador]');
    if (!c) return null;
    const p = c.querySelector('[role="progressbar"]');
    const st = c.querySelector('[role="status"]');
    return {
      classe: c.className,
      saindo: c.classList.contains('carregador--saindo'),
      roleProgresso: p?.getAttribute('role') || null,
      rotulo: p?.getAttribute('aria-label') || null,
      valor: Number(p?.getAttribute('aria-valuenow')),
      minimo: p?.getAttribute('aria-valuemin') || null,
      maximo: p?.getAttribute('aria-valuemax') || null,
      status: st?.textContent || null,
      letras: c.querySelectorAll('.carregador__letra').length,
      nome: c.querySelector('.carregador__nome')?.textContent.replace(/\s+/g, ' ').trim() || null,
      tagline: c.querySelector('.carregador__tagline')?.textContent.trim() || null,
      gotaSvg: !!c.querySelector('.carregador__gota-svg'),
      ondas: c.querySelectorAll('[data-onda-1], [data-onda-2]').length,
      bolhas: c.querySelectorAll('.carregador__bolha').length,
      corpoBusy: document.body.getAttribute('aria-busy'),
      htmlAtivo: document.documentElement.classList.contains('carregador-ativo'),
      inertes: [...document.querySelectorAll('[inert]')].map((e) => e.id || e.className),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const inicial = apareceu ? await lerInicial() : null;
  await page.waitForFunction(() => {
    const c = document.querySelector('[data-carregador]');
    const p = c?.querySelector('[role="progressbar"]');
    if (!c || !p || c.classList.contains('carregador--saindo')) return false;
    const v = Number(p.getAttribute('aria-valuenow'));
    return v >= 45 && v < 100;
  }, null, { timeout: 5000 }).catch(() => {});
  const meio = await lerInicial();
  await printCdp(page, 'carregador-1366-01-carregando');
  liberar3d();
  const atingiu100 = await page.waitForFunction(() => document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow') === '100', null, { timeout: 5000 }).then(() => true).catch(() => false);
  await page.waitForSelector('.carregador--saindo', { state: 'attached', timeout: 6000 }).catch(() => {});
  const saida = await lerInicial();
  const sumiu = await esperarFimCarregador(page, 8000);
  const metricas = await page.evaluate(() => window.__metricasCarregador);
  await page.waitForTimeout(900);
  const depois = await page.evaluate(() => ({
    carregadorPresente: !!document.querySelector('[data-carregador]'),
    htmlClasses: document.documentElement.className,
    corpoBusy: document.body.getAttribute('aria-busy'),
    inertesRestantes: [...document.querySelectorAll('[inert]')].map((e) => e.id || e.className),
    sessao: sessionStorage.getItem('nacar:carregador:visita'),
    heroImgs: document.querySelectorAll('[data-hero] img').length,
    heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
    heroTextoOpacidade: getComputedStyle(document.querySelector('.hero__texto')).opacity,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  // Recarrega na mesma sessão: o carregador não deve aparecer de novo
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  const segundaVisita = await page.evaluate(() => ({
    carregador: !!document.querySelector('[data-carregador]'),
    htmlAtivo: document.documentElement.classList.contains('carregador-ativo'),
    corpoBusy: document.body.getAttribute('aria-busy'),
    sessao: sessionStorage.getItem('nacar:carregador:visita'),
    metricas: window.__metricasCarregador,
    heroImgs: document.querySelectorAll('[data-hero] img').length,
    heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
  }));
  relatorio.carregador.primeiraVisita = { apareceu, inicial, meio, reqThree, atingiu100, saida, sumiu, metricas, depois, segundaVisita, console: { erros: [...new Set(erros)], avisos: [...new Set(avisos)], pageErrors: [...new Set(pageErrors)] }, requisicoesFallback: reqFallback };
  await ctx.close();
  console.log('[ok] carregador primeira visita concluído');
}

{
  // (b) Sem WebGL: a gota 3D falha, a tarefa encerra e a arte SVG fica no hero
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx.addInitScript(fnMetricasCarregador);
  await ctx.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(tipo, ...args) {
      if (String(tipo).startsWith('webgl')) return null;
      return original.call(this, tipo, ...args);
    };
  });
  const page = await ctx.newPage();
  const erros = [];
  const pageErrors = [];
  const reqFallback = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  page.on('request', (req) => { if (/hero-gota-fallback|gota-fallback/i.test(req.url())) reqFallback.push(req.url().split('/').pop()); });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const apareceu = await page.waitForSelector('[data-carregador]', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  const sumiu = await esperarFimCarregador(page, 9000);
  const metricas = await page.evaluate(() => window.__metricasCarregador);
  await page.waitForTimeout(1000);
  const estado = await page.evaluate(() => {
    const arte = document.querySelector('[data-gota-arte]');
    const svg = arte?.querySelector('svg.hero__gota-svg');
    return {
      gota3d: document.querySelector('[data-hero]')?.classList.contains('com-gota-3d') || false,
      canvas: !!document.querySelector('.hero__gota-cena canvas'),
      heroImgs: document.querySelectorAll('[data-hero] img').length,
      heroSvg: !!svg,
      arteOpacidade: arte ? getComputedStyle(arte).opacity : null,
      arteAltura: arte ? Math.round(arte.getBoundingClientRect().height) : 0,
      textoOpacidade: getComputedStyle(document.querySelector('.hero__texto')).opacity,
      carregadorPresente: !!document.querySelector('[data-carregador]'),
      inertesRestantes: [...document.querySelectorAll('[inert]')].map((e) => e.id || e.className),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  await tirarPrint(page, 'carregador-1366-02-sem-webgl', 100);
  relatorio.carregador.semWebgl = { apareceu, sumiu, metricas, estado, console: { erros: [...new Set(erros)], pageErrors: [...new Set(pageErrors)] }, requisicoesFallback: reqFallback };
  await ctx.close();
  console.log('[ok] carregador sem WebGL concluído');
}

{
  // (c) Reduced motion: versão simples com fade, sem GSAP/ondas/letras
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(fnMetricasCarregador);
  const page = await ctx.newPage();
  const erros = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const apareceu = await page.waitForSelector('[data-carregador]', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  await page.waitForTimeout(300);
  const inicial = await page.evaluate(() => {
    const c = document.querySelector('[data-carregador]');
    if (!c) return null;
    const cs = getComputedStyle(c);
    const letra = c.querySelector('.carregador__letra');
    const svg = c.querySelector('.carregador__gota-svg');
    const onda = c.querySelector('[data-onda-1]');
    const p = c.querySelector('[role="progressbar"]');
    return {
      classe: c.className,
      simples: c.classList.contains('carregador--simples'),
      transicao: cs.transitionDuration,
      animacoesInfinitas: c.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming?.().iterations === Infinity).length,
      letraTransform: letra ? getComputedStyle(letra).transform : null,
      letraInline: letra ? letra.style.transform : null,
      svgTransform: svg ? getComputedStyle(svg).transform : null,
      svgInline: svg ? svg.style.transform : null,
      ondaTransform: onda ? getComputedStyle(onda).transform : null,
      ondaInline: onda ? onda.style.transform : null,
      valor: p?.getAttribute('aria-valuenow') || null,
      rotulo: p?.getAttribute('aria-label') || null,
    };
  });
  const sumiu = await esperarFimCarregador(page, 8000);
  const metricas = await page.evaluate(() => window.__metricasCarregador);
  await page.waitForTimeout(700);
  const depois = await page.evaluate(() => ({
    comMovimento: document.documentElement.classList.contains('com-movimento'),
    gota3d: document.querySelector('[data-hero]')?.classList.contains('com-gota-3d') || false,
    heroImgs: document.querySelectorAll('[data-hero] img').length,
    heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
    arteOpacidade: getComputedStyle(document.querySelector('[data-gota-arte]')).opacity,
    carregadorPresente: !!document.querySelector('[data-carregador]'),
    htmlAtivo: document.documentElement.classList.contains('carregador-ativo'),
    corpoBusy: document.body.getAttribute('aria-busy'),
    sessao: sessionStorage.getItem('nacar:carregador:visita'),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  await tirarPrint(page, 'carregador-1366-03-reduced', 100);
  relatorio.carregador.reduzido = { apareceu, inicial, sumiu, metricas, depois, console: { erros: [...new Set(erros)], pageErrors: [...new Set(pageErrors)] } };
  await ctx.close();
  console.log('[ok] carregador reduced motion concluído');
}

{
  // (d) Rede lenta (mobile, sem 3D): fontes seguradas por 1,3 s; o progresso
  //     fica abaixo de 100% enquanto a tarefa real não termina.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  await ctx.addInitScript(fnMetricasCarregador);
  const page = await ctx.newPage();
  const erros = [];
  const pageErrors = [];
  let reqFontes = 0;
  let liberarFontes;
  let abortarFontes = false;
  const portaoFontes = new Promise((resolve) => { liberarFontes = resolve; });
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  page.on('request', (req) => { if (/\.woff2(\?|$)/.test(req.url())) reqFontes += 1; });
  await page.route(/\.woff2(\?|$)/, async (route) => {
    await portaoFontes;
    if (abortarFontes) await route.abort().catch(() => {});
    else await route.continue().catch(() => {});
  });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const apareceu = await page.waitForSelector('[data-carregador]', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  await page.waitForTimeout(750);
  const ler = () => page.evaluate(() => {
    const c = document.querySelector('[data-carregador]');
    if (!c) return null;
    const p = c.querySelector('[role="progressbar"]');
    return {
      presente: true,
      classe: c.className,
      saindo: c.classList.contains('carregador--saindo'),
      valor: Number(p?.getAttribute('aria-valuenow')),
      pct: c.querySelector('[data-carregador-porcento]')?.textContent || null,
      rotulo: p?.getAttribute('aria-label') || null,
      corpoBusy: document.body.getAttribute('aria-busy'),
    };
  });
  const meio = await ler();
  await printCdp(page, 'carregador-390-01-rede-lenta');
  liberarFontes();
  const atingiu100 = await page.waitForFunction(() => document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow') === '100', null, { timeout: 5000 }).then(() => true).catch(() => false);
  await page.waitForSelector('.carregador--saindo', { state: 'attached', timeout: 6000 }).catch(() => {});
  await printCdp(page, 'carregador-390-02-saindo');
  const sumiu = await esperarFimCarregador(page, 8000);
  const metricas = await page.evaluate(() => window.__metricasCarregador);
  await page.waitForTimeout(800);
  const depois = await page.evaluate(() => ({
    carregadorPresente: !!document.querySelector('[data-carregador]'),
    fontesStatus: document.fonts?.status || null,
    manropePronta: !!document.fonts?.check('450 1em Manrope'),
    heroImgs: document.querySelectorAll('[data-hero] img').length,
    heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
    arteOpacidade: getComputedStyle(document.querySelector('[data-gota-arte]')).opacity,
    gota3d: document.querySelector('[data-hero]')?.classList.contains('com-gota-3d') || false,
    sessao: sessionStorage.getItem('nacar:carregador:visita'),
    inertesRestantes: [...document.querySelectorAll('[inert]')].map((e) => e.id || e.className),
    htmlAtivo: document.documentElement.classList.contains('carregador-ativo'),
    corpoBusy: document.body.getAttribute('aria-busy'),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  relatorio.carregador.redeLenta = { apareceu, meio, reqFontes, atingiu100, sumiu, metricas, depois, console: { erros: [...new Set(erros)], pageErrors: [...new Set(pageErrors)] } };
  await ctx.close();
  console.log('[ok] carregador rede lenta concluído');
}

{
  // (e) Teto de 4 s: fontes nunca chegam; o site abre mesmo assim
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  await ctx.addInitScript(fnMetricasCarregador);
  const page = await ctx.newPage();
  const erros = [];
  const pageErrors = [];
  let liberarFontes;
  let abortarFontes = false;
  const portaoFontes = new Promise((resolve) => { liberarFontes = resolve; });
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  await page.route(/\.woff2(\?|$)/, async (route) => {
    await portaoFontes;
    if (abortarFontes) await route.abort().catch(() => {});
    else await route.continue().catch(() => {});
  });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const apareceu = await page.waitForSelector('[data-carregador]', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  const viuSaida = await page.waitForFunction(() => {
    const c = document.querySelector('[data-carregador]');
    return c?.classList.contains('carregador--saindo');
  }, null, { timeout: 5500 }).then(() => true).catch(() => false);
  const saida = await page.evaluate(() => {
    const c = document.querySelector('[data-carregador]');
    if (!c) return null;
    const p = c.querySelector('[role="progressbar"]');
    return { classe: c.className, status: c.querySelector('[role="status"]')?.textContent || null, valor: Number(p?.getAttribute('aria-valuenow')) };
  });
  const sumiu = await esperarFimCarregador(page, 6000);
  const metricas = await page.evaluate(() => window.__metricasCarregador);
  const depois = await page.evaluate(() => ({
    carregadorPresente: !!document.querySelector('[data-carregador]'),
    htmlAtivo: document.documentElement.classList.contains('carregador-ativo'),
    corpoBusy: document.body.getAttribute('aria-busy'),
    sessao: sessionStorage.getItem('nacar:carregador:visita'),
    heroImgs: document.querySelectorAll('[data-hero] img').length,
    heroSvg: !!document.querySelector('[data-gota-arte] svg.hero__gota-svg'),
    arteOpacidade: getComputedStyle(document.querySelector('[data-gota-arte]')).opacity,
    inertesRestantes: [...document.querySelectorAll('[inert]')].map((e) => e.id || e.className),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  // Guarda o console antes de abortar as fontes pendentes na limpeza
  const consoleLimite = { erros: [...new Set(erros)], pageErrors: [...new Set(pageErrors)] };
  abortarFontes = true;
  liberarFontes();
  await page.waitForTimeout(250);
  await ctx.close();
  relatorio.carregador.limite = { apareceu, viuSaida, saida, sumiu, metricas, depois, console: consoleLimite };
  console.log('[ok] carregador teto de 4 s concluído');
}

// ---------------------------------------------------------------------------
//  Resumo (para leitura rápida e para o PDF)
// ---------------------------------------------------------------------------
const resumo = { viewports: {}, problemas: [] };
for (const [nome, r] of Object.entries(relatorio.viewports)) {
  const p = [];
  const largura = parseInt(r.tamanho.split('x')[0], 10);
  if (r.estadoInicial.overflowInicial > 1) p.push(`overflow inicial ${r.estadoInicial.overflowInicial}px`);
  if (r.overflow.descida.length || r.overflow.subida.length) p.push(`overflow ao rolar (${r.overflow.descida.length}/${r.overflow.subida.length})`);
  if (r.console.erros.length) p.push(`console.error: ${r.console.erros.join(' | ')}`);
  if (r.console.pageErrors.length) p.push(`pageerror: ${r.console.pageErrors.join(' | ')}`);
  if (r.console.requisicoesFalhas.length) p.push(`requisições falhas: ${r.console.requisicoesFalhas.join(' | ')}`);
  if (!r.carregadorSaiu) p.push('carregador não saiu do DOM');
  if (r.hero.imagens) p.push(`hero ainda tem ${r.hero.imagens} imagem(ns)`);
  if (!r.hero.svgArte) p.push('arte SVG do hero ausente');
  if (r.hero.fallbacksNoDom) p.push('elementos do antigo fallback do hero no DOM');
  if (r.hero.requisicoesFallback.length) p.push(`requisições do antigo fallback: ${r.hero.requisicoesFallback.join(', ')}`);
  if (!r.fimDescida.chegouAoFim) p.push('não chegou ao fim rolando');
  if (r.fimSubida.y > 2) p.push(`não voltou ao topo (y=${r.fimSubida.y})`);
  if (r.imagens.quebradas.length) p.push(`imagens quebradas: ${r.imagens.quebradas.join(', ')}`);
  if (r.ancoras.faltando.length) p.push(`âncoras sem destino: ${r.ancoras.faltando.join(', ')}`);
  if (r.skipLink.foco !== 'pular-link') p.push(`primeiro Tab não focou o pular-link (${r.skipLink.foco})`);
  if (r.skipLink.depoisEnter.hash !== '#conteudo' || !r.skipLink.depoisEnter.focoDentroDoMain) p.push('pular-link não moveu o foco para o conteúdo');
  if (r.faq.inicial.primeiroAberto !== 'true') p.push('FAQ não inicia com o primeiro item aberto');
  if (r.faq.aposAbrirSegundo[1].aria !== 'true' || !r.faq.aposAbrirSegundo[0].painelOculto) p.push('FAQ: abrir o 2º não fechou o 1º');
  if (r.faq.aposEnterNoTerceiro[2].aria !== 'true' || r.faq.aposEnterNoTerceiro[2].alturaPainel < 20) p.push('FAQ: Enter no 3º botão não abriu o painel');
  if (!r.lightbox.abriu.open || !r.lightbox.imagem.carregada || r.lightbox.aposEsc.open || !r.lightbox.aposEsc.focoDevolvido || r.lightbox.aposCliqueFora.open) p.push('lightbox falhou em algum passo (abrir/imagem/Esc/foco/clique fora)');
  if (r.consulta?.estado && r.consulta.estado.nodeAtivo !== r.consulta.estado.etapaVisivel) p.push('consulta: nó ativo e etapa visível dessincronizados');
  if (r.lightbox.abriu.contador === r.lightbox.aposProxima.contador) p.push('lightbox: próxima não trocou a imagem');
  if (nome.startsWith('desktop') && !r.procedimentos.pin) p.push('procedimentos sem pin no desktop');
  if (!nome.startsWith('desktop') && r.procedimentos.pin) p.push('procedimentos com pin fora do desktop');
  if (nome.startsWith('desktop') && r.consulta.desktopDisplay === 'none') p.push('consulta desktop oculta');
  if (nome.startsWith('desktop') && r.ancoraClicada && (r.ancoraClicada.hash !== '#duvidas' || Math.abs(r.ancoraClicada.alvoTopo) > 4 || !r.ancoraClicada.focoDentro)) p.push('âncora do menu desktop não posicionou/focou a seção');
  if (r.menuMobile) {
    const m = r.menuMobile;
    if (m.abriu?.aria !== 'true' || !m.abriu?.menuAberto || m.abriu?.inert || m.abriu?.bodyTravado !== 'hidden' || !m.abriu?.focoNoMenu) p.push('menu mobile não abriu corretamente');
    if (m.aposEsc?.aria !== 'false' || m.aposEsc?.menuAberto || !m.aposEsc?.focoDevolvido) p.push('menu mobile não fechou com Esc/devolveu foco');
    if (m.aposLink?.hash !== '#duvidas' || m.aposLink?.menuAberto || Math.abs(m.aposLink?.alvoTopo) > 4 || m.aposLink?.bodyOverflow === 'hidden' || !m.aposLink?.focoDentro) p.push('link do menu mobile não fechou/navegou/focou');
  }
  if (r.contraste.length) p.push(`contraste: ${r.contraste.length} ocorrência(s)`);
  if (r.alvosPequenos.length) p.push(`alvos < 24px: ${r.alvosPequenos.length}`);
  if (r.estadoInicial.noJs) p.push('classe no-js não removida');
  if (largura >= 900) {
    if (!r.cabecalhoAoDescer?.oculto) p.push('cabeçalho não escondeu ao descer');
    if (r.cabecalhoAoSubir?.oculto) p.push('cabeçalho não reapareceu ao subir');
  }
  resumo.viewports[nome] = { problemas: p, totalProblemas: p.length };
  resumo.problemas.push(...p.map((x) => `${nome}: ${x}`));
}
for (const [nome, r] of Object.entries(relatorio.reduced)) {
  const p = [];
  if (!r.carregadorSaiu) p.push('carregador não saiu do DOM');
  if (r.estado.comMovimento) p.push('com-movimento ativo em reduce');
  if (r.estado.pinSpacer) p.push('pin-spacer presente em reduce');
  if (r.estado.gota3d) p.push('gota 3D ativa em reduce');
  if (r.estado.heroImagens) p.push('hero ainda tem imagem em reduce');
  if (!r.estado.heroSvg) p.push('arte SVG do hero ausente em reduce');
  if (r.estado.heroArteOpacidade !== '1') p.push(`arte do hero não visível em reduce (opacidade ${r.estado.heroArteOpacidade})`);
  if (r.erros.length) p.push(`erros: ${r.erros.join(' | ')}`);
  if (r.imagens.quebradas.length) p.push(`imagens quebradas: ${r.imagens.quebradas.join(', ')}`);
  if (r.contraste.length) p.push(`contraste: ${r.contraste.length}`);
  resumo.problemas.push(...p.map((x) => `${nome}: ${x}`));
}
if (!relatorio.semJs.avisoVisivel) resumo.problemas.push('sem JS: aviso não visível');
if (!relatorio.semJs.carregadorAusente) resumo.problemas.push('sem JS: carregador apareceu sem JavaScript');

// ---- Tela de carregamento
{
  const car = relatorio.carregador;
  const p = [];
  const pv = car.primeiraVisita;
  if (!pv?.apareceu) p.push('primeira visita: carregador não apareceu');
  if (pv?.inicial) {
    const i = pv.inicial;
    if (i.roleProgresso !== 'progressbar') p.push('primeira visita: progressbar sem role');
    if (!String(i.rotulo || '').includes('Nácar')) p.push('primeira visita: progressbar sem rótulo da marca');
    if (i.minimo !== '0' || i.maximo !== '100') p.push('primeira visita: progressbar sem faixa 0–100');
    if (i.letras !== 5 || !String(i.nome).startsWith('Nácar')) p.push('primeira visita: nome animado incompleto');
    if (i.tagline !== 'Estética injetável, feita com escuta.') p.push('primeira visita: tagline ausente/divergente');
    if (!i.gotaSvg || i.ondas !== 2 || i.bolhas < 3) p.push('primeira visita: SVG da gota/ondas/bolhas incompleto');
    if (i.corpoBusy !== 'true' || !i.htmlAtivo) p.push('primeira visita: rolagem/leitor não marcados como ocupados');
    if (!['pular-link', 'cabecalho', 'conteudo', 'rodape'].every((x) => i.inertes?.includes(x))) p.push('primeira visita: conteúdo não ficou inerte');
    if (i.overflow > 1) p.push(`primeira visita: overflow ${i.overflow}px`);
  } else p.push('primeira visita: estado inicial não lido');
  if (!pv?.meio || !(pv.meio.valor >= 45 && pv.meio.valor < 100) || pv.meio.saindo) p.push(`primeira visita: progresso não esperou a gota 3D (${JSON.stringify(pv?.meio)})`);
  if (!pv?.reqThree) p.push('primeira visita: chunk three não foi requisitado');
  if (!pv?.atingiu100) p.push('primeira visita: progresso não chegou a 100%');
  if (!pv?.sumiu) p.push('primeira visita: carregador não saiu do DOM');
  if (!(pv?.metricas?.duracaoMs >= 1180 && pv?.metricas?.duracaoMs <= 4300)) p.push(`primeira visita: duração fora da janela (${pv?.metricas?.duracaoMs} ms)`);
  if (!pv?.depois || pv.depois.carregadorPresente) p.push('primeira visita: carregador ficou no DOM');
  if (pv?.depois?.htmlClasses?.includes('carregador-ativo') || pv?.depois?.corpoBusy) p.push('primeira visita: trava de rolagem/aria-busy não foi limpa');
  if ((pv?.depois?.inertesRestantes || []).some((x) => x !== 'menu-mobile')) p.push('primeira visita: inert sobrou no conteúdo');
  if (pv?.depois?.sessao !== '1') p.push('primeira visita: sessão não marcada');
  if (pv?.depois?.heroImgs || !pv?.depois?.heroSvg) p.push('primeira visita: hero sem SVG ou com imagem');
  if (pv?.depois?.overflow > 1) p.push(`primeira visita: overflow depois ${pv.depois.overflow}px`);
  if (pv?.requisicoesFallback?.length) p.push('primeira visita: requisição do antigo fallback do hero');
  if (pv?.console?.erros?.length || pv?.console?.pageErrors?.length) p.push(`primeira visita: console ${[...(pv?.console?.erros || []), ...(pv?.console?.pageErrors || [])].join(' | ')}`);
  if (!pv?.segundaVisita || pv.segundaVisita.carregador || pv.segundaVisita.htmlAtivo || pv.segundaVisita.corpoBusy === 'true') p.push('sessão: carregador repetiu na recarga');
  if (pv?.segundaVisita?.metricas?.inicio !== null) p.push('sessão: carregador foi inserido na recarga');
  if (pv?.segundaVisita?.sessao !== '1') p.push('sessão: chave de sessão sumiu');
  if (pv?.segundaVisita?.heroImgs || !pv?.segundaVisita?.heroSvg) p.push('sessão: hero sem SVG ou com imagem');

  const sw = car.semWebgl;
  if (!sw?.apareceu || !sw?.sumiu) p.push('sem WebGL: carregador não apareceu/saiu');
  if (!(sw?.metricas?.duracaoMs >= 1180 && sw?.metricas?.duracaoMs <= 4300)) p.push(`sem WebGL: duração fora da janela (${sw?.metricas?.duracaoMs} ms)`);
  if (sw?.estado?.gota3d || sw?.estado?.canvas) p.push('sem WebGL: cena 3D ativa');
  if (!sw?.estado?.heroSvg || sw?.estado?.heroImgs) p.push('sem WebGL: arte SVG ausente ou imagem no hero');
  if (sw?.estado?.arteOpacidade !== '1' || sw?.estado?.arteAltura < 80) p.push('sem WebGL: arte SVG não está visível');
  if (sw?.estado?.textoOpacidade !== '1') p.push('sem WebGL: texto do hero não visível');
  if (sw?.estado?.carregadorPresente || sw?.estado?.inertesRestantes?.some((x) => x !== 'menu-mobile')) p.push('sem WebGL: carregador/inert sobrou');
  if (sw?.estado?.overflow > 1) p.push(`sem WebGL: overflow ${sw.estado.overflow}px`);
  if (sw?.requisicoesFallback?.length) p.push('sem WebGL: requisição do antigo fallback do hero');
  if (sw?.console?.erros?.length || sw?.console?.pageErrors?.length) p.push(`sem WebGL: console ${[...(sw?.console?.erros || []), ...(sw?.console?.pageErrors || [])].join(' | ')}`);

  const rd = car.reduzido;
  if (!rd?.apareceu || !rd?.sumiu) p.push('reduced: carregador não apareceu/saiu');
  if (!rd?.inicial?.simples) p.push('reduced: carregador não usou a versão simples');
  if (!String(rd?.inicial?.transicao || '').includes('0.28s')) p.push(`reduced: fade simples ausente (${rd?.inicial?.transicao})`);
  if (rd?.inicial?.animacoesInfinitas) p.push('reduced: animação infinita no carregador');
  if (rd?.inicial?.letraInline || rd?.inicial?.svgInline || rd?.inicial?.ondaInline || rd?.inicial?.letraTransform !== 'none' || rd?.inicial?.svgTransform !== 'none' || rd?.inicial?.ondaTransform !== 'none') p.push('reduced: GSAP ativo no carregador');
  if (!(rd?.metricas?.duracaoMs >= 1180 && rd?.metricas?.duracaoMs <= 4300)) p.push(`reduced: duração fora da janela (${rd?.metricas?.duracaoMs} ms)`);
  if (rd?.depois?.comMovimento || rd?.depois?.gota3d) p.push('reduced: movimento/3D ativo depois do carregador');
  if (rd?.depois?.carregadorPresente || rd?.depois?.htmlAtivo || rd?.depois?.corpoBusy === 'true') p.push('reduced: carregador/trava sobrou');
  if (rd?.depois?.heroImgs || !rd?.depois?.heroSvg || rd?.depois?.arteOpacidade !== '1') p.push('reduced: arte SVG do hero ausente/oculta');
  if (rd?.depois?.sessao !== '1') p.push('reduced: sessão não marcada');
  if (rd?.depois?.overflow > 1) p.push(`reduced: overflow ${rd.depois.overflow}px`);
  if (rd?.console?.erros?.length || rd?.console?.pageErrors?.length) p.push(`reduced: console ${[...(rd?.console?.erros || []), ...(rd?.console?.pageErrors || [])].join(' | ')}`);

  const rl = car.redeLenta;
  if (!rl?.apareceu || !rl?.sumiu) p.push('rede lenta: carregador não apareceu/saiu');
  if (!rl?.reqFontes) p.push('rede lenta: nenhuma fonte foi requisitada');
  if (!rl?.meio?.presente || rl?.meio?.saindo) p.push('rede lenta: carregador não permaneceu enquanto as fontes estavam pendentes');
  if (!(rl?.meio?.valor >= 45 && rl?.meio?.valor < 100)) p.push(`rede lenta: progresso não refletiu a tarefa pendente (${rl?.meio?.valor}%)`);
  if (rl?.meio?.corpoBusy !== 'true') p.push('rede lenta: aria-busy ausente durante o carregamento');
  if (!rl?.atingiu100) p.push('rede lenta: progresso não chegou a 100% depois das fontes');
  if (!(rl?.metricas?.duracaoMs >= 1180 && rl?.metricas?.duracaoMs <= 4300)) p.push(`rede lenta: duração fora da janela (${rl?.metricas?.duracaoMs} ms)`);
  if (rl?.depois?.carregadorPresente || rl?.depois?.htmlAtivo || rl?.depois?.corpoBusy === 'true' || rl?.depois?.inertesRestantes?.some((x) => x !== 'menu-mobile')) p.push('rede lenta: carregador/inert sobrou');
  if (rl?.depois?.heroImgs || !rl?.depois?.heroSvg || rl?.depois?.arteOpacidade !== '1') p.push('rede lenta: arte SVG do hero ausente/oculta');
  if (!rl?.depois?.manropePronta || rl?.depois?.fontesStatus !== 'loaded') p.push('rede lenta: fontes não terminaram de carregar');
  if (rl?.depois?.gota3d) p.push('rede lenta: 3D ativo no mobile');
  if (rl?.depois?.sessao !== '1' || rl?.depois?.overflow > 1) p.push('rede lenta: sessão/overflow incorretos');
  if (rl?.console?.erros?.length || rl?.console?.pageErrors?.length) p.push(`rede lenta: console ${[...(rl?.console?.erros || []), ...(rl?.console?.pageErrors || [])].join(' | ')}`);

  const lm = car.limite;
  if (!lm?.apareceu || !lm?.sumiu) p.push('limite 4 s: carregador não apareceu/saiu');
  if (!lm?.viuSaida) p.push('limite 4 s: saída forçada não foi vista');
  if (lm?.saida?.status && lm.saida.status !== 'Abrindo o site.') p.push(`limite 4 s: status de saída forçada inesperado (${lm.saida.status})`);
  if (!(lm?.metricas?.duracaoMs >= 1180 && lm?.metricas?.duracaoMs <= 4250)) p.push(`limite 4 s: duração fora do teto (${lm?.metricas?.duracaoMs} ms)`);
  if (lm?.depois?.carregadorPresente || lm?.depois?.htmlAtivo || lm?.depois?.corpoBusy === 'true') p.push('limite 4 s: carregador/trava ficou no DOM');
  if (lm?.depois?.inertesRestantes?.some((x) => x !== 'menu-mobile')) p.push('limite 4 s: inert sobrou');
  if (lm?.depois?.sessao !== '1' || lm?.depois?.heroImgs || !lm?.depois?.heroSvg || lm?.depois?.arteOpacidade !== '1' || lm?.depois?.overflow > 1) p.push('limite 4 s: estado final do hero/sessão incorreto');
  if (lm?.console?.erros?.length || lm?.console?.pageErrors?.length) p.push(`limite 4 s: console ${[...(lm?.console?.erros || []), ...(lm?.console?.pageErrors || [])].join(' | ')}`);

  resumo.problemas.push(...p.map((x) => `carregador: ${x}`));
}
resumo.totalProblemas = resumo.problemas.length;
relatorio.resumo = { ...relatorio.resumo, ...resumo };

writeFileSync(resolve('explicacao/qa-report.json'), JSON.stringify(relatorio, null, 2));
console.log('\n===== RESUMO QA =====');
console.log(resumo.problemas.length ? resumo.problemas.join('\n') : 'Nenhum problema automático encontrado.');
await browser.close();
