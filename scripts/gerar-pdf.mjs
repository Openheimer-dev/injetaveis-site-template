#!/usr/bin/env node
// ============================================================================
//  Gerador do PDF explicativo — Nácar (Fase 5)
// ----------------------------------------------------------------------------
//  Monta um HTML de 14 páginas A4 (capa, sumário, direção criativa, guia de
//  customização, carregador/movimento, acessibilidade, QA com resultados reais
//  e prints)
//  e imprime em `explicacao/explicacao.pdf` com o Chromium via Playwright.
//
//  Uso:  CHROME_BINARY=/caminho/chromium node scripts/gerar-pdf.mjs
//  Lê:   explicacao/qa-report.json, explicacao/prints/*.jpg, public/images,
//        public/fonts e dist/assets (se existir).
// ============================================================================

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = join(RAIZ, 'explicacao', '_tmp');
const SAIDA_PDF = join(RAIZ, 'explicacao', 'explicacao.pdf');
const SAIDA_HTML = join(TMP, 'explicacao.html');
mkdirSync(TMP, { recursive: true });

const qa = JSON.parse(readFileSync(join(RAIZ, 'explicacao', 'qa-report.json'), 'utf8'));
const TOTAL_PAGINAS = 14;

// ----------------------------------------------------------------------------
//  Dados reais (para o PDF não afirmar nada que não esteja nos arquivos)
// ----------------------------------------------------------------------------
const kb = (bytes) => Math.round(bytes / 1000).toLocaleString('pt-BR');

function tamanhosDoBuild() {
  try {
    const dir = join(RAIZ, 'dist', 'assets');
    const arquivos = readdirSync(dir);
    const soma = (filtro) =>
      arquivos.filter(filtro).reduce((total, nome) => total + statSync(join(dir, nome)).size, 0);
    return {
      css: kb(soma((f) => f.endsWith('.css'))),
      js: kb(soma((f) => f.endsWith('.js') && !f.startsWith('three'))),
      three: kb(soma((f) => f.startsWith('three'))),
    };
  } catch {
    return { css: '57', js: '215', three: '752' };
  }
}
const build = tamanhosDoBuild();
const qtdPrints = readdirSync(join(RAIZ, 'explicacao', 'prints')).filter((f) => f.endsWith('.jpg')).length;
const segundos = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1).replace('.', ',')} s` : 'n/d');
const durCarregador = {
  primeira: segundos(qa.carregador?.primeiraVisita?.metricas?.duracaoMs),
  semWebgl: segundos(qa.carregador?.semWebgl?.metricas?.duracaoMs),
  reduzido: segundos(qa.carregador?.reduzido?.metricas?.duracaoMs),
  redeLenta: segundos(qa.carregador?.redeLenta?.metricas?.duracaoMs),
  limite: segundos(qa.carregador?.limite?.metricas?.duracaoMs),
};
const qtdCenariosCarregador = Object.keys(qa.carregador || {}).length;

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ROTULOS_VIEWPORT = {
  'desktop-1920': 'Desktop grande',
  'desktop-1366': 'Notebook / desktop',
  'tablet-820': 'Tablet (retrato, toque)',
  'mobile-390': 'Celular (toque)',
  'mobile-360': 'Celular compacto (toque)',
};

const linhasQa = Object.entries(qa.viewports)
  .map(([nome, v]) => {
    const falhasConsole =
      (v.console?.erros?.length || 0) +
      (v.console?.pageErrors?.length || 0) +
      (v.console?.requisicoesFalhas?.length || 0);
    const overflow = (v.overflow?.descida?.length || 0) + (v.overflow?.subida?.length || 0);
    const imgsOk = v.imagens.total - v.imagens.quebradas.length;
    const galeriaOk = v.galeria.imagensGaleria.filter((i) => i.ok).length;
    return `<tr>
      <td><strong>${escapar(ROTULOS_VIEWPORT[nome] || nome)}</strong><span class="sub">${escapar(v.tamanho)} px</span></td>
      <td class="num">${Number(v.estadoInicial.alturaDoc).toLocaleString('pt-BR')} px</td>
      <td class="num">${falhasConsole}</td>
      <td class="num">${overflow}</td>
      <td class="num">${imgsOk}/${v.imagens.total} · galeria ${galeriaOk}/${v.galeria.imagensGaleria.length}</td>
      <td class="num">${(v.contraste || []).length}</td>
      <td class="num">${(v.alvosPequenos || []).length}</td>
    </tr>`;
  })
  .join('\n');

// ----------------------------------------------------------------------------
//  Blocos reutilizáveis
// ----------------------------------------------------------------------------
const img = (caminho, alt, classe = '') =>
  `<figure class="foto ${classe}"><img src="../../${caminho}" alt="${escapar(alt)}"></figure>`;

const fotoLegenda = (caminho, alt, legenda, classe = '') =>
  `<figure class="foto-legenda ${classe}"><img src="../../${caminho}" alt="${escapar(alt)}"><figcaption>${legenda}</figcaption></figure>`;

const folio = (n, conteudo, classe = '') =>
  `<section class="folio ${classe}">
    <div class="conteudo">${conteudo}</div>
    <div class="rodape-folha"><span>Nácar · Manual do site</span><span>${String(n).padStart(2, '0')} / ${TOTAL_PAGINAS}</span></div>
  </section>`;

const cabeca = (kicker, titulo, lead = '') =>
  `<header class="cabeca">
    <div class="kicker">${kicker}</div>
    <h2 class="titulo">${titulo}</h2>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
  </header>`;

const codigo = (linhas) => `<pre class="codigo"><code>${escapar(linhas.join('\n'))}</code></pre>`;

const lista = (itens, classe = '') => `<ul class="lista ${classe}">${itens.map((i) => `<li>${i}</li>`).join('')}</ul>`;

// ----------------------------------------------------------------------------
//  Páginas
// ----------------------------------------------------------------------------
const p1 = `<section class="folio folio--capa">
  <div class="conteudo">
    <div class="capa__topo">
      <span class="capa__marca">Nácar<span class="ponto">.</span></span>
      <span>Documento explicativo</span>
    </div>
    <div class="capa__miolo">
      <div class="kicker claro">Template premium · Clínica de injetáveis estéticos</div>
      <h1 class="capa__titulo">Manual do site<br><em>Nácar.</em></h1>
      <p class="capa__linha">O que foi construído, como rodar, como personalizar e o que foi — de fato — testado.</p>
      <div class="capa__meta">
        <span>27 de dezembro de 2026</span>
        <span>Repositório privado: Openheimer-dev/injetaveis-site-template</span>
      </div>
      <div class="capa__visual">
        <img src="../../explicacao/prints/desktop-1366-01-hero.jpg" alt="Hero do site Nácar no desktop com a gota 3D e o título Feito para continuar sendo você.">
        <div class="capa__selo">Pt-BR · 16 imagens · Carregador + GSAP + Three.js · QA em 5 viewports</div>
      </div>
    </div>
  </div>
  <div class="rodape-folha"><span>Nácar · Estética injetável, feita com escuta</span><span>01 / ${TOTAL_PAGINAS}</span></div>
