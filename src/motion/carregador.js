// ============================================================================
//  Tela de carregamento — Nácar
// ----------------------------------------------------------------------------
//  Aparece só na primeira visita da sessão (sessionStorage) e só com JS.
//  O progresso acompanha tarefas reais (fontes locais e gota 3D do hero):
//    • mínimo de 1,2 s; a saída só começa depois do primeiro frame da gota;
//    • teto de 4 s para esperar a gota — estourou/falhou, o site abre sem ela,
//      com só fundo e texto; se a gota chegar depois, entra com fade;
//    • qualquer falha conta como etapa encerrada — nunca prende o site;
//    • com prefers-reduced-motion, o carregador vira versão estática com fade
//      e a gota 3D do hero mostra o mesmo frame parado.
//  A saída expande a gota do carregador até cobrir a tela e chama
//  `quandoRevelar` para a entrada do hero começar por baixo.
// ============================================================================

import gsap from 'gsap';
import { esc } from '../lib/dom.js';

export const CHAVE_CARREGADOR = 'nacar:carregador:visita';

const MIN_MS = 1200;
const MAX_MS = 4000;
const SAIDA_MS = 1100;
const SAIDA_SIMPLES_MS = 340;
const SAIDA_FORCADA_MS = 280;
const MARGEM_SAIDA_MS = 100;
const MARGEM_SEGURANCA_MS = 450;
const PESOS = { fontes: 40, gota3d: 60 };

function jaVisitou() {
  try {
    return window.sessionStorage.getItem(CHAVE_CARREGADOR) === '1';
  } catch {
    return false;
  }
}

function marcarVisita() {
  try {
    window.sessionStorage.setItem(CHAVE_CARREGADOR, '1');
  } catch {
    // Sem sessionStorage (modo restrito): mostra uma vez por carregamento.
  }
}

function prefereReduzir() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Carrega as três fontes locais usadas na primeira dobra (nunca rejeita). */
export async function carregarFontes() {
  if (!document.fonts) return;
  if (document.fonts.load) {
    const rostos = [
      '400 1em "Instrument Serif"',
      'italic 400 1em "Instrument Serif"',
      '450 1em "Manrope"',
    ];
    await Promise.allSettled(rostos.map((rosto) => document.fonts.load(rosto, 'Nácar você 0123456789')));
  }
  await document.fonts.ready;
}

function gotaSvgHtml() {
  return `
    <svg class="carregador__gota-svg" viewBox="0 0 240 300" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="carga-recorte">
          <path d="M120 14 C129 92 202 144 202 198 C202 244 165 282 120 282 C75 282 38 244 38 198 C38 144 111 92 120 14 Z"/>
        </clipPath>
        <linearGradient id="carga-vidro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--papel)" stop-opacity=".92"/>
          <stop offset=".55" stop-color="var(--areia)" stop-opacity=".58"/>
          <stop offset="1" stop-color="var(--argila)" stop-opacity=".75"/>
        </linearGradient>
        <linearGradient id="carga-agua" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="300">
          <stop offset="0" stop-color="var(--champanhe)" stop-opacity=".86"/>
          <stop offset=".32" stop-color="var(--argila)" stop-opacity=".94"/>
          <stop offset=".68" stop-color="var(--vinho)" stop-opacity=".96"/>
          <stop offset="1" stop-color="var(--tinta)" stop-opacity=".98"/>
        </linearGradient>
        <linearGradient id="carga-brilho" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--papel)" stop-opacity=".9"/>
          <stop offset="1" stop-color="var(--papel)" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="carga-luz" cx=".35" cy=".28" r=".65">
          <stop offset="0" stop-color="var(--papel)" stop-opacity=".95"/>
          <stop offset="1" stop-color="var(--papel)" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="carga-sombra" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="var(--tinta)" stop-opacity=".26"/>
          <stop offset=".6" stop-color="var(--tinta)" stop-opacity=".1"/>
          <stop offset="1" stop-color="var(--tinta)" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <ellipse cx="120" cy="286" rx="62" ry="10" fill="url(#carga-sombra)"/>

      <g clip-path="url(#carga-recorte)">
        <rect x="30" y="0" width="180" height="300" fill="url(#carga-vidro)"/>

        <g class="carregador__agua" data-agua transform="translate(0 304)">
          <g data-onda-1>
            <path d="M-240 16 Q -210 -4 -180 16 T -120 16 T -60 16 T 0 16 T 60 16 T 120 16 T 180 16 T 240 16 T 300 16 T 360 16 T 420 16 T 480 16 L480 420 L-240 420 Z" transform="translate(0 -6)" fill="var(--champanhe)" opacity=".36"/>
          </g>
          <g data-onda-2>
            <path d="M-240 16 Q -210 -4 -180 16 T -120 16 T -60 16 T 0 16 T 60 16 T 120 16 T 180 16 T 240 16 T 300 16 T 360 16 T 420 16 T 480 16 L480 420 L-240 420 Z" fill="url(#carga-agua)"/>
          </g>
          <g class="carregador__bolhas" data-bolhas>
            <circle class="carregador__bolha" cx="78" cy="44" r="3.2" opacity=".55"/>
            <circle class="carregador__bolha" cx="164" cy="78" r="2.4" opacity=".42"/>
            <circle class="carregador__bolha" cx="102" cy="112" r="4.2" opacity=".48"/>
            <circle class="carregador__bolha" cx="148" cy="142" r="2.8" opacity=".38"/>
            <circle class="carregador__bolha" cx="84" cy="168" r="2.2" opacity=".34"/>
          </g>
        </g>

        <ellipse cx="88" cy="172" rx="18" ry="54" transform="rotate(14 88 172)" fill="url(#carga-brilho)" opacity=".7"/>
        <ellipse cx="130" cy="212" rx="44" ry="52" fill="url(#carga-luz)" opacity=".26"/>
        <circle cx="88" cy="126" r="5" fill="var(--papel)" opacity=".78"/>
      </g>

      <path d="M120 14 C129 92 202 144 202 198 C202 244 165 282 120 282 C75 282 38 244 38 198 C38 144 111 92 120 14 Z" fill="none" stroke="var(--vinho)" stroke-opacity=".32" stroke-width="2"/>
    </svg>`;
}

