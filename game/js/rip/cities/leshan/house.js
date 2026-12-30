// How people build here: a frame of dark wood, white walls between, a wide roof of grey tiles. And the furniture of a tea house. Pure, runs in node.
import { flat, rect, washing, disc } from '../kit/draw.js';
import { roof, tone, mix, beam, red, column, dice, pool } from './bits.js';
import { hash } from './rock.js';
import { C } from './look.js';
const { sin, cos, abs, max, min, PI, floor, round } = Math;
/** a lattice window with somebody's lamp behind it, in a front at z. x: its middle, y: its foot */
export function lattice(out, x, y, w, h, z, o = {}) {
  flat(out, rect(x - w / 2 - 0.09, y - 0.09, x + w / 2 + 0.09, y + h + 0.09), z + 0.009, o.c || C.beam);
  // the light stands well before the frame: seen from the side the frame would swallow it
  out.poly(rect(x - w / 2, y, x + w / 2, y + h).map((p) => [...p, z + 0.035]), { m: o.dark ? 'mark' : 'glow', c: o.dark ? '#4a5a86' : o.glow || '#eaa658', s: null }); // prettier-ignore
  // nobody at home: a curtain, half drawn
  if (o.dark) flat(out, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h * 0.5], [x + w * 0.2, y + h * 0.56], [x - w * 0.14, y + h * 0.5], [x - w / 2, y + h * 0.57]], z + 0.042, '#d8b79a'); // prettier-ignore
  const n = max(2, round(w / 0.24)),
    m = max(2, round(h / 0.24));
  for (let i = 1; i < n; i++) flat(out, rect(x - w / 2 + (w * i) / n - 0.015, y, x - w / 2 + (w * i) / n + 0.015, y + h), z + 0.05, o.c || C.beam);
  for (let i = 1; i < m; i++) flat(out, rect(x - w / 2, y + (h * i) / m - 0.015, x + w / 2, y + (h * i) / m + 0.015), z + 0.054, o.c || C.beam);
  if (o.sill !== 0) out.box([x, y - 0.12, z + 0.08], [w + 0.3, 0.06, 0.2], { m: 'wall', c: C.wood2, s: null });
}
/**
 * A house: front to +z, its middle at 0, 0, its floor at 0. w, d, h (to the eave), rise of the roof. stilts: metres of legs under it.
 * door: x, or null. wins: [[x, y, w, h], ..]. side: 1 windows on both ends. wall, over: how far the eaves stand out, hip: 1
 */
