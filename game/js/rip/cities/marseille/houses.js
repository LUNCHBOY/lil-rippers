// The fronts round the basin. Old Marseille houses, three windows wide, with shutters and a roof of round tiles; the long blocks of white stone with
// their arcades from about 1950; the town hall with its balcony of 1673; the café on the corner. 0, 0, 0: the middle of a front on the ground, +z the quay.
import { HUE, beam, flat, rect, disc, lit, inside, shelf, goods, counter, pool, holdOn, tone, arc, dice, floorOn, cloth, mix } from '../kit/draw.js'; // prettier-ignore
import { shell, bands, surround, glass, windowIn, doorIn, balcony, awning, boardsOn, railing, wallWith } from '../kit/build.js'; // prettier-ignore
import { bush, pot, table, chair, crate, easel, planter, lampPost } from '../kit/things.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { sails, panisses, tea, dive, pizza, soap, fruit, pots, oil } from './shops.js';
const { PI, cos, sin, round, abs, max, min } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  R = (x, y, w, h, r) => [x - w / 2, y, x + w / 2, y + h, ...(r ? [r] : [])];
/** a pair of shutters with slats. how: 1 both open, 0 both shut, .5 one of them */
export function shutters(out, [x0, y0, x1, y1], c, how = 1, t = 0.1, most = 9) {
  const w = (x1 - x0) / 2;
  [-1, 1].forEach((s, i) => {
    const open = how === 1 || (how === 0.5 && i),
      k = open ? min(w, max(0.12, most - t)) : w, // where windows stand close, an open one is folded once
      a = open ? (s < 0 ? x0 - k - t : x1 + t) : s < 0 ? x0 : (x0 + x1) / 2;
    boardsOn(out, a + 0.015, y0, a + k - 0.015, y1, open ? 0.05 : 0.02, tone(c, i ? 0.05 : 0), { n: 7 });
  });
}
/** the edge of a roof as they build it here: two rows of half round tiles in mortar, and the tiles over it. Solid, one can run on it */
export function tiled(out, w, h, d, o = {}) {
  const rise = o.rise ?? 1.1,
    c = o.c || C.tile,
    x = w / 2 + (o.over ?? 0.06),
    f = 0.42,
    b = -d - 0.02,
    E = [[-x, h + 0.16, f], [x, h + 0.16, f], [x, h + 0.16 + rise, b], [-x, h + 0.16 + rise, b]]; // prettier-ignore
  for (const [y, z, k] of [[h - 0.22, 0.12, 0.3], [h - 0.08, 0.25, 0.15]]) beam(out, [-x + 0.03, y, 0], [x - 0.03, y + 0.13, z], tone(c, k), { skip: 'z' }); // prettier-ignore
  const n = round((2 * x) / 0.55);
  for (let i = 0; i < n; i++) {
    const a = -x + (2 * x * i) / n,
      e = -x + (2 * x * (i + 1)) / n,
      m = (a + e) / 2;
    out.poly([[a, E[0][1], f], [e, E[0][1], f], [e, E[2][1], b], [a, E[2][1], b]], W([c, tone(c, 0.1), tone(c, -0.05), c, tone(c, 0.06)][(i * 3) % 5])); // prettier-ignore
    out.poly([[a, E[0][1] - 0.02, f + 0.005], [m, E[0][1] - 0.13, f + 0.005], [e, E[0][1] - 0.02, f + 0.005], [m, E[0][1] + 0.05, f + 0.005]], W(tone(c, 0.2))); // prettier-ignore
  }
  for (const s of [-1, 1]) out.poly(s < 0 ? [[-x, h - 0.1, b], [-x, h - 0.1, f], E[0], E[3]] : [[x, h - 0.1, f], [x, h - 0.1, b], E[2], E[1]], W(tone(c, -0.15))); // prettier-ignore
  out.poly([[x, h - 0.1, b], [-x, h - 0.1, b], E[3], E[2]], W(tone(c, -0.1)));
  beam(out, [-x + 0.05, h - 0.1, f - 0.02], [x - 0.05, h + 0.12, f], tone(c, -0.2), { skip: 'zxX' });
  out.skin(E, [0, 1, 2, 0, 2, 3], { s: 'tiles' });
  // its two ends are walls: from a lower roof beside it one climbs up there
  for (const s of [-1, 1]) out.skin([[s * x, h - 0.1, b], [s * x, h - 0.1, f], E[s < 0 ? 0 : 1], E[s < 0 ? 3 : 2]], s < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], { s: 'tiles' }); // prettier-ignore
}
/** a chimney of plaster with a tile on it */
const chimney = (out, x, y, z, c = C.cream) => {
  beam(out, [x - 0.28, y, z - 0.22], [x + 0.28, y + 1.0, z + 0.22], c, { s: 'house', d: 1 });
  out.poly([[x - 0.34, y + 1.0, z + 0.26], [x + 0.34, y + 1.0, z + 0.26], [x + 0.34, y + 1.28, z], [x - 0.34, y + 1.28, z]], W(C.tile, { two: 1 })), out.poly([[x + 0.34, y + 1.0, z - 0.26], [x - 0.34, y + 1.0, z - 0.26], [x - 0.34, y + 1.28, z], [x + 0.34, y + 1.28, z]], W(C.tile2, { two: 1 })); // prettier-ignore
};
/** plants in a trough or in old tins on a sill */
export const sill = (out, x, y, z, w = 0.9, bloom = HUE.red, c = C.tile2) => {
  out.box([x, y + 0.09, z], [w, 0.18, 0.2], W(c));
  const n = round(w / 0.3);
  for (let i = 0; i < n; i++) bush(out, x - w / 2 + ((i + 0.5) * w) / n, y + 0.26, z + 0.02, 0.16, { bloom, c: i % 2 ? C.leaf : C.leaf2, tufts: 5, dabs: 3, seg: 6, rings: 4 }); // prettier-ignore
};
/**
 * An old house. o: c wall, sh shutters, trim, floors [y, ..] where the upper windows begin, tall, wide, bays, low(out, w, h): the ground floor, holes: its holes,
 * flowers, seed, lamp: 1 somebody is at home, flat: 1 a roof without tiles, foot: height of the darker foot, skip
 * cut: { l: y, r: y } in a corner two houses stand in each other: below y that side is left out, or it would close the doors of the other
 */