function markup(config, nome) {
  const letras = Array.from(nome)
    .map(
      (letra) =>
        `<span class="carregador__letra-mascara" aria-hidden="true"><span class="carregador__letra">${esc(letra)}</span></span>`,
    )
    .join('');

  return `
    <div class="carregador__fundo" aria-hidden="true">
      <span class="carregador__halo"></span>
      <span class="carregador__anel carregador__anel--1"></span>
      <span class="carregador__anel carregador__anel--2"></span>
      <span class="carregador__anel carregador__anel--3"></span>
    </div>

    <div class="carregador__conteudo" aria-hidden="true">
      <div class="carregador__gota-palco">
        <span class="carregador__particula carregador__particula--1"></span>
        <span class="carregador__particula carregador__particula--2"></span>
        <span class="carregador__particula carregador__particula--3"></span>
        <span class="carregador__particula carregador__particula--4"></span>
        <span class="carregador__particula carregador__particula--5"></span>
        <span class="carregador__particula carregador__particula--6"></span>
        ${gotaSvgHtml()}
      </div>

      <p class="carregador__nome">${letras}<span class="carregador__ponto">.</span></p>
      <p class="carregador__tagline">${esc(config.marca.tagline)}</p>

      <div class="carregador__barra-linha">
        <span class="carregador__barra"><span class="carregador__barra-fill" data-carregador-barra></span></span>
        <span class="carregador__porcento" data-carregador-porcento>0%</span>
      </div>
    </div>

    <div
      class="sr-only"
      role="progressbar"
      aria-label="${esc(nome)} — carregando o site"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="0"
      data-carregador-progresso
    ></div>
    <span class="sr-only" role="status" aria-live="polite" data-carregador-status>Carregando o site.</span>`;
}

/**
 * Cria a tela de carregamento se for a primeira visita da sessão.
 * Devolve `null` quando não deve aparecer (visita repetida ou sem DOM).
 */