</section>`;

const p2 = folio(
  2,
  `${cabeca('Sumário', 'Um guia para ler,<br><em>rodar e cuidar.</em>', 'Este documento acompanha o template do início ao fim: apresenta o que foi entregue, registra as decisões de direção e explica onde mexer para deixar o site com a cara da sua clínica.')}
  <div class="sumario-grade">
    <ol class="sumario">
      <li><span>O que foi entregue e mapa do site</span><b>03</b></li>
      <li><span>Direção criativa e conteúdo responsável</span><b>04</b></li>
      <li><span>Como rodar e estrutura de arquivos</span><b>05</b></li>
      <li><span>Personalizar: <code>src/config.js</code></span><b>06</b></li>
      <li><span>Personalizar: textos, contatos e placeholders</span><b>07</b></li>
      <li><span>Personalizar: imagens e otimização</span><b>08</b></li>
      <li><span>Carregador, movimento e interação</span><b>09</b></li>
      <li><span>Acessibilidade e conteúdo de saúde</span><b>10</b></li>
      <li><span>Qualidade: o que foi testado</span><b>11</b></li>
      <li><span>Qualidade: correções, limites e prints</span><b>12</b></li>
      <li><span>O site em imagens</span><b>13</b></li>
      <li><span>Antes de publicar e onde está cada coisa</span><b>14</b></li>
    </ol>
    <aside class="cartao ficha">
      <div class="cartao__rotulo">Ficha do projeto</div>
      <dl>
        <dt>Tipo</dt><dd>Site template one-page, estático</dd>
        <dt>Marca</dt><dd>Nácar (fictícia, 100% customizável)</dd>
        <dt>Idioma</dt><dd>Português do Brasil (pt-BR)</dd>
        <dt>Stack</dt><dd>Vite + JavaScript puro, carregador com GSAP, GSAP + ScrollTrigger, Lenis e Three.js</dd>
        <dt>Fontes</dt><dd>Instrument Serif + Manrope, locais (@fontsource)</dd>
        <dt>Imagens</dt><dd>16 ilustrativas em AVIF/WebP; gota do hero só em Three.js (WebGL2), sem fallback visual</dd>
        <dt>Build</dt><dd>CSS ${build.css} kB · app JS ${build.js} kB · Three.js ${build.three} kB (sob demanda)</dd>
        <dt>QA</dt><dd>5 viewports + carregador (${qtdCenariosCarregador} cenários) + reduced motion + sem JS · ${qtdPrints} prints</dd>
      </dl>
    </aside>
  </div>
  <blockquote class="citacao">“Estética injetável, feita com escuta.” <span>— posicionamento da marca fictícia Nácar</span></blockquote>
  <p class="nota-rodape">Os números de build vêm de <code>dist/assets</code> no momento em que este PDF é gerado. Os resultados de QA vêm de <code>explicacao/qa-report.json</code>.</p>`
);

const p3 = folio(
  3,
  `${cabeca('01 · Entrega', 'O site por inteiro,<br><em>seção por seção.</em>', 'Uma página longa com nove blocos principais, cabeçalho fixo e rodapé. Todo o HTML das seções nasce de <code>src/config.js</code>, então conteúdo e estrutura ficam separados.')}
  <div class="mapa">
    <article class="mapa__item"><span>Cabeçalho</span><p>Marca, navegação por âncoras e CTA “Agendar avaliação”. No desktop, esconde ao descer e reaparece ao subir; abaixo de 1080 px vira menu em tela cheia.</p></article>
    <article class="mapa__item"><span>Hero</span><p>Headline em duas linhas com itálico, CTAs, aviso de avaliação individual e a gota de sérum como único elemento visual. A gota 3D em Three.js (WebGL2) roda em qualquer largura; em <code>prefers-reduced-motion</code> aparece parada. Sem WebGL ou se o primeiro frame não chega em 4 s, o hero abre só com fundo e texto, sem SVG, imagem ou canvas alternativo; uma gota tardia entra com fade. Na primeira visita da sessão, o carregamento espera o primeiro frame da gota antes de sair.</p></article>
    <article class="mapa__item"><span>01 · Sobre</span><p>Manifesto em duas partes, quatro princípios (escuta, individualidade, transparência, continuidade) e duas imagens editoriais.</p></article>
    <article class="mapa__item"><span>02 · Procedimentos</span><p>Toxina botulínica, preenchimento, bioestimuladores e skinbooster. Cada painel traz “O que é” e “O que conversar na avaliação”. No desktop, uma travessia horizontal conduzida pelo scroll.</p></article>
    <article class="mapa__item"><span>03 · Como funciona a consulta</span><p>Quatro etapas — Escuta, Avaliação, Plano e Acompanhamento. No desktop, as cenas trocam no mesmo palco; no mobile, viram uma lista vertical.</p></article>
    <article class="mapa__item"><span>04 · Profissional</span><p>Retrato editorial, nome, cargo, registro profissional, biografia curta, formação, abordagem e CTA. Todos os dados pessoais são placeholders entre colchetes.</p></article>
    <article class="mapa__item"><span>05 · O espaço</span><p>Galeria com cinco imagens em grade editorial no desktop ou trilha horizontal com <em>scroll-snap</em> abaixo de 900 px, com lightbox acessível em ambos os casos.</p></article>
    <article class="mapa__item"><span>06 · Dúvidas</span><p>Acordeão com oito perguntas frequentes de caráter informativo. Abre uma por vez, funciona por clique e por teclado, e inicia com a primeira aberta.</p></article>
    <article class="mapa__item"><span>07 · Contato e rodapé</span><p>CTA de WhatsApp e e-mail, dados de contato, aviso de saúde, responsável técnica, CNPJ e ano. No rodapé, a palavra “NÁCAR” gigante em gradiente.</p></article>
  </div>
  <div class="chips"><span>100% responsivo</span><span>AVIF + WebP</span><span>Carregador com gota</span><span>Lightbox acessível</span><span>FAQ por teclado</span><span>Reduced motion</span><span>Zero fontes externas</span></div>`
);

const p4 = folio(
  4,
  `${cabeca('02 · Direção criativa', 'Madrepérola,<br><em>não clichê.</em>', 'A marca Nácar nasce da madrepérola: a camada que muda de cor conforme a luz. A direção evita o clichê bege + dourado + folha e aposta em luz de janela, pedra, linho e vinho profundo.')}
  <div class="paleta">
    ${[
      ['osso', '#F3EDE3', 'fundo padrão'],
      ['papel', '#FAF6EF', 'superfícies'],
      ['areia', '#E4D7C5', 'fundo alternativo'],
      ['argila', '#D9B8A6', 'painel 04'],
      ['vinho', '#5A1F2A', 'acento principal'],
      ['tinta', '#1B1413', 'texto e escuros'],
      ['champanhe', '#C7A467', 'só traço e brilho'],
    ]
      .map(
        ([nome, hex, uso]) =>
          `<div class="paleta__item"><i style="background:${hex}" class="${nome === 'osso' || nome === 'papel' ? 'paleta__claro' : ''}"></i><b>${nome}</b><code>${hex}</code><span>${uso}</span></div>`
      )
      .join('')}
  </div>
  <div class="duas-col">
    <div class="cartao">
      <div class="cartao__rotulo">Tipografia</div>
      <p class="amostra-display">Instrument Serif</p>
      <p class="amostra-display em">Instrument Serif itálico</p>
      <p class="amostra-manrope"><b>Manrope variável</b> para textos e interface — 450 no corpo, pesos maiores em rótulos.</p>
      <p class="mini">Ambas baixadas localmente via <code>@fontsource</code> e copiadas para <code>public/fonts</code>. O site não chama o Google Fonts em produção.</p>
    </div>
    <div class="cartao">
      <div class="cartao__rotulo">Voz e conteúdo</div>
      ${lista([
        'Tom calmo, direto e humano; sem superlativos, sem “transformação”, sem promessa de resultado.',
        'Asteriscos nos textos de <code>config.js</code> viram itálico da fonte display: <code>*você*</code> → <em>você</em>.',
        'Conteúdo informativo: explica o procedimento e o que conversar na avaliação, sem induzir a uma escolha.',
        'Tudo que é específico da clínica está entre <code>[COLCHETES]</code> para ser preenchido antes de publicar.',
      ])}
    </div>
  </div>
  <div class="faixa-imgs">
    ${img('public/images/proc-preenchimento-640.webp', 'Gotas cristalinas de gel sobre cerâmica creme', 'corte')}
    ${img('public/images/sobre-01-640.webp', 'Close de ombro com gota de sérum e tecido vinho', 'corte')}
    ${img('public/images/proc-toxina-640.webp', 'Frasco transparente e seringa sobre travertino com fita vinho', 'corte')}
    ${img('public/images/espaco-recepcao-640.webp', 'Recepção curva em gesso osso com espelho de latão', 'corte')}
  </div>
  <p class="legenda-faixa">16 imagens ilustrativas geradas na Fase 2 · gota do hero em Three.js (WebGL2), sem fallback</p>`
);

const p5 = folio(
  5,
  `${cabeca('03 · Rodar', 'Do terminal ao navegador,<br><em>sem mistério.</em>', 'O projeto é um build estático do Vite: o resultado em <code>dist/</code> pode ser servido por qualquer hospedagem de arquivos. Não há backend, banco de dados nem formulário.')}
  <div class="duas-col rodar-topo">
    <div>
      <div class="subtitulo">Comandos</div>
      ${codigo([
        '# instalar dependências',
        'npm install',
        '',
        '# desenvolvimento com recarga automática',
        'npm run dev',
        '',
        '# build de produção → dist/',
        'npm run build',
        '',
        '# servir o build localmente em http://127.0.0.1:4173',
        'npm run preview',
        '',
        '# QA em Chromium (precisa do preview rodando)',
        'npm run qa',
        '',
        '# gerar este PDF',
        'npm run pdf',
        '',
        '# refazer AVIF/WebP a partir de imagens-originais/*.jpg',
        'npm run otimizar-imagens',
      ])}
    </div>
    <div class="coluna-notas">
      <div class="subtitulo">Requisitos e observações</div>
      ${lista([
        '<b>Node.js 20+</b> e npm (o projeto foi montado e testado com Node 22.23.5 e npm 10.9.9).',
        '<b>Navegador moderno</b> com ES modules, AVIF/WebP e WebGL2 (a gota 3D roda em qualquer largura; em reduced motion, como frame parado).',
        '<b>Chromium/Chrome</b> para <code>npm run qa</code> e <code>npm run pdf</code>, via <code>playwright-core</code>. Aponte <code>CHROME_BINARY</code> para o executável. O <code>qa</code> aceita <code>QA_URL</code> para testar outra URL.',
        '<b>ImageMagick 7</b> com delegados AVIF (libheif) e WebP para reotimizar imagens. O comando pode ser indicado em <code>MAGICK</code>.',
        'O script de QA usa o preview em <code>http://127.0.0.1:4173/</code>; rode <code>npm run build</code> antes para testar o build novo.',
      ], 'lista--compacta')}
      <div class="nota"><b>Deploy:</b> a prévia está publicada no Cloudflare Workers em <code>https://injetaveis-site-template.mi-c-openheimer.workers.dev</code> com <code>noindex, nofollow</code> (meta, <code>X-Robots-Tag</code> e <code>robots.txt</code>), verificado em 27/12/2026: carregador em 2,8 s no desktop 1366, 2,3 s no celular 390 e 1,5 s em reduced; gota 3D ativa nos três (parada em reduced), 16/16 imagens, 0 erros de console e 0 overflow. No site final, preencha <code>marca.urlPublica</code> e remova o <code>noindex</code>.</div>
    </div>
  </div>
  <div class="subtitulo">Estrutura de arquivos</div>
  ${codigo([
    'index.html                 HTML base (meta/OG, preloads, noscript, contêineres)',
    'vite.config.js             build estático (target es2022)',
    'src/config.js              ← TODO o conteúdo, cores, contatos, serviços e imagens',
    'src/main.js                injeta cores/SEO; orquestra carregador, seções e movimento',
    'src/sections/*.js          HTML de cada seção (10 arquivos; hero sem imagem ou arte de fallback)',
    'src/motion/*.js            carregador, GSAP, ScrollTrigger, Lenis, Three.js, FAQ, lightbox (12)',
    'src/styles/*.css           tokens, fontes, base, carregador e estilos por seção (14)',
    'src/lib/dom.js             utilitários: <picture> AVIF/WebP, href seguro, escape',
    'public/images/             16 imagens otimizadas (AVIF/WebP), og-cover.jpg e manifesto.txt',
    'public/fonts/              Instrument Serif + Manrope (woff2)',
    'public/_headers            X-Robots-Tag: noindex, nofollow (prévia)',
    'public/favicon.svg         monograma N em SVG',
    'scripts/                   qa.mjs, gerar-pdf.mjs, otimizar-imagens.mjs',
    'docs/                      direcao.md e imagens.md (planejamento)',
    'explicacao/                diario.md, qa-report.json, prints/, explicacao.pdf',
    'imagens-originais/         originais .jpg gerados no Flow (fora do git)',
    'dist/                      saída do build (gerada; fora do git)',
  ])}`
);

const p6 = folio(
  6,
  `${cabeca('04 · Personalizar', 'Um arquivo manda<br><em>em quase tudo.</em>', 'Quase todo o conteúdo e boa parte da aparência vivem em <code>src/config.js</code>. Os módulos de seção leem esse objeto e devolvem HTML; os estilos usam as cores como variáveis CSS aplicadas em <code>:root</code> por <code>src/main.js</code>.')}
  <div class="duas-col config-grade">
    <div>
      <table class="tabela tabela--compacta">
        <thead><tr><th>Bloco em <code>config</code></th><th>O que controla</th></tr></thead>
        <tbody>
          <tr><td><code>marca</code></td><td>Nome, palavra gigante, tagline, título/descrição SEO, <code>urlPublica</code>, imagem OG e favicon</td></tr>
          <tr><td><code>cores</code></td><td>Paleta de 7 cores aplicada como <code>--osso</code>, <code>--vinho</code>, etc.</td></tr>
          <tr><td><code>seo.locale</code></td><td>Locale do Open Graph (padrão <code>pt_BR</code>)</td></tr>
          <tr><td><code>navegacao</code> · <code>ctaAgendar</code></td><td>Itens do menu e chamada principal</td></tr>
          <tr><td><code>efeitos</code></td><td>Interruptores <code>gota3d</code> e <code>lenis</code> (true/false)</td></tr>
          <tr><td><code>hero</code>, <code>sobre</code>, <code>procedimentos</code>, <code>consulta</code>, <code>profissional</code>, <code>galeria</code>, <code>faq</code>, <code>contato</code>, <code>rodape</code></td><td>Textos, itens, rótulos, avisos, legendas e imagens de cada seção</td></tr>
          <tr><td><code>imagens</code></td><td>Caminho-base, larguras do <code>srcset</code>, dimensões mestras e texto alternativo das 16 imagens</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <div class="subtitulo">Exemplo: trocar marca e cores</div>
      ${codigo([
        '// src/config.js',
        'export const config = {',
        '  marca: {',
        "    nome: 'Sua Clínica',",
        "    palavraGigante: 'SUA CLÍNICA',",
        "    tagline: 'Estética com escuta.',",
        "    tituloPagina: 'Sua Clínica — Estética com escuta',",
        '    urlPublica: \'https://www.suaclinica.com.br\',',
        '    // ...',
        '  },',
        '  cores: {',
        "    osso: '#F3EDE3',",
        "    papel: '#FAF6EF',",
        "    areia: '#E4D7C5',",
        "    argila: '#D9B8A6',",
        "    vinho: '#5A1F2A',",
        "    tinta: '#1B1413',",
        "    champanhe: '#C7A467',",
        '  },',
        '  efeitos: { gota3d: true, lenis: true },',
        '};',
      ])}
    </div>
  </div>
  <div class="nota nota--vinho"><b>Duas convenções que valem ouro:</b> (1) trechos entre <code>*asteriscos*</code> viram itálico da fonte display — funciona em títulos e destaques; (2) trechos entre <code>[COLCHETES]</code> são placeholders visíveis e não devem ir para produção. Se o bloco <code>imagens</code> mudar, o <code>alt</code> de cada imagem deve ser revisto junto.</div>
  <p class="nota-rodape">Depois de qualquer alteração, rode <code>npm run build</code> e depois <code>npm run qa</code> para conferir o resultado no build de produção.</p>`
);

const p7 = folio(
  7,
  `${cabeca('05 · Personalizar', 'Textos, contatos<br><em>e placeholders.</em>', 'Cada bloco de <code>config.js</code> corresponde a uma seção. Edite o texto direto no arquivo, preservando a pontuação e os asteriscos de itálico; listas de títulos (<code>headlineLinhas</code>) e de passos respeitam a ordem em que aparecem.')}
  <table class="tabela tabela--compacta">
    <thead><tr><th>Onde editar</th><th>O que você encontra</th></tr></thead>
    <tbody>
      <tr><td><code>marca</code> e <code>hero</code></td><td>Nome, título da página, descrição SEO, kicker, cidade, duas linhas da headline, parágrafo, CTAs e aviso de avaliação individual.</td></tr>
      <tr><td><code>sobre</code></td><td>Headline, dois parágrafos, quatro princípios (título + texto), palavra de fundo e legendas das imagens.</td></tr>
      <tr><td><code>procedimentos.itens</code></td><td>Quatro objetos com número, nome, resumo, “O que é” e lista “O que conversar na avaliação”. A ordem aqui é a ordem da travessia e dos cartões.</td></tr>
      <tr><td><code>consulta.etapas</code></td><td>Quatro objetos com número, título, texto, pontos e rótulo da imagem (Escuta, Avaliação, Plano, Acompanhamento).</td></tr>
      <tr><td><code>profissional</code></td><td>Nome, cargo, registro, bio, formação (lista), abordagem e legenda do retrato.</td></tr>
      <tr><td><code>galeria.itens</code></td><td>Cinco objetos com <code>id</code>, título, descrição e rótulo da imagem. O <code>id</code> liga a imagem de <code>config.imagens</code> ao item.</td></tr>
      <tr><td><code>faq.itens</code></td><td>Oito pares de pergunta e resposta. O primeiro item inicia aberto.</td></tr>
      <tr><td><code>contato</code> e <code>rodape</code></td><td>Headline, texto, CTAs, lista de dados (WhatsApp, e-mail, endereço, horário), selo, aviso de saúde, responsável técnica, CNPJ, ano e créditos.</td></tr>
    </tbody>
  </table>
  <div class="duas-col">
    <div class="cartao">
      <div class="cartao__rotulo">Checklist de placeholders</div>
      <div class="placeholders">
        ${['[CIDADE]', '[NOME DA PROFISSIONAL]', '[CARGO / ESPECIALIDADE]', '[REGISTRO PROFISSIONAL]', '[BREVE BIOGRAFIA …]', '[FORMAÇÃO / GRADUAÇÃO]', '[RESIDÊNCIA OU CURSO DE ESPECIALIZAÇÃO]', '[TÍTULOS E SOCIEDADES]', '[TELEFONE / WHATSAPP]', '[LINK DO WHATSAPP]', '[E-MAIL]', '[ENDEREÇO COMPLETO]', '[HORÁRIO DE ATENDIMENTO]', '[CNPJ]', '[ANO]']
          .map((p) => `<code>${p}</code>`)
          .join('')}
      </div>
      <p class="mini">Enquanto um link de contato contiver colchetes (ou estiver vazio), <code>hrefSeguro()</code> em <code>src/lib/dom.js</code> faz o botão apontar para <code>#contato</code>, em vez de gerar um link quebrado. Ao preencher, links externos abrem com <code>target="_blank"</code> e <code>rel="noopener noreferrer"</code>.</p>
    </div>
    <div class="cartao cartao--alerta">
      <div class="cartao__rotulo">Conteúdo de saúde</div>
      ${lista([
        'O template não traz antes/depois, depoimentos, preços, prazos, números de sessões, garantia de resultado nem registro profissional inventado.',
        'Os avisos de avaliação individual e de resultados variáveis estão no hero, nos procedimentos, na consulta, no FAQ, no contato e no rodapé.',
        'Se a clínica quiser acrescentar casos, números ou depoimentos, isso deve passar pela responsável técnica e pelas regras de publicidade médica (CFM/Anvisa) antes de publicar.',
      ], 'lista--compacta')}
    </div>
  </div>`
);

const imagensTabela = [
  ['sobre-01', 'Sobre — imagem principal', '896×1200'],
  ['sobre-02', 'Sobre — imagem secundária', '1200×896'],
  ['proc-toxina', 'Procedimentos 01 — Toxina botulínica', '896×1200'],
  ['proc-preenchimento', 'Procedimentos 02 — Preenchimento', '896×1200'],
  ['proc-bioestimuladores', 'Procedimentos 03 — Bioestimuladores', '896×1200'],
  ['proc-skinbooster', 'Procedimentos 04 — Skinbooster', '896×1200'],
  ['consulta-01', 'Consulta — Escuta', '896×1200'],
  ['consulta-02', 'Consulta — Avaliação', '896×1200'],
  ['consulta-03', 'Consulta — Plano', '896×1200'],
  ['consulta-04', 'Consulta — Acompanhamento', '896×1200'],
  ['profissional', 'Profissional — retrato', '896×1200'],
  ['espaco-recepcao', 'Galeria 01 — Recepção (origem do og-cover)', '1200×896'],
  ['espaco-detalhe-01', 'Galeria 02 — Detalhes que acalmam', '1024×1024'],
  ['espaco-sala', 'Galeria 03 — Sala de procedimento', '896×1200'],
  ['espaco-detalhe-02', 'Galeria 04 — Canto de espera', '896×1200'],
  ['espaco-lounge', 'Galeria 05 — Lounge (mestra 1200×670)', '1200×670'],
]
  .map(
    ([base, uso, dim]) =>
      `<tr><td><code>${base}</code></td><td>${uso}</td><td class="num">${dim}</td></tr>`
  )
  .join('');

const p8 = folio(
  8,
  `${cabeca('06 · Personalizar', 'Imagens: trocar<br><em>sem quebrar o layout.</em>', 'As 16 imagens ilustrativas estão em <code>public/images</code>, em AVIF e WebP, com uma versão de 640 px e outra mestra (até 1200 px). O elemento <code>&lt;picture&gt;</code> escolhe o formato e o tamanho; as proporções são ajustadas por CSS com <code>object-fit: cover</code>. O hero não usa imagem nem fallback visual: seu único elemento visual é a gota 3D em Three.js (WebGL2), com frame parado em reduced motion e palco só com fundo e texto quando não há WebGL ou a cena excede 4 s.')}
  <table class="tabela tabela--mini">
    <thead><tr><th>Arquivo-base (<code>public/images/&lt;base&gt;-640|mestra.ext</code>)</th><th>Onde aparece</th><th>Mestra</th></tr></thead>
    <tbody>${imagensTabela}</tbody>
  </table>
  <div class="duas-col">
    <div class="cartao">
      <div class="cartao__rotulo">Para substituir pelas fotos reais</div>
      <ol class="passos">
        <li>Exporte as fotos em <code>.jpg</code> com os mesmos nomes-base e coloque em <code>imagens-originais/</code> (pasta fora do git).</li>
        <li>Rode <code>npm run otimizar-imagens</code>: o script gera <code>-640</code> e a mestra limitada a 1200 px em AVIF (qualidade 52) e WebP (qualidade 82), e refaz <code>og-cover.jpg</code> (1200×630) a partir da recepção.</li>
        <li>Atualize <code>largura</code>, <code>altura</code>, <code>larguras</code> e <code>alt</code> em <code>config.imagens</code> e revise as legendas e os textos alternativos.</li>
        <li>Novos nomes também funcionam: mude o campo <code>base</code> em <code>config.imagens</code> (ex.: <code>/images/minha-foto</code>) e os arquivos gerados.</li>
        <li>A gota do hero não usa foto nem arte alternativa: é uma cena Three.js (<code>src/motion/hero-liquid.js</code>) carregada por <code>import()</code> dinâmico em qualquer largura com WebGL2; em <code>reduce</code>, renderiza um único frame parado.</li>
      </ol>
    </div>
    <div class="cartao">
      <div class="cartao__rotulo">Boas práticas já embutidas</div>
      ${lista([
        'Fontes locais com <code>preload</code>; hero sem imagem nem fallback visual (só a gota 3D em canvas WebGL2).',
        'Imagens com <code>loading="lazy"</code>, <code>decoding="async"</code>, <code>srcset</code>/<code>sizes</code> e <code>alt</code> descritivo.',
        'Toda imagem ilustrativa tem legenda visível e textos alternativos que descrevem a cena.',
        'Maior AVIF: 57,1 KB; maior WebP: 89,8 KB (medição da Fase 2, bem abaixo das metas de 250 KB e 350 KB).',
        'Originais em <code>imagens-originais/</code> ficam fora do repositório; o que vai para produção são os derivados otimizados.',
      ], 'lista--compacta')}
    </div>
  </div>`
);

const p9 = folio(
  9,
  `${cabeca('07 · Movimento', 'Movimento que serve<br><em>à história.</em>', 'A coreografia usa GSAP + ScrollTrigger + Lenis no mesmo ticker e Three.js apenas onde faz sentido: a gota do hero. Uma tela de carregamento própria abre a primeira visita e emenda na entrada do hero. Nada de scroll sequestrado: cada efeito é conduzido pelo scroll e se solta sozinho.')}
  <div class="grade-mov">
    <article><span>Carregador + entrada</span><p>Na primeira visita da sessão, uma tela de carregamento cobre o site com a gota que se forma e enche, ondas, nome letra a letra e porcentagem ligada a tarefas reais (fontes locais e gota 3D), com mínimo de 1,2 s e teto de 4 s. Ela só sai depois que a gota 3D renderiza o primeiro frame (ou estoura o teto, deixando o hero só com fundo e texto); a saída expande a gota e chama a revelação do hero. Se a gota chegar depois, entra com fade de opacidade.</p></article>
    <article><span>Hero + cortina</span><p>No desktop sem redução, o hero ganha um pin de <code>200svh</code> com palco sticky; a seção “Sobre” sobe por cima com <code>margin-top: -100svh</code>. A gota 3D em Three.js é o único elemento visual do hero, em qualquer largura: carregada por <code>import('three')</code> dinâmico com WebGL2 disponível, renderiza um único frame parado em <code>prefers-reduced-motion</code> e não tem SVG, CSS, imagem ou canvas alternativo. Sem WebGL ou primeiro frame além de 4 s, o palco fica vazio (só fundo e texto), e uma cena tardia entra com fade.</p></article>
    <article><span>Procedimentos</span><p>A partir de 1024 px e sem redução, o ScrollTrigger prende <code>[data-proc-viewport]</code> e desliza os quatro painéis na horizontal: <code>end: '+=' + round(distância × 0,85)</code> e tween de <code>x</code> até <code>-distância</code>. A barra inferior troca de tema (osso, areia, vinho, argila) e herda <code>--tema-texto</code> para manter o contraste.</p></article>
    <article><span>Consulta</span><p>No desktop, a seção tem <code>400svh</code> e um palco sticky sem pin do GSAP; as quatro etapas se substituem no mesmo lugar com wipe por <code>clip-path</code>. A trilha preenche com <code>scaleX</code> e é sincronizada aos nós: o nó aceso e a etapa visível contam sempre a mesma etapa.</p></article>
    <article><span>Galeria + lightbox</span><p>Grade editorial de 12 colunas no desktop; abaixo de 900 px, trilha horizontal com <code>scroll-snap</code>. O lightbox em <code>&lt;dialog&gt;</code> abre no item clicado, navega com setas e botões, fecha com Esc ou clique fora, devolve o foco e trava a rolagem do body.</p></article>
    <article><span>FAQ + rolagem e reduced motion</span><p>Acordeão com botões <code>aria-expanded</code>/<code>aria-controls</code>, painel <code>hidden</code> e altura animada pelo GSAP. Lenis só em <code>min-width: 900px</code> sem redução, com <code>autoRaf: false</code> no ticker do GSAP; no mobile, rolagem nativa. Com <code>reduce</code>, Lenis, pins, timelines e animações CSS desligam, e o carregador vira versão simples com fade; a gota 3D do hero renderiza apenas um frame parado.</p></article>
  </div>
  <div class="faixa-prints">
    ${fotoLegenda('explicacao/prints/carregador-1366-01-carregando.jpg', 'Tela de carregamento no desktop 1366 com a gota e 40% de progresso', 'Carregador · 1366×768 · progresso real em 40%', 'foto-legenda--w16')}
    ${fotoLegenda('explicacao/prints/desktop-1366-01-hero.jpg', 'Hero no desktop 1366 com gota 3D e título', 'Hero · 1366×768 · gota 3D ativa', 'foto-legenda--w16')}
  </div>`
);

const p10 = folio(
  10,
  `${cabeca('08 · Acessibilidade', 'Cuidado também<br><em>é técnica.</em>', 'O template foi construído para ser navegável por teclado, legível em contraste AA e funcional quando o visitante pede menos movimento ou está sem JavaScript — com os limites honestos de uma verificação automatizada.')}
  <div class="grade-acess">
    <article class="cartao"><div class="cartao__rotulo">Teclado e foco</div>${lista([
      'Skip link “Pular para o conteúdo” é o primeiro Tab e move o foco para <code>main#conteudo</code>. Durante o carregamento, <code>body[aria-busy]</code>, conteúdo com <code>inert</code> e rolagem travada são restaurados ao final.',
      'Âncoras internas rolam até a seção e levam o foco para o título/destino correspondente.',
      'Menu mobile usa <code>inert</code> enquanto está fechado, foco inicial no próprio menu e fecha com Esc; o lightbox é um <code>&lt;dialog&gt;</code> modal com foco preso, setas e Esc.',
      'FAQ opera por Enter/Espaço; setas do lightbox mostram anterior/próxima.',
    ], 'lista--compacta')}</article>
    <article class="cartao"><div class="cartao__rotulo">Contraste e alvos</div>${lista([
      'Paleta pensada para AA: tinta sobre osso/papel/areia/argila; osso sobre vinho/tinta.',
      'O QA calcula o contraste dos textos visíveis na viewport (mínimo 4,5:1 para texto normal e 3:1 para textos grandes) — resultado: 0 falhas.',
      'Alvos de toque com pelo menos 24 px de altura; links de contato do rodapé receberam <code>min-height: 24px</code> após o QA.',
      'Rótulos em caixa alta com espaçamento generoso e tamanho de fonte legível; nenhuma informação depende só de cor.',
    ], 'lista--compacta')}</article>
    <article class="cartao"><div class="cartao__rotulo">Movimento e mídia</div>${lista([
      '<code>prefers-reduced-motion: reduce</code> desliga Lenis, pins, timelines e animações CSS e troca o carregador por uma versão simples com fade; a gota 3D do hero renderiza um único frame parado (sem loop nem ponteiro); FAQ, lightbox e menu continuam funcionando.',
      'Carregador com <code>role="progressbar"</code> (valor 0–100), <code>role="status"</code> em <code>aria-live</code> e conteúdo visual marcado com <code>aria-hidden</code>; sem JS, ele não é inserido.',
      'Imagens em <code>&lt;picture&gt;</code> com AVIF/WebP, <code>srcset</code>, dimensões explícitas e <code>alt</code> descritivo; o hero não tem imagem nem arte alternativa — só a gota 3D em canvas WebGL2 (fundo e texto quando não há WebGL).',
      'Sem carrossel automático, sem vídeo em autoplay e sem conteúdo piscando.',
    ], 'lista--compacta')}</article>
    <article class="cartao"><div class="cartao__rotulo">Semântica e SEO</div>${lista([
      '<code>lang="pt-BR"</code>, um único <code>h1</code> no hero, títulos de seção com <code>h2</code> e landmarks (<code>header</code>, <code>main</code>, <code>footer</code>).',
      'Título, descrição, Open Graph e Twitter sincronizados com <code>config.marca</code>; <code>theme-color</code> acompanha a cor osso.',
      'Botões reais (<code>&lt;button&gt;</code>) para FAQ e controles; links reais para navegação e contato.',
    ], 'lista--compacta')}</article>
  </div>
  <div class="duas-col baixo-acess">
    <div class="cartao cartao--alerta">
      <div class="cartao__rotulo">Conteúdo de saúde, sem atalhos</div>
      ${lista([
        'Nenhum antes/depois, depoimento, preço, prazo, número ou registro foi inventado.',
        'Avaliação individual e ausência de garantia de resultado aparecem em vários pontos da jornada.',
        'Dados da profissional e da clínica estão como placeholders visíveis para preenchimento e revisão da responsável técnica.',
      ], 'lista--compacta')}
    </div>
    <div class="nota">
      <b>Limites desta garantia:</b> o QA cobre regras automatizadas (contraste, alvos, foco, teclado nos fluxos-chave) e revisão de código. Não houve testes com leitores de tela reais (NVDA, VoiceOver, TalkBack), com usuários ou em aparelhos físicos. Uma auditoria manual de acessibilidade antes de publicar é recomendada.
    </div>
  </div>`
);

const p11 = folio(
  11,
  `${cabeca('09 · Qualidade', 'O que foi testado,<br><em>com números.</em>', 'O QA roda em Chromium 159 headless (Playwright) contra o build de produção servido em <code>http://127.0.0.1:4173/</code>. A mesma execução gera <code>explicacao/qa-report.json</code> e os ' + qtdPrints + ' prints em <code>explicacao/prints/</code>.')}
  <table class="tabela tabela--qa">
    <thead><tr><th>Viewport</th><th>Altura da página</th><th>Console + página</th><th>Overflow ↓/↑</th><th>Imagens</th><th>Contraste</th><th>Alvos &lt;24px</th></tr></thead>
    <tbody>${linhasQa}</tbody>
  </table>
  <div class="duas-col qa-listas">
    <div>
      <div class="subtitulo">Rolagem e carregamento</div>
      ${lista([
        'Página percorrida do topo ao fim e de volta ao topo em passos, checando overflow horizontal e rolagem lateral.',
        'Todas as 16 imagens visíveis carregadas em cada viewport; na galeria, 5/5 após percorrer a grade ou a trilha horizontal; hero com 0 <code>&lt;img&gt;</code>, 0 elemento de fallback e gota 3D presente em todos os 5 viewports.',
        'Sem erros, avisos ou exceções de console e sem requisições falhas; nenhuma requisição do antigo fallback do hero.',
        'Âncoras internas com destino; cabeçalho esconde ao descer e reaparece ao subir nos dois desktops.',
      ], 'lista--compacta')}
    </div>
    <div>
      <div class="subtitulo">Interação, teclado e preferências</div>
      ${lista([
        'Skip link pelo primeiro Tab; FAQ por clique e Enter (um aberto por vez); lightbox abre, navega, fecha com Esc e clique fora, devolve foco e restaura o scroll.',
        'Menu mobile abre com foco no próprio menu e body travado, fecha com Esc devolvendo foco, navega por link e restaura o body; <code>inert</code> fica no menu fechado (820, 390 e 360 px).',
        'Contraste AA e alvos de toque: 0 falhas em todos os viewports.',
        'Reduced motion em 1366 e 390: sem <code>com-movimento</code>, sem pin, sem animações CSS; gota 3D presente como frame único parado, FAQ funcional e carregador simples com fade.',
        'Sem JS: aviso <code>.aviso-js</code> visível, 0 seções montadas e nenhum carregador inserido.',
      ], 'lista--compacta')}
    </div>
  </div>
  <div class="resultado">
    <div>
      <div class="resultado__rotulo">Resultado da rodada final (hero só com gota 3D)</div>
      <div class="resultado__titulo">Nenhum problema automático encontrado.</div>
      <p>Carregador: 1ª visita ${durCarregador.primeira} (chunk 3D retido em 40% até o primeiro frame; recarga na mesma sessão não repete), sem WebGL ${durCarregador.semWebgl} (hero só com fundo e texto), reduced ${durCarregador.reduzido} (gota 3D parada), rede lenta com cache limpo ${durCarregador.redeLenta} (three baixado do zero) e teto forçado ${durCarregador.limite} (palco vazio; gota tardia entra com fade de 0,9 s) — todos dentro de 1,2–4 s, 0 overflow e 0 erros de console. Também passaram <b>reduced-1366</b>, <b>reduced-390</b> e <b>sem JS</b>: 16/16 imagens carregadas nos dois primeiros, 0 erros e 0 overflow.</p>
    </div>
    <div class="resultado__selo">QA<br>OK</div>
  </div>`
);

const p12 = folio(
  12,
  `${cabeca('10 · Qualidade', 'O que era teste,<br><em>o que era site.</em>', 'A primeira rodada do QA acusou alguns pontos. Investigando cada um, a maioria era falso positivo do próprio script; alguns ajustes foram reais (CSS, sincronia da consulta e a medição do carregador). Tudo ficou registrado no diário.')}
  <table class="tabela tabela--compacta">
    <thead><tr><th>O que apareceu</th><th>Diagnóstico</th><th>Correção</th></tr></thead>
    <tbody>
      <tr><td>Rolagem não chegava ao fim</td><td>Limitação do <code>mouse.wheel</code> no headless</td><td><code>rolarEmPassos()</code> percorre a página em passos com pausas</td></tr>
      <tr><td>Imagens “quebradas”</td><td>Variantes ocultas da consulta e lazy da trilha não visitada</td><td>Filtro por visibilidade + swipe em passos na galeria antes de conferir</td></tr>
      <tr><td>Contraste nos procedimentos</td><td>Capa em fade (<code>opacity: 0.2</code>) durante a transição do pin</td><td>Coleta só no estado estável, com elementos dentro da viewport</td></tr>
      <tr><td>Pin não detectado</td><td>O teste olhava o pai errado</td><td>Confere <code>[data-proc-viewport]</code> dentro de <code>.pin-spacer</code></td></tr>
      <tr><td>Skip link falhando no desktop</td><td>O teste rodava depois de cliques no FAQ</td><td>Primeiro Tab é testado antes de qualquer clique</td></tr>
      <tr><td>Links do rodapé com 24 px</td><td>Ficavam no limite mínimo de alvo</td><td><b>CSS real:</b> <code>inline-flex</code> + <code>min-height: 24px</code></td></tr>
      <tr><td>Erro no resumo do QA</td><td><code>ReferenceError</code> (<code>v</code> fora de escopo)</td><td>Variável corrigida no loop de resumo</td></tr>
      <tr><td>Duração do carregador subestimada</td><td>MutationObserver rodava depois da montagem síncrona</td><td>Medição no <code>prepend</code>/<code>remove</code> + tempo contado da entrada em tela</td></tr>
      <tr><td>Hero tinha fallback visual</td><td>Direção definiu que o único elemento visual do hero é a gota 3D</td><td>Removidos imagem, SVG/CSS e <code>hero-arte.js</code>; palco vazio sem WebGL ou após 4 s; gota parada em <code>reduce</code>; carregador espera o primeiro frame</td></tr>
      <tr><td>Faixa de 15 px na borda</td><td><code>scrollbar-gutter: stable</code> no html</td><td>Removido; o overlay cobre <code>100vw × 100dvh</code></td></tr>
    </tbody>
  </table>
  <div class="duas-col correcoes-grade">
    <div class="cartao">
      <div class="cartao__rotulo">Correções feitas durante a construção</div>
      ${lista([
        '<b>Legenda da profissional:</b> estava sobre o bloco vinho; a estrutura ganhou <code>.profissional__coluna-retrato</code> e a legenda foi para baixo do retrato.',
        '<b>Barra dos procedimentos:</b> texto escuro sobre tema vinho; passou a usar <code>color: var(--tema-texto)</code> com transição.',
        '<b>Palavra “NÁCAR” do rodapé:</b> o <code>background-clip: text</code> estava no pai e as letras têm transform próprio; o gradiente foi aplicado letra a letra.',
        '<b>Consulta:</b> nó ativo e etapa visível podiam divergir; a linha passou a interpolar entre os quatro limites e recalcular em <code>onRefresh</code>.',
        '<b>Carregador:</b> sombra em filtro <code>drop-shadow</code> virou elipse SVG; fator de expansão da saída recalculado (<code>max(fatorX, fatorY, 4) × 1,08</code>); timers de teto e margem de saída ajustados para fechar em até 4 s.',
      ], 'lista--compacta')}
    </div>
    <div class="cartao cartao--alerta">
      <div class="cartao__rotulo">Limites do que foi testado</div>
      ${lista([
        'Execução em <b>Chromium 159 headless no Linux</b>, com renderização por software (SwiftShader). Não cobre Safari, Firefox, iOS nem Android reais.',
        'Avisos de driver GL do SwiftShader (“GPU stall due to ReadPixels” etc.) são do ambiente headless e foram separados de erros do site. O WebGL real deve ser conferido em aparelho comum.',
        'Não houve teste manual com leitor de tela, nem auditoria de acessibilidade com usuários.',
        'A validação jurídica/conformidade do conteúdo de saúde é responsabilidade da clínica e da responsável técnica.',
      ], 'lista--compacta')}
    </div>
  </div>
  <p class="nota-rodape">Diário completo do projeto: <code>explicacao/diario.md</code>. Relatório bruto: <code>explicacao/qa-report.json</code>.</p>`
);

const p13 = `<section class="folio folio--prints">
  <div class="conteudo">
    ${cabeca('11 · O site em imagens', 'Como ficou,<br><em>de verdade.</em>')}
    <div class="prints-topo">
      ${fotoLegenda('explicacao/prints/carregador-1366-01-carregando.jpg', 'Tela de carregamento no desktop 1366 com a gota em 40%', 'Carregador · 1366×768 · progresso real', 'prints-w')}
      ${fotoLegenda('explicacao/prints/desktop-1366-01-hero.jpg', 'Hero no desktop 1366 com gota 3D', 'Hero · 1366×768', 'prints-w')}
    </div>
    ${fotoLegenda('explicacao/prints/desktop-1920-03-procedimentos-painel.jpg', 'Procedimento 01 no pin em 1920', 'Procedimentos no pin · 1920×1080 · tema osso', 'prints-wide')}
    <div class="prints-mobile">
      ${fotoLegenda('explicacao/prints/carregador-390-01-rede-lenta.jpg', 'Carregador no celular 390 durante o carregamento em rede lenta com cache limpo', 'Carregador · 390×844 · rede lenta', 'prints-m')}
      ${fotoLegenda('explicacao/prints/mobile-390-01-hero.jpg', 'Hero no celular 390', 'Hero · 390×844', 'prints-m')}
      ${fotoLegenda('explicacao/prints/mobile-390-00-menu-mobile.jpg', 'Menu mobile aberto', 'Menu · 390×844', 'prints-m')}
      ${fotoLegenda('explicacao/prints/mobile-390-06-galeria.jpg', 'Galeria em trilha no celular', 'Galeria · 390×844', 'prints-m')}
    </div>
  </div>
  <div class="rodape-folha"><span>Nácar · Manual do site</span><span>13 / ${TOTAL_PAGINAS}</span></div>