export function maison(out, [w, h, d], o = {}) {
  const r = dice(o.seed || 3),
    c = o.c || C.ochre,
    trim = o.trim || C.stone,
    n = o.bays || 3,
    H = o.tall || 1.75,
    B = o.wide || 0.92,
    side = (w - 0.5) / n,
    up = (o.floors || []).flatMap((y, j) => Array.from({ length: n }, (_, i) => ({ q: R(-w / 2 + 0.25 + side * (i + 0.5), y, B, H * (j && j === o.floors.length - 1 ? 0.8 : 1), o.arch), i, j }))); // prettier-ignore
  shell(out, w, h, d, { c, side: o.side || tone(c, -0.08), holes: [...(o.holes || []), ...up.map((u) => u.q)], rooms: o.rooms, parapet: o.flat ? 0.5 : 0, cap: trim, depth: 0.18, l: o.l, r: o.r, skip: (o.skip || '') + Object.keys(o.cut || {}).join('') }); // prettier-ignore
  for (const [s, y] of Object.entries(o.cut || {})) if (y < h) { const x = s === 'l' ? -w / 2 : w / 2, P = [[x, y, -d], [x, y, 0], [x, h, 0], [x, h, -d]]; out.poly(s === 'l' ? P : P.reverse(), W(tone(c, -0.08))); } // prettier-ignore
  if (o.foot !== 0) {
    let x = -w / 2;
    for (const [a, , b] of [...(o.holes || []).filter((q) => q[1] < 0.1), ...(o.rooms || []).map(([a, b]) => [a, 0, b])].sort((a, b) => a[0] - b[0]).concat([[w / 2, 0, w / 2]])) (a - 0.12 > x && beam(out, [x, 0, 0], [a - 0.12, o.foot || 0.5, 0.04], tone(c, -0.2), { skip: 'zy' })), (x = b + 0.12); // prettier-ignore
  }
  for (const y of o.floors || [])
    if (o.string !== 0) beam(out, [-w / 2, y - 0.34, 0], [w / 2, y - 0.22, 0.07], trim, { skip: 'zxX' });
  // quoins of stone at both ends
  if (o.quoins) for (let y = 0.5; y < h - 0.4; y += 0.52) for (const s of [-1, 1]) beam(out, [s < 0 ? -w / 2 : w / 2 - (round(y / 0.52) % 2 ? 0.42 : 0.28), y, 0], [s < 0 ? -w / 2 + (round(y / 0.52) % 2 ? 0.42 : 0.28) : w / 2, y + 0.49, 0.03], trim, { skip: 'zyY' }); // prettier-ignore
  up.forEach(({ q, i, j }) => {
    const how = o.how?.[j * n + i] ?? [1, 1, 0.5, 1, 0, 1][(r() * 6) | 0],
      home = o.lamp && (i * 2 + j + (o.seed || 0)) % 3 === 0;
    windowIn(out, q, { stone: trim, t: 0.1, ny: 3, sill: 1, c: HUE.cream, bar: 0.05, dark: o.dark || '#46598c', sky: '#a5cfe4', curtain: how === 1 && r() < 0.45 && !home ? HUE.cream : 0, glow: home && how ? '#ffd38a' : 0 }); // prettier-ignore
    if (o.sh !== 0) shutters(out, q, o.sh || C.blue, how, 0.1, (side - B) / 2 - 0.02);
    if (o.flowers && r() < o.flowers)
      sill(out, (q[0] + q[2]) / 2, q[1], 0.17, 0.86, r.of([HUE.red, HUE.pink, '#ff9f4a', '#ffffff']));
  });
  if (!o.flat)
    tiled(out, w, h, d, { c: o.roof || C.tile, over: o.over }), chimney(out, -w * 0.28, h + 0.6, -2.2, tone(c, 0.2));
  o.low?.(out, w, h);
}
// ---------- what is on the ground floor ----------
/** a plain door with a step, a number, a small lamp over it */
export const door = (x, c, w = 1.05, h = 2.35) => ({ q: R(x, 0, w, h), c });
const doorAt = (out, { q, c }, trim = C.stone) => {
  surround(out, q, 0.13, trim, { key: 1 });
  doorIn(out, q, { n: 1, c, glazed: 0, panels: 3, depth: 0.18 });
};
/** a shop window in lamplight with a wooden front round it. show(out, q, z): what stands in it, from shops.js. Without: letters for goods() on shelves */
export const shopWindow = (out, q, c, o = {}) => {
  const z = -(o.depth || 0.18) + 0.01;
  lit.flat(out, rect(q[0], q[1], q[2], q[3]), z, o.light || '#ffd084');
  lit.flat(out, rect(q[0], q[1], q[2], q[1] + 0.32), z + 0.006, tone(o.light || '#ffd084', -0.22));
  if (o.show) o.show(out, q, z);
  else (o.what || ['bjbv', 'vjb', 'bsb']).forEach((w, i, L) => {
    const y = q[1] + 0.1 + (i * (q[3] - q[1] - 0.15)) / L.length;
    shelf(out, q[0], q[2], y, z + 0.01, 0.07, C.wood);
    w &&
      goods(out, q[0] + 0.08, q[2] - 0.08, y, z + 0.04, w, { seed: (o.seed || 1) + i * 3, k: o.k || 1, cols: o.cols });
  });
  surround(out, q, 0.12, c, { d: 0.08, sill: 1 });
};
/** a board of wood over a shop, the whole width, and a moulding on it */
const fascia = (out, x0, x1, y, c, h = 0.62) => (beam(out, [x0, y, 0], [x1, y + h, 0.12], c, { skip: 'z' }), beam(out, [x0 - 0.05, y + h, 0], [x1 + 0.05, y + h + 0.08, 0.2], tone(c, 0.25), { skip: 'z' })); // prettier-ignore
/** a book that shows its face, x its middle, y its foot: a boat, a sun behind hills, a fish, a moon */
const cover = (out, x, y, w, h, i) => {
  const [c, c2, c3] = [['#2f7fc0', '#ffffff', C.red], ['#ffc53a', '#e0563c', '#7a3a5c'], ['#1f9a92', '#ffd56b', '#fff4dd'], ['#33406f', '#ffe08a', '#8f7fd0']][i % 4],
    f = (z, p, k) => lit.flat(out, p.map(([u, v]) => [x + u * w, y + v * h]), 0.12 + z * 0.005, k); // prettier-ignore
  lit.box(out, [x, y, 0.06], [w, h, 0.12], c, { flat: 1 });
  f(1, rect(-0.36, 0.84, 0.36, 0.91), c3);
  if (i % 4 === 0) f(1, [[-0.34, 0.24], [-0.24, 0.12], [0.24, 0.12], [0.34, 0.24]], c3), f(1, [[0.03, 0.28], [0.3, 0.28], [0.03, 0.72]], c2), f(1, [[-0.03, 0.28], [-0.03, 0.62], [-0.24, 0.28]], c2); // prettier-ignore
  if (i % 4 === 1) f(1, disc(0, 0.5, 0.24, 14), c2), f(2, [[-0.5, 0.02], [0.5, 0.02], [0.5, 0.3], [0.22, 0.46], [-0.08, 0.28], [-0.3, 0.38], [-0.5, 0.26]], c3); // prettier-ignore
  if (i % 4 === 2) f(1, [[-0.4, 0.42], [-0.18, 0.3], [0.1, 0.32], [0.22, 0.42], [0.4, 0.28], [0.4, 0.6], [0.22, 0.46], [0.1, 0.56], [-0.18, 0.56]], c2), f(2, disc(-0.2, 0.46, 0.035, 8), C.navy); // prettier-ignore
  if (i % 4 === 3) f(1, disc(0, 0.46, 0.27, 16), c2), f(2, disc(0.11, 0.52, 0.22, 14), c); // prettier-ignore
};
/** a ledge of stone over the ground floor, deep enough to run on. All along the sunny quay they are at one height */
export const LEDGE = 3.85;
const ledge = (out, x0, x1, d = 0.95, c = C.stone) => {
  out.span([x0, LEDGE - 0.16, 0], [x1, LEDGE, d], { m: 'wall', c, cap: tone(c, 0.2), s: 'stone', skip: 'z' });
  beam(out, [x0 + 0.05, LEDGE - 0.28, 0], [x1 - 0.05, LEDGE - 0.16, d - 0.14], tone(c, -0.1), { skip: 'zY' });
  holdOn(out, x0 + 0.05, x1 - 0.05, LEDGE, d + 0.01);
};
// ---------- the long blocks of white stone: arcades one walks through, over them open loggias, terracotta and smooth stone by turns ----------
export function long(out, [w, h, d], which) {
  const n = 5,
    p = w / n,
    deep = 2.7,
    top = 3.35,
    a = -w / 2,
    y1 = 4.5,
    floors = [y1, y1 + 1.95, y1 + 3.7],
    logs = [],
    wins = [];
  floors.forEach((y, j) => {
    for (let i = 0; i < n; i++)
      (j < 2 && (i + j) % 2 === 0 ? logs : wins).push([
        a + p * i + 0.32,
        y,
        a + p * (i + 1) - 0.32,
        y + (j === 2 ? 1.0 : 1.55),
      ]);
  });
  shell(out, w, h, d, { c: C.stone, side: C.stone2, back: C.stone2, holes: [...logs, ...wins], rooms: [[a + 0.42, w / 2 - 0.42, top, deep]], parapet: 0.35, cap: C.stone, depth: 0.42, inner: C.stone2 }); // prettier-ignore
  // the arcade: wide flat arches on strong pillars
  const arches = Array.from({ length: n }, (_, i) => [
    a + p * i + 0.42,
    0,
    a + p * (i + 1) - 0.42 + (i === n - 1 ? 0 : 0),
    2.95,
    0.62,
  ]);
  out.in(0, 0, 0, 0, (o) =>
    wallWith(o, a, 0, w / 2, top + 0.02, arches, { c: C.stone, depth: 0.55, inner: C.stone2, z: 0.02 }),
  );
  for (let i = 0; i <= n; i++) {
    const x = min(max(a + p * i, a + 0.21), w / 2 - 0.21),
      k = i && i < n ? 0.84 : 0.42;
    out.hardBox([x, 1.5, -0.26], [k, 3.0, 0.56], { s: 'stone' });
    out.poly(
      [
        [x + k / 2, 0, -0.53],
        [x - k / 2, 0, -0.53],
        [x - k / 2, 2.95, -0.53],
        [x + k / 2, 2.95, -0.53],
      ],
      W(C.stone3),
    );
    beam(out, [x - k / 2 - 0.03, 0, -0.5], [x + k / 2 + 0.03, 0.32, 0.07], C.stone3, { skip: 'zy' });
    beam(out, [x - k / 2 - 0.03, 2.25, -0.5], [x + k / 2 + 0.03, 2.35, 0.06], C.stone2, { skip: 'z' });
  }
  // the inner side of the arches' wall, the ceiling of terracotta with its beams, the floor
  wallWith(out, a + 0.42, 0, w / 2 - 0.42, top, [[a + 0.42, 0, w / 2 - 0.42, 2.95]], {
    c: C.stone3,
    depth: 0,
    z: -2.62,
  });
  out.poly(
    [
      [a + 0.4, top - 0.01, -deep],
      [w / 2 - 0.4, top - 0.01, -deep],
      [w / 2 - 0.4, top - 0.01, -0.5],
      [a + 0.4, top - 0.01, -0.5],
    ],
    W(C.terra),
  );
  for (let i = 0; i <= n * 2; i++) beam(out, [a + 0.44 + ((w - 0.96) * i) / (n * 2), top - 0.14, -deep], [a + 0.52 + ((w - 0.96) * i) / (n * 2), top - 0.01, -0.5], tone(C.terra, 0.2), { skip: 'zZY' }); // prettier-ignore
  beam(out, [a + 0.44, top - 0.14, -1.7], [w / 2 - 0.44, top - 0.02, -1.6], tone(C.terra, 0.2), { skip: 'xXY' });
  floorOn(out, rect(a + 0.4, -deep, w / 2 - 0.4, -0.02), C.quay2, 0.0105),
    floorOn(out, rect(a + 0.4, -1.62, w / 2 - 0.4, -1.5), C.stone2, 0.0145);
  for (const s of [-1, 1]) out.poly(s < 0 ? [[a + 0.425, 0, -0.5], [a + 0.425, 0, -deep], [a + 0.425, top, -deep], [a + 0.425, top, -0.5]] : [[w / 2 - 0.425, 0, -deep], [w / 2 - 0.425, 0, -0.5], [w / 2 - 0.425, top, -0.5], [w / 2 - 0.425, top, -deep]], W(C.stone3)); // prettier-ignore
  out.in(0, 0, -deep, 0, (o) => ARCADE[which](o, a + 0.45, w / 2 - 0.45, p));
  for (let i = 0; i < n; i++)
    if (i % 2 === 0) pool(out, a + p * (i + 0.5), 0.02, -1.6, 1.0, 0.8, { a: 0.26, c: '#ffc47a' });
  ledge(out, a + 0.02, w / 2 - 0.02);
  // upstairs
  for (const q of logs) {
    const z = -0.41;
    flat(out, rect(q[0], q[1], q[2], q[3]), z, '#5a6596');
    flat(out, rect(q[0], q[3] - 0.34, q[2], q[3]), z + 0.01, C.terra);
    flat(out, rect(q[0] + 0.25, q[1], q[0] + 0.95, q[3] - 0.36), z + 0.012, '#9cc4dc'),
      flat(out, rect(q[0] + 0.32, q[1] + 0.06, q[0] + 0.88, q[3] - 0.44), z + 0.016, '#7da4cc');
    railing(out, q[0], q[2], q[1], -0.04, { h: 0.72, c: C.iron, solid: 0, pitch: 0.15 });
  }
  wins.forEach((q, i) => {
    const y = q[1],
      m = (q[0] + q[2]) / 2;
    if (y > floors[2] - 0.1) return glass(out, q, -0.4, { nx: 4, ny: 1, c: C.terra, dark: '#5a6b9c', sky: '#a9d3e8' });
    // terracotta with holes on one side, a window on the other
    glass(out, [q[0], y, m + 0.1, q[3]], -0.4, {
      nx: 2,
      ny: 2,
      c: HUE.cream,
      dark: '#5a6b9c',
      sky: '#a9d3e8',
      curtain: i % 3 ? 0 : HUE.cream,
    });
    flat(out, rect(m + 0.1, y, q[2], q[3]), -0.2, C.terra);
    for (let u = 0; u < 3; u++) for (let v = 0; v < 6; v++) flat(out, rect(m + 0.16 + u * 0.2, y + 0.08 + v * 0.245, m + 0.3 + u * 0.2, y + 0.24 + v * 0.245), -0.19, tone(C.terra, -0.45)); // prettier-ignore
    if (i % 4 === 1) boardsOn(out, q[0], q[3] - 0.7, m + 0.1, q[3], -0.3, C.sky, { n: 5 });
  });
  for (const y of [floors[1] - 0.3, floors[2] - 0.3])
    beam(out, [a, y, 0], [w / 2, y + 0.16, 0.08], tone(C.stone, 0.3), { skip: 'zxX' });
  beam(out, [a - 0.05, h - 0.1, 0], [w / 2 + 0.05, h + 0.06, 0.5], C.stone, { skip: 'z' }),
    beam(out, [a, h - 0.13, 0], [w / 2, h - 0.1, 0.46], C.terra, { skip: 'zY' });
}
const ARCADE = {
  /** the ship chandler: ropes, brass, lanterns, paint; beside it a barber and a door */
  chandler(out, x0, x1, p) {
    const s = [x0, x0 + p * 2.9];
    lit.flat(out, rect(x0, 0, x1, 3.35), 0.004, '#c98a68');
    // the shop: a wide opening, a counter in it
    lit.flat(out, rect(s[0] + 0.1, 0, s[1], 2.75), 0.012, '#ffc878'),
      lit.flat(out, rect(s[0] + 0.1, 0, s[1], 0.8), 0.018, '#d8905a');
    for (const y of [1.25, 1.75, 2.25]) shelf(out, s[0] + 0.15, s[1] - 1.4, y, 0.02, 0.1, C.wood);
    // coils of rope on the lowest, tins of paint, lamps on the highest
    for (let i = 0; i < 7; i++) {
      const x = s[0] + 0.5 + i * 0.6, c = ['#f7dfae', C.red, '#fff6e4', C.blue2, '#f7dfae', '#ffc53a', '#fff6e4'][i]; // prettier-ignore
      lit.flat(out, disc(x, 1.44, 0.2, 14, 0.17), 0.1, c), lit.flat(out, disc(x, 1.44, 0.13, 12, 0.11), 0.104, tone(c, -0.2)), lit.flat(out, disc(x, 1.44, 0.08, 10, 0.06), 0.108, '#8a5038'); // prettier-ignore
    }
    goods(out, s[0] + 0.25, s[1] - 1.45, 1.75, 0.08, 'jbjjb', {
      seed: 4,
      cols: [C.red, C.blue, '#ffc53a', '#fff1d6', C.green2],
    });
    for (let i = 0; i < 5; i++) lit.box(out, [s[0] + 0.55 + i * 0.8, 2.25, 0.08], [0.2, 0.26, 0.1], ['#e2b04a', C.red, '#e2b04a', C.blue2, '#e2b04a'][i]), lit.flat(out, rect(s[0] + 0.49 + i * 0.8, 2.31, s[0] + 0.61 + i * 0.8, 2.45), 0.14, '#fff3c0'); // prettier-ignore
    counter(out, s[0] + 0.2, s[1] - 2.1, 0.32, 0.72, 0.98, '#3d5f9f', '#e9c088');
    for (const x of [s[0] + 0.05, s[1]]) beam(out, [x, 0, 0], [x + 0.12, 2.9, 0.1], C.navy, { skip: 'zy' });
    beam(out, [s[0], 2.75, 0], [s[1] + 0.12, 3.3, 0.1], C.navy, { skip: 'z' });
    sign(out, 'accastillage', (s[0] + s[1]) / 2, 3.03, 0.11, 2.7);
    sign(out, 'cordages', s[1] - 0.95, 1.5, 0.06, 0.66, { board: C.navy, t: 0.03, edge: 0.03 });
    // an anchor and two buoys lean on the wall
    out.in(s[1] - 0.42, 0.05, 0.2, 0, (o) => {
      o.rod([0, 0.1, 0], [0.05, 1.15, -0.1], 0.035, W(C.iron)), o.rod([-0.26, 0.98, -0.09], [0.32, 1.0, -0.09], 0.028, W(C.iron)), o.tube([[-0.38, 0.4, 0], [-0.24, 0.16, 0], [0, 0.07, 0], [0.24, 0.16, 0], [0.38, 0.4, 0]], 0.04, W(C.iron)); // prettier-ignore
    });
    // next door: a barber who has just opened, and the door of the house
    const b = [s[1] + 0.35, s[1] + 0.35 + p * 1.05];
    lit.flat(out, rect(b[0], 0.6, b[1], 2.7), 0.012, '#f8e3b0'), lit.flat(out, rect(b[0] + 0.3, 1.2, b[0] + 1.15, 2.3), 0.018, '#bfe3ea'), lit.flat(out, rect(b[0] + 1.35, 1.2, b[1] - 0.2, 2.3), 0.018, '#bfe3ea'), shelf(out, b[0], b[1], 1.1, 0.02, 0.1, '#e8f0ee'), goods(out, b[0] + 0.1, b[1] - 0.1, 1.1, 0.06, 'vv_vjvv_v', { seed: 2, k: 0.7 }); // prettier-ignore
    surround(out, [b[0], 0.6, b[1], 2.7], 0.1, C.wine, { d: 0.07 });
    for (let i = 0; i < 5; i++) flat(out, [[b[1] + 0.2, 1.3 + i * 0.2], [b[1] + 0.34, 1.38 + i * 0.2], [b[1] + 0.34, 1.48 + i * 0.2], [b[1] + 0.2, 1.4 + i * 0.2]], 0.06, i % 2 ? C.red : C.blue2); // prettier-ignore
    doorIn(out, [x1 - 1.25, 0, x1 - 0.2, 2.6], { n: 1, c: C.green2, glazed: 0.35, glow: '#ffd38a', depth: -0.03 });
  },
  /** a small library, a bicycle repair, somebody's kitchen garden in pots */
  library(out, x0, x1, p) {
    lit.flat(out, rect(x0, 0, x1, 3.35), 0.004, '#c08a78');
    const a = [x0 + 0.2, x0 + p * 2.3];
    lit.flat(out, rect(a[0], 0.5, a[1], 2.8), 0.012, '#ffd58c');
    for (const y of [0.62, 1.18, 1.86, 2.3]) shelf(out, a[0], a[1], y, 0.02, 0.08, C.wood);
    // in the middle the ones everybody asks for, with their faces to the street. Rows of backs above and below, not all of them full
    const wide = a[1] - a[0];
    for (const [y, u, v, k] of [[0.62, 0.02, 0.98, 3], [1.86, 0.02, 0.44, 9], [1.86, 0.66, 0.98, 4], [2.3, 0.3, 0.98, 2]]) lit.books(out, a[0] + wide * u, a[0] + wide * v, y, 0.06, v - u > 0.9 ? 0.46 : 0.36, k); // prettier-ignore
    for (let i = 0, n = round(wide / 0.56); i < n; i++) cover(out, a[0] + (wide * (i + 0.5)) / n, 1.18, 0.42, 0.56 + (i % 2) * 0.05, i);
    surround(out, [a[0], 0.5, a[1], 2.8], 0.12, C.green2, { d: 0.08, sill: 1 });
    doorIn(out, [a[1] + 0.3, 0, a[1] + 1.4, 2.7], { n: 1, c: C.green2, glazed: 0.6, glow: '#ffd38a', depth: -0.03 });
    const b = [a[1] + 1.8, x1 - 0.2];
    lit.flat(out, rect(b[0], 0, b[1], 2.8), 0.012, '#f3b978'),
      lit.flat(out, rect(b[0], 0, b[1], 0.7), 0.016, '#b9775a');
    for (let i = 0; i < 4; i++) {
      const x = b[0] + 0.6 + i * 0.92, y = 1.9; // prettier-ignore
      lit.flat(out, disc(x, y, 0.36, 18), 0.03, '#33406f'), lit.flat(out, disc(x, y, 0.31, 18), 0.036, '#f3b978'), lit.flat(out, disc(x, y, 0.05, 8), 0.046, '#33406f'); // prettier-ignore
      for (let k = 0; k < 4; k++) lit.flat(out, [[x + cos(k * 0.785) * 0.32, y + sin(k * 0.785) * 0.32], [x + cos(k * 0.785 + 0.05) * 0.32, y + sin(k * 0.785 + 0.05) * 0.32], [x - cos(k * 0.785) * 0.32, y - sin(k * 0.785) * 0.32], [x - cos(k * 0.785 + 0.05) * 0.32, y - sin(k * 0.785 + 0.05) * 0.32]], 0.041, '#8a98b8'); // prettier-ignore
    }
    goods(out, b[0] + 0.1, b[1] - 0.1, 0.72, 0.08, 'bvjbv', { seed: 8 }),
      shelf(out, b[0], b[1], 0.72, 0.02, 0.12, C.wood);
    surround(out, [b[0], 0, b[1], 2.8], 0.12, C.red, { d: 0.08 });
  },
};
// ---------- the town hall: two wings with a gable each, the middle stands out with door, columns and the balcony ----------
export function hall(out, [w, h, d]) {
  const S = C.stone,
    S2 = C.stone2,
    P = '#f1cdb0', // it is a little pinker than the blocks beside it
    mid = 2.35,
    low = [-4.75, -3.15, 3.15, 4.75].map((x) => R(x, 0.95, 0.95, 1.95)),
    up = [-4.75, -3.15, 3.15, 4.75].map((x) => R(x, 4.35, 0.98, 2.3)),
    gate = R(0, 0, 1.75, 2.95, 0.85),
    side = [-1.62, 1.62].map((x) => R(x, 0.95, 0.72, 1.75, 0.36)),
    tall = [-1.55, 0, 1.55].map((x) => R(x, 3.95, 1.0, 2.55));
  shell(out, w, h, d, {
    c: P,
    side: tone(P, -0.08),
    back: S2,
    holes: [...low, ...up],
    parapet: 0,
    depth: 0.2,
    inner: S2,
  });
  // the middle, half a metre in front of the rest
  out.in(0, 0, 0.5, 0, (o) => {
    wallWith(o, -mid, 0, mid, h, [gate, ...side, ...tall], { c: S, depth: 0.3, inner: S2 });
    for (const s of [-1, 1]) o.poly(s < 0 ? [[-mid, 0, -0.5], [-mid, 0, 0], [-mid, h, 0], [-mid, h, -0.5]] : [[mid, 0, 0], [mid, 0, -0.5], [mid, h, -0.5], [mid, h, 0]], W(S2)); // prettier-ignore
    o.hardBox([0, h / 2, -0.26], [mid * 2, h, 0.52], { s: 'stone' });
    surround(o, gate, 0.16, tone(S, 0.3), { key: 1, d: 0.08 });
    doorIn(o, gate, { c: '#3a5f8f', glazed: 0, panels: 3, depth: 0.3, glow: '#ffd38a', knob: '#e2b04a' });
    for (const q of side)
      windowIn(o, q, { stone: tone(S, 0.3), t: 0.1, nx: 2, ny: 2, depth: 0.3, key: 1, dark: '#4c5f94' });
    // four columns carry the balcony
    for (const x of [-2.12, -1.1, 1.1, 2.12]) {
      o.lathe(
        [x, 0, 0.3],
        [
          [0.2, 0],
          [0.2, 0.3],
          [0.15, 0.36],
          [0.135, 2.9],
          [0.2, 3.02],
          [0.2, 3.2],
          [0, 3.2],
        ],
        { m: 'wall', c: S, s: 'stone', seg: 12, as: 'none' },
      );
      o.hard({ t: 'cyl', c: o.P(x, 1.6, 0.3), r: 0.17, h: 1.6 }, { s: 'stone' });
      for (const k of [-0.1, 0.1]) o.ball([x + k, 2.98, 0.45], 0.05, W(tone(S, -0.1), { seg: 7, rings: 5 }));
    }
    beam(o, [-mid - 0.1, 3.18, 0], [mid + 0.1, LEDGE - 0.12, 0.5], tone(S, 0.12), { skip: 'z' });
    o.span([-mid - 0.25, LEDGE - 0.14, 0], [mid + 0.25, LEDGE, 1.15], {
      m: 'wall',
      c: S,
      cap: tone(S, 0.2),
      s: 'stone',
      skip: 'z',
    });
    railing(o, -mid - 0.1, mid + 0.1, LEDGE, 1.08, { h: 0.86, c: C.iron, rings: 1, solid: 1 });
    holdOn(o, -mid - 0.2, mid + 0.2, LEDGE, 1.16);
    tall.forEach((q, i) => {
      windowIn(o, q, {
        stone: tone(S, 0.3),
        t: 0.1,
        ny: 4,
        depth: 0.3,
        sill: 0,
        dark: '#4c5f94',
        curtain: i === 1 ? '#e06a58' : HUE.cream,
      });
      const m = (q[0] + q[2]) / 2, y = q[3] + 0.2; // prettier-ignore
      flat(o, i === 1 ? arc(m, y, 0.66, 0, PI, 10, 0.34) : [[m - 0.66, y], [m + 0.66, y], [m, y + 0.36]], 0.09, tone(S, 0.35)), beam(o, [m - 0.68, y - 0.08, 0], [m + 0.68, y, 0.14], tone(S, 0.2), { skip: 'z' }); // prettier-ignore
    });
    for (const x of [-2.2, -0.78, 0.78, 2.2]) beam(o, [x - 0.12, LEDGE, 0], [x + 0.12, h - 0.55, 0.07], tone(S, 0.28), { skip: 'zy' }), beam(o, [x - 0.17, h - 0.78, 0], [x + 0.17, h - 0.55, 0.11], tone(S, 0.12), { skip: 'z' }); // prettier-ignore
    // the arms of the town over the door: a blue cross on white
    o.in(0, 3.52, 0.52, 0, (e) => {
      flat(e, [[-0.24, 0.24], [-0.24, -0.04], [0, -0.3], [0.24, -0.04], [0.24, 0.24]], 0, '#ffffff'), flat(e, rect(-0.045, -0.22, 0.045, 0.24), 0.01, C.blue2), flat(e, rect(-0.24, 0.02, 0.24, 0.11), 0.01, C.blue2); // prettier-ignore
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) e.leaves([s * (0.42 + i * 0.16), 0.05 - i * 0.035, 0.02], 0.085, { m: 'thin', c: '#e6cdb4', s: null, tufts: 0, seg: 6, rings: 4, seed: i }); // prettier-ignore
    });
  });
  low.forEach((q) =>
    windowIn(out, q, { stone: S, t: 0.13, ny: 3, key: 1, depth: 0.2, dark: '#4c5f94', curtain: HUE.cream }),
  );
  up.forEach((q, i) => {
    windowIn(out, q, { stone: S, t: 0.12, ny: 4, depth: 0.2, dark: '#4c5f94', curtain: i % 2 ? 0 : HUE.cream });
    beam(out, [q[0] - 0.2, q[3] + 0.18, 0], [q[2] + 0.2, q[3] + 0.28, 0.16], tone(S, 0.2), { skip: 'z' });
  });
  for (const s of [-1, 1]) {
    ledge(out, s < 0 ? -w / 2 + 0.02 : mid + 0.26, s < 0 ? -mid - 0.26 : w / 2 - 0.02, 0.95, S);
    // a gable over each wing, with a round window in it
    const m = s * 3.95;
    out.prism(
      [
        [m - 1.75, h - 0.02],
        [m + 1.75, h - 0.02],
        [m, h + 1.15],
      ],
      -0.3,
      0.06,
      { m: 'wall', c: P, s: null },
    );
    for (const e of [-1, 1]) out.poly([[m + e * 1.95, h, 0.2], [m, h + 1.3, 0.2], [m, h + 1.3, -0.4], [m + e * 1.95, h, -0.4]].slice()[e > 0 ? 'slice' : 'reverse'](), W(tone(S, 0.25), { two: 1 })), out.poly([[m + e * 1.95, h - 0.02, 0.205], [m, h + 1.28, 0.205], [m, h + 1.12, 0.205], [m + e * 1.7, h - 0.02, 0.205]][e > 0 ? 'slice' : 'reverse'](), W(S, { two: 1 })); // prettier-ignore
    flat(out, disc(m, h + 0.45, 0.3, 14), 0.07, S), flat(out, disc(m, h + 0.45, 0.22, 14), 0.08, '#5a6b9c');
  }
  bands(out, -w / 2 - 0.01, w / 2 + 0.01, [
    [h - 0.5, 0.12, 0.06, S],
    [h - 0.18, 0.2, 0.24, tone(S, 0.2)],
  ]);
  out.in(0, 0, 0.5, 0, (o) =>
    bands(o, -mid - 0.01, mid + 0.01, [
      [h - 0.5, 0.12, 0.07, S],
      [h - 0.18, 0.2, 0.3, tone(S, 0.2)],
    ]),
  );
  sign(out, 'hotel', 0, h - 0.29, 0.62, 2.9);
  // the steep roof of slate, two chimneys
  const a = w / 2, y = h + 1.35, k = 0.9; // prettier-ignore
  for (const [p, c] of [[[[-a, h, 0], [a, h, 0], [a - k, y, -k], [-a + k, y, -k]], C.slate], [[[a, h, -d], [-a, h, -d], [-a + k, y, -d + k], [a - k, y, -d + k]], tone(C.slate, -0.1)], [[[a, h, 0], [a, h, -d], [a - k, y, -d + k], [a - k, y, -k]], tone(C.slate, -0.05)], [[[-a, h, -d], [-a, h, 0], [-a + k, y, -k], [-a + k, y, -d + k]], tone(C.slate, 0.06)], [[[-a + k, y, -k], [a - k, y, -k], [a - k, y, -d + k], [-a + k, y, -d + k]], tone(C.slate, 0.2)]]) out.poly(p, { m: 'wall', c, s: 'tiles' }); // prettier-ignore
  for (const x of [-1.6, 1.6])
    beam(out, [x - 0.35, h + 0.7, -3.2], [x + 0.35, h + 2.4, -2.7], P, { s: 'house', d: 1 }),
      beam(out, [x - 0.42, h + 2.4, -3.27], [x + 0.42, h + 2.52, -2.63], S);
  // two flags on the balcony: of the country, and of the town
  for (const [x, cs] of [
    [-0.42, ['#2a4fae', '#ffffff', '#e2402f']],
    [0.42, ['#ffffff', '#3f8fe0', '#ffffff']],
  ]) {
    // prettier-ignore
    const z = 1.62,
      y0 = LEDGE + 0.8,
      e = [x * 2.1, y0 + 1.75, z + 0.9];
    out.rod([x, y0, z - 0.05], e, 0.022, W(HUE.cream));
    for (let i = 0; i < 3; i++) {
      const at = (t, dn) => [x + (e[0] - x) * t, y0 + (e[1] - y0) * t - dn, z + (e[2] - z) * t],
        [u, v] = [0.38 + i * 0.2, 0.38 + (i + 1) * 0.2];
      cloth(out, [at(v, 0), at(u, 0), at(u, 0.72), at(v, 0.72)], cs[2 - i], { amp: 0.07, n: [2, 3], ph: i * 0.8 + x });
      if (x > 0 && i !== 1) cloth(out, [at(v, 0.26), at(u, 0.26), at(u, 0.42), at(v, 0.42)].map(([a, b, c]) => [a, b, c + 0.02]), '#3f8fe0', { amp: 0.07, n: [2, 1], ph: i * 0.8 + x }); // prettier-ignore
    }
  }
  // its back looks out over the square
  out.in(0, 0, -d, PI, (o) => {
    for (const x of [-4.4, -2.2, 0, 2.2, 4.4])
      windowIn(o, R(x, 4.6, 0.95, 1.9), {
        stone: S,
        t: 0.12,
        ny: 3,
        depth: -0.03,
        dark: '#4c5f94',
        curtain: x % 4.4 ? HUE.cream : 0,
      });
    beam(o, [-w / 2, h - 0.2, 0], [w / 2, h, 0.22], S, { skip: 'z' });
  });
}
// ---------- the café on the corner: three doors open, an awning one can climb on ----------
export function bar(out, [w, h, d]) {
  const doors = [-2.15, 0, 2.15].map((x) => R(x, 0, 1.6, 2.65)),
    c = C.butter;
  maison(out, [w, h, d], {
    c, sh: C.green, floors: [4.4, 6.9], tall: 1.8, bays: 3, seed: 5, flowers: 0.5, trim: C.stone, string: 1, foot: 0.4,
    holes: doors,
    low(o) {
      doors.forEach((q, i) => {
        const z = -0.17,
          x = (q[0] + q[2]) / 2;
        surround(o, q, 0.12, C.wine, { d: 0.08 });
        lit.flat(o, rect(...q), z, '#ffcf86'), lit.flat(o, rect(q[0], 0, q[2], 0.92), z + 0.006, '#c97f4c');
        if (i === 1) {
          lit.box(o, [x, 0, z + 0.07], [1.45, 1.05, 0.1], '#7a3f4a'), lit.box(o, [x, 1.05, z + 0.08], [1.55, 0.05, 0.12], '#dfe6ee');
          lit.box(o, [x - 0.3, 1.1, z + 0.07], [0.6, 0.4, 0.08], '#cfd6e2'), lit.flat(o, rect(x - 0.55, 1.2, x - 0.05, 1.28), z + 0.12, C.red);
          for (let k = 0; k < 4; k++) lit.box(o, [x - 0.5 + k * 0.13, 1.5, z + 0.07], [0.08, 0.08, 0.05], k % 2 ? HUE.cream : HUE.sky, { flat: 1 });
          goods(o, x - 0.65, x + 0.7, 1.95, z + 0.05, 'vvvvvv', { seed: 5, k: 1.1, cols: [C.green2, '#ffc53a', C.red, '#fff1d6', C.blue] }), shelf(o, x - 0.75, x + 0.75, 1.95, z + 0.02, 0.08);
        } else {
          shelf(o, q[0] + 0.05, q[2] - 0.05, 1.7, z + 0.02, 0.06), goods(o, q[0] + 0.1, q[2] - 0.1, 1.7, z + 0.05, i ? 'jvkj' : 'kvbj', { seed: i + 2 });
          // a photograph of eleven friends in front of the sea
          lit.box(o, [x, 1.05, z + 0.02], [0.7, 0.44, 0.03], '#7a4a3c', { flat: 1 }), lit.flat(o, rect(x - 0.3, 1.1, x + 0.3, 1.44), z + 0.04, '#8fd0ee');
          for (let k = 0; k < 6; k++) lit.flat(o, disc(x - 0.24 + k * 0.095, 1.24, 0.04, 7, 0.09), z + 0.044, k % 2 ? '#ffffff' : '#5fb0e4'), lit.flat(o, disc(x - 0.24 + k * 0.095, 1.35, 0.025, 7), z + 0.046, ['#8a5a44', '#d9a07a', '#5a3a34'][k % 3]);
        }
        pool(o, x, 0.03, 0.8, 0.95, 0.7, { a: 0.26, c: '#ffc47a' });
      });
      fascia(o, -w / 2 + 0.1, w / 2 - 0.1, 3.0, C.wine);
      sign(o, 'grandlarge', 0, 3.31, 0.13, 3.3);
      awning(o, -w / 2 + 0.2, w / 2 - 0.2, 2.98, 0.52, 1.75, [C.wine, HUE.cream], { bar: 1, w: 0.42 });
      ledge(o, -w / 2 + 0.02, w / 2 - 0.02, 0.8);
    },
  }); // prettier-ignore
}
// ---------- the rows: colours, shutters and a shop for each ----------
const M = (o) => (out, size) => maison(out, size, o),
  shop = (o) => ({ ...o, holes: [...o.wins.map((w) => w[0]), ...(o.door ? [o.door.q] : [])], low(out, w, h) {
    o.wins.forEach(([q, what, light], i) => shopWindow(out, q, o.front, { ...(typeof what === 'function' ? { show: what } : { what }), light, seed: (o.seed || 1) + i * 5 }));
    if (o.door) doorAt(out, o.door, o.trim);
    fascia(out, o.board?.[0] ?? -w / 2 + 0.15, o.board?.[1] ?? w / 2 - 0.15, 2.92, o.front);
    o.name && sign(out, o.name, ((o.board?.[0] ?? -w / 2) + (o.board?.[1] ?? w / 2)) / 2, 3.23, 0.13, o.nameW || 2.4);
    if (o.awn) awning(out, o.awn[0], o.awn[1], 2.9, 0.42, 1.4, o.awn[2], { bar: 1, w: 0.4 });
    o.more?.(out, w, h);
  } }); // prettier-ignore