export function house(out, w, d, h, o = {}) {
  const a = w / 2,
    b = d / 2,
    rise = o.rise || d * 0.36,
    wall = o.wall || C.lime,
    e = o.over ?? 0.75,
    F = { m: 'wall', s: null };
  out.box([0, h / 2, 0], [w, h, d], { m: 'wall', c: wall, s: 'stone', skip: 'yY' });
  // the lower part of a wall is boards or stone, dark where rain splashes
  for (const s of [1, -1]) {
    out.in(0, 0, 0, s > 0 ? 0 : PI, (q) => {
      flat(q, rect(-a, 0, a, 0.72), b + 0.004, o.foot || C.wood);
      for (let i = 0; i < w / 0.4; i++) flat(q, rect(-a + i * 0.4, 0, -a + i * 0.4 + 0.02, 0.72), b + 0.009, C.beam);
      const n = max(2, round(w / 1.9));
      for (let i = 0; i <= n; i++) q.box([-a + (w * i) / n, h / 2, b], [0.16, h, 0.12], { ...F, c: C.beam, skip: 'yYz' });
      for (const y of [0.74, h * 0.62, h - 0.1]) q.box([0, y, b + 0.01], [w, 0.12, 0.1], { ...F, c: C.beam, skip: 'xXz' });
      // plaster never stays white
      const E = (i) => 0.86 + 0.13 * hash(i, s + 3, w * 5) + 0.05 * sin(i * 1.7), k = max(3, round(w / 0.7)); // prettier-ignore
      flat(q, [[-a, 0.75], [a, 0.75], ...Array.from({ length: k + 1 }, (_, i) => [a - (w * i) / k, E(i)])], b + 0.004, tone(wall, -0.1));
    });
    out.in(0, 0, 0, (s * PI) / 2, (q) => {
      flat(q, rect(-b, 0, b, 0.72), a + 0.004, o.foot || C.wood);
      for (const z of [-b, -b / 3, b / 3, b]) q.box([z, h / 2, a], [0.16, h, 0.1], { ...F, c: C.beam, skip: 'yYz' });
      for (const y of [0.74, h * 0.62, h - 0.1]) q.box([0, y, a + 0.01], [d, 0.12, 0.08], { ...F, c: C.beam, skip: 'xXz' });
      if (!o.hip) {
        // the gable: white between the posts of the frame
        q.poly([[-b, h, a], [b, h, a], [0, h + rise, a]], { ...F, c: wall, s: 'stone' });
        for (const z of [-b * 0.5, 0, b * 0.5]) q.box([z, h + (rise * (1 - abs(z) / b)) / 2, a + 0.02], [0.13, rise * (1 - abs(z) / b), 0.08], { ...F, c: C.beam, skip: 'yYz' }); // prettier-ignore
        q.box([0, h + rise * 0.36, a + 0.02], [d * 0.62, 0.11, 0.08], { ...F, c: C.beam, skip: 'xXz' });
      }
      if (o.side) lattice(q, 0, 1.15, 0.8, 0.8, a, { dark: s < 0, glow: o.glow });
    });
  }
  if (o.door !== null) {
    const x = o.door ?? 0;
    flat(out, rect(x - 0.62, 0, x + 0.62, 2.15), b + 0.012, C.beam);
    for (const s of [-1, 1]) {
      flat(out, rect(x + (s < 0 ? -0.54 : 0.03), 0.04, x + (s < 0 ? -0.03 : 0.54), 2.06), b + 0.018, o.doorC || C.post);
      // the sign for good fortune, on red paper
      flat(out, [[x + s * 0.28, 1.2], [x + s * 0.28 + 0.15, 1.36], [x + s * 0.28, 1.52], [x + s * 0.28 - 0.15, 1.36]], b + 0.025, C.red);
    }
    out.box([x, 0.05, b + 0.22], [1.4, 0.1, 0.4], { m: 'wall', c: C.step, s: null });
  }
  for (const [x, y, ww, hh, dark] of o.wins || []) lattice(out, x, y, ww, hh, b, { dark, glow: o.glow });
  if (o.stilts) {
    out.box([0, -0.12, 0], [w + 0.5, 0.24, d + 0.5], { m: 'wall', c: C.wood, s: 'wood' });
    const n = max(2, round(w / 2.2)),
      m = max(2, round(d / 2.2));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i % n === 0 || j % m === 0) out.rod([-a + (w * i) / n, -0.2, -b + (d * j) / m], [-a + (w * i) / n, -o.stilts, -b + (d * j) / m], 0.1, { m: 'wall', c: C.beam, s: 'wood', seg: 6, open: 1 }); // prettier-ignore
  }
  out.in(0, 0, 0, 0, (q) => roof(q, h - 0.05 - (rise * e) / (b + e) * 0.62, w + (o.hip ? 2 * e : 1.3), d + 2 * e, rise * (1 + e / b), o.hip ? max(0.3, w - d * 0.6) : 0, { gable: !o.hip, lift: o.hip ? 0.4 : 0.1, rafters: 1, row: 0.32, c: o.tile || C.tile, c2: o.tile2 || C.tile2 })); // prettier-ignore
}
/** a bamboo armchair, as they stand in every tea house here. yaw: which way one looks */
export function armchair(out, x, z, yaw, y = 0) {
  out.in(x, y, z, yaw, (q) => {
    const R = (a, b, r = 0.022, c = C.bamboo) => q.rod(a, b, r, { m: 'wall', c, s: null, seg: 5, open: 1 });
    for (const s of [-1, 1]) {
      R([s * 0.27, 0, 0.24], [s * 0.27, 0.66, 0.24]);
      R([s * 0.25, 0, -0.24], [s * 0.27, 0.92, -0.32]);
      R([s * 0.28, 0.66, 0.27], [s * 0.28, 0.68, -0.28], 0.028, tone(C.bamboo, 0.15));
      R([s * 0.27, 0.2, 0.24], [s * 0.26, 0.2, -0.24]);
    }
    q.box([0, 0.42, 0], [0.54, 0.035, 0.5], { m: 'wall', c: C.bamboo, s: null });
    for (let i = 0; i < 5; i++) q.box([0, 0.442, -0.2 + i * 0.1], [0.5, 0.006, 0.045], { m: 'thin', c: tone(C.bamboo, i % 2 ? 0.2 : -0.14), s: null });
    for (let i = 0; i < 4; i++) R([-0.27 + 0.01, 0.55 + i * 0.12, -0.27 - i * 0.012], [0.26, 0.55 + i * 0.12, -0.27 - i * 0.012], 0.03, i % 2 ? C.bamboo : tone(C.bamboo, 0.18)); // prettier-ignore
    R([0, 0.44, -0.25], [0, 0.94, -0.33]);
    q.hardBox([0, 0.32, 0], [0.56, 0.64, 0.5], { s: 'wood' });
  });
}
/** a covered cup: saucer, bowl, lid. lid: 1 it lies beside, and it steams */
export function cup(out, x, y, z, o = {}) {
  const c = o.c || '#f4efe4',
    T = { m: 'thin', s: null, seg: 9 };
  out.lathe([x, y, z], [[0.03, 0], [0.075, 0.012], [0.078, 0.018], [0.01, 0.014]], { ...T, c: tone(c, -0.08) });
  out.lathe([x, y + 0.014, z], [[0.026, 0], [0.03, 0.012], [0.055, 0.05], [0.066, 0.075]], { ...T, c });
  out.lathe([x, y + 0.014, z], [[0.047, 0.03], [0.053, 0.044]], { ...T, c: C.blue });
  if (o.lid) out.lathe([x, y + 0.075, z], [[0.062, 0], [0.066, 0.02], [0.001, 0.02]], { ...T, c: '#a9a13e' }), out.lathe([x + 0.13, y, z + 0.03], [[0.058, 0.02], [0.03, 0.034], [0.012, 0.036], [0.018, 0.05], [0.001, 0.052]], { ...T, c }); // prettier-ignore
  else if (!o.open) out.lathe([x, y + 0.086, z], [[0.058, 0], [0.034, 0.018], [0.013, 0.02], [0.02, 0.036], [0.001, 0.038]], { ...T, c });
}
/** a small square table of dark wood with cups on it. n: how many cups */
export function teaTable(out, x, z, yaw = 0, n = 2, y = 0) {
  out.in(x, y, z, yaw, (q) => {
    q.box([0, 0.66, 0], [0.74, 0.05, 0.74], { m: 'wall', c: C.wood2, s: null });
    q.box([0, 0.6, 0], [0.64, 0.08, 0.64], { m: 'wall', c: C.wood, s: null, skip: 'yY' });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.box([a * 0.31, 0.3, b * 0.31], [0.055, 0.62, 0.055], { m: 'wall', c: C.wood, s: null }); // prettier-ignore
    q.hardBox([0, 0.34, 0], [0.74, 0.69, 0.74], { s: 'wood' });
    const at = [[0.2, 0.05], [-0.2, -0.08], [0.04, 0.24], [-0.05, -0.26]];
    for (let i = 0; i < n; i++) cup(q, at[i][0], 0.686, at[i][1], { lid: i === 0, c: i % 2 ? '#dfe9e6' : '#f4efe4' });
    // sunflower seeds in a dish, and their shells
    q.lathe([-0.02, 0.686, 0.02], [[0.04, 0], [0.08, 0.02], [0.02, 0.016]], { m: 'thin', c: C.red2, s: null, seg: 8 });
    q.lathe([-0.02, 0.69, 0.02], [[0.066, 0.012], [0.001, 0.035]], { m: 'thin', c: '#4a4048', s: null, seg: 7 });
  });
}
/** a copper kettle with a spout as long as an arm. Its foot at 0, 0; the spout goes along +x. k: size */
export function kettle(out, x, y, z, yaw, k = 1, long = 0.95) {
  out.in(x, y, z, yaw, (q) => {
    const M = { m: 'metal', c: '#c77a45', s: null };
    q.lathe([0, 0, 0], [[0.1 * k, 0], [0.13 * k, 0.03 * k], [0.13 * k, 0.12 * k], [0.09 * k, 0.19 * k], [0.05 * k, 0.21 * k], [0.05 * k, 0.24 * k], [0.02 * k, 0.26 * k], [0.02 * k, 0.29 * k], [0.001, 0.3 * k]], { ...M, seg: 10 }); // prettier-ignore
    q.rod([0.1 * k, 0.06 * k, 0], [(0.12 + long) * k, 0.34 * k, 0], 0.022 * k, { ...M, r2: 0.008 * k, seg: 6, c: '#e0a060' });
    q.tube([[-0.11 * k, 0.05 * k, 0], [-0.22 * k, 0.1 * k, 0], [-0.22 * k, 0.24 * k, 0], [-0.07 * k, 0.2 * k, 0]], 0.012 * k, { ...M, seg: 4 });
  });
}
/** a tall flask for hot water: a coloured tin with flowers on it, cork and handle */
export function flask(out, x, y, z, c) {
  out.lathe([x, y, z], [[0.075, 0], [0.08, 0.02], [0.08, 0.26], [0.05, 0.32], [0.035, 0.34], [0.035, 0.37], [0.045, 0.37], [0.045, 0.41], [0.001, 0.42]], { m: 'wall', c, s: null, seg: 9 }); // prettier-ignore
  out.lathe([x, y, z], [[0.082, 0.04], [0.082, 0.06]], { m: 'thin', c: C.cream, s: null, seg: 9 });
  out.tube([[x + 0.08, y + 0.08, z], [x + 0.13, y + 0.12, z], [x + 0.13, y + 0.24, z], [x + 0.08, y + 0.27, z]], 0.01, { m: 'thin', c: C.iron, s: null, seg: 4 }); // prettier-ignore
}
/** a flat boat, its bow at +z, the water at 0. l long, w wide. cover: 1 a bow of mats over the middle. Solid: one stands on its boards */
export function boat(out, l, w, o = {}) {
  const c = o.c || C.wood,
    n = 12,
    half = (v) => (w / 2) * (0.34 + 0.66 * sin(min(1, max(0, 0.5 - abs(v - 0.5)) * 2.6 + 0.08) * PI * 0.5)),
    keel = (v) => 0.62 * abs(2 * v - 1) ** 3.2,
    rim = (v) => 0.53 + 0.5 * abs(2 * v - 1) ** 2.6,
    z = (v) => (v - 0.5) * l;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n;
    for (const s of [-1, 1]) {
      const f = s > 0 ? (p) => p : (p) => p.reverse(),
        P = (v, k, y) => [s * half(v) * k, y, z(v)];
      out.poly(f([P(b, 0.74, keel(b) - 0.16), P(a, 0.74, keel(a) - 0.16), P(a, 1, rim(a) - 0.16), P(b, 1, rim(b) - 0.16)]), { m: 'wall', c: i % 4 === 2 ? tone(c, -0.12) : c, s: null }); // prettier-ignore
      out.poly(f([P(b, 1, rim(b) - 0.16), P(a, 1, rim(a) - 0.16), P(a, 1.04, rim(a)), P(b, 1.04, rim(b))]), { m: 'wall', c: o.c2 || C.wood2, s: null });
      out.poly(f([P(b, 1.04, rim(b)), P(a, 1.04, rim(a)), P(a, 0.88, rim(a)), P(b, 0.88, rim(b))]), { m: 'wall', c: tone(o.c2 || C.wood2, 0.2), s: null });
      out.poly(f([P(a, 0.86, max(0.2, keel(a) - 0.1)), P(b, 0.86, max(0.2, keel(b) - 0.1)), P(b, 0.88, rim(b)), P(a, 0.88, rim(a))]), { m: 'wall', c: tone(c, -0.18), s: null }); // prettier-ignore
    }
    // boards across
    if (i > 0 && i < n - 1) out.poly([[-half(a) * 0.87, 0.2, z(b) - 0.03], [half(a) * 0.87, 0.2, z(b) - 0.03], [half(a) * 0.87, 0.2, z(a)], [-half(a) * 0.87, 0.2, z(a)]], { m: 'wall', c: i % 2 ? C.wood2 : tone(C.wood2, 0.1), s: null }); // prettier-ignore
  }
  for (const v of [0, 1]) out.box([0, rim(v) - 0.07, z(v) + (v ? 0.04 : -0.04)], [half(v) * 2.1, 0.2, 0.12], { m: 'wall', c: o.c2 || C.wood2, s: null });
  // solid: the floor, and both ends which stand higher
  out.hardBox([0, -0.02, 0], [w * 0.86, 0.44, l * 0.72], { s: 'wood' });
  out.hardBox([0, -0.02, 0], [w * 0.58, 0.44, l * 0.84], { s: 'wood' });
  for (const s of [-1, 1]) out.hardBox([0, 0.28, s * l * 0.46], [w * 0.5, 0.5, l * 0.08], { s: 'wood' });
  for (const s of [-1, 1]) out.hardBox([s * w * 0.47, 0.29, 0], [0.1, 0.5, l * 0.7], { s: 'wood', d: 1 });
  if (o.cover) {
    const r = w * 0.54,
      L = l * 0.4,
      m = 9,
      p = (i, e) => [cos((i / m) * PI) * r, 0.42 + sin((i / m) * PI) * r * 1.35, e];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < m; i++) {
        const a = -L / 2 + (L * j) / 4,
          b = a + L / 4,
          k = 1 + 0.012 * j;
        out.poly([p(i, b), p(i, a), p(i + 1, a), p(i + 1, b)], { m: 'wall', c: (i + j) % 2 ? '#b08a52' : '#9c7646', s: null, back: '#7a5238' }); // prettier-ignore
      }
    for (const e of [-L / 2, 0, L / 2]) for (let i = 0; i < m; i++) out.rod(p(i, e), p(i + 1, e), 0.025, { m: 'thin', c: C.bamboo, s: null, seg: 4, open: 1 }); // prettier-ignore
    out.skin([-L / 2, L / 2].flatMap((e) => [p(1, e), p(3, e), p(6, e), p(8, e)]), [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6], { s: 'wood' });
  }
  if (o.pole) out.rod([w * 0.36, 0.3, -l * 0.42], [w * 0.2, 0.62, l * 0.52], 0.028, { m: 'wall', c: C.bamboo, s: null, seg: 5 });
}
/** a tall round basket or a flat tray of bamboo */
export function basket(out, x, y, z, r, h, o = {}) {
  out.lathe([x, y, z], [[r * 0.7, 0], [r * 0.98, h * 0.5], [r * 0.9, h], [r * 0.82, h], [r * 0.82, h * 0.7], [0.01, h * 0.66]], { m: 'wall', c: o.c || C.bamboo, s: null, seg: 10 }); // prettier-ignore
  out.lathe([x, y, z], [[r * 0.93, h * 0.3], [r * 0.985, h * 0.42]], { m: 'thin', c: C.wood2, s: null, seg: 10 });
  if (o.fill) for (let i = 0; i < 9; i++) { const a = i * 2.4, k = r * 0.6 * Math.sqrt((i + 0.5) / 9); out.ball([x + cos(a) * k, y + h * 0.9, z + sin(a) * k], r * 0.25, { m: 'wall', c: i % 3 ? o.fill : tone(o.fill, 0.2), s: null, seg: 6 }); } // prettier-ignore
  if (o.hard !== 0) out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r: r * 0.95, h: h / 2 }, { s: 'wood', d: 1 });
}
export { washing, disc };