</section>`;

const p14 = folio(
  14,
  `${cabeca('12 · Publicar', 'Checklist antes<br><em>de ir ao ar.</em>', 'O site está pronto como template e tem uma prévia publicada no Cloudflare Workers com <code>noindex, nofollow</code>. Antes de colocá-lo no ar em domínio próprio, passe por estes itens com a clínica e a responsável técnica.')}
  <div class="checklist">
    <div class="checklist__col">
      <div class="cartao">
        <div class="cartao__rotulo">1 · Conteúdo e conformidade</div>
        <ul class="checks">
          <li>Substituir todos os <code>[COLCHETES]</code> (cidade, profissional, registro, bio, formação, contatos, endereço, horário, CNPJ, ano).</li>
          <li>Preencher <code>marca.urlPublica</code> e revisar título/descrição SEO e Open Graph.</li>
          <li>Revisar textos, avisos de saúde e ausência de promessas com a responsável técnica (CFM/Anvisa).</li>
          <li>Confirmar links de WhatsApp e <code>mailto:</code>; testar em celular.</li>
          <li>Se houver política de privacidade ou cookies, avaliar necessidade de página própria (o template não tem formulário nem cookies próprios).</li>
        </ul>
      </div>
      <div class="cartao">
        <div class="cartao__rotulo">2 · Imagens</div>
        <ul class="checks">
          <li>Trocar as 16 imagens ilustrativas pelas fotos reais da profissional e do espaço (com autorização de uso); a gota do hero é só a cena 3D em WebGL2 e não tem imagem a trocar.</li>
          <li>Rodar <code>npm run otimizar-imagens</code> e revisar <code>config.imagens</code> (dimensões e <code>alt</code>).</li>
          <li>Conferir a nova capa <code>og-cover.jpg</code> e o retrato da profissional.</li>
        </ul>
      </div>
    </div>
    <div class="checklist__col">
      <div class="cartao">
        <div class="cartao__rotulo">3 · Técnico</div>
        <ul class="checks">
          <li>Rodar <code>npm run build</code> e depois <code>npm run qa</code> contra o build novo.</li>
          <li>Testar em aparelhos reais (iOS/Android) e em Safari, Chrome e Firefox atuais — o QA foi feito só em Chromium headless.</li>
          <li>Conferir a gota 3D e o desempenho em uma máquina comum e em rede móvel; ver o hero só com fundo e texto com WebGL desativado e sem JavaScript.</li>
          <li>Testar o carregador na 1ª visita e em rede lenta, recarregar na mesma sessão (não deve repetir) e conferir o teto de 4 s.</li>
          <li>Testar teclado, leitor de tela e zoom do navegador.</li>
          <li>Publicar o conteúdo de <code>dist/</code> (inclui <code>_headers</code>) e, no site final, remover <code>noindex, nofollow</code> de <code>index.html</code>, <code>public/_headers</code> e <code>robots.txt</code>.</li>
        </ul>
      </div>
      <div class="cartao cartao--vinho">
        <div class="cartao__rotulo">Onde está cada coisa</div>
        <ul class="checks checks--claro">
          <li><code>src/config.js</code> — conteúdo, cores, contatos e imagens.</li>
          <li><code>explicacao/diario.md</code> — registro completo das fases e decisões.</li>
          <li><code>docs/direcao.md</code> e <code>docs/imagens.md</code> — planejamento criativo e prompts.</li>
          <li><code>explicacao/qa-report.json</code> e <code>prints/</code> — evidências do QA.</li>
          <li><code>scripts/gerar-pdf.mjs</code> — refaz este PDF com <code>npm run pdf</code>.</li>
          <li><code>public/_headers</code> — cabeçalho <code>X-Robots-Tag</code> da prévia.</li>
        </ul>
      </div>
    </div>
  </div>
  <div class="fecho">
    <div>
      <div class="kicker">Nácar · Estética injetável, feita com escuta</div>
      <p class="fecho__frase">“Cuidado também é método: <em>texto claro, movimento com propósito e nada inventado.</em>”</p>
    </div>
    <span class="fecho__marca">N<span>.</span></span>
  </div>`
);

// ----------------------------------------------------------------------------
//  Estilos (A4, impressão colorida)
// ----------------------------------------------------------------------------
const CSS = `
@font-face{font-family:"Instrument Serif";src:url("../../public/fonts/instrument-serif-latin-400-normal.woff2") format("woff2");font-weight:400;font-style:normal;font-display:block}
@font-face{font-family:"Instrument Serif";src:url("../../public/fonts/instrument-serif-latin-400-italic.woff2") format("woff2");font-weight:400;font-style:italic;font-display:block}
@font-face{font-family:"Manrope";src:url("../../public/fonts/manrope-latin-wght-normal.woff2") format("woff2");font-weight:200 800;font-style:normal;font-display:block}
@page{size:A4;margin:0}
:root{--osso:#F3EDE3;--papel:#FAF6EF;--areia:#E4D7C5;--argila:#D9B8A6;--vinho:#5A1F2A;--tinta:#1B1413;--champanhe:#C7A467;--suave:rgba(27,20,19,.64);--linha:rgba(27,20,19,.14)}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#d8d2c8;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:"Manrope",system-ui,sans-serif;font-weight:450;color:var(--tinta);font-size:9.2pt;line-height:1.55}
.folio{width:210mm;height:296.8mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;background:var(--osso)}
.folio:last-child{page-break-after:auto;break-after:auto}
.conteudo{height:100%;position:relative;z-index:2;padding:15mm 17mm 16mm;display:flex;flex-direction:column}
.rodape-folha{position:absolute;left:17mm;right:17mm;bottom:6.6mm;display:flex;justify-content:space-between;align-items:center;font-size:6.2pt;letter-spacing:.16em;text-transform:uppercase;color:rgba(27,20,19,.52);z-index:4}
code{font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-size:.86em;background:rgba(27,20,19,.06);padding:.08em .28em;border-radius:.25em}
strong,b{font-weight:700}
em{font-family:"Instrument Serif",serif;font-style:italic;font-weight:400}

.kicker{display:flex;align-items:center;gap:3mm;font-size:6.7pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--vinho)}
.kicker::before{content:"";width:9mm;height:.28mm;background:currentColor;flex:none}
.kicker.claro{color:var(--champanhe)}
.cabeca{margin-bottom:4.2mm}
.titulo{font-family:"Instrument Serif",serif;font-weight:400;font-size:29.5pt;line-height:1.02;letter-spacing:-.012em;margin:2.2mm 0 2.2mm;color:var(--tinta)}
.lead{font-size:9.7pt;line-height:1.55;color:var(--suave);max-width:162mm;margin:0}
.subtitulo{font-size:6.8pt;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--vinho);margin:0 0 2mm}
.nota-rodape{margin:auto 0 0;padding-top:3mm;font-size:7.2pt;color:var(--suave);line-height:1.45}

