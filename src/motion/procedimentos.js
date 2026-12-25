import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarPalavras, revelarEntrada, revelarClip } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Procedimentos:
 * - Desktop (pin): travessia horizontal com pin + scrub; a seção ocupa
 *   100svh + distância da trilha × 0,85 e solta o scroll sozinha no fim.
 * - Mobile/tablet: cartões empilhados com revelações leves.
 */
export function motionProcedimentos({ pin, itens }) {
  const secao = document.querySelector('[data-proc]');
  if (!secao) return;

  const capa = secao.querySelector('[data-proc-capa]');

  if (!pin) {
    revelarPalavras(capa.querySelector('.display'), { gatilho: capa, start: 'top 80%' });
    revelarEntrada(capa.querySelectorAll('.proc-capa__dica, .proc-capa__lista'), {
      gatilho: capa,
      start: 'top 76%',
      y: 18,
      stagger: 0.1,
    });
    secao.querySelectorAll('.proc-painel').forEach((painel) => {
      revelarPalavras(painel.querySelector('.proc-painel__nome'), { gatilho: painel, start: 'top 80%' });
      revelarEntrada(painel.querySelectorAll('.proc-painel__resumo, .proc-bloco'), {
        gatilho: painel,
        start: 'top 78%',
        y: 20,
        stagger: 0.08,
      });
      revelarClip(painel.querySelector('.proc-painel__moldura'), { gatilho: painel, start: 'top 74%', duracao: 1.05 });
    });
    return;
  }

  const viewport = secao.querySelector('[data-proc-viewport]');
  const trilha = secao.querySelector('[data-proc-trilha]');
  const slides = Array.from(secao.querySelectorAll('[data-proc-slide]'));
  const barra = secao.querySelector('[data-proc-barra]');
  const atualEl = secao.querySelector('[data-proc-atual]');
  const contEl = secao.querySelector('[data-proc-contagem]');
  const fillEl = secao.querySelector('[data-proc-preenchimento]');
  if (!viewport || !trilha || slides.length < 2) return;

  const distancia = () => Math.max(0, trilha.scrollWidth - viewport.clientWidth);
  const tween = gsap.to(trilha, { x: () => -distancia(), ease: 'none' });
  const transicoes = slides.length - 1; // 4 painéis depois da capa

  // Capa: revelação na chegada + parallax de saída enquanto o primeiro painel entra
  revelarPalavras(capa.querySelector('.display'), { gatilho: capa, start: 'top 78%' });
  revelarEntrada(capa.querySelectorAll('.proc-capa__dica, .proc-capa__lista'), {
    gatilho: capa,
    start: 'top 70%',
    y: 18,
    stagger: 0.1,
  });

  gsap
    .timeline({
      scrollTrigger: {
        trigger: capa,
        containerAnimation: tween,
        start: 'left left',
        end: 'right left',
        scrub: true,
        invalidateOnRefresh: true,
      },
    })
    .to(capa.querySelector('.proc-capa__corpo'), { xPercent: -9, autoAlpha: 0.2, ease: 'none' }, 0);

  // Cada painel: revelação das linhas, textos e imagem conforme entra + parallax interno
  slides.slice(1).forEach((slide) => {
    const nome = slide.querySelectorAll('.proc-painel__nome .palavra');
    const numero = slide.querySelector('.proc-painel__numero');
    const textos = slide.querySelectorAll('.proc-painel__resumo, .proc-bloco');
    const moldura = slide.querySelector('.proc-painel__moldura');
    const picture = moldura?.querySelector('picture');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: slide,
        containerAnimation: tween,
        start: 'left 95%',
        end: 'left 8%',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
    tl.fromTo(nome, { yPercent: 116 }, { yPercent: 0, ease: 'power2.out', stagger: 0.05, duration: 0.6 }, 0)
      .fromTo(numero, { autoAlpha: 0, xPercent: 45 }, { autoAlpha: 1, xPercent: 0, duration: 0.5, ease: 'power2.out' }, 0.05)
      .fromTo(textos, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out', stagger: 0.1 }, 0.12)
      .fromTo(
        moldura,
        { clipPath: 'inset(0% 0% 0% 100%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'power2.inOut' },
        0.02,
      );

    if (picture) {
      gsap.fromTo(
        picture,
        { xPercent: 4.2 },
        {
          xPercent: -4.2,
          ease: 'none',
          scrollTrigger: {
            trigger: slide,
            containerAnimation: tween,
            start: 'left right',
            end: 'right left',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    }
  });

  // Pin + trilha
  let atual = -1;
  const sincronizar = (self) => {
    const p = self.progress;
    const idx = Math.max(0, Math.min(itens.length - 1, Math.round(p * transicoes) - 1));
    if (idx !== atual) {
      atual = idx;
      const item = itens[idx];
      if (atualEl) atualEl.textContent = `${item.numero} — ${item.nome}`;
      if (contEl) contEl.textContent = `${item.numero} / ${String(itens.length).padStart(2, '0')}`;
      // A barra acompanha o tema do painel visível (osso, areia, vinho ou argila)
      if (barra) barra.dataset.tema = item.tema || 'osso';
    }
    const preenchimento = Math.max(0, Math.min(1, (p * transicoes - 1) / (itens.length - 1)));
    if (fillEl) fillEl.style.transform = `scaleX(${preenchimento})`;
    if (barra) barra.classList.toggle('visivel', p > 0.03);
  };

  ScrollTrigger.create({
    trigger: viewport,
    start: 'top top',
    end: () => '+=' + Math.round(distancia() * 0.85),
    pin: true,
    scrub: 0.6,
    animation: tween,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: sincronizar,
    onRefresh: sincronizar,
  });
}
