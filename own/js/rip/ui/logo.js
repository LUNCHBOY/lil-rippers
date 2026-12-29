// LIL RIPPERS, in our own letters: a small stroke, a big stroke, and a top that spins on its tip on the big one.
import { ROLE } from '../../ui/shapes.js';
const [H, H2] = ROLE.hot,
  [B, B2] = ROLE.butter,
  [, , I] = ROLE.hot,
  [K, K2] = ROLE.cobalt,
  C = '#fff1d6';
/** a wide brush stroke with a dry right end: x to w, h high */
const stroke = (x, y, w, h, c, c2) => {
  const p = (a) => a.map(([q, r]) => `${x + (Math.abs(q) <= 1 ? q * (w - x) : w - x + q)} ${y + r * h}`).join('L'),
    end = [[-90, 0.01], [26, 0.08], [-34, 0.14], [58, 0.24], [-8, 0.31], [34, 0.43], [-46, 0.5], [14, 0.65], [-60, 0.74], [-22, 0.89], [-96, 0.96]]; // prettier-ignore
  return `<path d="M${p([[0, 0.04], [0.4, -0.02], ...end, [0.45, 1], [0, 0.955]])}Z" fill="${c}"/><path d="M${p([[0, 0.71], [0.5, 0.655], [-30, 0.58], ...end.slice(7), [0.45, 1], [0, 0.955]])}Z" fill="${c2}"/>`; // prettier-ignore
};
// the top is seen a little from above. What turns is only the pattern on it, sliding round behind its own outline
const teeth = Array.from({ length: 9 }, (_, i) => `<path d="M${-150 + i * 50} -40l26 0 -9 34 -26 0Z"/>`).join('');
const top = `<g class="spin"><g class="sway">
<path d="M-15 44 0 78 15 44Z" fill="${C}"/><path d="M3 44 0 78 15 44Z" fill="#d9c2df"/>
<path d="M-46 18H46L22 50H-22Z" fill="${K}"/><path d="M14 18H46L22 50H4Z" fill="${K2}"/>
<clipPath id="lr-c"><path d="M-92 -16C-92 -36 92 -36 92 -16L84 14C60 30 -60 30 -84 14Z"/></clipPath>
<g clip-path="url(#lr-c)"><path d="M-99 -60H99V60H-99Z" fill="${B}"/><g class="run" fill="${H}">${teeth}</g><path d="M-99 4C-40 24 40 22 99 -4V60H-99Z" fill="${B2}" style="mix-blend-mode:multiply"/><path d="M40 -60H99V60H22Z" fill="${B2}" opacity=".55"/></g>
<ellipse cy="-17" rx="92" ry="17" fill="#ffe7a6"/><ellipse cy="-19" rx="54" ry="11" fill="${H2}"/>
<path d="M-40 -20C-38 -50 -20 -62 0 -62 20 -62 38 -50 40 -20 24 -11 -24 -11 -40 -20Z" fill="${H}"/><path d="M14 -60C30 -54 38 -42 40 -20 32 -15 20 -13 8 -13 20 -26 22 -44 14 -60Z" fill="${H2}"/><path d="M-27 -30C-25 -44 -18 -51 -8 -54L-6 -47C-13 -45 -17 -38 -18 -28Z" fill="#fff"/>
</g></g>`;
export const logo = () => `<svg class="logo" viewBox="0 0 1000 430" role="img" aria-label="Lil Rippers">
<g transform="translate(0 88) rotate(-4.6)">
${stroke(-60, 6, 372, 124, I, '#141133')}${stroke(-60, 122, 872, 214, H, H2)}
<g fill="${C}" font-family="Risky Split">
<clipPath id="lu"><path d="M-99 -99H1300V72H-99ZM-99 128H1300V237H-99Z"/></clipPath><clipPath id="ld"><path d="M-99 72H1300V128H-99ZM-99 237H1300V500H-99Z"/></clipPath>
<g class="up"><g clip-path="url(#lu)"><text x="82" y="116" font-size="126">Lil</text><text x="78" y="312" font-size="176" textLength="786">Rippers</text></g></g>
<g class="dn"><g clip-path="url(#ld)"><text x="82" y="116" font-size="126">Lil</text><text x="78" y="312" font-size="176" textLength="786">Rippers</text></g></g>
</g>
<g class="land"><g transform="translate(560 44) rotate(8)">${top}</g></g>
</g></svg>`;
