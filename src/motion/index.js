import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { entrarHeroi, motionHeroDesktop } from './hero.js';
import { iniciarGotaLiquida } from './hero-liquid.js';
import { motionSobre } from './sobre.js';
import { motionProcedimentos } from './procedimentos.js';
import { motionConsulta } from './consulta.js';
import { motionProfissional } from './profissional.js';
import { motionGaleria } from './galeria.js';
import { motionFaq } from './faq.js';
import { motionContatoRodape } from './contato-rodape.js';

gsap.registerPlugin(ScrollTrigger);

const SEM_REDUCAO = '(prefers-reduced-motion: no-preference)';
const DESKTOP = '(min-width: 900px) and (prefers-reduced-motion: no-preference)';
const PIN = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const REDUZIR = '(prefers-reduced-motion: reduce)';

/**
 * Ponto único de inicialização do movimento.
 * - `semReducao`: revelações leves em qualquer tamanho de tela.
 * - `desktop`: hero com cortina, Lenis + GSAP no mesmo ticker, gota WebGL,
 *   parallax e cabeçalho que se esconde ao descer.
 * - `pin`: travessia horizontal dos procedimentos e troca de cenas da consulta.
 * Com `prefers-reduced-motion: reduce`, nada disso é criado.
 */
export function iniciarMovimento(config, { quandoRevelar } = {}) {
  ScrollTrigger.config({ ignoreMobileResize: true });
  const estado = { lenis: null };
  const mm = gsap.matchMedia();
  const liberarHeroi = quandoRevelar || Promise.resolve();

  // Resolve quando a tentativa da gota 3D termina (ou quando ela não se aplica)
  let resolverGota;
  const quandoGota3d = new Promise((resolve) => {
    resolverGota = resolve;
  });
  let gotaDecidida = false;
  const decidirGota = (situacao = 'ignorado') => {
    if (gotaDecidida) return;
    gotaDecidida = true;
    resolverGota(situacao);
  };

  mm.add({ semReducao: SEM_REDUCAO, desktop: DESKTOP, pin: PIN }, (ctx) => {
    const { semReducao, desktop, pin } = ctx.conditions;
    if (!semReducao) {
      decidirGota('ignorado');
      return;
    }

    document.documentElement.classList.add('com-movimento');
    const limpezas = [];

    // ---- Entrada do hero: espera a revelação do carregador (ou resolve na hora)
    let heroiCancelado = false;
    liberarHeroi.then(() => {
      if (!heroiCancelado) entrarHeroi();
    });
    limpezas.push(() => {
      heroiCancelado = true;
    });

    // ---- Lenis no mesmo ticker do GSAP (somente desktop, sem reduce)
    if (desktop && config.efeitos.lenis) {
      const lenis = new Lenis({
        autoRaf: false,
        lerp: 0.085,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false,
        touchMultiplier: 0,
      });
      lenis.on('scroll', ScrollTrigger.update);
      const raf = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      estado.lenis = lenis;
      limpezas.push(() => {
        gsap.ticker.remove(raf);
        lenis.destroy();
        estado.lenis = null;
        gsap.ticker.lagSmoothing(500, 33);
      });
    }

    // ---- Seções
    if (desktop) motionHeroDesktop();
    motionSobre({ desktop });
    motionProcedimentos({ pin, itens: config.procedimentos.itens });
    motionConsulta({ pin });
    motionProfissional({ desktop });
    motionGaleria({ desktop });
    motionFaq();
    motionContatoRodape({ desktop });

    // ---- Gota líquida em Three.js (somente desktop qualificado; base em SVG/CSS)
    if (desktop && config.efeitos.gota3d) {
      let controlador = null;
      let cancelado = false;
      const container = document.querySelector('[data-gota-cena]');
      const palco = document.querySelector('[data-hero]');
      iniciarGotaLiquida({ container, palco })
        .then((ctrl) => {
          if (cancelado) {
            ctrl?.destruir();
            decidirGota('cancelado');
            return;
          }
          controlador = ctrl;
          decidirGota(ctrl ? 'ok' : 'indisponivel');
        })
        .catch((erro) => {
          console.warn('[Nácar] Gota 3D indisponível; a arte vetorial em SVG/CSS segue no lugar.', erro);
          decidirGota('falha');
        });
      limpezas.push(() => {
        cancelado = true;
        controlador?.destruir();
        controlador = null;
      });
    } else {
      decidirGota('ignorado');
    }

    // ---- Recalcula medidas depois que as fontes assentam
    let refreshCancelado = false;
    document.fonts?.ready.then(() => {
      if (!refreshCancelado) ScrollTrigger.refresh();
    });
    limpezas.push(() => {
      refreshCancelado = true;
      document.documentElement.classList.remove('com-movimento');
    });

    return () => limpezas.forEach((fn) => fn());
  });

  // ---- Cabeçalho: fundo após rolar (sempre) e esconder ao descer (desktop, sem reduce)
  const cabecalho = document.querySelector('[data-cabecalho]');
  if (cabecalho) {
    let ultimoY = window.scrollY;
    let agendado = false;

    const avaliar = () => {
      agendado = false;
      const y = window.scrollY;
      cabecalho.classList.toggle('cabecalho--rolado', y > 30);

      const podeEsconder = window.matchMedia(DESKTOP).matches && !document.body.classList.contains('menu-aberto');
      if (!podeEsconder) {
        cabecalho.classList.remove('cabecalho--oculto');
        ultimoY = y;
        return;
      }
      if (y > ultimoY + 6 && y > 380) cabecalho.classList.add('cabecalho--oculto');
      else if (y < ultimoY - 6 || y <= 120) cabecalho.classList.remove('cabecalho--oculto');
      ultimoY = y;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!agendado) {
          agendado = true;
          requestAnimationFrame(avaliar);
        }
      },
      { passive: true },
    );

    // Ao abrir o menu móvel, o cabeçalho precisa estar visível
    new MutationObserver(() => {
      if (document.body.classList.contains('menu-aberto')) cabecalho.classList.remove('cabecalho--oculto');
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    avaliar();
  }

  // ---- Âncoras internas (menu, CTAs, rodapé e "voltar ao topo")
  document.addEventListener('click', (ev) => {
    const link = ev.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const alvo = document.getElementById(hash.slice(1));
    if (!alvo) return;

    ev.preventDefault();
    const semReducao = !window.matchMedia(REDUZIR).matches;
    if (estado.lenis) {
      estado.lenis.scrollTo(alvo, { duration: 1.35, easing: (t) => 1 - Math.pow(1 - t, 4) });
    } else {
      alvo.scrollIntoView({ behavior: semReducao ? 'smooth' : 'auto', block: 'start' });
    }

    // Leva o foco de leitura para a seção de destino sem pular a rolagem
    if (alvo.tabIndex < 0) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    if (window.history?.replaceState) window.history.replaceState(null, '', hash);
  });

  // ---- Trava/libera rolagem para o lightbox
  const travarScroll = () => estado.lenis?.stop();
  const liberarScroll = () => estado.lenis?.start();

  if (window.matchMedia(REDUZIR).matches) decidirGota('ignorado');

  return { estado, travarScroll, liberarScroll, quandoGota3d };
}