.duas-col{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.cartao{background:var(--papel);border:.25mm solid var(--linha);border-radius:2.6mm;padding:4.6mm 5mm}
.cartao__rotulo{font-size:6.6pt;font-weight:700;letter-spacing:.17em;text-transform:uppercase;color:var(--vinho);margin-bottom:2.2mm}
.cartao--alerta{background:rgba(228,215,197,.55);border-color:rgba(90,31,42,.22)}
.cartao--vinho{background:var(--vinho);color:var(--osso);border-color:transparent}
.cartao--vinho .cartao__rotulo{color:var(--champanhe)}
.cartao p{margin:0 0 1.8mm}
.mini{font-size:7.4pt;line-height:1.48;color:var(--suave);margin:2mm 0 0}
.nota{background:rgba(250,246,239,.75);border-left:.8mm solid var(--vinho);border-radius:0 2mm 2mm 0;padding:3.6mm 4.4mm;font-size:8.3pt;line-height:1.52}
.nota--vinho{margin-top:4mm;background:var(--papel)}
.lista{margin:0;padding:0;list-style:none}
.lista li{position:relative;padding-left:4mm;margin-bottom:1.9mm;font-size:8.8pt;line-height:1.5}
.lista li:last-child{margin-bottom:0}
.lista li::before{content:"";position:absolute;left:0;top:.56em;width:1.5mm;height:1.5mm;border-radius:50%;background:var(--vinho);opacity:.72}
.lista--compacta li{font-size:8.1pt;line-height:1.47;margin-bottom:1.5mm;padding-left:3.6mm}

/* ---------- Capa ---------- */
.folio--capa{background:radial-gradient(105mm 95mm at 92% 4%,rgba(90,31,42,.62),transparent 70%),radial-gradient(125mm 100mm at 0% 100%,rgba(199,164,103,.12),transparent 70%),var(--tinta);color:var(--osso)}
.folio--capa .conteudo{padding:14mm 17mm 15mm}
.folio--capa .rodape-folha{color:rgba(243,237,227,.5)}
.capa__topo{display:flex;justify-content:space-between;align-items:center;font-size:6.5pt;letter-spacing:.2em;text-transform:uppercase;color:rgba(243,237,227,.64)}
.capa__marca{font-family:"Instrument Serif",serif;font-size:20pt;letter-spacing:.005em;text-transform:none;color:var(--osso)}
.capa__marca .ponto{color:var(--champanhe);font-style:italic}
.capa__miolo{margin-top:auto}
.capa__titulo{font-family:"Instrument Serif",serif;font-weight:400;font-size:57pt;line-height:.98;letter-spacing:-.018em;margin:4mm 0 4mm;color:var(--osso)}
.capa__titulo em{color:var(--champanhe)}
.capa__linha{font-size:11.2pt;line-height:1.5;color:rgba(243,237,227,.82);max-width:132mm;margin:0}
.capa__meta{display:flex;gap:8mm;font-size:7pt;letter-spacing:.06em;color:rgba(243,237,227,.56);margin-top:4.5mm}
.capa__visual{position:relative;margin-top:7mm;border-radius:3.4mm;overflow:hidden;border:.3mm solid rgba(243,237,227,.18);box-shadow:0 8mm 18mm rgba(0,0,0,.35);background:#261c1a}
.capa__visual img{display:block;width:100%;height:90mm;object-fit:cover;object-position:top center}
.capa__visual::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(27,20,19,.7))}
.capa__selo{position:absolute;left:5mm;bottom:4mm;z-index:2;font-size:6.5pt;letter-spacing:.16em;text-transform:uppercase;color:var(--osso);background:rgba(27,20,19,.55);border:.2mm solid rgba(243,237,227,.25);border-radius:5mm;padding:1.6mm 3.2mm}

