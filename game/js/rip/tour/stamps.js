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
  // the shape of a mountain, a goat on its ridge
  timp: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" d="M-86 80V2L0 -90L86 2V80Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="M-77 71V5L0 -77L77 5V71Z"/>`,
    path(c, 'M-66 42V22L-44 4L-34 10L-18 -8L-8 -4H10L22 -12L36 6L46 2L66 24V42ZM-20 4L-32 20L-24 24L-26 34L-12 22L-16 14ZM22 0L16 14L24 20L22 32L34 22L30 12Z', ' fill-rule="evenodd"'), // prettier-ignore
    put(-1, -5, 0, 0.62, path(c, 'M-30 -30C-26 -46 4 -48 18 -44L26 -52C22 -60 18 -64 12 -66C22 -68 30 -62 33 -55C34 -62 32 -66 28 -70C36 -68 41 -60 40 -53C45 -52 47 -49 48 -46L54 -40C54 -34 46 -34 42 -34C41 -27 40 -22 38 -18L35 -22C32 -19 30 -18 28 -18L27 2H19L17 -14H-12L-16 2H-24L-24 -14C-30 -18 -32 -24 -30 -30Z')), // prettier-ignore
    word(c, 0, 63, 19, 'Timpanogos'),
  ],
  // a seal, square, the name as they write it
  leshan: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" d="M-86 -84L84 -87L87 84L-84 87Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="M-76 -74L74 -76L76 74L-74 76Z"/>`,
    put(-35, -16, 0, 1.1, line(c, 8.5, 'M15 -36L-13 -30L-18 -4H27M4 -20V28L-6 22M-12 8L-23 23M17 8L28 22')),
    put(37, -16, 0, 1.1, line(c, 8.5, 'M0 -36V22M-24 -10V24H24V-10')),
    path(c, 'M-62 26C-52 20 -46 20 -37 25C-28 30 -20 30 -11 25C-2 20 4 20 13 25C22 30 30 30 39 25C48 20 54 20 62 24V29C54 25 48 25 40 30C30 35 22 35 12 30C4 25 -2 25 -10 30C-20 35 -28 35 -38 30C-46 25 -52 25 -62 31Z'), // prettier-ignore
    word(c, 0, 61, 25, 'Leshan'),
  ],
  // lying, round at both ends: an elephant and the tree it knows
  cuando: (c, k) => [
    `<ellipse fill="none" stroke="${c}" stroke-width="7" rx="94" ry="68"/>`,
    `<ellipse fill="none" stroke="${c}" stroke-width="2.500" rx="85" ry="59"/>`,
    put(-4, 6, 0, 0.62, path(c, 'M-60 -46C-62 -76 -36 -92 -4 -88C10 -98 34 -98 46 -84C58 -70 54 -52 56 -40C58 -22 62 -8 60 4C58 10 50 8 50 2C50 -10 44 -24 40 -36C34 -30 28 -30 24 -32L24 2H8L6 -24C-10 -20 -22 -20 -30 -22L-36 2H-52L-54 -26C-58 -32 -60 -38 -60 -46ZM2 -82C-10 -74 -12 -52 0 -40C12 -34 22 -48 22 -62C22 -76 14 -84 2 -82ZM3 -75C11 -76 16 -70 16 -62C16 -52 9 -44 3 -47C-5 -54 -4 -70 3 -75ZM34 -69A3.500 3.500 0 1 0 41 -69A3.500 3.500 0 1 0 34 -69Z', ' fill-rule="evenodd"')), // prettier-ignore
    path(
      c,
      'M50 10L53 -14L46 -22L49 -24L55 -18L61 -25L64 -23L57 -13L56 10ZM36 -25C40 -34 72 -34 76 -24C70 -20 42 -20 36 -25Z',
    ),
    line(c, 3.6, 'M-66 13H-46M-38 13H-8M2 13H44M52 13H67'),
    word(c, 0, 41, 20, 'Kavango'),
  ],
  // a postmark with a scalloped edge: one of the little boats under its slanting sail
  marseille: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="5.500" stroke-linejoin="round" d="${[...Array(25)].map((_, i) => { const a = (i * Math.PI) / 12, q = `${(Math.sin(a) * 87).toFixed(1)} ${(-Math.cos(a) * 87).toFixed(1)}`; return i ? `A11.600 11.600 0 0 1 ${q}` : `M${q}`; }).join('')}Z"/>`, // prettier-ignore
    ringOf(c, 2.5, 80),
    round(c, k + 'a', 60, 18, 'Marseille'),
    path(c, 'M-46 20C-28 30 26 30 48 17C46 34 36 42 26 42H-26C-38 42 -44 34 -46 20ZM-30 36L34 -46C40 -22 34 4 26 21C6 25 -18 24 -40 17ZM18 -14L-14 18C-4 20 8 20 19 17C23 6 24 -6 18 -14Z', ' fill-rule="evenodd"'), // prettier-ignore
    path(c, 'M-52 50C-44 45 -38 45 -30 49C-20 54 -14 54 -5 49C2 45 8 45 16 49C26 54 32 54 40 49C45 46 48 46 52 48V53C46 51 44 51 38 55C30 59 24 59 14 54C8 51 2 51 -4 54C-14 59 -20 59 -32 54C-38 51 -44 51 -52 55Z'), // prettier-ignore
  ],
  // eight sides: a fir, the needle, the mountain behind the water
  seattle: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" d="M-38 -91H38L91 -38V38L38 91H-38L-91 38V-38Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="M-34 -82H34L82 -34V34L34 82H-34L-82 34V-34Z"/>`,
    path(c, 'M-20 14L8 -20L18 -44L30 -56L42 -42L52 -22L72 14ZM30 -46L20 -26L26 -16L20 -6L32 -12L40 -4L38 -20L42 -28Z', ' fill-rule="evenodd"'), // prettier-ignore
    path(c, 'M-46 -72L-28 -44H-36L-20 -18H-30L-14 14H-78L-62 -18H-72L-56 -44H-64Z'),
    `<path fill="${c}" stroke="#000000" stroke-width="0" d="M-9 14L-4 -36H-14C-10 -44 10 -44 14 -36H4L9 14H3L0 -18L-3 14ZM-1.500 -44V-62H1.500V-44Z"/>`, // prettier-ignore
    path(c, 'M-74 22C-64 17 -56 17 -46 21C-34 26 -26 26 -14 21C-4 17 4 17 14 21C26 26 34 26 46 21C56 17 64 17 74 21V26C64 22 56 22 47 26C34 31 26 31 13 26C4 22 -4 22 -13 26C-26 31 -34 31 -47 26C-56 22 -64 22 -74 27Z'), // prettier-ignore
    word(c, 0, 53, 22, 'Seattle'),
  ],
  // a round arch: a gable on four columns, and what spins in it
  cincinnati: (c,k)=>[
    ringOf(c,6,91),ringOf(c,2,82),round(c,k+'z',61,18,'CINCINNATI'),
    path(c,'M-48 34V-5H-36Q-39 -26 0 -46Q39 -26 36 -5H48V34H35V11Q28 -5 21 11V34H9V6Q0 -10 -9 6V34H-21V11Q-28 -5 -35 11V34Z'),
    word(c,0,62,23,'ZOO'),
  ],
  met: (c, k) => [
    `<path fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" d="M-78 86V-14C-78 -62 -42 -92 0 -92C42 -92 78 -62 78 -14V86Z"/>`,
    `<path fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="M-69 77V-14C-69 -56 -36 -83 0 -83C36 -83 69 -56 69 -14V77Z"/>`,
    path(c, 'M0 -72L56 -36V-29H-56V-36ZM0 -60L-14 -51L-4 -46V-38H4V-46L14 -51Z', ' fill-rule="evenodd"'),
    [-46, -18, 10, 38].map((x) => path(c, `M${x - 3} -25H${x + 11}V-20H${x + 8}V24H${x + 11}V29H${x - 3}V24H${x}V-20H${x - 3}Z`)),
    path(c, 'M-60 33H60V39H-60Z'),
    word(c, 0, 63, 23, 'New York'),
  ],
};
const DRY = {
  mexico: dryOf(['M-88 34L-60 20', 'M52 -76L70 -52', 'M20 66L58 58']),
  orem: dryOf(['M-84 -20L-58 -26', 'M44 66L74 34', 'M-84 34L-60 24']),
  malibu: dryOf(['M-90 -10L-70 -16', 'M50 58L82 34', 'M-20 -62L8 -58']),
  anatolia: dryOf(['M-74 40L-54 34', 'M44 -56L66 -30', 'M20 84L56 78']),
  timp: dryOf(['M-90 34L-66 28', 'M34 -62L58 -36', 'M22 84L60 76']),
  leshan: dryOf(['M-90 -30L-66 -34', 'M28 -90L62 -82', 'M66 62L90 40']),
  cuando: dryOf(['M-90 14L-68 26', 'M36 -66L64 -52', 'M20 66L54 54']),
  marseille: dryOf(['M-90 26L-64 18', 'M48 -78L66 -54', 'M10 70L50 62']),
  seattle: dryOf(['M-94 -14L-70 -20', 'M46 -86L72 -58', 'M36 84L70 58']),
  cincinnati: dryOf(['M-81 -16L-35 4','M25 71L52 59','M33 -52L51 -47']),
  met: dryOf(['M-86 20L-64 12', 'M40 -80L62 -56', 'M16 84L52 72']),
};
export function stamp(id, colour = PLACE[id].colour) {
  const k = 'st' + ++n;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ink" viewBox="-100 -100 200 200" width="200" height="200" aria-hidden="true"><mask id="${k}m" maskUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200"><rect x="-100" y="-100" width="200" height="200" fill="#ffffff"/>${DRY[id]}</mask><g mask="url(#${k}m)">${INK[id](colour, k).flat(9).join('')}</g></svg>`; // prettier-ignore
}
const round2 = (a, s) => [ball('#fffaf0', 100, 100, 92), ball(a, 100, 100, 82), s];
const STICKER = {
  cincinnati: round2('#29847c', [
    ball('#ffae46', 100, 104, 58, 52),
    [-1, 1].map((s) => [
      ball('#ffae46', 100 + s * 43, 63, 19),
      ball('#65333b', 100 + s * 43, 63, 11),
      ball('#322043', 100 + s * 24, 97, 7),
      poly('#322043', 100 + s * 14, 56, 100 + s * 29, 61, 100 + s * 13, 83),
    ]),
    ball('#fff3cc', 100, 126, 33, 21),
    poly('#38233d', 89, 116, 111, 116, 100, 128),
  ]),

  // sweet bread from the bakery, a shell of sugar on it
  mexico: round2('#8fe3cf', [ball('#b9603c', 100, 112, 60, 48), ball('#e8955a', 100, 106, 60, 48), path('#f49ab4', 'M46 104C44 70 74 54 100 54C126 54 156 70 154 104C142 118 58 118 46 104Z'), path('#ffc6d2', 'M46 104C44 70 74 54 100 54C96 66 60 78 46 104Z'), [[-1, 30], [-0.5, 15], [0, 0], [0.5, -15], [1, -30]].map(([i]) => line('#d9688c', 5, `M100 56C${100 + i * 30} 66 ${100 + i * 50} 84 ${100 + i * 46} 112`))]), // prettier-ignore
  // a pretzel
  orem: round2('#ffd56b', [line('#8a3f2a', 24, 'M66 142L122 92C142 72 128 50 110 54C96 58 100 78 100 90C100 78 104 58 90 54C72 50 58 72 78 92L134 142'), line('#c9693a', 18, 'M66 138L122 88C142 68 128 46 110 50C96 54 100 74 100 86C100 74 104 54 90 50C72 46 58 68 78 88L134 138'), [[76, 60], [124, 62], [100, 104], [84, 120], [118, 122], [112, 84]].map(([x, y]) => rect('#fffaf0', x - 3, y - 3, 7, 7, 1.5))]), // prettier-ignore
  // the wave
  malibu: round2('#ffcf73', [ball('#fff3b8', 132, 66, 20), path('#1f8fc0', 'M20 120C40 60 100 44 136 80C120 74 106 82 108 96C112 116 150 122 181 112A82 82 0 0 1 24 132Z'), path('#57c8d8', 'M20 120C40 60 100 44 136 80C104 62 60 84 50 160A82 82 0 0 1 20 120Z'), path('#fffaf0', 'M60 78C84 50 124 56 140 84C132 78 124 80 122 86C116 78 108 78 104 84C98 74 78 70 60 78Z')]), // prettier-ignore
  // a balloon
  anatolia: round2('#c9b3ee', [path('#f2552c', 'M100 142C88 124 52 104 52 72C52 46 74 32 100 32C126 32 148 46 148 72C148 104 112 124 100 142Z'), path('#ffd56b', 'M84 34C68 58 74 110 97 139H103C126 110 132 58 116 34C106 31 94 31 84 34Z'), path('#c22a4a', 'M116 34C136 40 148 54 148 72C148 104 112 124 100 142C126 110 132 58 116 34Z'), line('#6b3a57', 3, 'M91 134L94 150M109 134L106 150'), path('#a5603f', 'M90 149H110L107 166H93Z')]), // prettier-ignore
  // a marshmallow from the fire
  timp: round2('#b9a5e8', [line('#7a4358', 7, 'M42 152L104 92'), line('#a8685a', 2.6, 'M42 149L100 93'), put(116, 80, 46, 1, rect('#e9cdb4', -25, -30, 50, 58, 15), rect('#fffaf0', -25, -30, 36, 58, 15), path('#d9955a', 'M-25 8C-14 2 0 14 11 6C18 2 22 6 25 8V14C25 24 20 28 10 28H-10C-20 28 -25 24 -25 14Z'), path('#b5703f', 'M8 8C16 2 21 5 25 8V14C25 24 20 28 10 28H4C10 22 12 14 8 8Z'), ball('#ffffff', -13, -17, 5, 7))]), // prettier-ignore
  // tea in a bowl with a lid
  leshan: round2('#ffb79a', [ball('#c9604a', 100, 148, 54, 11), ball('#fffaf0', 100, 143, 54, 11), ball('#cfd9ee', 100, 143, 30, 6), path('#fffaf0', 'M54 88H146C146 116 130 134 118 142H82C70 134 54 116 54 88Z'), path('#c9d3ec', 'M118 88H146C146 116 130 134 118 142H104C116 128 122 108 118 88Z'), path('#3f6fd0', 'M56 102C70 110 84 96 100 104C116 112 130 98 144 103L141 113C128 108 114 121 99 113C84 106 72 119 59 113Z'), path('#fffaf0', 'M60 84C66 64 134 64 140 84Z'), path('#c9d3ec', 'M108 69.500C124 70 137 76 140 84H114C116 78 114 73 108 69.500Z'), ball('#3f6fd0', 100, 65, 10, 5), ball('#8fb0ea', 97, 63.500, 4, 2), line('#fffaf0', 5, 'M80 52C72 44 88 38 80 28M118 52C110 44 126 38 118 30')]), // prettier-ignore
  // a water lily
  cuando: round2('#4fb0c4', [path('#2f7d63', 'M30 128C30 106 160 100 172 126C164 148 116 152 100 134C88 154 36 150 30 128Z'), path('#5fae6f', 'M30 128C30 106 110 104 140 112C110 116 96 122 84 130C66 142 40 142 30 128Z'), [[-66, '#d9a5e0'], [66, '#b87fcb'], [-40, '#ecc6f0'], [40, '#cf98dc'], [-14, '#fdf0fb'], [16, '#ecc6f0']].map(([a, c]) => put(100, 126, a, 1, path(c, 'M0 4C-18 -12 -16 -52 0 -76C16 -52 18 -12 0 4Z'))), path('#ffd56b', 'M82 122C84 108 90 112 92 102C96 110 98 104 101 98C104 104 106 110 109 103C111 112 117 109 118 122C110 130 90 130 82 122Z'), path('#f0a53c', 'M101 98C104 104 106 110 109 103C111 112 117 109 118 122C114 126 108 128 101 128Z')]), // prettier-ignore
  // a block of green soap, a sun pressed into it
  marseille: round2('#ffd56b', [poly('#8f9e4a', 50, 78, 104, 92, 104, 156, 50, 138), poly('#6f7f3f', 104, 92, 154, 74, 154, 134, 104, 156), poly('#b9c46a', 50, 78, 100, 60, 154, 74, 104, 92), poly('#d3db8f', 58, 78, 100, 64, 112, 67, 70, 81), put(77, 117, 16, [0.92, 1], ball('#6f7f3f', 0, 0, 11), [...Array(8)].map((_, i) => put(0, 0, i * 45, 1, path('#6f7f3f', 'M-3.500 -14H3.500L0 -22Z')))), ball('#fffaf0', 146, 150, 13), ball('#dff0f4', 149, 152, 9), ball('#fffaf0', 128, 162, 7), ball('#fffaf0', 160, 128, 6), ball('#ffffff', 142, 145, 3.4)]), // prettier-ignore
  // a boot, and the puddle it was made for
  seattle: round2('#8fd0ee', [ball('#4f97c9', 102, 154, 56, 12), ball('#c4e6f5', 98, 152, 40, 7), path('#e8962c', 'M72 42H118V104C132 110 150 114 154 128C156 140 154 146 152 150H72C68 116 70 78 72 42Z'), path('#ffd056', 'M72 42H102C100 80 96 104 112 112C126 118 140 122 144 134H71C69 104 70 74 72 42Z'), path('#fff0b0', 'M79 58H87C85 82 85 100 88 112C80 102 78 82 79 58Z'), path('#c9563f', 'M70 138H154C156 144 154 148 152 152H71Z'), path('#c9563f', 'M69 36H121V50H69Z'), path('#e8765a', 'M69 36H100V50H69Z'), [[48, 128, -20], [166, 116, 24], [40, 104, -10]].map(([x, y, t]) => put(x, y, t, 1, path('#fffaf0', 'M0 -12C6 -4 7 0 7 4A7 7 0 0 1 -7 4C-7 0 -6 -4 0 -12Z')))]), // prettier-ignore
  // a painted jar with two ears, a top going round on it
  met: round2('#8fc9b0', [path('#a8443a', 'M84 40H116L112 58C140 70 150 92 142 116C136 138 118 150 114 158H122V166H78V158H86C82 150 64 138 58 116C50 92 60 70 88 58Z'), path('#e8764a', 'M84 40H102V166H78V158H86C82 150 64 138 58 116C50 92 60 70 88 58Z'), line('#33224a', 6, 'M86 48C62 44 50 62 60 80M114 48C138 44 150 62 140 80'), path('#33224a', 'M59 84C80 88 120 88 141 84L144 92C122 96 78 96 56 92ZM60 122C82 126 118 126 140 122L136 130C118 134 82 134 64 130Z'), path('#33224a', 'M97 97H103V101C112 101 118 104 116 108L103 117L100 121L97 117L84 108C82 104 88 101 97 101Z'), rect('#33224a', 82, 38, 36, 6, 2)]), // prettier-ignore
};
export const sticker = (id) => svg(200, 200, STICKER[id], 'tstk');
const loop = line('#ffd56b', 7, 'M100 40V26') + `<circle fill="none" stroke="#f7a63f" stroke-width="7" cx="100" cy="18" r="12"/>`; // prettier-ignore
const CHARM = {
  cincinnati: [
    loop,
    line('#469850', 10, 'M100 48V172'),
    path('#74b646', 'M100 167Q51 163 39 114Q92 120 100 167Q108 117 160 111Q151 159 100 167Z'),
    path('#ed453e', 'M48 47L82 69L100 29L121 69L152 47Q156 130 100 130Q44 130 48 47Z'),
    path('#ff9174', 'M62 74Q61 111 90 116L77 84Z'),
  ],

  // a jacaranda blossom
  mexico: [loop, path('#7d55c4', 'M84 40H116C120 70 118 92 128 112L148 126C152 146 138 158 126 154C122 172 104 180 98 166C88 178 70 170 72 154C58 156 48 140 56 126L72 112C82 92 80 70 84 40Z'), path('#a77be0', 'M84 40H102C104 80 100 108 108 130C116 146 106 152 98 166C88 178 70 170 72 154C58 156 48 140 56 126L72 112C82 92 80 70 84 40Z'), path('#d3b6f7', 'M90 46H97C98 80 92 104 80 122C86 100 90 76 90 46Z'), ball('#5b3a9c', 100, 136, 13, 9)], // prettier-ignore
  // a snow crystal
  orem: [loop, [0, 60, 120, 180, 240, 300].map((a) => put(100, 106, a, 1, poly('#a9c8f4', -6, 0, -6, -56, 0, -66, 6, -56, 6, 0), poly('#dceafb', -6, 0, -6, -56, 0, -66, 0, 0), poly('#a9c8f4', 0, -30, 20, -46, 24, -38, 0, -18), poly('#dceafb', 0, -30, -20, -46, -24, -38, 0, -18))), ball('#ffffff', 100, 106, 10)], // prettier-ignore
  // a scallop
  malibu: [loop, path('#e0604f', 'M100 46C140 44 168 84 160 118C152 142 128 156 116 160L122 176H78L84 160C72 156 48 142 40 118C32 84 60 44 100 46Z'), path('#ff9a7a', 'M100 46C140 44 160 84 152 114C140 138 118 150 100 154C82 150 60 138 48 114C38 84 60 44 100 46Z'), [-46, -23, 0, 23, 46].map((x) => line('#e0604f', 5, `M100 150L${100 + x} ${64 + Math.abs(x) * 0.45}`)), path('#ffc6a8', 'M84 160H116L120 172H80Z')], // prettier-ignore
  // tea in its small glass
  anatolia: [loop, path('#dff0f4', 'M66 44H134C132 74 116 84 116 102C116 122 136 128 132 158H68C64 128 84 122 84 102C84 84 68 74 66 44Z'), path('#c2362f', 'M69 62H131C126 82 116 88 116 102C116 122 134 128 131 152H69C66 128 84 122 84 102C84 88 74 82 69 62Z'), path('#e8604a', 'M69 62H92C88 84 92 90 92 104C92 124 80 130 82 152H69C66 128 84 122 84 102C84 88 74 82 69 62Z'), ball('#fffaf0', 100, 164, 52, 13), ball('#ead3df', 100, 161, 34, 6), ball('#dff0f4', 100, 158, 32, 5)], // prettier-ignore
  // a leaf of the aspens, already gold
  timp: [loop, line('#b5703f', 6, 'M100 40C104 56 98 66 100 80'), path('#e8962c', 'M100 70C124 58 156 80 156 112C156 144 122 158 100 178C78 158 44 144 44 112C44 80 76 58 100 70Z'), path('#ffd056', 'M100 70V178C78 158 44 144 44 112C44 80 76 58 100 70Z'), path('#ffe99a', 'M60 100C62 84 76 78 88 82C74 88 66 98 64 114Z'), line('#c9702c', 4, 'M100 78V164M100 104L72 92M100 126L70 118M100 146L82 142M100 104L128 92M100 126L130 118M100 146L118 142')], // prettier-ignore
  // a knot of red cord, for luck
  leshan: [loop, line('#b3203f', 13, 'M100 44V62M100 62L142 100L100 138L58 100ZM79 81L121 119M121 81L79 119M58 100C36 84 40 70 56 76L79 100M142 100C164 84 160 70 144 76L121 100M58 100C36 118 42 132 58 124M142 100C164 118 158 132 142 124'), line('#f2552c', 7, 'M100 44V62M100 62L142 100L100 138L58 100ZM79 81L121 119M121 81L79 119M58 100C36 84 40 70 56 76L79 100M142 100C164 84 160 70 144 76L121 100M58 100C36 118 42 132 58 124M142 100C164 118 158 132 142 124'), rect('#ffd56b', 91, 136, 18, 10, 3), path('#f2552c', 'M92 146H100V186H84Z'), path('#b3203f', 'M100 146H108L116 186H100Z')], // prettier-ignore
  // a woven basket, seen from above
  cuando: [loop, ball('#8a4a3a', 102, 112, 64), ball('#f0c070', 100, 108, 64), [54, 42, 30, 18].map((r, i) => `<circle fill="none" stroke="${i % 2 ? '#c9702c' : '#e0a552'}" stroke-width="4" cx="100" cy="108" r="${r}"/>`), [...Array(8)].map((_, i) => put(100, 108, i * 45 + 10, 1, poly('#6b3345', 0, -58, 10, -46, 0, -34, -10, -46), poly('#c9563f', 0, -30, 6, -22, 0, -14, -6, -22))), ball('#6b3345', 100, 108, 7), path('#ffe2a0', 'M50 84C58 66 74 54 92 52C78 60 64 70 56 88Z')], // prettier-ignore
  // lavender, tied
  marseille: [loop, line('#5f9a5a', 5, 'M100 40V60M100 120L98 178M100 120L80 174M100 120L120 174'), [[-16, 66, '#8a63d6', '#6442b0'], [16, 66, '#7d55c4', '#5b3a9c'], [0, 58, '#b9a0ee', '#8a63d6']].map(([a, y, p, q]) => put(100, 126, a, 1, [0, 1, 2, 3, 4].map((i) => [ball(q, 6, y - 78 - i * 13 + 8, 10 - i * 0.9, 8), ball(p, -5, y - 78 - i * 13 + 6, 10 - i * 0.9, 8)]), ball(p, 0, y - 142, 6, 8))), path('#f2552c', 'M84 132H116L114 146H86Z'), path('#c22a4a', 'M102 132H116L114 146H102Z'), path('#f2552c', 'M100 138C82 126 70 130 74 140C78 150 92 146 100 138Z'), path('#c22a4a', 'M100 138C118 126 130 130 126 140C122 150 108 146 100 138Z')], // prettier-ignore
  // a cone from the trail
  seattle: [loop, path('#5b2f3a', 'M100 48C134 56 146 96 140 130C134 160 114 178 100 182C86 178 66 160 60 130C54 96 66 56 100 48Z'), [[62, 1], [82, 2], [102, 3], [122, 3], [142, 2], [160, 1]].map(([y, n], r) => [...Array(n + 1)].map((_, i) => { const x = 100 + (i - n / 2) * 25; return [path('#8a4a3a', `M${x - 14} ${y - 6}H${x + 14}C${x + 14} ${y + 10} ${x + 4} ${y + 18} ${x} ${y + 20}C${x - 4} ${y + 18} ${x - 14} ${y + 10} ${x - 14} ${y - 6}Z`), path(x < 104 ? '#d99058' : '#b56a45', `M${x - 13} ${y - 6}H${x + 9}C${x + 8} ${y + 6} ${x + 2} ${y + 12} ${x - 2} ${y + 14}C${x - 8} ${y + 10} ${x - 13} ${y + 4} ${x - 13} ${y - 6}Z`)]; })), path('#3f8a5f', 'M100 52C82 34 60 38 50 50C68 58 86 60 100 52ZM100 52C118 34 140 38 150 50C132 58 114 60 100 52Z')], // prettier-ignore
  // the tin button one gets at the door
  met: [loop, ball('#a83a30', 102, 112, 62), ball('#f2643f', 99, 108, 62), `<circle fill="none" stroke="#ffd56b" stroke-width="5" cx="99" cy="108" r="51"/>`, path('#fff1d6', 'M94 72H104V86C124 87 138 94 134 103L106 126L99 142L92 126L64 103C60 94 74 87 94 86Z'), path('#e8bfa0', 'M99 86H104C124 87 138 94 134 103L106 126L99 142Z'), path('#ffb59a', 'M52 92C58 72 74 60 90 58C76 66 64 78 58 96Z')], // prettier-ignore
};
export const charm = (id) => svg(200, 200, CHARM[id], 'tchm');
/** a ticket: two halves and a line to tear along, a small top on it */
export const ticket = (cls = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="tkt ${cls}" viewBox="0 0 120 64" aria-hidden="true">${path('#ffd56b', 'M4 4H116V24A8 8 0 0 0 116 40V60H4V40A8 8 0 0 0 4 24Z')}${path('#f7a63f', 'M4 46L116 38V40V60H4Z')}${line('#1e1b45', 3, 'M84 9V13M84 20V24M84 31V35M84 42V46M84 52V56')}${put(44, 34, -8, 0.9, poly('#1e1b45', -26, -9, 26, -9, 19, 3, -19, 3), poly('#1e1b45', -10, 5, 10, 5, 0, 20), poly('#1e1b45', -6, -20, 6, -20, 8, -11, -8, -11))}</svg>`; // prettier-ignore
export const sheet = () => Object.keys(INK).flatMap((id) => [stamp(id), sticker(id), charm(id)]);
