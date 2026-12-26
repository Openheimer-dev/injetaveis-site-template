// ============================================================================
//  Arte vetorial da gota do hero — Nácar
// ----------------------------------------------------------------------------
//  Substitui a antiga imagem de fallback: é desenhada em SVG + CSS, com a
//  paleta vinda das variáveis do site. Fica visível de imediato e permanece
//  como base sempre que o WebGL não roda (mobile, reduced motion, efeito
//  desligado, sem WebGL2 ou falha do shader). Quando a cena Three.js entra,
//  a arte some por trás do canvas já renderizado, sem vazio nem piscada.
// ============================================================================

const FORMA =
  'M320 56 C320 56 174 300 174 454 C174 548 238 632 320 632 C402 632 466 548 466 454 C466 300 320 56 320 56 Z';

export function arteGotaHtml() {
  return `
    <svg class="hero__gota-svg" viewBox="0 0 640 760" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hg-halo" cx="50%" cy="44%" r="52%">
          <stop offset="0" stop-color="var(--papel)" stop-opacity=".96"/>
          <stop offset=".58" stop-color="var(--papel)" stop-opacity=".42"/>
          <stop offset="1" stop-color="var(--papel)" stop-opacity="0"/>
        </radialGradient>

        <radialGradient id="hg-sombra" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="var(--tinta)" stop-opacity=".3"/>
          <stop offset=".55" stop-color="var(--tinta)" stop-opacity=".12"/>
          <stop offset="1" stop-color="var(--tinta)" stop-opacity="0"/>
        </radialGradient>

        <linearGradient id="hg-corpo" x1="24%" y1="8%" x2="82%" y2="96%">
          <stop offset="0" stop-color="var(--papel)"/>
          <stop offset=".34" stop-color="var(--areia)"/>
          <stop offset=".68" stop-color="var(--argila)"/>
          <stop offset="1" stop-color="var(--vinho)"/>
        </linearGradient>

        <radialGradient id="hg-luz" cx="38%" cy="26%" r="60%">
          <stop offset="0" stop-color="var(--papel)" stop-opacity=".96"/>
          <stop offset=".52" stop-color="var(--papel)" stop-opacity=".34"/>
          <stop offset="1" stop-color="var(--papel)" stop-opacity="0"/>
        </radialGradient>

        <radialGradient id="hg-vinho" cx="72%" cy="74%" r="58%">
          <stop offset="0" stop-color="var(--vinho)" stop-opacity=".72"/>
          <stop offset=".58" stop-color="var(--vinho)" stop-opacity=".24"/>
          <stop offset="1" stop-color="var(--vinho)" stop-opacity="0"/>
        </radialGradient>

        <radialGradient id="hg-champanhe" cx="48%" cy="56%" r="50%">
          <stop offset="0" stop-color="var(--champanhe)" stop-opacity=".52"/>
          <stop offset="1" stop-color="var(--champanhe)" stop-opacity="0"/>
        </radialGradient>

        <clipPath id="hg-recorte">
          <path d="${FORMA}"/>
        </clipPath>

        <filter id="hg-blur-lg" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="18"/>
        </filter>
        <filter id="hg-blur-md" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8"/>
        </filter>
        <filter id="hg-blur-sm" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3"/>
        </filter>
      </defs>

      <ellipse cx="320" cy="372" rx="292" ry="318" fill="url(#hg-halo)"/>
      <circle cx="320" cy="396" r="292" fill="none" stroke="var(--champanhe)" stroke-opacity=".34" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="1 13"/>
      <circle cx="320" cy="396" r="244" fill="none" stroke="var(--vinho)" stroke-opacity=".1" stroke-width="1"/>

      <ellipse class="hero__gota-sombra-svg" cx="322" cy="690" rx="156" ry="28" fill="url(#hg-sombra)"/>

      <g class="hero__gota-corpo" transform="rotate(-3 320 390)">
        <g clip-path="url(#hg-recorte)">
          <path d="${FORMA}" fill="url(#hg-corpo)"/>
          <ellipse cx="428" cy="520" rx="160" ry="180" fill="url(#hg-vinho)"/>
          <ellipse cx="298" cy="520" rx="112" ry="138" fill="url(#hg-champanhe)" opacity=".9"/>
          <ellipse cx="320" cy="616" rx="126" ry="56" fill="var(--vinho)" opacity=".22" filter="url(#hg-blur-lg)"/>
          <ellipse cx="308" cy="424" rx="170" ry="216" fill="url(#hg-luz)" opacity=".58"/>

          <path d="M218 420 C226 334 264 242 304 158" fill="none" stroke="var(--papel)" stroke-width="18" stroke-linecap="round" opacity=".55" filter="url(#hg-blur-md)"/>
          <path d="M230 402 C240 330 272 253 302 188" fill="none" stroke="var(--papel)" stroke-width="6" stroke-linecap="round" opacity=".88"/>
          <ellipse cx="408" cy="414" rx="18" ry="54" transform="rotate(24 408 414)" fill="var(--papel)" opacity=".38" filter="url(#hg-blur-md)"/>
          <ellipse cx="344" cy="574" rx="58" ry="36" fill="var(--champanhe)" opacity=".34" filter="url(#hg-blur-md)"/>
          <circle cx="258" cy="302" r="13" fill="var(--papel)" opacity=".82" filter="url(#hg-blur-sm)"/>
          <circle cx="253" cy="294" r="5" fill="var(--papel)" opacity=".95"/>
          <path d="M286 594 C350 612 402 590 438 546" fill="none" stroke="var(--champanhe)" stroke-opacity=".42" stroke-width="3" stroke-linecap="round" filter="url(#hg-blur-sm)"/>
        </g>

        <path d="${FORMA}" fill="none" stroke="var(--vinho)" stroke-opacity=".3" stroke-width="2.2"/>
        <path d="M214 512 C226 560 250 600 284 624" fill="none" stroke="var(--papel)" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
      </g>

      <g class="hero__gota-brilhos">
        <circle cx="118" cy="252" r="7" fill="var(--champanhe)" opacity=".55"/>
        <circle cx="526" cy="348" r="4.5" fill="var(--vinho)" opacity=".36"/>
        <circle cx="492" cy="584" r="6" fill="var(--champanhe)" opacity=".45"/>
        <circle cx="148" cy="560" r="3.5" fill="var(--papel)" opacity=".78"/>
      </g>
    </svg>`;
}
