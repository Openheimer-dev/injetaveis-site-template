import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarPalavras, revelarEntrada, revelarClip } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

export function motionSobre({ desktop }) {
  const secao = document.querySelector('[data-sobre]');
  if (!secao) return;

  const conteudo = secao.querySelector('.sobre__conteudo');
  const visual = secao.querySelector('.sobre__visual');
  const figPrincipal = secao.querySelector('.sobre__figura--principal');
  const figSecundaria = secao.querySelector('.sobre__figura--secundaria');
  const marcaFundo = secao.querySelector('[data-sobre-fundo]');

  // Revelações (todos os tamanhos)
  revelarPalavras(conteudo.querySelector('.display'), { gatilho: conteudo, start: 'top 80%' });
  revelarEntrada(secao.querySelectorAll('.sobre__paragrafo'), {
    gatilho: secao.querySelector('.sobre__textos'),
    start: 'top 84%',
    y: 22,
    stagger: 0.12,
  });
  revelarEntrada(secao.querySelectorAll('.sobre__principio'), {
    gatilho: secao.querySelector('.sobre__principios'),
    start: 'top 88%',
    y: 20,
    stagger: 0.09,
  });
  revelarClip(figPrincipal, { gatilho: visual, direcao: 'baixo', start: 'top 86%', duracao: 1.2 });
  revelarClip(figSecundaria, { gatilho: figSecundaria, direcao: 'esquerda', start: 'top 94%', duracao: 1.1 });
  revelarEntrada(secao.querySelectorAll('.sobre__legendas p'), {
    gatilho: secao.querySelector('.sobre__legendas'),
    start: 'top 96%',
    y: 12,
    stagger: 0.1,
    duracao: 0.7,
  });

  if (!desktop) return;

  // Parallax das imagens dentro das molduras (sentidos opostos) + palavra ao fundo
  gsap.fromTo(
    figPrincipal.querySelector('img'),
    { yPercent: -5, scale: 1.12 },
    {
      yPercent: 5,
      scale: 1.12,
      ease: 'none',
      scrollTrigger: { trigger: visual, start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );
  gsap.fromTo(
    figSecundaria.querySelector('img'),
    { yPercent: 5, scale: 1.12 },
    {
      yPercent: -5,
      scale: 1.12,
      ease: 'none',
      scrollTrigger: { trigger: visual, start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );
  if (marcaFundo) {
    gsap.fromTo(
      marcaFundo,
      { xPercent: 7 },
      {
        xPercent: -7,
        ease: 'none',
        scrollTrigger: { trigger: secao, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  }
}
