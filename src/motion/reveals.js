import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function paraLista(valor) {
  if (!valor) return [];
  if (typeof valor === 'string') return Array.from(document.querySelectorAll(valor));
  if (valor instanceof Element) return [valor];
  return Array.from(valor);
}

/** Revela as palavras de um título (.palavra dentro de máscaras), uma vez. */
export function revelarPalavras(escopo, opcoes = {}) {
  const { gatilho = null, start = 'top 82%', stagger = 0.045, duracao = 1.05 } = opcoes;
  const alvo = escopo instanceof Element ? escopo : document.querySelector(escopo);
  if (!alvo) return;
  const palavras = alvo.querySelectorAll('.palavra');
  if (!palavras.length) return;
  gsap.fromTo(
    palavras,
    { yPercent: 116 },
    {
      yPercent: 0,
      duration: duracao,
      ease: 'expo.out',
      stagger,
      scrollTrigger: { trigger: gatilho || alvo, start, once: true },
    },
  );
}

/** Revela um ou mais elementos com subida leve + fade, uma vez. */
export function revelarEntrada(elementos, opcoes = {}) {
  const { gatilho = null, start = 'top 84%', y = 26, stagger = 0.08, duracao = 0.85 } = opcoes;
  const lista = paraLista(elementos);
  if (!lista.length) return;
  gsap.fromTo(
    lista,
    { y, autoAlpha: 0 },
    {
      y: 0,
      autoAlpha: 1,
      duration: duracao,
      ease: 'power3.out',
      stagger,
      scrollTrigger: { trigger: gatilho || lista[0], start, once: true },
    },
  );
}

const ORIGENS = {
  baixo: 'inset(100% 0% 0% 0%)',
  cima: 'inset(0% 0% 100% 0%)',
  esquerda: 'inset(0% 100% 0% 0%)',
  direita: 'inset(0% 0% 0% 100%)',
};

/** Revela molduras de imagem com clip-path (abre de baixo para cima por padrão). */
export function revelarClip(elementos, opcoes = {}) {
  const { direcao = 'baixo', gatilho = null, start = 'top 86%', stagger = 0, duracao = 1.15 } = opcoes;
  const lista = paraLista(elementos);
  if (!lista.length) return;
  gsap.fromTo(
    lista,
    { clipPath: ORIGENS[direcao] || ORIGENS.baixo },
    {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: duracao,
      ease: 'power3.inOut',
      stagger,
      scrollTrigger: { trigger: gatilho || lista[0], start, once: true },
    },
  );
}

/** Desenha fios horizontais (scaleX 0 → 1), uma vez. */
export function desenharFios(elementos, opcoes = {}) {
  const { gatilho = null, start = 'top 85%', stagger = 0.08, duracao = 1 } = opcoes;
  const lista = paraLista(elementos);
  if (!lista.length) return;
  gsap.fromTo(lista, { scaleX: 0 }, {
    scaleX: 1,
    duration: duracao,
    ease: 'power3.out',
    stagger,
    scrollTrigger: { trigger: gatilho || lista[0], start, once: true },
  });
}

/** Parallax vertical simples de imagens em uma moldura com folga (ver CSS .img-folga). */
export function parallaxVertical(elementos, opcoes = {}) {
  const { gatilho = null, forca = 5, start = 'top bottom', end = 'bottom top', alternar = false } = opcoes;
  const lista = paraLista(elementos);
  lista.forEach((el, i) => {
    const sinal = alternar && i % 2 === 1 ? -1 : 1;
    gsap.fromTo(
      el,
      { yPercent: -forca * sinal },
      {
        yPercent: forca * sinal,
        ease: 'none',
        scrollTrigger: { trigger: gatilho || el.closest('figure, button, div') || el, start, end, scrub: true },
      },
    );
  });
}

/** Parallax horizontal simples (xPercent) com scrub. */
export function parallaxHorizontal(elementos, opcoes = {}) {
  const { gatilho = null, forca = 4, start = 'top bottom', end = 'bottom top' } = opcoes;
  const lista = paraLista(elementos);
  lista.forEach((el) => {
    gsap.fromTo(
      el,
      { xPercent: -forca },
      {
        xPercent: forca,
        ease: 'none',
        scrollTrigger: { trigger: gatilho || el.parentElement || el, start, end, scrub: true },
      },
    );
  });
}
