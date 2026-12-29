// A brass rail, painted sign on each side, hung from the rib of the vault.
// The edges stop short of the ledge that carries the high route through the shops.
import { floorOn, rect, disc } from '../kit/draw.js';
import { sign } from './signs.js';
import { RUN } from './places.js';
import { PENDANTS, STEELS, FOODS } from './plan.js';
const MID = (FOODS.z0 + FOODS.z1) / 2;

const brass = '#efb95a',
  ink = '#302845',
  ivory = '#fff1d6',
  timber = '#733f41';
const wall = (c) => ({ m: 'wall', s: null, c });

export function rail(o, front, back, roof, w = 4.3) {
  const y = 3.87,
    h = w * 0.175;
  for (const s of [-1, 1]) {
    const x = s * w * 0.368;
    o.rod([x, y + h / 2, 0], [x, roof, 0], 0.024, { ...wall(ink), seg: 6 });
    o.box([x, y + h / 2 + 0.065, 0], [0.14, 0.16, 0.12], wall(brass));
    o.box([s * (w / 2 + 0.065), y, 0], [0.13, h + 0.075, 0.177], wall(brass));
  }
  o.box([0, y, 0], [w + 0.02, h + 0.09, 0.16], wall(ink));
  o.box([0, y + h / 2 + 0.048, 0], [w + 0.25, 0.044, 0.26], wall(brass));
  o.hardBox([0, y, 0], [w + 0.25, h + 0.09, 0.18], { s: 'wood' });
  o.box([0, y - h / 2 - 0.025, 0], [w + 0.25, 0.034, 0.18], wall(brass));
  sign(o, front, 0, y, 0.087, w);
  o.in(0, 0, 0, Math.PI, (q) => sign(q, back, 0, y, 0.087, w));
}

// Where the runner starts, a checkered inlay and the first arrow are always
// visible. The course's tall flags are only drawn during a run.
export function start(o) {
  const [x, , z] = RUN.from;
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 2; j++) {
      const u = x - 0.14 + j * 0.14,
        v = z - 0.7 + i * 0.14;
      floorOn(o, rect(u, v, u + 0.14, v + 0.14), (i + j) % 2 ? ink : ivory, 0.031);
    }
  for (const s of [-1, 1]) floorOn(o, rect(x - 0.2, z + s * 0.69, x + 0.2, z + s * 0.75), brass, 0.037);
  for (const s of [-1, 1])
    floorOn(
      o,
      [
        [x + 0.22, z],
        [x + 0.1, z + s * 0.31],
        [x + 0.27, z + s * 0.31],
        [x + 0.39, z],
      ],
      '#aa3141',
      0.034,
    );
}

export function dining(o) {
  // Mosaic borders separate the dining islands from the dark oak walkways.
  for (const [x, z, c] of PENDANTS) {
    const table = (a, b, t, y) => floorOn(o, rect(x - a, z - b, x + a, z + b), t, y);
    table(1.22, 1.068, timber, 0.016);
    table(1.19, 1.038, '#eeb67e', 0.019);
    table(1.14, 0.98, '#a86458', 0.022);
    for (const s of [-1, 1])
      for (const u of [-1, 1]) {
        floorOn(o, disc(x + s * 1.04, z + u * 0.88, 0.125, 4), ivory, 0.025);
        floorOn(o, disc(x + s * 1.04, z + u * 0.88, 0.082, 4), c, 0.029);
      }
  }
  for (const x of STEELS) {
    const z = MID;
    floorOn(o, disc(x, z, 0.98, 12), '#357267', 0.017);
    floorOn(o, disc(x, z, 0.88, 12), ivory, 0.02);
    floorOn(o, disc(x, z, 0.76, 12), '#357267', 0.023);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      floorOn(o, disc(x + Math.cos(a) * 0.613, z + Math.sin(a) * 0.613, 0.076, 4), '#ffcf73', 0.026);
    }
  }
}
