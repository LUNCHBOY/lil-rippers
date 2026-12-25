// What a city gives you to keep: the ink of its stamp, a sticker and a small charm for the cord. SVG text, 200 x 200, in the middle of the page.
//   stamp(id, colour?)  sticker(id)  charm(id)  ticket()  sheet() all of them
// A stamp is one ink on paper: only shapes and gaps. Its letters are our own font, so it must stand in the page, not in an <img>.
import { ball, line, path, poly, put, rect, svg } from './draw.js';
import { PLACE } from './cities.js';
const word = (c, x, y, size, t, more = '') =>
    `<text fill="${c}" x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="Risky,'Arial Black',sans-serif"${more}>${t}</text>`,
  round = (c, id, r, size, t, top = 1) =>
    `<path id="${id}" fill="none" d="${top ? `M${-r} 0A${r} ${r} 0 0 1 ${r} 0` : `M${-r} 0A${r} ${r} 0 0 0 ${r} 0`}"/><text fill="${c}" font-size="${size}" text-anchor="middle" letter-spacing="2" font-family="Risky,'Arial Black',sans-serif"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`,
  ringOf = (c, w, r) => `<circle fill="none" stroke="${c}" stroke-width="${w}" r="${r}"/>`,
  /** the dry places of a stamp: thin strokes where the ink did not take. The same ones every time */
  dryOf = (l) => l.map((d) => `<path fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" d="${d}"/>`).join(''); // prettier-ignore