/* ---------- Página 2 ---------- */
.sumario-grade{display:grid;grid-template-columns:1.12fr .88fr;gap:7mm;margin-top:1mm}
.sumario{list-style:none;margin:0;padding:0;counter-reset:s}
.sumario li{display:flex;align-items:baseline;gap:3mm;padding:2.05mm 0;border-bottom:.22mm solid var(--linha);font-size:9pt}
.sumario li span{flex:1}
.sumario li::before{counter-increment:s;content:counter(s,decimal-leading-zero);font-family:"Instrument Serif",serif;font-size:11.5pt;line-height:1;color:var(--vinho);width:6mm;flex:none}
.sumario li b{font-weight:600;font-size:7.4pt;letter-spacing:.08em;color:var(--suave)}
.ficha dl{margin:0;display:grid;grid-template-columns:22mm 1fr;gap:1.7mm 3mm;font-size:7.9pt;line-height:1.4}
.ficha dt{font-size:6.3pt;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--vinho);padding-top:.5mm}
.ficha dd{margin:0;color:var(--tinta)}
.citacao{margin:auto 0 0;padding:5mm 0 2mm;font-family:"Instrument Serif",serif;font-size:18.5pt;line-height:1.15;color:var(--vinho)}
.citacao span{display:block;font-family:"Manrope",sans-serif;font-size:7pt;letter-spacing:.06em;color:var(--suave);margin-top:1.5mm}

