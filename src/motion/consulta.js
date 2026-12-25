import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revelarEntrada, revelarClip } from './reveals.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Como funciona a consulta:
 * - Desktop (pin disponível): palco sticky por 400svh; as 4 etapas trocam no
 *   mesmo lugar com scrub, imagens entram por wipe (clip-path) e a linha de
 *   progresso preenche. Sem pin do GSAP: o sticky natural não prende o scroll.
 * - Mobile/tablet/reduce: lista vertical de etapas com revelações leves.
 */
export function motionConsulta({ pin }) {
  const secao = document.querySelector('[data-consulta]');
  if (!secao) return;

  if (!pin) {
    secao.querySelectorAll('[data-consulta-m-etapa]').forEach((etapa, i) => {
      revelarEntrada(etapa.querySelector('.consulta-m__cabeca'), {
        gatilho: etapa,
        start: 'top 82%',
        y: 18,
        duracao: 0.7,
      });
      revelarEntrada(etapa.querySelectorAll('.consulta-m__titulo, .consulta-m__texto, .consulta-m__pontos'), {
        gatilho: etapa,
        start: 'top 80%',
        y: 18,
        stagger: 0.07,
        duracao: 0.75,
      });
      revelarClip(etapa.querySelector('.consulta-m__moldura'), {
        gatilho: etapa,
        start: 'top 76%',
        duracao: 1.05,
        direcao: i % 2 === 0 ? 'baixo' : 'direita',
      });
    });
    return;
  }

  const palco = secao.querySelector('[data-consulta-desktop]');
  const etapas = Array.from(palco.querySelectorAll('[data-consulta-etapa]'));
  const imagens = Array.from(palco.querySelectorAll('[data-consulta-img]'));
  const nos = Array.from(palco.querySelectorAll('[data-consulta-no]'));
  const fill = palco.querySelector('[data-consulta-fill]');
  if (etapas.length < 2 || imagens.length !== etapas.length) return;

  const total = etapas.length; // 4 unidades de linha do tempo
  const origens = ['', 'inset(0% 0% 0% 100%)', 'inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 100%)'];

  gsap.set(etapas.slice(1), { autoAlpha: 0, yPercent: 22 });
  imagens.forEach((img, i) => {
    if (i > 0) gsap.set(img, { clipPath: origens[i] || origens[1], scale: 1.05 });
  });

  // Os nós acendem no início de cada transição de texto (unidades 0,75 / 1,75 / 2,75
  // de 4). A linha preenche de um nó ao seguinte, chegando em cada nó exatamente
  // quando ele acende — assim nó ativo, texto e imagem contam a mesma etapa.
  const limites = [0, 0.75, 1.75, 2.75];
  let ativo = -1;
  const aplicar = (self) => {
    const u = self.progress * total;
    const indice = Math.min(total - 1, Math.max(0, Math.floor(u + 0.25)));
    if (indice !== ativo) {
      ativo = indice;
      nos.forEach((no, i) => no.classList.toggle('ativo', i === ativo));
    }
    if (!fill) return;
    let fracao = 1;
    if (indice < total - 1) {
      const inicio = limites[indice];
      const fim = limites[indice + 1];
      const dentro = Math.max(0, Math.min(1, (u - inicio) / (fim - inicio)));
      fracao = (indice + dentro) / (total - 1);
    }
    fill.style.transform = `scaleX(${fracao.toFixed(4)})`;
  };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: secao,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      invalidateOnRefresh: true,
      onUpdate: aplicar,
      onRefresh: aplicar,
    },
  });

  for (let i = 1; i < total; i += 1) {
    const inicio = i - 0.3;
    tl.to(etapas[i - 1], { yPercent: -22, autoAlpha: 0, duration: 0.34, ease: 'power1.in' }, inicio)
      .fromTo(
        etapas[i],
        { yPercent: 22, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.48, ease: 'power3.out' },
        inicio + 0.14,
      )
      .to(imagens[i - 1], { autoAlpha: 0, scale: 1.035, duration: 0.36, ease: 'power1.in' }, inicio)
      .fromTo(
        imagens[i],
        { clipPath: origens[i] || origens[1], scale: 1.05 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.58, ease: 'power2.inOut' },
        inicio + 0.04,
      );
  }

  // Garante duração total de exatamente `total` unidades
  tl.set({}, {}, total);
  if (tl.scrollTrigger) aplicar(tl.scrollTrigger);
}
