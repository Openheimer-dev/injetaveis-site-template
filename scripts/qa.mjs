// ============================================================================
//  QA — Nácar (Fase 4)
// ----------------------------------------------------------------------------
//  Roda em Chromium (Playwright) nos 5 tamanhos pedidos, rolando para baixo e
//  para cima, e verifica: console, overflow horizontal, imagens, âncoras,
//  FAQ, lightbox, menu mobile, cabeçalho, contraste AA, alvos de toque,
//  prefers-reduced-motion e ausência de JavaScript. Salva prints em
//  explicacao/prints e o relatório em explicacao/qa-report.json.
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

const relatorio = { executadoEm: new Date().toISOString(), url: URL, viewports: {}, reduced: {}, semJs: {}, resumo: {} };

const ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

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
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text().slice(0, 200));
    else if (m.type() === 'warning' && !/GL Driver Message|WebGL-0x/.test(m.text())) avisos.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 200)));
  page.on('requestfailed', (req) => reqFalhas.push(`${req.url().split('/').pop()} ${req.failure()?.errorText || ''}`));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(1800);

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
  }));
  await tirarPrint(page, 'semjs-1366-01', 300);
  await ctx.close();
  console.log('[ok] sem JS concluído');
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
  if (r.estado.comMovimento) p.push('com-movimento ativo em reduce');
  if (r.estado.pinSpacer) p.push('pin-spacer presente em reduce');
  if (r.estado.gota3d) p.push('gota 3D ativa em reduce');
  if (r.erros.length) p.push(`erros: ${r.erros.join(' | ')}`);
  if (r.imagens.quebradas.length) p.push(`imagens quebradas: ${r.imagens.quebradas.join(', ')}`);
  if (r.contraste.length) p.push(`contraste: ${r.contraste.length}`);
  resumo.problemas.push(...p.map((x) => `${nome}: ${x}`));
}
if (!relatorio.semJs.avisoVisivel) resumo.problemas.push('sem JS: aviso não visível');
resumo.totalProblemas = resumo.problemas.length;
relatorio.resumo = { ...relatorio.resumo, ...resumo };

writeFileSync(resolve('explicacao/qa-report.json'), JSON.stringify(relatorio, null, 2));
console.log('\n===== RESUMO QA =====');
console.log(resumo.problemas.length ? resumo.problemas.join('\n') : 'Nenhum problema automático encontrado.');
await browser.close();