let n = 0;
const INK = {
  // round: a dahlia over the roofs
  mexico: (c, k) => [
    ringOf(c, 6, 90),
    ringOf(c, 2.5, 82),
    round(c, k + 'a', 63, 14.5, 'Ciudad de México'),
    [...Array(12)].map((_, i) => put(0, -8, i * 30, 1, path(c, 'M0 -13C-9 -22 -8 -34 0 -44C8 -34 9 -22 0 -13Z'))), // a dahlia, the flower of the country
    [...Array(6)].map((_, i) => put(0, -8, i * 60 + 15, 1, path(c, 'M0 -2C-4 -5 -4 -9 0 -12C4 -9 4 -5 0 -2Z'))),
    path(c, 'M-62 52V42H-46V32H-30V42H-18V30L-6 24H8L20 32V42H34V28H48V42H62V52C36 86 -36 86 -62 52Z'),
  ],
  // six sides, as in a honeycomb: the mountain and the first stars
  orem: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" d="M0 -92L80 -46V46L0 92L-80 46V-46Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" d="M0 -81L70 -40V40L0 81L-70 40V-40Z"/>`,
    path(c, 'M-62 26L-34 -8L-24 -2L-4 -34L6 -26L16 -36L34 -10L44 -14L62 12V26ZM-24 6L-30 14L-20 18ZM0 -20L-8 -4L2 2L8 -10ZM18 -22L14 -8L24 -2L26 -10Z', ' fill-rule="evenodd"'), // prettier-ignore
    [[-36, -34, 5], [36, -38, 6], [0, -58, 7]].map(([x, y, r]) => path(c, `M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z`)), // prettier-ignore
    word(c, 0, 46, 23, 'Orem'),
    word(c, 0, 60, 11, 'Utah'),
  ],
  // lying: sun, wave, tower
  malibu: (c, k) => [
    `<rect fill="none" stroke="${c}" stroke-width="7" x="-93" y="-66" width="186" height="132" rx="44"/>`,
    `<rect fill="none" stroke="${c}" stroke-width="2.500" x="-84" y="-57" width="168" height="114" rx="36"/>`,
    path(c, 'M-34 6A24 24 0 0 1 14 6Z'),
    [-60, -36, -12, 12].map((a) => put(-10, 6, a - 24 + 48 * 0, 1, rect(c, -2, -40, 4, 10, 2))),
    path(c, 'M-76 14C-62 4 -52 4 -40 12C-28 20 -18 20 -6 12C6 4 16 4 28 12C40 20 50 20 62 12L76 6V18C60 30 46 30 30 22C18 14 8 16 -4 22C-18 30 -30 30 -42 22C-54 14 -64 18 -76 26Z'), // prettier-ignore
    path(c, 'M32 -34H64L68 -27H28ZM34 -24H62V-6H66V-2H30V-6H34ZM40 -20V-10H50V-20Z', ' fill-rule="evenodd"'),
    word(c, 0, 48, 25, 'Malibu'),
  ],
  // standing, with a pointed top like a door in the rock
  anatolia: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" d="M-70 90V-24C-66 -62 -30 -84 0 -94C30 -84 66 -62 70 -24V90Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="M-61 81V-22C-57 -54 -26 -74 0 -83C26 -74 57 -54 61 -22V81Z"/>`,
    path(c, 'M0 14C-9 4 -26 -6 -26 -28C-26 -46 -14 -56 0 -56C14 -56 26 -46 26 -28C26 -6 9 4 0 14ZM-6 -50C-16 -34 -12 -8 -2 6C-6 -14 -6 -34 -6 -50ZM8 -50C10 -32 8 -12 4 5C14 -10 18 -34 8 -50Z', ' fill-rule="evenodd"'), // prettier-ignore
    rect(c, -5, 18, 10, 8, 1),
    path(c, 'M-55 52C-50 36 -46 22 -42 12L-32 13C-28 24 -26 36 -22 46C-18 36 -14 34 -12 32L-6 33C-2 40 2 46 6 48C14 38 20 22 24 10L35 9C40 24 48 40 55 52ZM-40 38V48H-34V38ZM27 28V38H33V28Z', ' fill-rule="evenodd"'), // prettier-ignore
    word(c, 0, 70, 14.5, 'Kapadokya'),
  ],
};
const DRY = {
  mexico: dryOf(['M-88 34L-60 20', 'M52 -76L70 -52', 'M20 66L58 58']),
  orem: dryOf(['M-84 -20L-58 -26', 'M44 66L74 34', 'M-84 34L-60 24']),
  malibu: dryOf(['M-90 -10L-70 -16', 'M50 58L82 34', 'M-20 -62L8 -58']),
  anatolia: dryOf(['M-74 40L-54 34', 'M44 -56L66 -30', 'M20 84L56 78']),
};
export function stamp(id, colour = PLACE[id].colour) {
  const k = 'st' + ++n;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ink" viewBox="-100 -100 200 200" width="200" height="200" aria-hidden="true"><mask id="${k}m" maskUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200"><rect x="-100" y="-100" width="200" height="200" fill="#ffffff"/>${DRY[id]}</mask><g mask="url(#${k}m)">${INK[id](colour, k).flat(9).join('')}</g></svg>`; // prettier-ignore
}
const round2 = (a, s) => [ball('#fffaf0', 100, 100, 92), ball(a, 100, 100, 82), s];
const STICKER = {
  // sweet bread from the bakery, a shell of sugar on it
  mexico: round2('#8fe3cf', [ball('#b9603c', 100, 112, 60, 48), ball('#e8955a', 100, 106, 60, 48), path('#f49ab4', 'M46 104C44 70 74 54 100 54C126 54 156 70 154 104C142 118 58 118 46 104Z'), path('#ffc6d2', 'M46 104C44 70 74 54 100 54C96 66 60 78 46 104Z'), [[-1, 30], [-0.5, 15], [0, 0], [0.5, -15], [1, -30]].map(([i]) => line('#d9688c', 5, `M100 56C${100 + i * 30} 66 ${100 + i * 50} 84 ${100 + i * 46} 112`))]), // prettier-ignore
  // a pretzel
  orem: round2('#ffd56b', [line('#8a3f2a', 24, 'M66 142L122 92C142 72 128 50 110 54C96 58 100 78 100 90C100 78 104 58 90 54C72 50 58 72 78 92L134 142'), line('#c9693a', 18, 'M66 138L122 88C142 68 128 46 110 50C96 54 100 74 100 86C100 74 104 54 90 50C72 46 58 68 78 88L134 138'), [[76, 60], [124, 62], [100, 104], [84, 120], [118, 122], [112, 84]].map(([x, y]) => rect('#fffaf0', x - 3, y - 3, 7, 7, 1.5))]), // prettier-ignore
  // the wave
  malibu: round2('#ffcf73', [ball('#fff3b8', 132, 66, 20), path('#1f8fc0', 'M20 120C40 60 100 44 136 80C120 74 106 82 108 96C112 116 150 122 181 112A82 82 0 0 1 24 132Z'), path('#57c8d8', 'M20 120C40 60 100 44 136 80C104 62 60 84 50 160A82 82 0 0 1 20 120Z'), path('#fffaf0', 'M60 78C84 50 124 56 140 84C132 78 124 80 122 86C116 78 108 78 104 84C98 74 78 70 60 78Z')]), // prettier-ignore
  // a balloon
  anatolia: round2('#c9b3ee', [path('#f2552c', 'M100 142C88 124 52 104 52 72C52 46 74 32 100 32C126 32 148 46 148 72C148 104 112 124 100 142Z'), path('#ffd56b', 'M84 34C68 58 74 110 97 139H103C126 110 132 58 116 34C106 31 94 31 84 34Z'), path('#c22a4a', 'M116 34C136 40 148 54 148 72C148 104 112 124 100 142C126 110 132 58 116 34Z'), line('#6b3a57', 3, 'M91 134L94 150M109 134L106 150'), path('#a5603f', 'M90 149H110L107 166H93Z')]), // prettier-ignore
};
export const sticker = (id) => svg(200, 200, STICKER[id], 'stk');
const loop = line('#ffd56b', 7, 'M100 40V26') + `<circle fill="none" stroke="#f7a63f" stroke-width="7" cx="100" cy="18" r="12"/>`; // prettier-ignore
const CHARM = {
  // a jacaranda blossom
  mexico: [loop, path('#7d55c4', 'M84 40H116C120 70 118 92 128 112L148 126C152 146 138 158 126 154C122 172 104 180 98 166C88 178 70 170 72 154C58 156 48 140 56 126L72 112C82 92 80 70 84 40Z'), path('#a77be0', 'M84 40H102C104 80 100 108 108 130C116 146 106 152 98 166C88 178 70 170 72 154C58 156 48 140 56 126L72 112C82 92 80 70 84 40Z'), path('#d3b6f7', 'M90 46H97C98 80 92 104 80 122C86 100 90 76 90 46Z'), ball('#5b3a9c', 100, 136, 13, 9)], // prettier-ignore
  // a snow crystal
  orem: [loop, [0, 60, 120, 180, 240, 300].map((a) => put(100, 106, a, 1, poly('#a9c8f4', -6, 0, -6, -56, 0, -66, 6, -56, 6, 0), poly('#dceafb', -6, 0, -6, -56, 0, -66, 0, 0), poly('#a9c8f4', 0, -30, 20, -46, 24, -38, 0, -18), poly('#dceafb', 0, -30, -20, -46, -24, -38, 0, -18))), ball('#ffffff', 100, 106, 10)], // prettier-ignore
  // a scallop
  malibu: [loop, path('#e0604f', 'M100 46C140 44 168 84 160 118C152 142 128 156 116 160L122 176H78L84 160C72 156 48 142 40 118C32 84 60 44 100 46Z'), path('#ff9a7a', 'M100 46C140 44 160 84 152 114C140 138 118 150 100 154C82 150 60 138 48 114C38 84 60 44 100 46Z'), [-46, -23, 0, 23, 46].map((x) => line('#e0604f', 5, `M100 150L${100 + x} ${64 + Math.abs(x) * 0.45}`)), path('#ffc6a8', 'M84 160H116L120 172H80Z')], // prettier-ignore
  // tea in its small glass
  anatolia: [loop, path('#dff0f4', 'M66 44H134C132 74 116 84 116 102C116 122 136 128 132 158H68C64 128 84 122 84 102C84 84 68 74 66 44Z'), path('#c2362f', 'M69 62H131C126 82 116 88 116 102C116 122 134 128 131 152H69C66 128 84 122 84 102C84 88 74 82 69 62Z'), path('#e8604a', 'M69 62H92C88 84 92 90 92 104C92 124 80 130 82 152H69C66 128 84 122 84 102C84 88 74 82 69 62Z'), ball('#fffaf0', 100, 164, 52, 13), ball('#ead3df', 100, 161, 34, 6), ball('#dff0f4', 100, 158, 32, 5)], // prettier-ignore
};
export const charm = (id) => svg(200, 200, CHARM[id], 'chm');
/** a ticket: two halves and a line to tear along, a small top on it */
export const ticket = (cls = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="tkt ${cls}" viewBox="0 0 120 64" aria-hidden="true">${path('#ffd56b', 'M4 4H116V24A8 8 0 0 0 116 40V60H4V40A8 8 0 0 0 4 24Z')}${path('#f7a63f', 'M4 46L116 38V40V60H4Z')}${line('#1e1b45', 3, 'M84 9V13M84 20V24M84 31V35M84 42V46M84 52V56')}${put(44, 34, -8, 0.9, poly('#1e1b45', -26, -9, 26, -9, 19, 3, -19, 3), poly('#1e1b45', -10, 5, 10, 5, 0, 20), poly('#1e1b45', -6, -20, 6, -20, 8, -11, -8, -11))}</svg>`; // prettier-ignore
export const sheet = () => Object.keys(INK).flatMap((id) => [stamp(id), sticker(id), charm(id)]);
