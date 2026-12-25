import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarPalavras, revelarEntrada, revelarClip } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

export function motionGaleria({ desktop }) {
  const secao = document.querySelector('[data-galeria]');
  if (!secao) return;

  const grade = secao.querySelector('[data-galeria-grade]');
  const itens = Array.from(secao.querySelectorAll('[data-galeria-item]'));

  revelarPalavras(secao.querySelector('.galeria__cabeca-titulo .display'), {
    gatilho: secao.querySelector('.galeria__cabeca'),
    start: 'top 80%',
  });
  revelarEntrada(secao.querySelectorAll('.galeria__cabeca-texto > *'), {
    gatilho: secao.querySelector('.galeria__cabeca-texto'),
    start: 'top 84%',
    y: 18,
    stagger: 0.1,
  });

  revelarClip(
    itens.map((item) => item.querySelector('[data-galeria-abrir]')),
    { gatilho: grade, start: 'top 82%', stagger: 0.1, duracao: 1.15 },
  );
  revelarEntrada(
    itens.map((item) => item.querySelector('.galeria__legenda')),
    { gatilho: grade, start: 'top 78%', y: 16, stagger: 0.1, duracao: 0.75 },
  );

  if (!desktop) return;

  // Parallax vertical das fotos dentro das molduras (direções alternadas)
  itens.forEach((item, i) => {
    const picture = item.querySelector('picture');
    if (!picture) return;
    const sinal = i % 2 === 0 ? 1 : -1;
    gsap.fromTo(
      picture,
      { yPercent: -3.6 * sinal, scale: 1.1 },
      {
        yPercent: 3.6 * sinal,
        scale: 1.1,
        ease: 'none',
        scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  });
}