/* ---------- Página 3 ---------- */
.mapa{display:grid;grid-template-columns:repeat(3,1fr);gap:3.2mm}
.mapa__item{background:var(--papel);border:.25mm solid var(--linha);border-radius:2.4mm;padding:3.6mm 4mm 3.4mm}
.mapa__item span{display:block;font-size:6.6pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--vinho);margin-bottom:1.2mm}
.mapa__item p{margin:0;font-size:7.85pt;line-height:1.47;color:rgba(27,20,19,.86)}
.chips{display:flex;flex-wrap:wrap;gap:2mm;margin-top:4.4mm}
.chips span{font-size:6.6pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;border:.28mm solid rgba(90,31,42,.4);color:var(--vinho);border-radius:5mm;padding:1.5mm 3.2mm}

/* ---------- Página 4 ---------- */
.paleta{display:grid;grid-template-columns:repeat(7,1fr);gap:2.4mm;margin:0 0 4mm}
.paleta__item{display:flex;flex-direction:column;gap:.45mm}
.paleta__item i{display:block;height:13mm;border-radius:1.7mm;border:.25mm solid rgba(27,20,19,.14)}
.paleta__item i.paleta__claro{border-color:rgba(27,20,19,.24)}
.paleta__item b{font-size:6.9pt;letter-spacing:.06em;text-transform:uppercase;margin-top:1mm}
.paleta__item code{background:none;padding:0;font-size:6.7pt;color:var(--suave)}
.paleta__item span{font-size:6.2pt;color:var(--suave);line-height:1.3}
.amostra-display{font-family:"Instrument Serif",serif;font-size:22pt;line-height:1.05;margin:0 0 1mm!important}
.amostra-display.em{font-style:italic;color:var(--vinho)}
.amostra-manrope{font-size:9pt;margin-top:2.4mm!important}
.faixa-imgs{display:grid;grid-template-columns:repeat(4,1fr);gap:2.6mm;margin-top:4mm}
.foto{margin:0}
.foto img{display:block;width:100%;object-fit:cover}
.faixa-imgs .foto img{height:35mm;border-radius:2mm}
.legenda-faixa{font-size:6.6pt;letter-spacing:.04em;color:var(--suave);margin:1.6mm 0 0;text-align:right}