export function criarCarregador(config) {
  if (typeof document === 'undefined' || !document.body) return null;
  if (jaVisitou()) return null;

  marcarVisita();

  const reduzir = prefereReduzir();
  const nome = config.marca.nome || 'Nácar';
  let inicio = 0;
  const duracaoSaida = reduzir ? SAIDA_SIMPLES_MS : SAIDA_MS;

  const raiz = document.createElement('div');
  raiz.className = `carregador${reduzir ? ' carregador--simples' : ''}`;
  raiz.setAttribute('data-carregador', '');
  raiz.innerHTML = markup(config, nome);
  if (reduzir) raiz.style.opacity = '0';

  // Trava rolagem e foco do restante da página enquanto a tela está no ar
  const alvosInert = [...document.querySelectorAll('.pular-link, #cabecalho, #conteudo, #rodape')];
  alvosInert.forEach((el) => el.setAttribute('inert', ''));
  document.documentElement.classList.add('carregador-ativo');
  document.body.setAttribute('aria-busy', 'true');
  document.body.prepend(raiz);
  // Conta a janela (mínimo 1,2 s / máximo 4 s) a partir da entrada em tela
  inicio = performance.now();

  if (reduzir) {
    requestAnimationFrame(() => {
      raiz.style.opacity = '1';
    });
  }

  const agua = raiz.querySelector('[data-agua]');
  const barraFill = raiz.querySelector('[data-carregador-barra]');
  const porcento = raiz.querySelector('[data-carregador-porcento]');
  const progresso = raiz.querySelector('[data-carregador-progresso]');
  const status = raiz.querySelector('[data-carregador-status]');

  let revelarResolvida = false;
  let resolverRevelar;
  const quandoRevelar = new Promise((resolve) => {
    resolverRevelar = resolve;
  });
  const revelar = () => {
    if (revelarResolvida) return;
    revelarResolvida = true;
    resolverRevelar?.();
  };

  let finalizadores = [];
  let finalizado = false;
  const quandoConcluido = new Promise((resolveConcluido) => {
    finalizadores.push(resolveConcluido);
  });

  let saindo = false;
  let totalPeso = 0;
  let pesoConcluido = 0;
  let tarefasProntas = false;
  let alvoAtual = 0;
  let timerSaida = 0;
  let timerMaximo = 0;
  let timerFinal = 0;
  let animacaoProgresso = null;
  const animacoes = [];
  const estado = { valor: 0 };

  function renderProgresso(valor) {
    const p = Math.max(0, Math.min(100, Number(valor) || 0));
    const arredondado = Math.round(p);
    if (agua) {
      const y = 304 - (p / 100) * 296;
      agua.setAttribute('transform', `translate(0 ${y.toFixed(2)})`);
    }
    if (barraFill) barraFill.style.transform = `scaleX(${(p / 100).toFixed(4)})`;
    if (porcento) porcento.textContent = `${arredondado}%`;
    progresso?.setAttribute('aria-valuenow', String(arredondado));
  }

  function agendarSaida() {
    if (saindo) return;
    const agora = performance.now();
    const restante = Math.max(0, inicio + MIN_MS - duracaoSaida - agora);
    if (restante <= 0) {
      iniciarSaida(false);
      return;
    }
    if (!timerSaida) timerSaida = window.setTimeout(() => iniciarSaida(false), restante);
  }

  function aplicarAlvo(novoAlvo, imediato = false) {
    if (saindo) return;
    alvoAtual = Math.max(0, Math.min(100, novoAlvo));
    animacaoProgresso?.kill();
    animacaoProgresso = null;

    if (reduzir || imediato) {
      estado.valor = alvoAtual;
      renderProgresso(estado.valor);
      if (tarefasProntas && alvoAtual >= 100) agendarSaida();
      return;
    }

    // Perto do teto de 4 s, encurta o tween final para a saída começar com
    // folga suficiente e a tela ainda sair do DOM dentro do prazo.
    let duracao = 0.55;
    if (tarefasProntas && alvoAtual >= 100) {
      const sobra = inicio + MAX_MS - MARGEM_SEGURANCA_MS - duracaoSaida - performance.now();
      duracao = Math.min(0.55, Math.max(0.12, sobra / 1000));
    }
    animacaoProgresso = gsap.to(estado, {
      valor: alvoAtual,
      duration: duracao,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => renderProgresso(estado.valor),
      onComplete: () => {
        if (tarefasProntas && alvoAtual >= 100) agendarSaida();
      },
    });
    animacoes.push(animacaoProgresso);
  }

  function tarefaConcluida(peso) {
    if (saindo) return;
    pesoConcluido += peso;
    if (pesoConcluido >= totalPeso - 0.01) tarefasProntas = true;
    aplicarAlvo(totalPeso > 0 ? (pesoConcluido / totalPeso) * 100 : 100);
  }

  function finalizar() {
    if (finalizado) return;
    finalizado = true;
    window.clearTimeout(timerSaida);
    window.clearTimeout(timerMaximo);
    window.clearTimeout(timerFinal);
    animacaoProgresso?.kill();
    animacoes.forEach((anim) => anim.kill());
    gsap.killTweensOf(raiz);
    raiz.remove();
    document.documentElement.classList.remove('carregador-ativo');
    document.body.removeAttribute('aria-busy');
    alvosInert.forEach((el) => {
      if (el.isConnected) el.removeAttribute('inert');
    });
    revelar();
    const pendentes = finalizadores;
    finalizadores = [];
    pendentes.forEach((fn) => fn());
  }

  function iniciarSaida(forcada) {
    if (saindo || finalizado) return;
    saindo = true;
    window.clearTimeout(timerSaida);
    window.clearTimeout(timerMaximo);
    raiz.classList.add('carregador--saindo');
    animacaoProgresso?.kill();

    if (status) status.textContent = forcada ? 'Abrindo o site.' : 'Site pronto.';

    if (reduzir) {
      const restante = Math.max(0, inicio + MAX_MS - performance.now());
      const escala = forcada ? 1 : Math.min(1, Math.max(0.25, (restante - MARGEM_SAIDA_MS) / duracaoSaida));
      requestAnimationFrame(() => {
        raiz.style.opacity = '0';
        revelar();
      });
      timerFinal = window.setTimeout(finalizar, forcada ? SAIDA_FORCADA_MS : duracaoSaida * escala);
      return;
    }

    // WebGL falhou ou passou de 4 s: abre o site na hora, sem nada no lugar da
    // gota, e faz um fade curto da tela de carregamento.
    if (forcada) {
      const fade = gsap.to(raiz, {
        autoAlpha: 0,
        duration: SAIDA_FORCADA_MS / 1000,
        ease: 'power2.inOut',
        onComplete: finalizar,
      });
      animacoes.push(fade);
      revelar();
      timerFinal = window.setTimeout(finalizar, SAIDA_FORCADA_MS + MARGEM_SAIDA_MS);
      return;
    }

    const palco = raiz.querySelector('.carregador__gota-palco');
    const nomeBloco = raiz.querySelectorAll('.carregador__nome, .carregador__tagline, .carregador__barra-linha');
    const aneis = raiz.querySelectorAll('.carregador__anel, .carregador__particula');

    let dx = 0;
    let dy = 0;
    let fator = 14;
    if (palco) {
      const r = palco.getBoundingClientRect();
      dx = window.innerWidth / 2 - (r.left + r.width / 2);
      dy = window.innerHeight / 2 - (r.top + r.height / 2);
      // A forma da gota ocupa ~56% da largura e ~90% da altura do SVG:
      // o fator garante que ela cubra a tela inteira antes do fade final.
      const largura = Math.max(80, r.width);
      const altura = Math.max(80, r.height);
      const fatorX = window.innerWidth / (largura * 0.56);
      const fatorY = window.innerHeight / (altura * 0.9);
      fator = Math.max(fatorX, fatorY, 4) * 1.08;
    }

    const linhaTempo = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: finalizar,
    });
    animacoes.push(linhaTempo);

    linhaTempo
      .to(nomeBloco, { autoAlpha: 0, y: -10, duration: 0.28, stagger: 0.04, ease: 'power2.out' }, 0)
      .to(aneis, { autoAlpha: 0, duration: 0.35 }, 0)
      .to(palco, { x: dx, y: dy, scale: fator, duration: 0.85, ease: 'power3.inOut', overwrite: 'auto' }, 0.08)
      .add(revelar, 0.56)
      .to(raiz, { autoAlpha: 0, duration: 0.52, ease: 'power2.inOut' }, 0.58);

    // Se a gota ficou pronta perto do teto de 4 s, comprime a saída para o
    // site abrir dentro do prazo sem cortar o primeiro frame já renderizado.
    const restante = Math.max(0, inicio + MAX_MS - performance.now());
    const alvoFinal = Math.max(0, restante - MARGEM_SEGURANCA_MS);
    const escala = Math.min(1, Math.max(0.2, alvoFinal / SAIDA_MS));
    if (escala < 1) linhaTempo.timeScale(1 / escala);

    // Rede de segurança: mesmo que o ticker do GSAP atrase (aba em segundo
    // plano, aparelho lento), a tela sai do DOM dentro do teto de 4 s.
    timerFinal = window.setTimeout(finalizar, alvoFinal);
  }

  // ---- Entrada e ambiente (somente sem redução de movimento)
  if (!reduzir) {
    const palco = raiz.querySelector('.carregador__gota-palco');
    const svg = raiz.querySelector('.carregador__gota-svg');
    const letras = raiz.querySelectorAll('.carregador__letra');
    const ponto = raiz.querySelector('.carregador__ponto');
    const aneis = raiz.querySelectorAll('.carregador__anel');
    const particulas = [...raiz.querySelectorAll('.carregador__particula')];
    const bolhas = [...raiz.querySelectorAll('.carregador__bolha')];
    const onda1 = raiz.querySelector('[data-onda-1]');
    const onda2 = raiz.querySelector('[data-onda-2]');

    const entrada = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.06 });
    entrada
      .fromTo(palco, { autoAlpha: 0, scale: 0.82, y: 18 }, { autoAlpha: 1, scale: 1, y: 0, duration: 1, ease: 'power3.out' }, 0)
      .fromTo(aneis, { autoAlpha: 0, scale: 0.55 }, { autoAlpha: 1, scale: 1, duration: 1.3, stagger: 0.12, ease: 'power2.out' }, 0.04)
      .fromTo(letras, { yPercent: 120, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, stagger: 0.055 }, 0.14)
      .fromTo(ponto, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(2)' }, 0.46)
      .fromTo(
        raiz.querySelectorAll('.carregador__tagline, .carregador__barra-linha'),
        { autoAlpha: 0, y: 8 },
        { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out' },
        0.38,
      );
    animacoes.push(entrada);

    // Flutuação bem leve da gota + ondas contínuas + bolhas e partículas
    animacoes.push(
      gsap.to(svg, { y: -7, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
      gsap.to(onda1, { x: -120, duration: 4.4, repeat: -1, ease: 'none' }),
      gsap.to(onda2, { x: -120, duration: 2.9, repeat: -1, ease: 'none' }),
    );
    bolhas.forEach((bolha, i) => {
      animacoes.push(
        gsap.to(bolha, {
          y: -(14 + (i % 3) * 7),
          x: i % 2 ? 4 : -4,
          duration: 1.9 + i * 0.35,
          delay: i * 0.18,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }),
      );
    });
    particulas.forEach((particula, i) => {
      animacoes.push(
        gsap.to(particula, {
          y: i % 2 ? 16 + i * 2 : -(14 + i * 2),
          x: i % 2 ? -6 : 6,
          duration: 2.6 + i * 0.35,
          delay: i * 0.12,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }),
      );
    });
  }

  // Progresso inicial e teto de 4 s: se a gota 3D não renderizou o primeiro
  // frame a tempo, o hero é revelado sem nada no lugar dela (só fundo e
  // texto) e a tela sai em fade curto. O prazo é contado a partir da entrada
  // em tela e reserva o fade + margem, para o DOM sair até os 4 s. Se a gota
  // chegar depois, entra com transição de opacidade.
  renderProgresso(0);
  const reservaForcada = SAIDA_FORCADA_MS + MARGEM_SAIDA_MS + 140;
  const prazoForcado = Math.max(0, inicio + MAX_MS - reservaForcada - performance.now());
  timerMaximo = window.setTimeout(() => iniciarSaida(true), prazoForcado);

  return {
    quandoRevelar,
    quandoConcluido,
    /** Liga o progresso a promessas reais. Falhas também contam como etapa encerrada. */
    acompanhar(tarefas = {}) {
      const itens = Object.entries(tarefas).filter(([, promessa]) => promessa);
      if (!itens.length) {
        tarefasProntas = true;
        aplicarAlvo(100, true);
        return;
      }
      itens.forEach(([nomeTarefa, promessa]) => {
        const peso = PESOS[nomeTarefa] || 1;
        totalPeso += peso;
        Promise.resolve(promessa).then(
          () => tarefaConcluida(peso),
          () => tarefaConcluida(peso),
        );
      });
    },
    /** Executa quando a tela sai do DOM (útil para soltar Lenis/scroll). */
    aoFinalizar(fn) {
      if (finalizado) fn();
      else finalizadores.push(fn);
    },
  };
}
