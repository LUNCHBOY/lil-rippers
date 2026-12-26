// Where everything grows. The giants stand where I want them, one by one: they frame the views and leave a gap for the sun. What is small is strewn
// between them by dice, and keeps off the trail. Pure, runs in node.
import { dice } from '../kit/draw.js';
import { piece } from '../kit/build.js';
import { groundAt as H, normalAt, near, beyond, WAY, STREAM, PADS, RAMPS } from './ground.js';
import { LOGS, CEDAR, STANDS, SEATS } from './plan.js';
import { conifer, sapling, fern, salal, madrona, alder, maple, mushroom, trunk, bough } from './trees.js';
import { rock, log, roots } from './wood.js';
import { C } from './look.js';
const { sin, cos, PI, hypot, min, max, floor } = Math;
/** [x, z, radius, height, kind, lean x, lean z] */
export const GIANTS = [
  // round the place where you arrive, and along the first way
  [23.4, 27.4, 0.95, 30], [31.6, 28.4, 0.8, 27, 'hemlock'], [33.0, 19.4, 0.7, 24], [19.2, 26.2, 0.8, 28, 'hemlock'], [23.6, 19.4, 1.0, 31, 'fir', 0.6, 0],
  // past the bridge
  [8.6, 24.0, 1.15, 33], [9.4, 15.8, 0.75, 26, 'hemlock'], [3.6, 24.4, 0.95, 29, 'cedar'], [-1.4, 22.6, 0.8, 28], [0.6, 13.2, 1.2, 34, 'fir', 0.5, -0.4],
  [-6.4, 21.8, 0.95, 30, 'hemlock'], [-5.4, 13.0, 0.85, 28], [5.4, 11.6, 0.7, 25, 'hemlock'],
  // round the big cedar and down to the lookout
  [-10.6, 22.6, 0.8, 27], [-22.4, 13.2, 1.0, 30, 'cedar'], [-17.8, 10.2, 0.75, 27, 'hemlock'], [-9.6, 9.4, 1.05, 32], [-17.4, 4.2, 0.9, 29], [-22.4, 5.4, 0.8, 27, 'hemlock'],
  [-21.6, -1.6, 0.95, 29], [-17.3, -1.4, 0.7, 24, 'hemlock'], [-4.8, 9.2, 0.65, 24, 'hemlock'],
  // beside the creek and the climb
  [18.0, -4.2, 0.7, 22, 'fir', 0, -0.8], [32.6, 5.8, 0.8, 25], [32.8, -5.2, 0.7, 22, 'hemlock'], [25.0, 12.0, 0.6, 21, 'hemlock'], [32.6, 13.8, 0.85, 26, 'cedar'],
  // from the place where you arrive the city is only seen in pieces, between these
  [26.4, -5.8, 0.85, 30, 'hemlock'], [24.9, -9.6, 0.75, 29],
  // the west, behind the stairs
  [-27.0, -5.6, 0.75, 23], [-33.6, -8.8, 0.8, 22, 'fir', 0, -0.6],
]; // prettier-ignore
const NOSE = STANDS.concat(SEATS);
/** room for something r wide, beside the trail and out of everybody's way? */
export function free(x, z, r = 0.3, o = {}) {
  if (beyond(x, z) > (o.bank ?? 1.2)) return false;
  if (near(WAY, x, z)[0] < r + (o.off ?? 0.12)) return false;
  if (near(STREAM, x, z)[0] < r + 0.25) return false;
  if (near(RAMPS, x, z)[0] < r + 0.5) return false;
  for (const [a, b, q, y] of PADS) if (y > -1 && hypot(x - a, z - b) < q * (o.pad ?? 1) + r) return false;
  for (const s of NOSE) if (hypot(x - s.x, z - s.z) < 0.65 + r) return false;
  for (const l of Object.values(LOGS)) {
    const ex = l.b[0] - l.a[0],
      ez = l.b[2] - l.a[2],
      t = max(-0.08, min(1.02, ((x - l.a[0]) * ex + (z - l.a[2]) * ez) / (ex * ex + ez * ez)));
    if (hypot(x - l.a[0] - ex * t, z - l.a[2] - ez * t) < 0.85 + r) return false;
  }
  if (hypot(x - CEDAR.x, z - CEDAR.z) < 4.2 + r) return false;
  for (const [a, b, q] of GIANTS) if (hypot(x - a, z - b) < q * 1.35 + r) return false;
  return true;
}
export const giants = GIANTS.map(([x, z, r, h, kind, lx = 0, lz = 0], i) => ({
  id: 'fir ' + (i + 1),
  at: [x, z],
  draw: (out) =>
    out.with({ s: null }, () => conifer(out, x, z, r, h, { kind, seed: i * 3 + 2, lean: [lx * 2, lz * 2] })),
}));
/** the big cedar. Its foot runs out into buttresses, its top has died twice and grown again */
export function cedar(out) {
  const { x, z, r } = CEDAR,
    t = trunk(out, x, z, r, 27, { n: 22, seed: 5, y: 1.9, solid: 0, lobes: 7, flare: 0.5, deep: 0.2, moss: 0.62, c: [C.cedar, C.cedar3, C.cedar2, C.cedar], crack: '#5b3440', Y: [0, 0.4, 1, 2, 3.6, 5.6, 8, 11, 15, 20, 27] }); // prettier-ignore
  // solid: its foot, and the trunk past the platform, as wide as the bark up there. Else one walks into it from the platform
  out.hard({ t: 'cyl', c: out.P(x, 2.45, z), r: r * 1.1, h: 0.55 }, { s: 'bark' });
  out.hard({ t: 'cyl', c: out.P(x, 3.6, z), r: 2, h: 1.7 }, { s: 'bark' });
  out.hard({ t: 'cyl', c: out.P(x, 9.4, z), r: 1.8, h: 7.5 }, { s: 'bark' });
  for (let i = 0; i < 26; i++) {
    const y = 11.4 + i * 0.62,
      a = i * 2.39996 + 0.7,
      [cx, cy, cz] = t.at(y),
      q = t.rad(y) * 0.8;
    bough(out, [cx + sin(a) * q, cy, cz + cos(a) * q], a, 6.6 * (1 - i * 0.022) * t.R.in(0.85, 1.1), { r: t.R, c: i % 3 ? C.bough : C.bough3, c2: C.bough2, rise: 0.05, droop: 0.6, hang: 0.24, wide: 0.36 }); // prettier-ignore
  }
  // a dead top beside the living one
  out.rod([x + 1.2, 13, z - 0.6], [x + 2.6, 19.5, z - 1.4], 0.4, {
    m: 'wall',
    c: '#b8a4a0',
    s: null,
    r2: 0.12,
    seg: 7,
  });
  for (const [a, l] of [[0.6, 2.2], [2.4, 2.9], [4.4, 2.0]]) fern(out, x + sin(a) * (r + l * 0.62), H(x + sin(a) * (r + l * 0.62), z + cos(a) * (r + l * 0.62)), z + cos(a) * (r + l * 0.62), 0.8, { fine: 1, n: 10 }); // prettier-ignore
}
/** the red trees at the edge */
export function madronas(out) {
  madrona(out, -6.5, -6.6, { lean: [-0.2, -1], seed: 3, k: 1.05 });
  madrona(out, -11.4, -7.6, { lean: [0.3, -1], seed: 8, k: 1.0 });
  madrona(out, 7.7, -5.2, { lean: [0.05, -1], seed: 5, k: 1.12, tops: [[2.6, 4.9, -0.6], [3.4, 3.9, 0.7], [1.4, 5.0, 0.9], [1.0, 4.6, -1.6]] }); // prettier-ignore
  madrona(out, -19.3, -9.2, { lean: [0.5, -1], seed: 4, k: 0.86 });
  madrona(out, 13.6, -6.0, { lean: [0.3, -1], seed: 11, k: 0.9 });
}
export function maples(out) {
  maple(out, 11.0, 12.8, 8.6, { seed: 2, w: 5.6, turn: 0.6 });
  maple(out, -2.6, 25.6, 9.4, { seed: 5, w: 6.0 });
  maple(out, 27.0, 28.6, 9.0, { seed: 9, w: 5.4, turn: 1 });
  maple(out, -20.4, 21.8, 9.2, { seed: 4, w: 5.2, turn: 2 });
  maple(out, 21.6, 9.4, 6.4, { seed: 7, w: 4.4, limbs: 4, tufts: 5 });
  maple(out, -23.6, 0.8, 7.4, { seed: 12, w: 4.6, turn: 1.4, tufts: 5 });
  for (const [x, z, r, h, s] of [
    [15.6, 17.8, 0.13, 10, 1],
    [11.4, 17.6, 0.11, 9, 2],
    [16.4, 25.0, 0.14, 11, 3],
    [11.4, 26.0, 0.12, 9.6, 4],
    [19.4, 9.2, 0.12, 9, 6],
    [24.2, -8.2, 0.12, 8.4, 8],
    [18.8, -10.2, 0.13, 8, 9],
    [31.6, -12.6, 0.12, 8.6, 10],
  ]) {
    // prettier-ignore
    const p = alder(out, x, z, r, h, s);
    out.plant({ kind: 'bush', at: [p[0], p[1] - 1.6, p[2]], size: [2.6, 1.5, 2.6], color: s % 2 ? '#9fb84a' : '#b9c04c', color2: '#e8b83e', share: 0.3, seed: s, dab: 0.36 }); // prettier-ignore
  }
}
/** strewn: [how many, what] */
function under(put) {
  const r = dice(41),
    strew = (n, fn, box = [-32, 32, -6, 29]) => {
      for (let i = 0; i < n; i++) fn(r.in(box[0], box[1]), r.in(box[2], box[3]), i);
    },
    // ferns come in drifts: thick in some places, none in others
    drift = (x, z) => sin(x * 0.42 + 1) * cos(z * 0.37 - 0.6) + 0.5 * sin(x * 0.9 + z * 0.7);
  strew(900, (x, z, i) => {
    if (drift(x, z) < -0.12 || !free(x, z, 0.42, { off: -0.02 }) || normalAt(x, z)[1] < 0.55) return;
    const d = near(WAY, x, z)[0];
    if (d > 6 && i % 2) return;
    put(x, z, fern, x, H(x, z) - 0.03, z, r.in(0.62, 1.12), { fine: d < 2.4 ? 1 : 0, n: d < 2.4 ? 9 : 7, seed: i });
  });
  const shrubs=[];
  strew(260, (x, z, i) => {
    const b = beyond(x, z);
    if (drift(x, z) > 0.1 || !free(x, z, 0.5) || normalAt(x, z)[1] < 0.6 || (b > 0 && b < 1.1)) return;
    const size = r.in(0.4, 0.85);
    // Keep single clumps distinct so the woodland floor stays visible between them.
    if (shrubs.some(([a, b, k]) => hypot(a - x, b - z) < (k + size) * 0.52)) return;
    shrubs.push([x, z, size]);
    put(x, z, salal, x, H(x, z) - 0.05, z, size, { seed: i, leaf: 0.14, ...(i % 4 === 0 && { cs: [C.huckle, '#93b84e', '#c5d468'], leaf: 0.12, n: 34, berry: C.red, tall: 1.4 }), ...(i % 4 === 1 && { cs: ['#d8a23c', C.maple, '#a9b04a'], n: 18, tall: 1.2 }) }); // prettier-ignore
  });
  const saplings=[];
  strew(70, (x, z, i) => {
    const b = beyond(x, z); // none where people come to the end of the world and stand in it
    if (!free(x, z, 0.8, { off: 0.7 }) || normalAt(x, z)[1] < 0.7 || (b > 0 && b < 1.2)) return;
    const h = r.in(1.3, 4.2);
    // Leave the route from the practice bowl to the coffee stand open.
    if (x > 3 && x < 9 && Math.abs(z - (4.3 - 0.25 * x)) < 1.1) return;
    if (saplings.some(([u, v]) => hypot(x - u, z - v) < 1.16)) return;
    saplings.push([x, z]);
    put(x, z, sapling, x, H(x, z), z, h, i);
  });
  // stones with moss on them
  strew(46, (x, z, i) => {
    if (!free(x, z, 0.5, { off: 0.1 })) return;
    const k = r.in(0.2, 0.62);
    put(x, z, rock, x, H(x, z) - k * 0.1, z, [k * 1.2, k * 0.8, k], { seed: i });
  });
}
/** what stands at the creek, on the bluff and at both ends of the beach */
export function stones(out) {
  const r = dice(17);
  // the creek runs between them
  for (let i = 3; i < STREAM.length - 4; i++) {
    const [x, z, , w] = STREAM[i],
      [a, b] = STREAM[i + 1],
      l = hypot(a - x, b - z) || 1,
      s = i % 2 ? 1 : -1,
      k = r.in(0.22, 0.55),
      q = w + 0.35 + r() * 0.4,
      X = x - ((b - z) / l) * s * q,
      Z = z + ((a - x) / l) * s * q;
    if (i % 3 === 2 && near(WAY, X, Z)[0] > 0.8) rock(out, X, H(X, Z) - k * 0.05, Z, [k * 1.1, k * 0.85, k * 1.2], { seed: i, moss: i % 2 ? 0.55 : 0.9, solid: k > 0.35 ? 1 : 0 }); // prettier-ignore
  }
  // the climb beside the creek is a cut in the bank: roots hang out of it over the bare clay, and ferns sit where they hold on
  for (let i = 0; i < 25; i++) {
    const z0 = -17.4 + i * 0.86;
    let foot = 28;
    while (foot < 33 && H(foot + 0.4, z0) - H(foot, z0) < 0.45) foot += 0.2; // where the wall begins
    const top = foot + r.in(2.2, 4.2),
      n = 6,
      k = r.in(0.05, 0.12),
      a = r() * 6,
      low = foot + r.in(0.25, 1.0),
      P = (j) => { const x = top + (low - top) * (j / n), z = z0 + 0.28 * sin(a + j * 1.3) + j * 0.06; return [x, H(x, z) + k * 0.4, z]; }; // prettier-ignore
    out.hose(Array.from({ length: n * 2 + 1 }, (_, j) => P(j / 2)), Array.from({ length: n * 2 + 1 }, (_, j) => k * (1 - j * 0.07)), { m: 'wall', c: r.of([C.fir2, '#8a6458', '#a57e68']), s: null, seg: 6 }); // prettier-ignore
    if (i % 2) fern(out, ...P(n - 1), r.in(0.5, 0.75), { fine: 1, n: 8, seed: i });
    else if (i % 4 === 0) fern(out, ...P(2), r.in(0.55, 0.8), { fine: 1, n: 9, seed: i });
    if (i % 3 === 1) { const x = foot + r.in(0.7, 1.8), z = z0 + 0.45; rock(out, x, H(x, z) - 0.12, z, [0.3, 0.26, 0.34], { seed: i + 3, moss: 0.8, solid: 0 }); } // prettier-ignore
  }
  // ledges of the fall
  for (const [x, z, k] of [[18.9, -3.6, 0.9], [21.6, -3.9, 0.85], [20.2, -3.1, 0.5], [22.4, -4.7, 0.8], [14.9, 30.6, 0.8], [12.9, 29.8, 0.7], [22.9, -9.6, 0.7], [20.2, -9.0, 0.6]]) rock(out, x, H(x, z) - 0.1, z, [k, k * 0.9, k * 0.85], { seed: x }); // prettier-ignore
  // both ends of the beach: boulders that have come down with their trees
  for (const [
    x,
    z,
    k,
    h,
  ] of [[-32.6, -19.6, 2.0, 2.2], [-31.4, -23.4, 1.6, 1.5], [-33.0, -26.6, 2.2, 2.0], [-29.6, -27.6, 0.9, 0.8], [32.4, -18.6, 1.9, 2.4], [31.8, -21.66, 1.61, 1.42], [32.8, -26.4, 2.2, 2.2], [28.6, -24.6, 0.9, 0.8], [27.4, -20.8, 0.7, 0.6], [-26.8, -16.2, 0.8, 0.7]]) // prettier-ignore
    rock(out, x, max(H(x, z), -15.4) - 0.2, z, [k * 1.1, h, k], { seed: x, n: 8, moss: 0.86 });
  const L = log(out, [-34.4, -10.6, -20.6], [-28.6, -14.1, -22.75], 0.62, 0.44, { c: [C.drift2, C.drift3, C.fir2], moss: 0.3, ends: '#c9a98e', seed: 3 }); // prettier-ignore
  roots(out, L.at(1, -0.48), 1.12, PI * 0.8, 4, [C.drift2, C.drift3]);
  log(out, [34.6, -10.4, -17.4], [27.4, -13.7, -26.2], 0.56, 0.4, {
    c: [C.drift, C.drift3, C.fir2],
    moss: 0.25,
    ends: '#c9a98e',
    seed: 9,
  });
}
/** the forest beyond, on the banks: fewer lines the further off */
export function ranks(out) {
  const r = dice(23);
  let n = 0;
  for (let i = 0; i < 900 && n < 62; i++) {
    const x = r.in(-46, 46),
      z = r.in(-20, 40),
      b = beyond(x, z);
    if (b < 2.6 || b > 13 || (z < -14 && b < 4)) continue;
    // a gap for the sun, and the open slope over the climb
    const a = Math.atan2(x, -z);
    if (a > 1.86 && a < 2.12 && x > 20) continue;
    n++;
    const q = r.in(0.4, 0.85);
    conifer(out, x, z, q, r.in(17, 27), {
      low: 1,
      solid: 0,
      seed: i,
      from: r.in(2.4, 6),
      boughs: b < 7 ? 7 : 4,
      wide: 3.4,
      moss: 0.7,
    });
  }
  for (let i = 0; i < 420; i++) {
    const x = r.in(-40, 40),
      z = r.in(-12, 36),
      b = beyond(x, z);
    if (b < 0.8 || b > 6) continue;
    if (i % 3) fern(out, x, H(x, z) - 0.05, z, r.in(0.8, 1.4), { n: 7, seed: i });
    else salal(out, x, H(x, z) - 0.05, z, r.in(0.6, 1.1), { n: 16, seed: i });
  }
}
/** ferns and brush that hold on to the bluff */
function bluff(put) {
  const r = dice(29);
  for (let i = 0; i < 420; i++) {
    const x = r.in(-34, 33),
      z = r.in(-15.6, -5.6),
      y = H(x, z);
    if (
      y > -0.9 ||
      y < -13 ||
      beyond(x, z) > 1.5 ||
      near(RAMPS, x, z)[0] < 0.7 ||
      near(STREAM, x, z)[0] < 0.6 ||
      near(WAY, x, z)[0] < 0.5
    )
      continue;
    const g = sin(x * 0.5 + 2) + 0.7 * sin(x * 1.3 + y * 0.4);
    if (g < 0.1) continue;
    if (i % 3 === 0) put(x, z, salal, x, y - 0.1, z, r.in(0.5, 1.1), { seed: i, n: 20 });
    else put(x, z, fern, x, y - 0.05, z, r.in(0.6, 1.0), { n: 7, seed: i });
  }
}
/** what is strewn, sorted into the squares it stands on: a square that is out of sight is not drawn */
export const strewn = (() => {
  const L = new Map(),
    put = (x, z, f, ...a) => {
      const k = floor((x + 21) / 24) + ',' + floor((z + 47) / 26);
      (L.get(k) || L.set(k, []).get(k)).push([f, a]);
    };
  under(put), bluff(put);
  return [...L].map(([cell, l], i) => ({ ...piece('undergrowth ' + (i + 1), [0, 0, 0], 0, (out) => l.forEach(([f, a]) => f(out, ...a)), { surf: 'wire' }), cell })); // prettier-ignore
})();
export { mushroom };
