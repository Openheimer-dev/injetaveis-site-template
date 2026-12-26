import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Entrada do hero (dispara quando o carregador revela a página, emendando as duas animações). */
export function entrarHeroi() {
  const hero = document.querySelector('[data-hero]');
  if (!hero) return null;

  const q = (sel) => hero.querySelector(sel);
  const qa = (sel) => hero.querySelectorAll(sel);

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.12 });
  tl.fromTo(q('.hero__kicker'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0)
    .fromTo(qa('.hero__titulo .palavra'), { yPercent: 116 }, { yPercent: 0, duration: 1.25, stagger: 0.07 }, 0.05)
    .fromTo(q('.hero__paragrafo'), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.42)
    .fromTo(qa('.hero__acoes, .hero__aviso'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.55)
    .fromTo(q('.hero__gota'), { autoAlpha: 0, yPercent: 5, scale: 0.95 }, { autoAlpha: 1, yPercent: 0, scale: 1, duration: 1.5 }, 0.25)
    .fromTo(q('.hero__gota-legenda'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.95)
    .fromTo(q('.hero__rodape'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.85);

  return tl;
}

/**
 * Coreografia do hero no desktop: o palco fica fixo (sticky) enquanto a
 * seção "Sobre" sobe por cima como uma cortina; o texto sai para cima e a
 * gota cresce/desloca levemente. Tudo proporcional ao scroll (scrub).
 */
export function motionHeroDesktop() {
  const hero = document.querySelector('[data-hero]');
  if (!hero || !hero.closest('.hero')) return;

  const q = (sel) => hero.querySelector(sel);

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: hero.closest('.hero'),
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  tl.to(q('.hero__texto'), { yPercent: -20, autoAlpha: 0, ease: 'power1.in' }, 0)
    .to(q('.hero__gota-palco'), { yPercent: 13, scale: 1.07, rotate: 2.5, ease: 'none', transformOrigin: '50% 60%' }, 0)
    .to(q('.hero__luz'), { scale: 1.16, opacity: 0.65, ease: 'none' }, 0);

  return tl;
}
