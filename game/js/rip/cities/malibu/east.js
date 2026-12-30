// Two ways round East Point. Follow the pennants up onto the arch, or cross on
// driftwood and follow the gulls through the opening to the tide pools.
import { C } from './look.js';
import { CREEK, tuft } from './far.js';
import { arch, block, boulder, pool, clump } from './rocks.js';
import { palm, shadeOf, towel } from './left.js';
import { log, dory } from './camp.js';
import { sleepers } from './paintings.js';

export function shallows(x, z, y) {
  if (y > 0.08 || x < 21 || x > 31) return 1;
  for (let i = 1; i < CREEK.length; i++) {
    const [a, b, w] = CREEK[i - 1], [c, d, v] = CREEK[i];
    if (z > b || z < d) continue;
    const t = (z - b) / (d - b);
    return Math.abs(x - a - (c - a) * t) < w + (v - w) * t ? 0.55 : 1;
  }
  return 1;
}

function pennant(out, x, h, z) {
  out.rod([x, h - 0.1, z], [x, h + 2.4, z], 0.046, { m: 'wall', c: C.teal2, s: 'post', seg: 7 });
  for (let i = 0; i < 2; i++) {
    const y = h + 2.3 - i * 0.52;
    out.poly([[x, y, z], [x + 0.75, y - 0.13, z - 0.85 + i * 0.24], [x, y - 0.47, z]], { m: 'thin', c: i ? C.lemon : C.red, two: 1, s: null });
  }
}

function boardwalk(out) {
  const z = -4.8;
  function tread(x, w, h, overWater = false) {
    out.span([x, overWater ? 0.76 : -0.1, z - 1.25], [x + w, h, z + 1.25], { m: 'wall', c: C.deck2, cap: C.deck, s: 'wood' });
    out.box([x + w / 2, h + 0.012, z], [w - 0.028, 0.025, 2.56], { m: 'wall', c: C.deck3, s: null });
  }
  for (let i = 0; i < 5; i++) tread(20.6 + i * 0.5, 0.5, 0.2 * (i + 1));
  for (let i = 0; i < 22; i++) tread(23.1 + i * 0.39, 0.39, 1, true);
  for (let i = 0; i < 13; i++) tread(31.68 + i * 0.42, 0.42, 1.2 + i * 0.2);
  // Cross-braces keep the space under the low span closed.
  out.hardBox([27.39, 0.4, z], [8.58, 0.8, 2.5], { s: 'wood' });
  for (const side of [-1, 1]) {
    const d = z + 1.245 * side;
    pennant(out, 20.7, 0.2, d);
    for (let i = 0; i <= 4; i++) {
      const x = 23.1 + i * 2.145;
      out.rod([x, -0.15, d], [x, 1.85, d], 0.085, { m: 'wall', c: C.teal, s: 'post', seg: 7 });
      out.rod([x, 1.72, d], [x, 1.87, d], 0.09, { m: 'wall', c: C.white, s: null, seg: 7 });
      if (!i) continue;
      for (const dy of [-0.5, 0.5]) {
        out.rod([x - 2.145, 0.35 - dy * 0.64, d], [x, 0.35 + dy * 0.64, d], 0.06, { m: 'wall', c: C.wood2, s: null });
        out.rod([x - 1.0725, 1.44, d], [x - 1.0725 + dy * 2.145, 1.65, d], 0.035, { m: 'wall', c: C.wood, s: null });
      }
    }
    // the stairs up to the arch stand on driftwood, and the rope goes on beside them
    const X = (i) => 31.68 + i * 1.82, Y = (x) => 1.02 + (x - 31.68) * 0.476; // prettier-ignore
    out.in(0, 0, z + 1.25 * side, side > 0 ? 0 : Math.PI, (q) => sleepers(q, side > 0 ? 31.7 : -37.12, side > 0 ? 37.12 : -31.7, (x) => Y(Math.abs(x)), side + 1)); // prettier-ignore
    for (let i = 1; i < 4; i++) {
      const [x, y, e] = [X(i) - (i === 3 ? 0.12 : 0), Y(X(i)), z + 1.345 * side];
      out.rod([x, 0, e], [x, y + 0.92, e], 0.075, { m: 'wall', c: C.teal, s: 'post', seg: 7 });
      out.rod([x, y + 0.8, e], [x, y + 0.94, e], 0.082, { m: 'wall', c: C.white, s: null, seg: 7 });
      const a = [X(i - 1), Y(X(i - 1)) + (i > 1 ? 0.72 : 0.64), i > 1 ? e : d], b = [x, y + 0.72, e]; // prettier-ignore
      out.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, e], b], 0.035, { m: 'wall', c: C.wood, s: null, seg: 5 });
    }
  }
}

export function pointWalk(out) {
  boardwalk(out);
  arch(out, [37, -4.8], [47, -4.8], 3.4, [3.6, 4.1, 4.6, 4.6, 4.1, 3.6], [2.7, 7.3, 3.1]);
  pennant(out, 46, 3.86, -5.95);
  // Three shelves double as a shorter climb from the inland side.
  for (const [x, z, h, seed] of [[46, -1.85, 2.55, 9], [45.5, 0.75, 1.5, 6], [46, 3.3, 0.62, 1]]) {
    block(out, [[x - 1.6, z - 1.3], [x + 1.6, z - 1.4], [x + 1.3, z + 1.35], [x - 1.4, z + 1.24]].reverse(), h, { seed, lean: 0.3 });
    tuft(out, x + 1, h, z, 0.48, C.moss, seed);
  }
  for (const [x, z, seed] of [[35, -9.8, 3], [46, -10.25, 7]]) {
    block(out, [[x - 2, z - 1.3], [x + 1.8, z - 1.6], [x + 2, z + 1], [x - 1.5, z + 1.45]].reverse(), 0.45, { wet: 0.34, seed });
    pool(out, x, 0.46, z, 1.2, 0.84, seed);
    boulder(out, x - 0.9, -0.24, z - 2, [1.3, 1], 0.95, seed, { wet: 0.56 });
  }
  for (const [x, z, k] of [[38.5, -7, 1.45], [38.1, -2.4, 1.6], [39.4, -1.6, 0.7], [46.7, -7, 1.2], [36, -2.35, 0.9], [30, 0.3, 0.8]]) {
    boulder(out, x, 0, z, [k, k * 0.82], k * 1.1, Math.floor(x));
  }
  for (let i = -1; i <= 1; i++) log(out, [21, 5 + 0.47 * i], [28, 5.3 + 0.47 * i], 0.23);
  out.in(29.7, 0, 8.1, -0.86, (q) => dory(q, { c: C.coral }));
  for (const [x, z, h, seed] of [[31.2, 11.4, 6, 8], [39.8, 9, 5.2, 4], [44.1, 11.3, 7, 2], [30.8, 1.5, 4.5, 6]]) {
    palm(out, x, 0, z, h, { lean: [0.8, -0.65], seed, k: 1.1 });
    clump(out, x, 0, z, 1.5, 1, 0.6, 4, seed);
  }
  shadeOf(out, 35.7, 9.8, [C.lemon, C.white]);
  towel(out, 34.8, 8.7, -0.4, [C.teal, C.mint, C.white]);
  towel(out, 36.6, 9.2, 0.3, [C.coral, C.butter, C.white]);
}
