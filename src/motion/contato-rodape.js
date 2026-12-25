import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarPalavras, revelarEntrada } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

export function motionContatoRodape({ desktop }) {
  const contato = document.querySelector('[data-contato]');
  if (contato) {
    revelarPalavras(contato.querySelector('.contato__titulo'), {
      gatilho: contato,
      start: 'top 62%',
      stagger: 0.05,
    });
    revelarEntrada(contato.querySelectorAll('.contato__texto, .contato__acoes'), {
      gatilho: contato,
      start: 'top 56%',
      y: 22,
      stagger: 0.1,
    });
    revelarEntrada(contato.querySelectorAll('.contato__dado'), {
      gatilho: contato.querySelector('.contato__dados'),
      start: 'top 72%',
      y: 18,
      stagger: 0.07,
    });
    revelarEntrada(contato.querySelector('.contato__selo'), {
      gatilho: contato.querySelector('.contato__selo'),
      start: 'top 80%',
      y: 18,
      duracao: 1,
    });

    if (desktop) {
      const brilho = contato.querySelector('[data-contato-brilho]');
      if (brilho) {
        gsap.fromTo(
          brilho,
          { yPercent: -16, xPercent: -4 },
          {
            yPercent: 18,
            xPercent: 5,
            ease: 'none',
            scrollTrigger: { trigger: contato, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      }
    }
  }

  const rodape = document.querySelector('[data-rodape]');
  if (rodape) {
    const letras = rodape.querySelectorAll('[data-rodape-letra]');
    revelarEntrada(rodape.querySelectorAll('.rodape__coluna'), {
      gatilho: rodape.querySelector('.rodape__colunas'),
      start: 'top 88%',
      y: 22,
      stagger: 0.1,
    });
    revelarEntrada(rodape.querySelector('.rodape__marca'), {
      gatilho: rodape.querySelector('.rodape__topo'),
      start: 'top 82%',
      y: 22,
      duracao: 0.9,
    });
    revelarEntrada(rodape.querySelector('.rodape__base'), {
      gatilho: rodape.querySelector('.rodape__base'),
      start: 'top 95%',
      y: 14,
      duracao: 0.8,
    });
    if (letras.length) {
      gsap.fromTo(
        letras,
        { yPercent: 112 },
        {
          yPercent: 0,
          duration: 1.25,
          ease: 'expo.out',
          stagger: 0.07,
          scrollTrigger: { trigger: rodape.querySelector('[data-rodape-palavra]'), start: 'top 90%', once: true },
        },
      );
    }
  }
}
