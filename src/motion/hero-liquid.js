// Gota líquida perolada do hero — Three.js com shader de SDF.
// Único elemento visual do palco do hero: carregada em qualquer largura com
// WebGL2. Em prefers-reduced-motion, renderiza um único frame parado.
// Se qualquer etapa falhar, o hero fica só com fundo e texto (sem fallback).

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform vec2 uMouse;
uniform float uAspect;

const vec3 C_OSSO   = vec3(0.953, 0.929, 0.890);
const vec3 C_ARGILA = vec3(0.851, 0.722, 0.651);
const vec3 C_VINHO  = vec3(0.353, 0.122, 0.165);
const vec3 C_CHAMP  = vec3(0.780, 0.643, 0.404);
const vec3 C_BRANCO = vec3(1.000, 0.976, 0.937);
const float ESCALA  = 1.38;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdGota(vec2 q, float t, vec2 m) {
  // leve inclinacao acompanhando o ponteiro + balanco lento
  q.x -= m.x * 0.055 * (0.25 - q.y) + 0.03 * sin(t * 0.5 + q.y * 2.2);
  // respiracao suave da metade superior
  float sopro = smoothstep(-0.35, 0.5, q.y);
  q += 0.02 * sopro * vec2(sin(q.y * 5.5 + t * 0.85), cos(q.x * 6.0 + t * 0.65));

  float corpo = length(q - vec2(0.0, 0.10 + 0.014 * sin(t * 0.8))) - 0.345;
  float meio  = length((q - vec2(0.0, -0.16)) * vec2(1.0, 0.92)) - 0.185;
  float ponta = length((q - vec2(0.0, -0.405 + 0.02 * sin(t * 1.05))) * vec2(1.0, 0.8)) - 0.06;
  float d = smin(corpo, meio, 0.17);
  d = smin(d, ponta, 0.15);
  return d;
}

vec2 gradiente(vec2 q, float t, vec2 m) {
  float e = 0.0035;
  float d = sdGota(q, t, m);
  return vec2(sdGota(q + vec2(e, 0.0), t, m) - d, sdGota(q + vec2(0.0, e), t, m) - d) / e;
}

