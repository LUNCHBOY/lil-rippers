// The other walls of a house: its two sides and its back. One large idea for each, for that is what you walk past. Pure, runs in node.
// SIDES[name](out, q) works in the wall's own space: x along it, its middle at 0, z out of it, y up.
//
//   q: { L how long, H to the eaves, low: up to where it is that long, x0 x1: from where to where it goes above that,
//        r, gx: how high the gable is and where its middle stands (0: none), c the wall, wood
//        win: [[x, y, w, h], ...] windows, sign: [[name, x, y, w, board, roll], ...], mend: [x, y, size] where the plaster came off }
import { tone } from '../../map/shape.js';
import { C } from './look.js';
import { beam, flat, rect, disc, boards, shoji, frame, sign } from './wood.js';
const { PI, max, round, hypot } = Math,
  SOOT = '#7d4a48'; // cedar that was burnt on purpose, so that it lasts
/** posts at the corners and wherever xs says, a beam where the storeys meet, one under the roof, the timbers of the gable */
const timber = (out, q, xs = [], t = 0.13) => {
  const { L, H, low, x0, x1, wood } = q,
    top = (x) => (x > x0 - 0.01 && x < x1 + 0.01 ? H : low);
  for (const x of [-L / 2 + t / 2, L / 2 - t / 2, ...xs]) beam(out, [x - t / 2, 0, 0], [x + t / 2, top(x) - 0.02, 0.053], wood);
  if (low < H) {
    beam(out, [0.01 - L / 2, low - 0.1, 0], [L / 2 - 0.01, low + 0.06, 0.06], wood);
    for (const x of [x0, x1]) if (Math.abs(x) < L / 2 - 0.01) beam(out, [x - (x > 0 ? t : 0.012), low, 0], [x + (x > 0 ? 0.012 : t), H, 0.05], wood);
  }
  if (!q.r) return;
  beam(out, [x0, H - 0.09, 0], [x1, H + 0.07, 0.076], wood);
  beam(out, [q.gx - t / 2, H, 0], [q.gx + t / 2, H + q.r - 0.12, 0.05], wood);
  const w = (x1 - x0) / 2;
  for (const s of [-1, 1]) {
    // a strut on each side, leaning to the middle
    const a = [q.gx + s * w * 0.56, H + 0.06], b = [q.gx + s * 0.05, H + q.r * 0.6], l = hypot(a[0] - b[0], a[1] - b[1]), n = [((b[1] - a[1]) / l) * 0.05, ((a[0] - b[0]) / l) * 0.05]; // prettier-ignore
    const P = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; // prettier-ignore
    flat(out, s > 0 ? P : P.reverse(), 0.03, tone(wood, 0.06), { m: 'wall' });
  }
};
/** a window with a small roof of its own */
const window = (out, [x, y, w, h], wood, glow = '#ffcf85') => {
  const a = x - w / 2, b = x + w / 2, t = y + h; // prettier-ignore
  shoji(out, a, y, b, t, 0.012, { nx: max(2, round(w / 0.32)), ny: 2, glow, c: wood });
  frame(out, a, y, b, t, 0, 0.075, wood, { d: 0.09 });
  const [u, v, d] = [t + 0.13, t + 0.31, 0.36],
    p = (i, j, k) => [i ? b + 0.2 : a - 0.2, j, k],
    o = (c) => ({ m: 'wall', c, s: null });
  out.poly([p(0, u, d), p(1, u, d), p(1, v, 0), p(0, v, 0)], o(C.tile));
  out.poly([p(0, u - 0.05, d), p(1, u - 0.05, d), p(1, u, d), p(0, u, d)], o(tone(C.tile, 0.14)));
  out.poly([p(0, v - 0.05, 0), p(1, v - 0.05, 0), p(1, u - 0.05, d), p(0, u - 0.05, d)], o(tone(wood, -0.1)));
  out.poly([p(1, u - 0.05, d), p(1, v - 0.05, 0), p(1, v, 0), p(1, u, d)], o(wood)), out.poly([p(0, v - 0.05, 0), p(0, u - 0.05, d), p(0, u, d), p(0, v, 0)], o(wood)); // prettier-ignore
};
/** the plaster came off: the clay shows, and the canes that hold it */
const mend = (out, [x, y, k], c) => {
  const lump = (r, z, col) => flat(out, disc(x, y, r, 9, r * 0.72).map(([a, b], i) => { const e = [1, 0.88, 1.04, 0.92, 1, 1.06, 0.9, 1, 0.95][i]; return [x + (a - x) * e, y + (b - y) * e]; }), z, col); // prettier-ignore
  lump(k, 0.006, tone(c, 0.2));
  lump(k * 0.84, 0.012, '#b0764f');
  for (let i = -1; i < 2; i++) flat(out, rect(x - k * 0.56, y + i * k * 0.26 - 0.017, x + k * 0.52, y + i * k * 0.26 + 0.017), 0.018, '#d9b066');
  for (let i = -1; i < 2; i++) flat(out, rect(x + i * k * 0.3 - 0.015, y - k * 0.42, x + i * k * 0.3 + 0.015, y + k * 0.42), 0.024, '#8a5a3e');
};
const more = (out, q) => {
  for (const w of q.win || []) window(out, w, q.wood);
  if (q.mend) mend(out, q.mend, q.c);
  for (const [n, x, y, w, board, roll] of q.sign || []) sign(out, n, x, y, 0.03, w, board ? { board, t: 0.03, edge: 0.03, roll } : { roll });
};
const foot = (out, L, h = 0.16) => beam(out, [-L / 2 - 0.02, 0, 0], [L / 2 + 0.02, h, 0.075], C.stone2, { m: 'ground' });
export const SIDES = {
  /** dark boards up to the chest, plaster above */
  cedar(out, q) {
    const h = q.h || 1.15;
    boards(out, 0.06 - q.L / 2, 0.16, q.L / 2 - 0.06, h, 0.012, q.b || SOOT, { up: 1, w: 0.4 });
    beam(out, [0.01 - q.L / 2, h, 0], [q.L / 2 - 0.01, h + 0.09, 0.075], tone(q.wood, 0.08));
    foot(out, q.L), timber(out, q, q.xs), more(out, q);
  },
  /** plaster between timbers */
  frame(out, q) {
    foot(out, q.L, 0.3);
    timber(out, q, q.xs);
    if (q.y) beam(out, [-q.L / 2, q.y, 0], [q.L / 2, q.y + 0.1, 0.04], q.wood);
    more(out, q);
  },
  /** sheets of tin, each from another roof */
  tin(out, q) {
    const n = round(q.L / 0.95), w = q.L / n, top = q.h || q.low * 0.7, K = q.k || ['#8a97b8', '#7f8fae', '#b3694f', '#8a97b8', '#5f9088', '#93a0bd']; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const x = -q.L / 2 + i * w, c = K[i % K.length], z = i % 2 ? 0.03 : 0.012, h = top - [0, 0.12, 0.04][i % 3], m = 6; // prettier-ignore
      for (let j = 0; j < m; j++) flat(out, rect(x + (j * w) / m, 0.06, x + ((j + 1) * w) / m, h), z, tone(c, j % 2 ? -0.13 : 0.05), { m: 'wall' });
      flat(out, rect(x, 0.06, x + w, 0.24 + (i % 3) * 0.07), z + 0.006, '#9c5a4a'); // rust climbs from the ground
      flat(out, rect(x, h - 0.2, x + w, h - 0.16), z + 0.006, tone(c, -0.3));
    }
    beam(out, [0.01 - q.L / 2, top, 0], [q.L / 2 - 0.01, top + 0.1, 0.08], q.wood);
    timber(out, { ...q, r: q.r }, []), more(out, q);
  },
  /** the storehouse: tiles set on their points, white joints, and a white wall over them */
  tiles(out, q) {
    const y = 1.25, n = round(q.L / 0.72), p = q.L / n, t = 0.03; // prettier-ignore
    flat(out, rect(-q.L / 2, 0, q.L / 2, y), 0.006, '#565a8a', { m: 'wall' });
    for (let i = 0; i < n; i++)
      for (const k of [0, 1]) {
        const x = -q.L / 2 + (i + 0.5) * p, l = hypot(p, y), u = [((k ? y : -y) / l) * t, (p / l) * t], a = [x - p / 2, k ? y : 0], b = [x + p / 2, k ? 0 : y]; // prettier-ignore
        flat(out, [[a[0] - u[0], a[1] - u[1]], [b[0] - u[0], b[1] - u[1]], [b[0] + u[0], b[1] + u[1]], [a[0] + u[0], a[1] + u[1]]], 0.012, C.white); // prettier-ignore
      }
    beam(out, [-q.L / 2, y, 0], [q.L / 2, y + 0.09, 0.07], C.white);
    beam(out, [-q.L / 2, q.H - 0.5, 0], [q.L / 2, q.H - 0.4, 0.06], tone(C.white, -0.1));
    more(out, { ...q, wood: '#565a8a' });
  },
};
/** what a house wants on its walls: it.sides = { L | R: left and right as you look at its front, B: its back } -> [name, options] */
export function dressSides(out, it, { w, h, d, low, up, roof }) {
  for (const [k, [name, o]] of Object.entries(it.sides || {})) {
    const s = { L: -1, R: 1, B: 0 }[k],
      L = (s ? d : w) - 0.024, // a finger's breadth short of the corner, or its ends would flicker with the wall round it
      gable = roof.kind === 'front' ? !s : !roof.kind && s,
      cut = s && h > low + 0.05 ? up : 0,
      q = { L, H: h, low: h > low + 0.05 ? low : h, x0: -L / 2 + (s > 0 ? cut : 0), x1: L / 2 - (s < 0 ? cut : 0), gx: (s * cut) / 2, r: gable ? (roof.rise ?? 1.2) - 0.05 : 0, c: it.side || it.wall, wood: it.wood, ...o }; // prettier-ignore
    out.in((s * w) / 2, 0, s ? -d / 2 : -d, s ? (s * PI) / 2 : PI, (z) => SIDES[name](z, q));
  }
}
