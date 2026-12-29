// How each creature goes through the paper at the end of its strip: one huge drawing over the whole picture, then the bowl is back.
//   STRIKE[core](marks, { W, H, x, y, d, c, key, rich })    pixels from the bottom left. d: 1 it strikes to the right, -1 to the left
//   CUT[core]    the angle along which the paper comes apart
import { P } from '../../throwfx/ink.js';
import { lerp } from '../../util.js';
import { K } from './marks.js';
import { out, slash, hollow } from './motion.js';
import { strikes } from './wild.js';
export const CUT = {
  cat: -0.85,
  crab: 0.05,
  gull: -1.45,
  puffer: 0.5,
  bulldog: 0.1,
  moth: 1,
  chili: 1.35,
  octopus: -0.4,
  axolotl: 0.3,
  colibri: -0.2,
  bee: 0.9,
  raptor: -1.2,
  sealion: 1.5,
  pelican: -1.4,
  tortoise: 0.02,
  horse: 0.12,
};
const LIFE = 0.36;
/** comes from where it stands in vel (x, y, turn) to x0 x1 x2, at once, and stays until it is gone */
const go = (m, a) => {
  const k = out(Math.min(1, a / 0.3)),
    z = m.size0 * (a > 0.72 ? 1 - ((a - 0.72) / 0.28) ** 2 : 1);
  m.at(lerp(m.vel.x, m.x0, k), lerp(m.vel.y, m.x1, k), z * (m.flipX || 1), z * m.flip, lerp(m.vel.z, m.x2, k));
};
const shape = (M, cell, from, to, size, col, key, flip = 1, wait = 0) => {
  const m = M.spawn(K.SHAPE, LIFE, key).col(...col);
  m.cell = cell;
  m.vel.set(...from);
  [m.x0, m.x1, m.x2] = to;
  m.size0 = size;
  m.flip = flip;
  m.wait = wait;
  m.move = go;
  go(m, 0);
  return m;
};
const cutting = (M, x, y, long, wide, turn, a, b, key, wait = 0) => {
  const m = M.spawn(K.SLASH, 0.38, key).col(P.white, a, b);
  m.at(x, y, long, wide, turn);
  m.k0 = 0.3;
  m.k1 = 0.22;
  m.wait = wait;
  m.grow = 0.25;
  m.move = slash;
  return m;
};
export const STRIKE = {
  // four claws, from one corner to the other
  cat(M, { H, x, y, d, c, key }) {
    for (let i = 0; i < 4; i++)
      cutting(M, x + d * (i - 1.5) * H * 0.2, y + (i - 1.5) * H * 0.05, H * (i % 3 ? 0.82 : 0.66), H * 0.34, d > 0 ? -0.95 : Math.PI + 0.95, c.main, P.white, key, i * 0.022); // prettier-ignore
  },
  // the two halves of a claw shut on the picture
  crab(M, { H, x, y, d, c, key }) {
    const t = d > 0 ? 0 : Math.PI;
    for (const f of [1, -1]) shape(M, 'jaw', [x - d * H * 0.1, y + f * H * 0.42, t + f * d * 0.9], [x + d * H * 0.02, y + f * H * 0.27, t + f * d * 0.3], H * 0.6, [c.pale, c.main, P.ink], key, f * d); // prettier-ignore
  },
  // out of the air, straight down, and the floor jumps
  gull(M, { H, x, y, d, c, key }) {
    for (let i = -2; i < 3; i++) if (i) cutting(M, x + d * H * 0.06 + i * H * 0.27, y + H * 0.12, H * (i % 2 ? 0.8 : 0.6), H * 0.2, -1.5, c.main, P.white, key, 0.012 * Math.abs(i)); // prettier-ignore
    shape(M, 'gull', [x - d * H * 0.2, y + H * 1.1, -d * 0.4], [x + d * H * 0.06, y - H * 0.02, d * 0.06], H * 0.6, [P.white, c.main, P.ink], key); // prettier-ignore
  },
  // bang
  puffer(M, { H, x, y, c, key }) {
    const m = M.spawn(K.STAR, LIFE, key).col(c.main, c.main, c.pale);
    m.at(x, y, H * 0.95, H * 0.95, 0.2);
    m.k0 = 20;
    m.k1 = 0.72;
    m.grow = 0.86;
    m.move = hollow;
    shape(M, 'puffer', [x, y, -0.3], [x, y, 0.05], H * 0.52, [P.white, c.main, P.ink], key);
  },
  // head first, and everything in front of it goes along
  bulldog(M, { H, x, y, d, c, key }) {
    for (let i = 0; i < 4; i++)
      shape(M, 'chev', [x - d * H * 0.9, y, d * -1.5708], [x + d * H * (0.78 - i * 0.34), y + H * 0.02, d * -1.5708], H * (0.46 - i * 0.04), [i % 2 ? c.main : P.white, i % 2 ? c.deep : c.main, P.white], key, 1, i * 0.02); // prettier-ignore
    shape(
      M,
      'bulldog',
      [x - d * H * 0.7, y, d * 0.3],
      [x + d * H * 0.05, y, d * -0.12],
      H * 0.42,
      [P.white, c.main, P.ink],
      key,
    );
  },
  // a lamp comes on
  moth(M, { H, x, y, c, key }) {
    const m = M.spawn(K.STAR, LIFE, key).col(P.butter, P.butter, P.white);
    m.at(x, y, H * 1.25, H * 1.25, 0.1);
    m.k0 = 14;
    m.k1 = 0.3;
    m.grow = 0.86;
    m.move = hollow;
    shape(M, 'moth', [x, y - H * 0.3, 0.3], [x, y + H * 0.02, 0], H * 0.56, [c.pale, c.main, P.ink], key);
  },
  // up in flames, from the lower edge
  chili(M, { W, H, c, key }) {
    for (let i = 0; i < 9; i++) {
      const m = M.spawn(K.FLAME, 0.44, key).col(i % 2 ? c.main : P.vermilion, P.vermilion, i % 2 ? P.butter : c.pale);
      m.vel.set(((i + 0.5) / 9) * W, H * (i % 2 ? 0.62 : 0.86), H * 0.27);
      m.k0 = i * 1.7;
      m.k1 = 0.5;
      m.wait = Math.abs(i - 4) * 0.012;
      m.move = rise;
      rise(m, 0);
    }
  },
  // arms from every side
  octopus(M, { W, H, c, key }) {
    [
      [0.06, 0.1, -0.9], [0.3, -0.02, -0.3], [0.62, -0.02, 0.25], [0.94, 0.12, 0.9],
      [0.12, 0.95, -2.3], [0.48, 1.03, 3.1], [0.86, 0.93, 2.3],
    ].forEach(([u, v, t], i) =>
      shape(M, 'arm', [W * (0.5 + (u - 0.5) * 1.7), H * (0.5 + (v - 0.5) * 1.9), t + 0.8], [W * (0.5 + (u - 0.5) * 0.72), H * (0.5 + (v - 0.5) * 0.62), t], H * 0.4, [P.white, i % 2 ? c.main : c.deep, P.ink], key, 1, i * 0.012)); // prettier-ignore
  },
  // ---- the eight of the World Tour
  // up it comes, again and again
  axolotl(M, { H, x, y, d, c, key }) {
    for (let i = 0; i < 5; i++) shape(M, 'heart', [x, y, 0], [x + (i - 2) * H * 0.34, y + H * (0.24 + 0.12 * (i % 2)), (i - 2) * -0.16], H * 0.13, [c.pale, c.main, P.white], key, 1, i * 0.012); // prettier-ignore
    shape(M, 'axolotl', [x - d * H * 0.1, y - H, d * 0.4], [x, y - H * 0.06, d * -0.06], H * 0.48, [P.white, c.main, P.ink], key); // prettier-ignore
  },
  // there and gone: three lines, and the bird at the end of them
  colibri(M, { H, x, y, d, c, key }) {
    for (let i = -1; i < 2; i++) cutting(M, x - d * H * 0.2, y + i * H * 0.24, H * 0.95, H * 0.13, d > 0 ? 0.1 : Math.PI - 0.1, c.main, P.white, key, 0.02 * (i + 1)); // prettier-ignore
    shape(M, 'colibri', [x - d * H * 1.1, y - H * 0.2, d * -0.5], [x + d * H * 0.12, y, d * -0.14], H * 0.52, [P.white, c.main, P.ink], key); // prettier-ignore
  },
  // all her sisters
  bee(M, { H, x, y, d, c, key }) {
    [[-0.62, 0.2], [0.6, 0.28], [-0.5, -0.28], [0.56, -0.24], [0, 0]].forEach(([u, v], i) =>
      shape(M, 'bee', [x + (u - d) * H * 1.1, y + (v + 0.5 * (i % 2 ? 1 : -1)) * H, d * 0.5], [x + u * H, y + v * H, (i - 2) * 0.08], H * (i === 4 ? 0.44 : 0.24), [i === 4 ? P.white : P.butter, c.main, P.ink], key, 1, i * 0.012)); // prettier-ignore
  },
  // three great steps right across
  raptor(M, { H, x, y, d, c, key }) {
    for (let i = 0; i < 3; i++) shape(M, 'raptor', [x + d * (i - 1) * H * 0.52, y + H * 0.9, d * -0.4], [x + d * (i - 1) * H * 0.52, y + (i % 2 ? 0.14 : -0.12) * H, d * -0.3], H * 0.36, [P.white, c.main, P.ink], key, 1, i * 0.035); // prettier-ignore
  },
  // up on its nose
  sealion(M, { H, x, y, d, c, key }) {
    const m = M.spawn(K.STAR, LIFE, key).col(c.main, c.main, c.pale);
    m.at(x, y, H * 0.95, H * 0.95, 0.2);
    m.k0 = 12;
    m.k1 = 0.5;
    m.grow = 0.86;
    m.move = hollow;
    shape(M, 'bumper', [x, y, 0], [x + d * H * 0.06, y + H * 0.43, d], H * 0.15, [P.white, c.main, c.deep], key);
    shape(
      M,
      'sealion',
      [x, y - H * 0.9, d * 0.3],
      [x, y - H * 0.12, d * 0.08],
      H * 0.44,
      [P.white, c.main, P.ink],
      key,
    );
  },
  // down into the water, and the drops fly
  pelican(M, { H, x, y, d, c, key }) {
    for (let i = 0; i < 6; i++) shape(M, 'drop', [x, y - H * 0.4, 0], [x + (i - 2.5) * H * 0.3, y + H * (0.36 - 0.1 * Math.abs(i - 2.5)), (2.5 - i) * -0.24], H * 0.14, [P.white, P.sky, P.white], key, 1, 0.02 + i * 0.008); // prettier-ignore
    shape(M, 'pelican', [x - d * H * 0.6, y + H, d * -0.7], [x, y - H * 0.06, d * -0.1], H * 0.5, [P.white, c.main, P.ink], key).flipX = d; // prettier-ignore
  },
  // it takes its time, and then there is nothing else in the picture
  tortoise(M, { H, x, y, d, c, key }) {
    shape(M, 'tortoise', [x, y - H * 1.1, d * 0.05], [x, y - H * 0.02, 0], H * 0.62, [P.white, c.main, P.ink], key);
  },
  // the whole herd runs across
  horse(M, { H, x, y, d, c, key }) {
    [
      [-0.66, 0.2, 0.3],
      [-0.6, -0.26, 0.32],
      [0.02, 0.22, 0.34],
      [0.1, -0.1, 0.46],
    ].forEach(([u, v, z], i) => {
      shape(M, 'horse', [x - d * H * 1.6, y + v * H, d * 0.2], [x + d * u * H + d * H * 0.2, y + v * H, d * -0.08], H * z, [i === 3 ? P.white : c.pale, i % 2 ? c.main : c.deep, P.ink], key, 1, i * 0.018).flipX = d; // prettier-ignore
    });
  },
};
// ---- the 27 that came last
const more = strikes({ shape, cutting, LIFE });
Object.assign(STRIKE, more.strike);
Object.assign(CUT, more.cut);
const rise = (m, a) => {
  const k = a < 0.35 ? out(a / 0.35) : 1 - ((a - 0.35) / 0.65) ** 2 * 1.1,
    h = Math.max(0.01, m.vel.y * 0.62 * k);
  m.at(m.vel.x, h * 0.86, m.vel.z * (0.7 + 0.3 * k), h, 0);
};