void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  p.y += 0.015 * sin(uTime * 0.6); // flutuacao bem lenta

  float t = uTime;
  vec2 m = vec2(uMouse.x, uMouse.y * 0.7);
  vec2 q = p * ESCALA;

  float dq = sdGota(q, t, m);
  float d = dq / ESCALA; // distancia em unidades de tela
  float aa = 0.0045;

  float mask = smoothstep(aa, -aa, d);
  if (mask < 0.002) {
    float halo = smoothstep(0.085, 0.0, d) * smoothstep(0.0, 0.012, d) * 0.14;
    gl_FragColor = vec4(0.36, 0.25, 0.18, halo);
    return;
  }

  vec2 g = gradiente(q, t, m);
  float gm = length(g);
  vec2 gdir = gm > 0.0001 ? g / gm : vec2(0.0, 1.0);
  float centro = smoothstep(0.0, 0.19, -d);
  vec3 n = normalize(vec3(gdir * (1.0 - centro * 0.85), 0.28 + centro * 0.98));

  vec3 L = normalize(vec3(-0.56 + m.x * 0.38, 0.60 - m.y * 0.24, 0.55));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  float luz = clamp(dot(n, L) * 0.5 + 0.5, 0.0, 1.0);
  vec3 base = mix(C_ARGILA * 0.86, C_CHAMP, smoothstep(0.2, 0.86, luz));
  base = mix(base, C_OSSO, smoothstep(0.62, 1.0, luz) * 0.72);

  // vinho profundo nas bordas direita e inferior (luz atravessando a gota)
  float vinho = smoothstep(0.18, 0.92, n.x) * smoothstep(0.65, -0.1, n.y);
  vinho += smoothstep(0.45, -0.25, n.y) * smoothstep(0.0, 0.8, -n.x) * 0.45;
  base = mix(base, C_VINHO, clamp(vinho, 0.0, 0.74) * (1.0 - centro * 0.3));

  // lente interna: luz refratada concentrada na parte inferior
  float lente = exp(-dot(q - vec2(0.045, -0.24), q - vec2(0.045, -0.24)) * 17.0);
  base += C_BRANCO * lente * 0.46;
  float lente2 = exp(-dot(q - vec2(-0.07, 0.0), q - vec2(-0.07, 0.0)) * 26.0);
  base += vec3(1.0, 0.95, 0.86) * lente2 * 0.20;
  float pontaCalda = exp(-dot(q - vec2(0.012, -0.41), q - vec2(0.012, -0.41)) * 85.0);
  base += C_CHAMP * pontaCalda * 0.6;

  // fresnel nacarado
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3);
  vec3 cor = base + fres * mix(C_BRANCO, C_CHAMP, 0.4) * 0.6;

  // especular principal + secundario
  float spec = pow(max(dot(n, H), 0.0), 64.0);
  cor += C_BRANCO * spec * 1.4;
  vec3 H2 = normalize(vec3(0.55, -0.3, 0.78));
  float spec2 = pow(max(dot(n, H2), 0.0), 24.0);
  cor += vec3(1.0, 0.86, 0.76) * spec2 * 0.28;
  // brilho alongado da janela a esquerda
  float janela = pow(max(0.0, 1.0 - abs(n.x + 0.42) * 2.6), 3.0) * pow(max(n.y * 0.5 + 0.5, 0.0), 2.0) * (1.0 - centro * 0.4);
  cor += C_BRANCO * janela * 0.35;

  // iridescencia sutil de madreperola
  float iris = sin(n.x * 3.2 + n.y * 2.8 + t * 0.22 + luz * 3.6) * 0.5 + 0.5;
  cor += (mix(C_ARGILA, C_OSSO, iris) - vec3(0.85)) * 0.35 * fres;

  // contorno quente para separar do fundo claro
  float anel = smoothstep(-0.028, -0.006, d);
  cor = mix(cor, cor * vec3(0.78, 0.62, 0.55), anel * 0.45);

  gl_FragColor = vec4(clamp(cor, 0.0, 1.0), mask);
}
`;

function suportaWebGL2() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

export async function iniciarGotaLiquida({ container, palco, parado = false }) {
  if (!container || !palco || !suportaWebGL2()) return null;

  const THREE = await import('three');

  const canvas = document.createElement('canvas');
  canvas.className = 'hero__gota-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (erro) {
    console.warn('[Nácar] WebGL indisponível; o hero segue sem o elemento visual.', erro);
    return null;
  }

  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometria = new THREE.PlaneGeometry(2, 2);
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uAspect: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const malha = new THREE.Mesh(geometria, material);
  cena.add(malha);

  container.replaceChildren(canvas);

  const estado = {
    t: 0,
    mx: 0,
    my: 0,
    alvoX: 0,
    alvoY: 0,
    largura: 0,
    altura: 0,
    ativo: !document.hidden,
    visivel: true,
    destruido: false,
  };

  let rafId = 0;
  let ultimo = 0;

  const medir = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    if (w === estado.largura && h === estado.altura) return;
    estado.largura = w;
    estado.altura = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    uniforms.uAspect.value = w / h;
  };

  const desenhar = (agora) => {
    if (estado.destruido) return;
    rafId = requestAnimationFrame(desenhar);
    if (!estado.ativo || !estado.visivel) {
      ultimo = agora;
      return;
    }
    const dt = Math.min(0.05, (agora - ultimo) / 1000 || 0.016);
    ultimo = agora;
    estado.t += dt;
    estado.mx += (estado.alvoX - estado.mx) * 0.06;
    estado.my += (estado.alvoY - estado.my) * 0.06;
    uniforms.uTime.value = estado.t;
    uniforms.uMouse.value.set(estado.mx, estado.my);
    renderer.render(cena, camera);
  };

  const aoMoverPonteiro = (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((ev.clientY - r.top) / r.height) * 2 - 1;
    estado.alvoX = Math.max(-1, Math.min(1, nx)) * 0.9;
    estado.alvoY = Math.max(-1, Math.min(1, ny)) * 0.9;
  };

  const aoMudarVisibilidade = () => {
    estado.ativo = !document.hidden;
  };

  let observador = null;
  const observadorTamanho = new ResizeObserver(() => {
    if (estado.destruido) return;
    medir();
    if (parado) renderer.render(cena, camera);
  });

  let aoPerderContexto = null;
  const controlador = {
    destruir() {
      if (estado.destruido) return;
      estado.destruido = true;
      cancelAnimationFrame(rafId);
      observador?.disconnect();
      observadorTamanho.disconnect();
      window.removeEventListener('pointermove', aoMoverPonteiro);
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      if (aoPerderContexto) canvas.removeEventListener('webglcontextlost', aoPerderContexto);
      geometria.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
      palco.classList.remove('com-gota-3d');
    },
  };

  aoPerderContexto = (ev) => {
    ev.preventDefault();
    // Sem fallback: encerra a cena e deixa o hero só com fundo e texto
    controlador.destruir();
  };
  canvas.addEventListener('webglcontextlost', aoPerderContexto, false);

  // Renderiza e só consideramos pronto depois que o primeiro frame foi
  // efetivamente pintado (dois rAFs): o carregador aguarda esse sinal.
  try {
    medir();
    if (parado) {
      // Frame único e parado: sem loop, sem ponteiro, sem mudança de tempo
      uniforms.uTime.value = 0;
      uniforms.uMouse.value.set(0, 0);
    }
    renderer.render(cena, camera);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  } catch (erro) {
    controlador.destruir();
    throw erro;
  }
  if (estado.destruido) return null;

  palco.classList.add('com-gota-3d');
  observadorTamanho.observe(container);

  if (!parado) {
    observador = new IntersectionObserver(
      (entradas) => {
        estado.visivel = entradas[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    observador.observe(container);

    window.addEventListener('pointermove', aoMoverPonteiro, { passive: true });
    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    ultimo = performance.now();
    rafId = requestAnimationFrame(desenhar);
  }

  return controlador;
}
