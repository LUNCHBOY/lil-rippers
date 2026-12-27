// The 30 creatures that came last, the eleven of the Riplords among them: how they jump out of the paper, and what their moves look like in the bowl.
// Drawings: shapes-more.js. Voices: voices.js. The rules are those of moves.js and tour.js: one shape you know each of them by, drawn from the
// state while it lasts, behind the two Lil Rippers, gone within a third of a second when it has happened. What is not listed here draws nothing.
//
//   FIRST, SIDEWAYS         the big drawing while a special begins, see tour.js
//   strikes(tools)          STRIKE and CUT for the end of a signature, see strike.js
//   act(M, s, e, key)       a moment of a move. true: it was one of these
//   patch(M, p, c, grow)    what lies about, by who put it there. true: drawn
//   going(M, s, n, q, id, big, t, flight)   while the move runs
//   around(M, s, n, q)      what it leaves on whoever did it
//   skin(core)              whose old skin or ridged back `blub` is
import { THREE } from '../../render.js';
import { clamp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { PATCH } from '../sim/state.js';
import { K, floorAt } from './marks.js';
import { hollow, pop, aim, spark } from './motion.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  N = new THREE.Vector3(),
  TAU = Math.PI * 2,
  ICE = '#cfe9f5',
  SLIME = '#8fcf9a',
  ROCK = '#8d7f86';
/** how high over the crown, how large, and where it goes when the bowl moves again: to the side, up */
export const FIRST = {
  frog: [0.34, 0.32, 0.16, 0.3],
  hedgehog: [0.36, 0.32, 0.28, -0.1],
  raccoon: [0.38, 0.32, 0.2, 0],
  snail: [0.34, 0.32, 0.26, 0],
  bat: [0.42, 0.36, 0.3, 0.06],
  goat: [0.4, 0.34, 0.34, -0.1],
  dumpling: [0.34, 0.32, 0, 0.1],
  dragon: [0.38, 0.33, -0.12, 0.06],
  marmot: [0.36, 0.32, 0, -0.34],
  macaque: [0.4, 0.33, 0.24, 0.1],
  panda: [0.44, 0.35, 0.1, -0.24],
  hippo: [0.36, 0.37, 0, 0.02],
  elephant: [0.38, 0.36, 0, 0.08],
  cicada: [0.38, 0.33, 0, 0.06],
  sardine: [0.34, 0.31, 0.34, 0.02],
  otter: [0.36, 0.33, 0.3, -0.12],
  orca: [0.44, 0.38, 0.24, -0.16],
  fox: [0.38, 0.33, -0.2, 0.02],
  xolo: [0.4, 0.34, -0.24, 0],
  cougar: [0.36, 0.38, 0.22, -0.04],
  garibaldi: [0.36, 0.33, 0, 0],
  kangal: [0.38, 0.35, 0.06, 0.02],
  elk: [0.42, 0.37, 0.14, 0.18],
  pheasant: [0.38, 0.34, 0, 0.06],
  crocodile: [0.3, 0.34, 0.2, -0.06],
  rascasse: [0.34, 0.34, 0, -0.04],
  heron: [0.44, 0.37, 0.1, -0.08],
  faience: [0.36, 0.34, 0, 0.02],
  unicorn: [0.42, 0.36, 0.28, -0.04],
  redpanda: [0.43, 0.38, 0.22, 0.03],
  giraffe: [0.38, 0.43, 0.24, -0.06],
  tiger: [0.44, 0.4, 0.13, 0.06],
  griffin: [0.42, 0.36, 0, 0.1],
  schnauzer: [0.4, 0.36, 0.24, 0.02],
};
/** these look to the right when they are drawn */
export const SIDEWAYS = { snail: 1, sardine: 1, orca: 1, garibaldi: 1, pheasant: 1, heron: 1 };
/** the face behind somebody who is held, slowed or curled up */
export const faceOf = (core, or) => (FIRST[core] ? core : or);
export const skin = (core) => (core === 'cicada' || core === 'crocodile' ? core : '');
// ---------- out of the paper. Pixels; u, v: from the middle of the picture, in its heights, u the way it strikes; t: turn
/** in: where it comes from, to: where it stands, [u, v, turn], z: how large. with: [cell, size, colours, [[u, v, turn, size], ..], from [u, v] ] */
const WHITE = (c) => [P.white, c.main, P.ink],
  WET = () => [P.white, P.sky, P.white],
  GOLD = () => [P.butter, P.orange, P.ink],
  OWN = (c) => [c.pale, c.main, P.ink],
  SNOW = () => [P.white, ICE, P.white],
  GREEN = () => ['#7fc79a', '#2f8f6d', P.ink];
const PAPER = {
  frog: { cut: 0.4, in: [-0.2, -1.1, 0.3], to: [0, 0.02, 0], z: 0.56, with: ['note', 0.15, OWN, [[-0.72, 0.2, -0.3], [-0.5, 0.36, -0.1], [0.62, 0.32, 0.2], [0.78, 0.02, 0.3]]] },
  hedgehog: { cut: -0.5, in: [-0.9, 0, 5], to: [0, 0, 0], z: 0.5, star: [30, 0.66, 0.92] },
  raccoon: { cut: 0.9, in: [0.1, -1, -0.3], to: [0, -0.04, 0.06], z: 0.5, with: ['lid', 0.24, OWN, [[-0.6, 0.3, -0.5], [0.62, 0.24, 0.6], [0, 0.5, 0.1]]] },
  snail: { cut: 0.03, in: [-1.8, 0, 0], to: [0.12, 0, 0.05], z: 0.5, lines: 4 },
  bat: { cut: -1.2, in: [0, 1.1, 0.5], to: [0, 0.02, 0], z: 0.58, star: [9, 0.36, 1.1, (c) => [P.plum, P.plum, P.butter]] },
  goat: { cut: -0.7, in: [-0.9, 0.8, 0.5], to: [0.04, 0, -0.12], z: 0.54, chips: 9 },
  dumpling: { cut: 0.15, in: [0, 1.1, 0], to: [0, -0.06, 0], z: 0.46, with: ['dumpling', 0.16, WHITE, [[-0.72, -0.22, -0.2], [-0.52, 0.24, 0.2], [0.5, 0.28, -0.1], [0.74, -0.16, 0.2], [-0.02, 0.42, 0]], [0, 1.2]] },
  dragon: { cut: 1.2, in: [0, -1, 0], to: [0, -0.06, 0], z: 0.52, stars: [[-0.62, 0.24, 0.32], [0.6, 0.3, 0.36], [0.1, 0.42, 0.22]] },
  marmot: { cut: 0.02, in: [0, -1.1, 0], to: [0, -0.02, 0], z: 0.52, with: ['note', 0.13, OWN, [[-0.6, 0.26, -0.2], [0.62, 0.3, 0.2]]] },
  macaque: { cut: -0.95, in: [-0.9, 1, 1.6], to: [0, 0, -0.1], z: 0.52, lines: 2 },
  panda: { cut: 0.2, in: [-1.7, -0.1, 6.28], to: [0.04, -0.02, 0], z: 0.58 },
  hippo: { cut: 0.02, in: [0, -1.2, 0], to: [0, -0.04, 0], z: 0.62, with: ['drop', 0.13, WET, [[-0.74, 0.12, 0.7], [-0.44, 0.38, 0.35], [0.44, 0.38, -0.35], [0.74, 0.12, -0.7]], [0, -0.3]] },
  elephant: { cut: 0.6, in: [-0.1, -1.1, 0], to: [-0.04, -0.02, 0], z: 0.58, with: ['drop', 0.12, WET, [[0.4, 0.26, -0.9], [0.62, 0.36, -0.7], [0.82, 0.2, -1.2], [0.6, 0.04, -1.5]], [0.1, -0.3]] },
  cicada: { cut: -1.45, in: [0, -0.9, 0], to: [0, 0, 0], z: 0.54, with: ['note', 0.14, OWN, [[-0.76, 0, -0.3], [-0.56, 0.32, -0.1], [0.56, 0.32, 0.1], [0.76, 0, 0.3], [0, 0.5, 0]]] },
  sardine: { cut: 0.08, in: [-1.8, 0, 0], to: [0.14, 0, -0.05], z: 0.36, with: ['sardine', 0.2, OWN, [[-0.62, 0.3, 0], [-0.1, 0.36, 0], [0.5, 0.3, 0], [-0.7, -0.24, 0], [-0.2, -0.32, 0], [0.36, -0.3, 0]], [-1.9, 0]] },
  otter: { cut: 0.5, in: [-0.8, -0.8, 0.5], to: [0, -0.02, -0.06], z: 0.5, with: ['heart', 0.12, OWN, [[-0.6, 0.24, 0.2], [0.6, 0.28, -0.2], [0, 0.46, 0]]] },
  orca: { cut: -0.35, in: [-1, -0.9, 0.7], to: [0.04, 0.02, -0.12], z: 0.62, with: ['drop', 0.13, WET, [[-0.7, 0, 0.8], [-0.52, 0.34, 0.4], [0.5, 0.4, -0.3], [0.78, 0.08, -0.8]], [0, -0.5]] },
  fox: { cut: -0.75, in: [-0.7, -0.6, 0.4], to: [0, -0.04, 0], z: 0.52, with: ['lantern', 0.16, GOLD, [[-0.84, 0.16, 0.1], [-0.6, 0.33, 0.06], [-0.3, 0.44, 0], [0.3, 0.44, 0], [0.6, 0.33, -0.06], [0.84, 0.16, -0.1]], [0, 0.9]] },
  xolo: { cut: 1.3, in: [-0.5, -1, 0.2], to: [0, 0, 0], z: 0.52, with: ['candle', 0.15, GOLD, [[-0.84, -0.3, 0], [-0.58, -0.22, 0], [0.58, -0.22, 0], [0.84, -0.3, 0], [-0.78, 0.16, 0], [0.78, 0.16, 0]], [0, -0.9]] },
  cougar: { cut: 0.1, in: [-1.5, 0, 0.1], to: [0.02, -0.02, 0], z: 0.62, with: ['snow', 0.12, SNOW, [[-0.8, 0.26, 0.4], [-0.56, -0.24, 1], [-0.34, 0.42, 0.2], [0.5, 0.38, 0.8], [0.76, -0.1, 0.1], [0.84, 0.3, 0.5]], [-1.4, 0.3]] },
  garibaldi: { cut: 1.5, in: [-1.3, 0, 0.2], to: [0, 0.02, -0.04], z: 0.5, with: ['kelp', 0.42, GREEN, [[-0.76, -0.1, 0.06], [0.78, -0.08, -0.08], [-0.5, -0.22, -0.1], [0.54, -0.24, 0.1]], [0, -1]] },
  kangal: { cut: 0.3, in: [-1.2, -0.2, 0.3], to: [0, 0, -0.04], z: 0.58, with: ['bone', 0.16, OWN, [[-0.64, 0.28, 0.4], [0.64, 0.26, -0.5]]] },
  elk: { cut: -1.5, in: [0, -1.2, 0], to: [0, -0.04, 0], z: 0.62, with: ['snow', 0.13, SNOW, [[-0.8, 0.1, 0.2], [-0.62, 0.36, 0.6], [0.62, 0.36, 0.1], [0.8, 0.1, 0.8]]] },
  pheasant: { cut: -0.3, in: [-0.8, 0.8, 0.5], to: [0.06, -0.02, 0], z: 0.52, with: ['feather', 0.26, GOLD, [[-0.7, 0, 1.2], [-0.56, 0.26, 0.8], [-0.3, 0.42, 0.4], [0, 0.48, 0], [0.32, 0.42, -0.4]], [0, 0]] },
  crocodile: { cut: 0.05, in: [0, -1.2, 0], to: [0, -0.02, 0], z: 0.6, star: [14, 0.6, 0.86] },
  rascasse: { cut: 0.7, in: [0, -0.8, 0], to: [0, -0.02, 0], z: 0.54, star: [18, 0.5, 0.96], lines: 2 },
  heron: { cut: -1.35, in: [-0.3, 1.1, 0.5], to: [0, 0, -0.06], z: 0.6, lines: 1 },
  faience: { cut: 0.04, in: [0, -1.2, 0], to: [0, -0.04, 0], z: 0.56, with: ['bloom', 0.2, () => [P.white, P.pink, P.butter], [[-0.76, -0.2, -0.2], [-0.58, 0.2, 0.1], [0.58, 0.2, -0.1], [0.76, -0.2, 0.2], [0, 0.44, 0]], [0, -1]] },
  unicorn: { cut: -0.25, in: [-1.6, -0.1, 0.1], to: [0.02, -0.04, 0], z: 0.6, with: ['bloom', 0.13, () => [P.white, P.pink, P.butter], [[-0.8, 0.06, 0.2], [-0.6, 0.34, 0.5], [-0.42, -0.34, 0], [0.56, 0.36, 0.3], [0.8, 0.02, 0.7]], [-1.4, 0]], lines: 2 },
  redpanda: { cut: -.4, in:[-1.2,.3,0], to:[0,0,0], z:.56, lines:2 },
  giraffe: { cut: .25, in:[0,-1.3,.14], to:[0,0,0], z:.59, star:[6,.54,.9,()=>[P.butter,P.orange,P.white]] },
  tiger: { cut: .72, in:[1.3,.85,.3], to:[0,0,0], z:.64, lines:3 },
  schnauzer: { cut: -0.85, in: [-1.4, -0.2, 0.25], to: [0.02, -0.02, -0.05], z: 0.6, with: ['bone', 0.17, OWN, [[-0.74, 0.22, 0.5], [-0.52, 0.42, -0.3], [0.56, 0.4, 0.4], [0.78, 0.12, -0.5]], [-1.4, 0.2]], lines: 2 },
  griffin: { cut: 1.1, in: [0, 1.1, 0.3], to: [0, 0, 0], z: 0.58, star: [9, 0.62, 0.92, () => [P.butter, P.orange, P.white]] },
}; // prettier-ignore
/** strike.js gives its own tools, so that all of them move alike */
export function strikes({ shape, cutting, LIFE }) {
  const strike = {},
    cut = {};
  for (const id in PAPER) {
    const q = PAPER[id];
    cut[id] = q.cut;
    strike[id] = (M, { H, x, y, d, c, key }) => {
      if (q.star) {
        const [n, deep, z, col] = q.star,
          m = M.spawn(K.STAR, LIFE, key).col(...(col ? col(c) : [c.main, c.main, c.pale]));
        m.at(x, y, H * z, H * z, 0.2);
        m.k0 = n;
        m.k1 = deep;
        m.grow = 0.86;
        m.move = hollow;
      }
      for (const [u, v, z] of q.stars || []) {
        const m = M.spawn(K.STAR, LIFE, key).col(z > 0.33 ? c.main : P.butter, c.main, P.white);
        m.at(x + d * u * H, y + v * H, H * z, H * z, u);
        m.k0 = 12;
        m.k1 = 0.34;
        m.grow = 0.86;
        m.move = hollow;
      }
      for (let i = 0; i < (q.lines || 0); i++) cutting(M, x - d * H * 0.12, y + (i - (q.lines - 1) / 2) * H * 0.2, H * 0.95, H * 0.13, d > 0 ? 0.06 : Math.PI - 0.06, c.main, P.white, key, 0.015 * i); // prettier-ignore
      for (let i = 0; i < (q.chips || 0); i++) rock(M, x, y, d, H, i, key);
      if (q.with) {
        const [name, z, col, at, from] = q.with;
        at.forEach(([u, v, t], i) => {
          const f = from ? [x + d * (from[0] || u) * H, y + from[1] * H + v * H * 0.4, d * t] : [x, y, 0];
          shape(M, name, f, [x + d * u * H, y + v * H, -t * d], z * H, col(c), key, 1, 0.008 * i).flipX = d;
        });
      }
      const [a, b, t] = q.in;
      shape(M, id, [x + d * a * H, y + b * H, d * t], [x + d * q.to[0] * H, y + q.to[1] * H, d * q.to[2]], H * q.z, WHITE(c), key).flipX = SIDEWAYS[id] ? d : 1; // prettier-ignore
    };
  }
  return { strike, cut };
}
/** a stone flies past */
function rock(M, x, y, d, H, i, key) {
  const m = M.spawn(K.CHIP, 0.36, key).col(i % 2 ? ROCK : '#a99aa0', P.plum),
    u = ((i * 0.37) % 1) * 1.8 - 0.9;
  m.vel.set(x + u * H - d * H * 0.5, y + H * (0.7 + 0.1 * (i % 3)), 0);
  m.x0 = d * H * 2.4;
  m.x1 = H * (0.07 + 0.03 * (i % 3));
  m.move = tumble;
  tumble(m, 0);
}
const tumble = (m, a) => {
  const t = a * 0.36,
    z = m.x1 * (a > 0.75 ? (1 - a) * 4 : 1);
  m.at(m.vel.x + m.x0 * t, m.vel.y - innerHeight * 3.6 * t * (0.7 + t), z, z, a * 5 + m.sd * 6);
};
// ---------- in the bowl
/** star, ring, how hard the camera feels it (metres each), and with: [drawing, how many, how far out, how large, colours].
 *  down: it shakes the floor. shut: the ring closes in */
export const ACT = {
  land: { star: 0.26, ring: 0.5, push: 0.02, down: 1 },
  croak: { ring: 1.15, push: 0.03, with: ['note', 3, 0.36, 0.075] },
  roll: { ring: 0.42, push: 0.01 },
  prickles: { ring: 0.6, needles: 14 },
  lid: { star: 0.24, with: ['lid', 1, 0.05, 0.17] },
  zoom: { star: 0.3, ring: 0.6, push: 0.02 },
  echo: { ring: 1.2, thin: 1 },
  stamp: { ring: 0.36, down: 1, puff: 3 },
  rumble: { ring: 0.7, push: 0.04, down: 1, puff: 5 },
  drop: { ring: 0.3, star: 0.14 },
  hic: { star: 0.2, ring: 0.36, push: 0.01 },
  firework: { star: 0.4, ring: 0.5, needles: 8, push: 0.015 },
  dig: { ring: 0.36, shut: 1, puff: 5 },
  up: { star: 0.36, ring: 0.6, push: 0.03, puff: 5 },
  whistle: { ring: 1.3, thin: 1, with: ['note', 3, 0.34, 0.075] },
  letgo: { star: 0.26, ring: 0.42, push: 0.015 },
  snack: { star: 0.18, with: ['heart', 1, 0.04, 0.08] },
  sit: { ring: 0.8, push: 0.05, down: 1, puff: 5 },
  yawn: { ring: 0.9, shut: 1 },
  under: { ring: 0.5, shut: 1, with: ['drop', 4, 0.26, 0.07, WET] },
  spray: { fan: 5 },
  remember: { ring: 0.7, shut: 1, with: ['glint', 5, 0.32, 0.075, GOLD] },
  song: { ring: 1.1, thin: 1, with: ['note', 3, 0.36, 0.07] },
  shed: { star: 0.24, ring: 0.44, skin: 1 },
  turn: { star: 0.13 },
  shoal: { push: 0.015 },
  hands: { ring: 0.44, with: ['heart', 2, 0.24, 0.08] },
  splash: { star: 0.34, ring: 0.9, push: 0.045, down: 1, with: ['drop', 5, 0.34, 0.08, WET] },
  wave: { ring: 1, push: 0.03, down: 1, wet: 1, with: ['drop', 4, 0.36, 0.08, WET] },
  foxfire: { star: 0.2, ring: 0.4 },
  lantern: { ring: 0.24 },
  come: { ring: 0.6, shut: 1, with: ['heart', 1, 0.05, 0.08] },
  candle: { ring: 0.24 },
  stroll: { ring: 0.6, puff: 6, down: 1 },
  snow: { flakes: 5 },
  home: { ring: 0.5, shut: 1, with: ['heart', 1, 0.05, 0.08] },
  kelp: { ring: 0.7, shut: 1 },
  bark: { ring: 0.9, push: 0.012, thin: 1 },
  woof: { star: 0.3, ring: 0.6, push: 0.02, thin: 1 },
  fetch: { star: 0.26, ring: 0.4, push: 0.015 },
  lift: { star: 0.36, ring: 0.5, push: 0.03 },
  frost: { ring: 0.9, with: ['snow', 6, 0.38, 0.085, SNOW] },
  fan: { ring: 0.9, thin: 1, tail: 1 },
  feather: { falls: 1 },
  down: { star: 0.42, ring: 1, push: 0.045, down: 1 },
  snap: { star: 0.38, ring: 0.5, push: 0.02 },
  over: { star: 0.16, ring: 0.36 },
  spines: { star: 0.36, ring: 0.8, push: 0.035, needles: 14 },
  gust: { ring: 0.9, thin: 1, push: 0.012 },
  fog: { ring: 1.1, puff: 7 },
  peck: { star: 0.22, beak: 1 },
};
/** what a cry looks like is what a cry sounds like: one sample, soft */
const HEARD = { croak: ['puffer', 0.55, 0.5], whistle: ['bird', 0.6, 1.5], bark: ['bulldog', 0.6, 0.78], woof: ['bulldog', 0.6, 1.42], song: ['bee', 0.4, 1.9], echo: ['squeak', 0.3, 1.9], prickles: ['snap', 0.4, 1.4], firework: ['blast', 0.34, 1.6], gust: ['wind', 0.62, 0.8], wave: ['splash', 0.6, 0.72], lantern: ['bip', 0.3, 1.1], candle: ['bip2', 0.3, 0.9], drop: ['pop', 0.42, 0.8], spray: ['splash', 0.4, 1.5], snack: ['pop', 0.45, 1.3], feather: ['soft', 0.4, 1.7], hic: ['pop', 0.6, 0.62], lid: ['steel', 0.4, 0.7], frost: ['glass', 0.4, 1.3], kelp: ['leaves', 0.6, 0.8], dig: ['rub', 0.5, 1.1], fog: ['wind', 0.4, 0.62], home: ['bip', 0.4, 0.8], stamp: ['knock', 0.5, 0.8], over: ['splash', 0.32, 1.1], shed: ['crack', 0.4, 1.4], remember: ['chime', 0.4, 0.9], hands: ['bip2', 0.4, 1.3] }; // prettier-ignore
/** these belong to somebody else too: tour.js draws the others' */
const SHARED = { splash: 'orca', bark: 'kangal', gust: 'rascasse', peck: 'heron' };
export function act(M, s, e, key) {
  if (e.id === 'dark' || e.id === 'light') return lights(M, e.id === 'dark'), true;
  const q = Object.hasOwn(ACT, e.id) ? ACT[e.id] : null,
    core = M.who(s);
  if (!q || (SHARED[e.id] && SHARED[e.id] !== core)) return false;
  const fx = M.fx,
    c = fx.col[s],
    x = e.x ?? fx.now[s].x,
    z = e.z ?? fx.now[s].z,
    pan = fx.pan(A.set(x, 0, z)),
    y = e.id === 'peck' || e.id === 'lift' ? fx.now[s].y : floorAt(x, z);
  A.set(x, y + 0.1, z);
  N.set(e.nx || 0, 0, e.nz || 0);
  const wet = q.wet || e.id === 'splash';
  if (q.star) fx.hits.star(A, q.star, wet ? P.sky : c.main, c.pale, P.white, q.star > 0.2 ? 9 : 6, 0.42, q.star > 0.2 ? 0.22 : 0.13, key, s); // prettier-ignore
  if (q.ring) {
    // waves grow with r
    const r = e.id === 'wave' ? e.r || 1 : q.ring,
      m = fx.hits.ring(x, z, r, wet ? P.white : c.main, key, s, q.thin ? 0.34 : 0.3, q.thin ? 0.05 : 0.12);
    if (q.shut) {
      m.grow = 1;
      m.move = closes;
      closes(m, 0);
    }
  }
  if (q.push) fx.kick(q.down ? B.set(0, -1, 0) : N, q.push, q.push * 8, q.push * 0.4);
  if (q.down) fx.sound.land(pan, 0.7);
  const h = HEARD[e.id];
  if (h) fx.sound.cry(h[0], h[1], h[2], pan);
  if (q.star > 0.4) fx.crowd(0.8);
  if (q.with) {
    const [name, n, far, size, col] = q.with;
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i / (n - 1) - 0.5) * 2.5 : 0,
        m = fx.air.spawn(K.SHAPE, 0.34, key, s).col(...(col ? col(c) : [P.white, c.main, P.ink]));
      m.cell = name;
      m.p.copy(A).addScaledVector(fx.axes.x, Math.sin(a) * far).addScaledVector(fx.axes.y, 0.14 + Math.cos(a) * far * 0.8); // prettier-ignore
      m.look(size, -a * 0.5);
      m.x0 = size;
      m.wait = i * 0.015;
      m.bias = 0.2;
      m.move = pop;
    }
  }
  for (let i = 0; i < (q.needles || 0); i++) {
    const a = (i / q.needles) * TAU + 0.2,
      m = fx.air.spawn(K.NEEDLE, 0.26, key, s).col(c.pale, c.main, P.white);
    m.vel.set(Math.cos(a) * 2.7, 0.7, Math.sin(a) * 2.7);
    m.p.copy(A).addScaledVector(m.vel, 0.05);
    m.x0 = 0.075;
    m.x1 = 0.012;
    m.bias = 0.1;
    m.move = spark;
    aim(m, m.x0, m.x1);
  }
  for (let i = 0; i < (q.puff || 0); i++) {
    const a = (i / q.puff) * TAU + 0.4,
      m = fx.air.spawn(K.PUFF, 0.32, key, s).col(P.cream, c.pale);
    m.vel.set(Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9);
    m.p.copy(A).addScaledVector(m.vel, 0.12);
    m.p.y -= 0.04;
    m.x0 = 0.075;
    m.look(m.x0, 0, 1.25);
    m.move = puff;
  }
  if (q.fan)
    // a jet of drops, from here to there
    for (let i = 0; i < q.fan; i++) {
      const m = fx.air.spawn(K.SHAPE, 0.36, key, s).col(P.white, P.sky);
      m.cell = 'drop';
      m.p.copy(A);
      m.p.y += 0.12;
      m.vel.set(N.x * (1.7 + 0.35 * i) - N.z * (i - 2) * 0.16, 1.3, N.z * (1.7 + 0.35 * i) + N.x * (i - 2) * 0.16);
      m.look(0.05);
      m.x0 = 0.05;
      m.wait = i * 0.025;
      m.bias = 0.1;
      m.move = jet;
    }
  if (q.flakes)
    for (let i = 0; i < q.flakes; i++) {
      const m = fx.air.spawn(K.SHAPE, 0.34, key, s).col(P.white, ICE, P.white);
      m.cell = 'snow';
      m.p.set((fx.rnd() - 0.5) * 1.7, 0.42 + 0.2 * fx.rnd(), (fx.rnd() - 0.5) * 1.7);
      m.vel.set(0.7, -0.9, 0.3);
      m.x0 = 0.05 + 0.03 * fx.rnd();
      m.look(m.x0, fx.rnd() * 3);
      m.move = flake;
    }
  if (q.falls) {
    const m = fx.air.spawn(K.SHAPE, 0.36, key, s).col(P.butter, P.orange, P.ink);
    m.cell = 'feather';
    m.p.copy(A);
    m.p.y += 0.42;
    m.vel.set(0, -1.1, 0);
    m.look(0.11, 0.5);
    m.x0 = 0.11;
    m.move = flake;
  }
  if (q.tail)
    // its tail opens behind it
    for (let i = -3; i < 4; i++) {
      const m = fx.air.spawn(K.SHAPE, 0.42, key, s).col(P.butter, c.main, P.ink),
        a = i * 0.36;
      m.cell = 'feather';
      m.p
        .copy(A)
        .addScaledVector(fx.axes.x, Math.sin(a) * 0.28)
        .addScaledVector(fx.axes.y, Math.cos(a) * 0.28);
      m.look(0.2, -a);
      m.x0 = 0.2;
      m.wait = Math.abs(i) * 0.018;
      m.bias = -0.05;
      m.move = pop;
    }
  if (q.skin) {
    // the old one stays behind for a moment
    const m = fx.air.spawn(K.SHAPE, 0.4, key, s).col(P.cream, c.pale, P.plum);
    m.cell = 'cicada';
    m.p.copy(A);
    m.p.y += 0.1;
    m.look(0.26);
    m.x0 = 0.26;
    m.vel.set(0, 0.5, 0);
    m.move = flake;
  }
  if (q.beak) {
    fx.pos(s, A);
    B.copy(A).addScaledVector(N, Math.min(0.9, e.r || 0.7));
    const m = fx.air.spawn(K.STROKE, 0.24, key, s).col(P.white, c.main);
    m.span(A, B, 0.045, fx.eye);
    m.k0 = 1;
    m.k1 = 0.15;
    m.move = drying;
  }
  return true;
}
const closes = (m, a) => {
  m.grow = 1 - 0.85 * (1 - (1 - a) ** 2);
  m.k0 = 0.1 * m.grow;
};
const drying = (m, a) => {
  m.dry = a < 0.3 ? 0 : ((a - 0.3) / 0.7) * 1.95;
};
const puff = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt * (1 - a));
  m.size = m.x0 * (0.7 + 0.6 * a) * (a > 0.45 ? 1 - ((a - 0.45) / 0.55) ** 2 : 1);
};
const jet = (m, a, dt) => {
  m.vel.y -= 5.5 * dt;
  m.p.addScaledVector(m.vel, dt);
  m.size = m.x0 * (a > 0.75 ? (1 - a) * 4 : 1);
};
const flake = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt);
  m.turn += 2.2 * dt;
  m.size = m.x0 * Math.min(1, 0.4 + a * 5) * (a > 0.6 ? 1 - ((a - 0.6) / 0.4) ** 2 : 1);
};
/** a drawing that stands on the floor of the bowl for this frame */
function stands(M, p, cell, up, size, col, turn = 0, wide = 1) {
  const m = M.fx.air.put(K.SHAPE).col(...col);
  m.cell = cell;
  m.p.set(p.x, floorAt(p.x, p.z) + up, p.z);
  m.look(size, turn);
  m.wide = wide;
  m.bias = 0.04;
  return m;
}
/** flat on it. col: [colour, shade] */
function lies(M, p, k, r, col, y = 0.008) {
  const m = M.fx.floor.put(k).col(...col);
  m.p.set(p.x, y, p.z);
  m.lie(r);
  return m;
}
export function patch(M, p, c, grow) {
  const fx = M.fx,
    core = M.core(p.own ? p.own - 1 : 0),
    beat = Math.sin(fx.t * 7 + p.x * 9);
  if (p.kind === PATCH.FIRE && (core === 'fox' || core === 'xolo')) {
    // a light on the floor and what gives it
    const m = lies(M, p, K.DISC, p.r * 0.95 * grow, [P.butter, P.orange]);
    m.k0 = 0.1;
    if (core === 'fox')
      stands(M, p, 'lantern', 0.15 + 0.01 * beat, 0.105 * grow, [P.butter, c.main, P.ink], 0.06 * beat);
    else stands(M, p, 'candle', 0.1, 0.115 * grow, [P.butter, P.orange, P.ink], 0, 1 + 0.03 * beat);
  } else if (p.kind === PATCH.HONEY && core === 'unicorn') {
    // a piece of meadow: green, and three flowers in it
    const m = lies(M, p, K.SPLAT, p.r * 1.15 * grow, ['#79c26a', '#3f9a5c', P.white]);
    m.sd = 0.3 + 0.1 * Math.round(p.z * 5);
    for (let i = 0; i < 3; i++) {
      const a = p.x * 9 + i * 2.1;
      B.set(p.x + Math.cos(a) * p.r * 0.55, 0, p.z + Math.sin(a) * p.r * 0.55);
      stands(M, B, 'bloom', 0.045 * grow, 0.06 * grow, [i ? P.white : P.butter, i === 2 ? c.main : P.pink, P.butter], a + 0.1 * beat); // prettier-ignore
    }
  } else if (p.kind === PATCH.HERD && core === 'goat') {
    const hop = Math.abs(Math.sin(fx.t * 11 + p.x * 4)),
      m = fx.air.put(K.CHIP).col('#b5a7ab', '#6f6169');
    m.p.set(p.x, floorAt(p.x, p.z) + 0.07 + 0.05 * hop, p.z);
    m.look(0.115 * grow, fx.t * 6 + p.z * 3);
    m.sd = 0.3 + 0.1 * Math.round(p.ez * 3);
    m.bias = 0.05;
    lies(M, p, K.DISC, 0.09 * grow, [P.ink]);
  } else if (p.kind === PATCH.HERD && core === 'sardine') {
    const right = p.ex * fx.axes.x.x + p.ez * fx.axes.x.z;
    stands(
      M,
      p,
      'sardine',
      0.09 + 0.012 * beat,
      0.115 * grow,
      [P.white, c.main, P.ink],
      0.1 * beat,
      right < 0 ? -1 : 1,
    );
    lies(M, p, K.DISC, 0.06 * grow, [P.ink]);
  } else if (p.kind === PATCH.INK && (core === 'snail' || core === 'otter' || core === 'elk')) {
    const [a, b] = core === 'snail' ? [SLIME, '#5fa877'] : core === 'otter' ? [P.sky, '#5ea9cc'] : [ICE, P.sky];
    if (core === 'elk') {
      // a sheet of ice: its edge, and one star of frost in it
      const m = lies(M, p, K.STAR, p.r * 1.15 * grow, [a, b, P.white]);
      m.k0 = 9;
      m.k1 = 0.82;
      m.sd = 0.4;
      const w = lies(M, p, K.SHAPE, p.r * 0.72 * grow, [P.white, P.white, P.sky], 0.014);
      w.cell = 'snow';
    } else {
      const m = lies(M, p, K.SPLAT, p.r * 1.15, [a, b, P.white]);
      m.sd = 0.31 + 0.1 * Math.round(p.x * 5);
      m.grow = grow;
    }
  } else if (p.kind === PATCH.BUMPER && (core === 'dumpling' || core === 'raccoon')) {
    stands(M, p, core === 'dumpling' ? 'dumpling' : 'lid', 0.1 * grow, 0.13 * grow, [P.white, c.main, P.ink], 0, 1 + 0.03 * Math.sin(fx.t * 11)); // prettier-ignore
    const r = lies(M, p, K.DISC, p.r * 1.35 * grow, [c.main], 0.01);
    r.k0 = 0.16;
  } else if (p.kind === PATCH.BUMPER && core === 'griffin') {
    // pieces of it, each turned another way, a ring of gold on the floor round them
    stands(M, p, 'shard', 0.09 * grow, (0.115 + 0.006 * beat) * grow, ['#b7a3cc', '#fff4e6', '#f2a51f'], p.x * 7 + p.z * 5 + 0.08 * beat, p.x > 0 ? -1 : 1); // prettier-ignore
    const r = lies(M, p, K.DISC, p.r * 1.35 * grow, [P.butter], 0.01);
    r.k0 = 0.16;
  } else if (p.kind === PATCH.WALL && core === 'garibaldi') {
    // three fronds side by side where the wall stands
    N.set(-p.ez, 0, p.ex);
    for (let i = -1; i < 2; i++) {
      B.set(p.x + N.x * i * p.r * 0.62, 0, p.z + N.z * i * p.r * 0.62);
      stands(M, B, 'kelp', 0.17 * grow, 0.18 * grow, ['#7fc79a', '#2f8f6d', P.ink], 0.09 * Math.sin(fx.t * 2.4 + i), i ? 0.8 : 1); // prettier-ignore
    }
    N.set(p.ex, 0, p.ez);
    const m = fx.air.put(K.STROKE).col('#2f8f6d', '#24705a');
    B.set(p.x + p.ez * p.r, floorAt(p.x + p.ez * p.r, p.z - p.ex * p.r) + 0.02, p.z - p.ex * p.r);
    C.set(p.x - p.ez * p.r, floorAt(p.x - p.ez * p.r, p.z + p.ex * p.r) + 0.02, p.z + p.ex * p.r);
    m.span(B, C, 0.022 * grow, fx.eye);
    m.k0 = m.k1 = 1;
  } else return false;
  return true;
}
/** rushes, as [special, signature]: an arc of air in front of it, arrows on the floor */
const RUN = { hedgehog: 1, snail: 2, goat: 3, panda: 2, otter: 1, cougar: 1, macaque: 0, garibaldi: 0, unicorn: 3, faience: 2, redpanda: 1, giraffe: 2, tiger: 3, schnauzer: 2 };
/** those that jump: their shadow says where they are */
const JUMP = { frog: 1, goat: 2, panda: 1, orca: 1, pheasant: 2, schnauzer: 1 };
/** the move is running. now(k): this is its tick k. flight: tour.js */
export function going(M, s, n, q, id, big, t, flight) {
  const fx = M.fx,
    c = fx.col[s],
    bit = big ? 2 : 1;
  if (JUMP[id] & bit) flight(M, n, q, c);
  if (RUN[id] & bit && n.v > 0.8) {
    N.set(n.vx / n.v, 0, n.vz / n.v);
    const m = fx.air.put(K.ARC).col(P.white, c.main, P.white);
    fx.pos(s, m.p);
    m.look(q.big > 0 ? 0.36 : 0.28, fx.slant(N) - Math.PI / 2);
    m.k0 = 0.2;
    m.k1 = 0.9;
    m.bias = 0.12;
  }
  if (id === 'heron' && !big && t < 32) {
    // the longer it stands the closer the ring
    const r = fx.floor.put(K.DISC).col(c.main);
    r.p.set(n.x, 0.012, n.z);
    r.lie(0.46 - 0.24 * (t / 32));
    r.k0 = 0.09;
    r.k1 = 6;
  } else if (id === 'bat' && big && t < 70) {
    // two eyes in the dark, where it is
    fx.pos(s, A);
    const m = M.sign('bat', A, 0.26, 0.17, c, 0, 0.1);
    m.a = P.white;
    m.b = c.main;
    m.e = P.ink;
  }
}
/** what stays on somebody after their own move, by who they are */
export function around(M, s, n, q) {
  const fx = M.fx,
    core = M.core(s);
  if (core === 'dumpling' && q.push > 0 && !(q.mv && q.big))
    // steam: four flat clouds that go round
    for (let i = 0; i < 4; i++) {
      const a = fx.t * 1.5 + (i / 4) * TAU,
        m = fx.air.put(K.PUFF).col(P.white, P.cream);
      m.p.set(n.x + Math.cos(a) * 0.27, n.y + 0.07 + 0.03 * Math.sin(fx.t * 3 + i), n.z + Math.sin(a) * 0.27);
      m.look(0.085 * clamp(q.push / 14), 0, 1.3);
      m.sd = i * 0.21;
    }
}
/** the lights go out and on again */
function lights(M, off) {
  M.night?.stop();
  M.night = off ? M.fx.R.setGrade({ exposure: 0.6, sat: 0.8, vignette: 0.7, in: 0.1, hold: 1.05, out: 0.14 }) : null;
}