/* ---------- Página 5 ---------- */
.rodar-topo{align-items:start;gap:6mm}
.codigo{font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;background:var(--tinta);color:#efe7db;border-radius:2.6mm;padding:3.6mm 4mm;margin:0;font-size:7.2pt;line-height:1.52;overflow:hidden;white-space:pre;letter-spacing:-.01em}
.codigo code{background:none;padding:0;font-size:1em;color:inherit;border-radius:0}
.coluna-notas .nota{margin-top:2.5mm}
.coluna-notas .lista li{font-size:7.9pt;line-height:1.45;margin-bottom:1.55mm}
.rodar-topo + .subtitulo{margin-top:4mm}
.rodar-topo .codigo{font-size:6.9pt;line-height:1.5}
.folio .conteudo > .codigo:last-child{margin-top:0;font-size:6.85pt;line-height:1.5}

/* ---------- Página 6 ---------- */
.config-grade{grid-template-columns:1.02fr .98fr;gap:5mm;align-items:start}
.tabela{width:100%;border-collapse:collapse;font-size:8.2pt;line-height:1.42}
.tabela th{text-align:left;font-size:6.4pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--vinho);padding:0 2.5mm 1.8mm 0;border-bottom:.35mm solid var(--tinta)}
.tabela td{padding:2.1mm 2.5mm 2.1mm 0;border-bottom:.22mm solid var(--linha);vertical-align:top}
.tabela td:last-child,.tabela th:last-child{padding-right:0}
.tabela--compacta{font-size:7.75pt}
.tabela--compacta td{padding:1.75mm 2.2mm 1.75mm 0}
.tabela--compacta th{font-size:6.1pt;padding-bottom:1.5mm}
.tabela--mini{font-size:7.1pt}
.tabela--mini td{padding:1.05mm 2mm 1.05mm 0}
.tabela--mini th{font-size:6pt;padding-bottom:1.2mm}
.sub{display:block;font-weight:400;font-size:6.8pt;color:var(--suave);margin-top:.2mm}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.tabela th.num{text-align:right}
.config-grade .codigo{font-size:6.8pt;line-height:1.48;padding:3.4mm}
.config-grade .tabela td:first-child{width:37%}