export const ROW = {
  // the east side of the head quay: they lie in the shade in the morning and are light behind their windows
  east1: M(shop({ c: C.rose, sh: C.grey, floors: [4.5, 6.9, 8.95], tall: 1.7, bays: 5, seed: 3, lamp: 1, front: C.blue2, trim: C.stone, quoins: 1, wins: [[[-4.9, 0.6, -2.4, 2.7], soap], [[1.3, 0.6, 4.9, 2.7], fruit]], door: door(-0.6, C.wine, 1.3), awn: [1.1, 5.1, [C.blue, HUE.cream]] })),
  east2: M(shop({ c: C.peach, sh: C.green, floors: [4.4, 6.7], tall: 1.75, bays: 4, seed: 8, lamp: 1, front: C.green2, trim: C.stone, wins: [[[-4.6, 0.6, -1.7, 2.7], ['kk', 'kk', 'bk']], [[1.0, 0.6, 4.4, 2.7], pots]], door: door(-0.4, C.wood, 1.2) })),
  // the south quay, in blue shade: the sail loft, chickpea cakes, mint tea, the divers
  sud1: M(shop({ c: C.ochre, sh: C.blue2, floors: [4.3, 6.4], tall: 1.6, bays: 4, seed: 4, lamp: 1, front: '#1c4a94', wins: [[[-3.1, 0.53, -0.2, 2.7], sails, '#ffd9a0']], door: door(1.4, C.blue2, 1.2), name: 'voilerie', nameW: 2.3 })),
  sud2: M(shop({ c: C.rose, sh: C.green, floors: [4.3, 6.5, 8.2], tall: 1.6, bays: 3, seed: 6, lamp: 1, flowers: 0.3, front: C.wine, wins: [[[-3.1, 0.9, -0.1, 2.7], panisses, '#ffc070'], [[1.9, 0.9, 3.1, 2.7], panisses]], door: door(0.95, C.wine, 1.05), name: 'panisses', awn: [-3.3, 0.1, [C.wine, '#ffd060']] })),
  sud3: M(shop({ c: C.sky, sh: C.blue2, floors: [4.2, 6.1], tall: 1.5, bays: 3, seed: 9, lamp: 1, front: C.green2, wins: [[[-2.8, 0.6, 0.4, 2.7], tea, '#ffcf86']], door: door(1.7, C.green2, 1.1), name: 'menthe', nameW: 2.8, flowers: 0.4 })),
  sud4: M(shop({ c: C.butter, sh: C.brick, floors: [4.4, 6.6], tall: 1.7, bays: 3, seed: 2, lamp: 1, front: '#2467c9', wins: [[[-0.6, 0.6, 2.8, 2.7], dive, '#bfe9ee']], door: door(-1.9, C.blue2, 1.2), name: 'plongee', nameW: 2.0, trim: C.cream })),
  sud5: M(shop({ c: C.brick, sh: C.cream, floors: [4.3, 6.1], tall: 1.45, bays: 4, seed: 7, lamp: 1, front: C.wood, wins: [[[-3.4, 0.9, -0.4, 2.7], pizza, '#ffb868'], [[1.6, 0.9, 3.4, 2.7], pizza]], door: door(0.55, C.wood, 1.1), name: 'pizza', nameW: 2.6, awn: [-3.6, -0.2, [C.red, HUE.cream]] })),
  // the low house at the back of the little square in the south
  huiles: M({ c: C.cream, sh: C.green, floors: [], foot: 0.4, holes: [R(-1.8, 0, 1.6, 2.5, 0.5), R(1.5, 0.9, 2.2, 1.5)], low(out) { doorIn(out, R(-1.8, 0, 1.6, 2.5, 0.5), { c: C.green2, glazed: 0.5, glow: '#ffd38a', depth: 0.18 }), surround(out, R(-1.8, 0, 1.6, 2.5, 0.5), 0.12, C.stone), shopWindow(out, R(1.5, 0.9, 2.2, 1.5), C.green2, { show: oil }); } }),
}; // prettier-ignore
/** the old fish hall: a wide gable of iron, glass and brick. Its wall goes straight down into the water */
export function criee(out, [w, h, d]) {
  const c = '#f1d9b8',
    a = w / 2,
    big = R(0, 0.6, 7.2, 4.6, 2.2),
    small = [-5, 5].map((x) => R(x, 1.4, 1.7, 2.9, 0.85));
  shell(out, w, h, d, {
    c,
    side: C.stone2,
    holes: [big, ...small],
    parapet: 0,
    roof: 'tiles',
    depth: 0.35,
    inner: C.brick,
  });
  out.span([-a - 0.1, -1.6, -1], [a + 0.1, 0.3, 0.12], { m: 'wall', c: C.stone2, cap: C.stone, s: 'stone' });
  for (const s of [-1, 1])
    out.span([s < 0 ? -a : a - 0.7, 0.3, 0], [s < 0 ? -a + 0.7 : a, h, 0.14], W(C.brick, { skip: 'zy' }));
  // the gable
  const peak = h + 2.5;
  out.poly(
    [
      [-a, h - 0.02, 0],
      [a, h - 0.02, 0],
      [0, peak, 0],
    ],
    W(c),
  );
  for (const s of [-1, 1]) out.poly([[s * (a + 0.3), h - 0.12, 0.35], [0, peak + 0.12, 0.35], [0, peak + 0.12, -d], [s * (a + 0.3), h - 0.12, -d]][s > 0 ? 'slice' : 'reverse'](), { m: 'wall', c: s > 0 ? C.slate : tone(C.slate, -0.08), s: null, two: 1 }), out.poly([[s * (a + 0.3), h - 0.3, 0.36], [0, peak - 0.12, 0.36], [0, peak + 0.14, 0.36], [s * (a + 0.3), h - 0.08, 0.36]][s < 0 ? 'slice' : 'reverse'](), W(C.brick, { two: 1 })); // prettier-ignore
  glass(out, big, -0.33, { nx: 8, ny: 4, c: C.green2, glow: '#ffdca0', bar: 0.08 });
  surround(out, big, 0.3, C.brick, { d: 0.1 });
  for (const q of small)
    glass(out, q, -0.33, { nx: 3, ny: 3, c: C.green2, glow: '#f8cf90', bar: 0.07 }),
      surround(out, q, 0.2, C.brick, { d: 0.08 });
  sign(out, 'halle', 0, h - 0.18, 0.06, 6.2);
  flat(out, disc(0, peak - 1.35, 0.6, 18), 0.05, C.brick), flat(out, disc(0, peak - 1.35, 0.48, 18), 0.06, '#fff8e8');
  for (let i = 0; i < 12; i++)
    flat(out, disc(sin(i * 0.5236) * 0.39, peak - 1.35 + cos(i * 0.5236) * 0.39, 0.028, 6), 0.07, C.navy);
  flat(
    out,
    [
      [-0.025, peak - 1.35],
      [0.025, peak - 1.35],
      [0.2, peak - 1.07],
      [0.16, peak - 1.05],
    ],
    0.08,
    C.navy,
  ),
    flat(
      out,
      [
        [-0.02, peak - 1.4],
        [0.03, peak - 1.36],
        [-0.32, peak - 1.27],
        [-0.33, peak - 1.31],
      ],
      0.08,
      C.navy,
    );
}
export {
  W,
  R,
  doorAt,
  fascia,
  chimney,
  ledge,
  planter,
  easel,
  table,
  chair,
  crate,
  pot,
  bush,
  balcony,
  lampPost,
  mix,
  inside,
  abs,
};
