import gsap from 'gsap';
import { revelarPalavras, revelarEntrada } from './reveals.js';

/** Acordeão da FAQ: um item aberto por vez, com altura animada por GSAP. */
export function initFaq() {
  const itens = Array.from(document.querySelectorAll('[data-faq-item]'));
  if (!itens.length) return;

  const mqReduzir = window.matchMedia('(prefers-reduced-motion: reduce)');

  const animar = (item, abrir) => {
    const botao = item.querySelector('[data-faq-botao]');
    const painel = item.querySelector('[data-faq-painel]');
    if (!botao || !painel) return;

    botao.setAttribute('aria-expanded', String(abrir));
    item.classList.toggle('aberto', abrir);
    item.dataset.aberto = String(abrir);

    if (abrir) {
      painel.hidden = false;
      if (mqReduzir.matches) {
        gsap.killTweensOf(painel);
        gsap.set(painel, { clearProps: 'height,opacity' });
        return;
      }
      gsap.killTweensOf(painel);
      gsap.fromTo(
        painel,
        { height: 0, opacity: 0 },
        {
          height: 'auto',
          opacity: 1,
          duration: 0.5,
          ease: 'power3.inOut',
          clearProps: 'height,opacity',
        },
      );
    } else if (mqReduzir.matches) {
      gsap.killTweensOf(painel);
      gsap.set(painel, { clearProps: 'height,opacity' });
      painel.hidden = true;
    } else {
      gsap.killTweensOf(painel);
      gsap.to(painel, {
        height: 0,
        opacity: 0,
        duration: 0.4,
        ease: 'power3.inOut',
        onComplete: () => {
          painel.hidden = true;
          gsap.set(painel, { clearProps: 'height,opacity' });
        },
      });
    }
  };

  itens.forEach((item) => {
    const botao = item.querySelector('[data-faq-botao]');
    if (!botao) return;
    botao.addEventListener('click', () => {
      const abrindo = botao.getAttribute('aria-expanded') !== 'true';
      itens.forEach((outro) => {
        if (outro !== item && outro.dataset.aberto === 'true') animar(outro, false);
      });
      animar(item, abrindo);
    });
  });
}

/** Revelações da FAQ (chamada dentro do matchMedia sem redução). */
export function motionFaq() {
  const secao = document.querySelector('[data-faq]');
  if (!secao) return;
  revelarPalavras(secao.querySelector('.faq__cabeca .display'), {
    gatilho: secao.querySelector('.faq__cabeca'),
    start: 'top 78%',
  });
  revelarEntrada(secao.querySelector('.faq__intro'), {
    gatilho: secao.querySelector('.faq__intro'),
    start: 'top 86%',
    y: 18,
  });
  revelarEntrada(secao.querySelectorAll('.faq__item'), {
    gatilho: secao.querySelector('.faq__lista'),
    start: 'top 84%',
    y: 22,
    stagger: 0.07,
  });
}