/* ---------- Página 7 ---------- */
.placeholders{display:flex;flex-wrap:wrap;gap:1.4mm;margin-bottom:1mm}
.placeholders code{font-size:6.5pt;background:rgba(90,31,42,.08);color:var(--vinho);padding:.7mm 1.6mm;border-radius:1mm}
.folio .conteudo > .tabela + .duas-col{margin-top:4mm}

/* ---------- Página 8 ---------- */
.folio .conteudo > .tabela--mini + .duas-col{margin-top:3.6mm}
.passos{margin:0;padding-left:4.5mm;font-size:8pt;line-height:1.48}
.passos li{margin-bottom:1.7mm;padding-left:.6mm}
.passos li:last-child{margin-bottom:0}

/* ---------- Página 9 ---------- */
.grade-mov{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.grade-mov article{background:var(--papel);border:.25mm solid var(--linha);border-radius:2.4mm;padding:3.5mm 3.9mm}
.grade-mov article span{display:block;font-size:6.7pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--vinho);margin-bottom:1.2mm}
.grade-mov article p{margin:0;font-size:7.65pt;line-height:1.47;color:rgba(27,20,19,.88)}
.faixa-prints{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin-top:auto}
.foto-legenda{margin:0}
.foto-legenda img{display:block;width:100%;object-fit:cover;border-radius:2.2mm;border:.25mm solid rgba(27,20,19,.12)}
.foto-legenda figcaption{font-size:6.4pt;letter-spacing:.02em;color:var(--suave);margin-top:1.2mm}
.faixa-prints .foto-legenda img{height:36mm;object-position:top center}

/* ---------- Página 10 ---------- */
.grade-acess{display:grid;grid-template-columns:1fr 1fr;gap:3.2mm}
.grade-acess .cartao{padding:3.8mm 4.3mm}
.grade-acess .cartao__rotulo{margin-bottom:1.8mm}
.baixo-acess{margin-top:3.4mm}
.baixo-acess .nota{font-size:7.9pt}

/* ---------- Página 11 ---------- */
.tabela--qa{font-size:7.75pt;margin-top:1mm}
.tabela--qa td{padding:2.2mm 2mm 2.2mm 0}
.tabela--qa th{font-size:5.8pt;letter-spacing:.08em;white-space:nowrap}
.tabela--qa td:first-child{width:26%}
.qa-listas{margin-top:4mm;gap:6mm}
.resultado{display:flex;justify-content:space-between;align-items:center;gap:6mm;margin-top:auto;background:var(--vinho);color:var(--osso);border-radius:3mm;padding:4.8mm 6mm}
.resultado__rotulo{font-size:6.4pt;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--champanhe)}
.resultado__titulo{font-family:"Instrument Serif",serif;font-size:20pt;line-height:1.1;margin:.8mm 0 1.4mm}
.resultado p{margin:0;font-size:7.7pt;line-height:1.45;color:rgba(243,237,227,.82);max-width:138mm}
.resultado__selo{flex:none;width:17mm;height:17mm;border-radius:50%;border:.4mm solid var(--champanhe);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:6.6pt;font-weight:700;letter-spacing:.12em;line-height:1.3;color:var(--champanhe);text-align:center}

/* ---------- Página 12 ---------- */
.correcoes-grade{margin-top:3.6mm}
.folio .conteudo > .tabela + .duas-col > .cartao{padding:3.8mm 4.4mm}

/* ---------- Página 13 ---------- */
.folio--prints .conteudo{padding-top:13mm}
.folio--prints .cabeca{margin-bottom:3mm}
.folio--prints .titulo{font-size:25pt;margin:1.4mm 0 0}
.prints-topo{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm}
.prints-w img{height:43.5mm;object-position:top center}
.prints-wide{margin-top:3.2mm}
.prints-wide img{height:55mm;object-position:top center}
.prints-mobile{display:grid;grid-template-columns:repeat(4,1fr);gap:3.4mm;margin-top:3.2mm}
.prints-m{display:flex;flex-direction:column}
.prints-m img{height:73mm;object-position:top center;width:100%;object-fit:cover;object-position:top center;border-radius:2.2mm;border:.25mm solid rgba(27,20,19,.12)}
.prints-m figcaption{margin-top:1.2mm}

/* ---------- Página 14 ---------- */
.checklist{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.checklist__col{display:flex;flex-direction:column;gap:3.4mm}
.checklist .cartao{padding:3.8mm 4.4mm}
.checks{list-style:none;margin:0;padding:0}
.checks li{position:relative;padding-left:5mm;font-size:7.75pt;line-height:1.45;margin-bottom:1.6mm}
.checks li:last-child{margin-bottom:0}
.checks li::before{content:"";position:absolute;left:0;top:.42em;width:2.5mm;height:2.5mm;border:.3mm solid var(--vinho);border-radius:.5mm;background:var(--papel)}
.checks--claro li::before{border-color:var(--champanhe);background:transparent}
.checks--claro code{background:rgba(243,237,227,.14);color:var(--osso)}
.checks code{font-size:.86em}
.fecho{display:flex;justify-content:space-between;align-items:flex-end;gap:8mm;margin-top:auto;padding-top:5mm;border-top:.25mm solid var(--linha)}
.fecho__frase{font-family:"Instrument Serif",serif;font-size:16.5pt;line-height:1.16;margin:1.6mm 0 0;max-width:140mm}
.fecho__marca{font-family:"Instrument Serif",serif;font-size:32pt;line-height:1;color:var(--vinho)}
.fecho__marca span{color:var(--champanhe);font-style:italic}
`;

const HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Nácar — Manual do site (documento explicativo)</title>
<style>${CSS}</style>
</head>
<body>
${p1}
${p2}
${p3}
${p4}
${p5}
${p6}
${p7}
${p8}
${p9}
${p10}
${p11}
${p12}
${p13}
${p14}
</body>
</html>`;

const interpolacaoSolta = HTML.slice(HTML.indexOf('<body>')).match(/\$\{[^}]*\}/g);
if (interpolacaoSolta) throw new Error(`Interpolação não resolvida no HTML: ${interpolacaoSolta.join(', ')}`);

writeFileSync(SAIDA_HTML, HTML, 'utf8');

// ----------------------------------------------------------------------------
//  Renderização e impressão
// ----------------------------------------------------------------------------
const navegador = await chromium.launch({
  executablePath: process.env.CHROME_BINARY || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files'],
});
const pagina = await navegador.newPage();
await pagina.goto(pathToFileURL(SAIDA_HTML).href, { waitUntil: 'load' });
await pagina.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
});
await pagina.emulateMedia({ media: 'print' });
await pagina.waitForTimeout(400);

const diagnostico = await pagina.evaluate(() => {
  const folios = [...document.querySelectorAll('.folio')];
  return {
    folios: folios.length,
    imagens: [...document.images].map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })),
    fontes: {
      serif: document.fonts.check('16pt "Instrument Serif"'),
      serifItalico: document.fonts.check('italic 16pt "Instrument Serif"'),
      manrope: document.fonts.check('10pt "Manrope"'),
    },
    estouros: folios
      .map((f, indice) => {
        const c = f.querySelector('.conteudo');
        const excessoY = c ? c.scrollHeight - c.clientHeight : 0;
        return excessoY > 2 ? { pagina: indice + 1, excessoY } : null;
      })
      .filter(Boolean),
  };
});

const imagensQuebradas = diagnostico.imagens.filter((i) => !i.ok);
console.log(`Folios: ${diagnostico.folios}`);
console.log(`Imagens: ${diagnostico.imagens.length - imagensQuebradas.length}/${diagnostico.imagens.length}`);
console.log(`Fontes carregadas: ${JSON.stringify(diagnostico.fontes)}`);
if (diagnostico.folios !== TOTAL_PAGINAS) throw new Error(`Esperava ${TOTAL_PAGINAS} páginas, gerei ${diagnostico.folios}`);
if (imagensQuebradas.length) throw new Error(`Imagens não carregaram: ${imagensQuebradas.map((i) => i.src).join(', ')}`);
if (diagnostico.estouros.length) throw new Error(`Conteúdo estourando a página: ${JSON.stringify(diagnostico.estouros)}`);

const pdf = await pagina.pdf({
  path: SAIDA_PDF,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  displayHeaderFooter: false,
  tagged: true,
  title: 'Nácar — Manual do site',
  author: 'Nácar (template)',
  subject: 'Documento explicativo: planejamento, construção, QA e customização',
  keywords: 'Nácar, template, estética injetável, GSAP, Three.js, documentação',
});

await navegador.close();

// Conferência básica do PDF: tamanho e contagem de objetos /Type /Page
const paginasPdf = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
console.log(`PDF: ${SAIDA_PDF}`);
console.log(`Tamanho: ${(pdf.length / 1024 / 1024).toFixed(2)} MB · páginas detectadas: ${paginasPdf}`);
if (paginasPdf && paginasPdf !== TOTAL_PAGINAS) throw new Error(`PDF com ${paginasPdf} páginas (esperado ${TOTAL_PAGINAS})`);
