// The three trophies, drawn: a bowl like the one we battle in, on a foot, with a Lil Ripper standing in it. Flat planes, one clean edge
// between light and shadow, no lines.
//   trophy('alley') -> SVG string, 240 x 290.     trophy(id, { dark: true })     not won yet, not open yet: only the shape
const LOOK = {
  world: { m: ['#ffde63', '#ffad29', '#cb6628', '#fffde7'], f: ['#14648a', '#202555', '#ffde63'], t: ['#16bcb5', '#14648a', '#ef4752', '#a8286a'], ears: 2 },
  //         metal lit, metal shade, deepest, shine | foot, foot shade, plate | the little top: crown, its shade, middle
  alley: { m: ['#ffd56b', '#f7a63f', '#d1662f', '#fff6da'], f: ['#f2552c', '#c22a4a', '#fff1d6'], t: ['#3f4bd1', '#2f2c9c', '#e8447a', '#b02a66'], ears: 0 }, // prettier-ignore
  harbour: { m: ['#dcefff', '#a9a8ee', '#6f62c9', '#ffffff'], f: ['#3f4bd1', '#2a2690', '#ffd56b'], t: ['#f2552c', '#c22a4a', '#ffd56b', '#f7a63f'], ears: 1 }, // prettier-ignore
  summit: { m: ['#ffcf4a', '#f58a3c', '#c23a5c', '#fff6da'], f: ['#8a4fe0', '#5a2ba8', '#8fe3cf'], t: ['#e8447a', '#a8286a', '#8fe3cf', '#59bdbb'], ears: 2 }, // prettier-ignore
};
let n = 0;
export function trophy(id, { dark = false, cls = '' } = {}) {
  const L = LOOK[id] || LOOK.alley,
    [m, m2, m3, hi] = L.m,
    [f, f2, plate] = L.f,
    [t, t2, t3, t4] = L.t,
    k = 'tr' + ++n,
    p = (d, c) => `<path d="${d}" fill="${c}"/>`,
    bowl = 'M28 84C30 140 62 178 102 184L138 184C178 178 210 140 212 84Z',
    // handles: rings, then ears that stand out, then wings
    side = [
      [
        'M40 96C8 88 0 118 14 140C24 156 44 160 66 156L60 143C44 146 32 142 26 132C18 118 24 106 42 110Z',
        'M14 140C24 156 44 160 66 156L62 148C44 152 26 148 14 128Z',
      ],
      [
        'M38 92C4 74 -14 106 2 138C14 162 42 170 72 164L66 149C44 152 26 146 17 131C6 112 18 96 41 108Z',
        'M2 138C14 162 42 170 72 164L69 156C40 160 14 150 0 122Z',
      ],
      [
        'M42 104L-14 62L2 100L-18 100L6 126L-8 132L22 146L18 156L70 160L60 128Z',
        'M6 126L-8 132L22 146L18 156L70 160L64 142L30 138Z',
      ],
    ][L.ears],
    wing = p(side[0], m) + p(side[1], m2),
    draw =
      // the little top in the bowl
      `<g class="top" transform="rotate(7 120 84)">${p('M96 34Q98 6 120 5Q142 6 144 34Z', t3)}${p('M120 5Q142 6 144 34H126Q132 16 120 5Z', t4)}${p('M56 40L92 27H148L184 40L176 55L146 65H94L64 55Z', t)}${p('M64 55L122 49L182 44L176 55L146 65H94Z', t2)}${p('M72 41L92 33H112L88 42Z', '#ffffffc0')}${p('M92 64H148L130 96H110Z', t3)}${p('M126 64H148L130 96H120Z', t4)}</g>` +
      wing +
      `<g transform="translate(240 0) scale(-1 1)">${p(side[0], m2)}${p(side[1], m3)}</g>` +
      // the bowl: lip, inside, body
      `<clipPath id="${k}"><path d="${bowl}"/></clipPath>${p(bowl, m)}<g clip-path="url(#${k})">${p('M150 70C152 130 128 170 84 196H230V70Z', m2)}${p('M196 70C194 128 168 164 124 196H230V70Z', m3)}${p('M46 92C50 126 62 146 78 160L92 166C74 148 64 124 62 92Z', hi)}</g>` +
      p('M20 78Q120 60 220 78L216 92Q120 108 24 92Z', m) +
      p('M130 100Q176 98 216 92L220 78Q190 72 158 70Z', m2) +
      p('M36 81Q120 68 204 81Q120 94 36 81Z', m3) +
      p('M36 81Q120 68 204 81Q160 78 120 78Q76 78 36 81Z', '#4a2747') +
      // stem and foot
      p('M104 182H136L131 206L142 222H98L109 206Z', m2) +
      p('M104 182H117L114 206L118 222H98L109 206Z', m) +
      p('M106 200H134L137 208H103Z', m3) +
      p('M78 220H162L170 242H70Z', f) +
      p('M124 220H162L170 242H112Z', f2) +
      p('M56 240H184L192 276H48Z', f) +
      p('M132 240H184L192 276H118Z', f2) +
      p('M48 270H192L193 279H47Z', '#1e1b45') +
      p('M84 249H150L153 266H82Z', plate) +
      // what the cup is worth: one, two, three
      [0, 1, 2]
        .slice(0, L.ears + 1)
        .map((i) => {
          const x = 118 + (i - L.ears / 2) * 19;
          return p(`M${x} 250.500L${x + 6.500} 257.500L${x} 264.500L${x - 6.500} 257.500Z`, f2); // prettier-ignore
        })
        .join('');
  const shape = dark ? draw.replace(/fill="[^"]+"/g, 'fill="#b9a5e8"').replace(/<g clip-path[^]*?<\/g>/, '') : draw;
  return `<svg class="trophy ${cls}" viewBox="-20 0 280 290" aria-hidden="true">${shape}</svg>`;
}
