import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarPalavras, revelarEntrada, revelarClip } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

export function motionProfissional({ desktop }) {
  const secao = document.querySelector('[data-profissional]');
  if (!secao) return;

  const visual = secao.querySelector('[data-profissional-visual]');
  const moldura = secao.querySelector('[data-profissional-moldura]');
  const bloco = secao.querySelector('[data-profissional-bloco]');
  const conteudo = secao.querySelector('.profissional__conteudo');

  revelarPalavras(secao.querySelector('.profissional__nome'), { gatilho: conteudo, start: 'top 82%' });
  revelarEntrada(secao.querySelectorAll('.profissional__meta, .profissional__bio'), {
    gatilho: conteudo,
    start: 'top 78%',
    y: 20,
    stagger: 0.1,
  });
  revelarEntrada(secao.querySelectorAll('.profissional__bloco-texto'), {
    gatilho: secao.querySelector('.profissional__blocos'),
    start: 'top 88%',
    y: 20,
    stagger: 0.1,
  });
  revelarEntrada(secao.querySelector('.profissional__cta'), {
    gatilho: secao.querySelector('.profissional__cta'),
    start: 'top 92%',
    y: 16,
    duracao: 0.8,
  });
  revelarClip(moldura, { gatilho: visual, start: 'top 84%', duracao: 1.2 });
  revelarEntrada(secao.querySelector('.profissional__legenda'), {
    gatilho: secao.querySelector('.profissional__legenda'),
    start: 'top 96%',
    y: 10,
    duracao: 0.7,
  });

  if (!desktop) return;

  // Camadas em velocidades diferentes: foto (parallax interna), bloco vinho e aspas
  gsap.fromTo(
    moldura.querySelector('img'),
    { yPercent: -5, scale: 1.1 },
    {
      yPercent: 5,
      scale: 1.1,
      ease: 'none',
      scrollTrigger: { trigger: visual, start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );
  if (bloco) {
    gsap.fromTo(
      bloco,
      { yPercent: -14 },
      {
        yPercent: 16,
        ease: 'none',
        scrollTrigger: { trigger: visual, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  }
  const aspas = secao.querySelector('.profissional__aspas');
  if (aspas) {
    gsap.fromTo(
      aspas,
      { yPercent: 22, rotate: -6 },
      {
        yPercent: -18,
        rotate: 4,
        ease: 'none',
        scrollTrigger: { trigger: visual, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  }
}
