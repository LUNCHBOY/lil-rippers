// Palms, for every place that has some: fronds that rise, bow over and hang, cut along both edges, on a trunk of rings. Pure, runs in node.
//
//   const top = palm(out, x, y, z, h, o)      a whole one, y: its foot, h: up to where the fronds begin. Solid. Gives the point at its top
//   crown(out, [x, y, z], k, o)               only the fronds, for a trunk of your own. k: how long the longest are, metres
//   potPalm(out, x, y, z, h, o)               a young one for a tub, y: the earth in it, which pot() of things.js gives you. o.stems (3) thin
//                                             stems, the tallest h * 0.62. With one trunk instead: palm(out, x, y, z, 1.3, { r: 0.08, k: 1 })
//   stemAt(x, y, z, h, lean)(t)               the middle of the trunk, t: 0 at its foot, 1 at the top. For lights wound round it
//
//   o: { k: length of the fronds (h * 0.42), lean: [x, z] how far its top stands to the side, r: the trunk (0.17), seed, n: fronds (13),
//        cut: how many cuts on each edge of a frond (6), cols: greens, light to dark,
//        dry: old brown fronds below (2), bark: [two colours],
//        solid: 0 if one may walk through its trunk,
//        nuts: a colour, for a bunch of them under the crown }
// One frond costs 8 * cut + 4 triangles: a tall palm as it comes is 1400, its crown alone 750, a potPalm 700. Far away: { n: 9, cut: 3, dry: 0 }, 250
import { tone, dice } from './draw.js';
const { PI, sin, cos, max } = Math,
  GREENS = ['#7fb25a', '#5a9c58', '#3f8259', '#2f6c54'];
/** one frond: from p outwards along a, l long, up: how steep it leaves (radians), it bows down by its own weight, w: how wide */
function frond(out, p, a, l, up, w, c, cut, drop = 1) {
  const u = [cos(a), sin(a)],
    // where its rib runs: s along it
    R = (s) => {
      const d = l * s * (cos(up) * (1 - 0.18 * s) + 0.12 * s);
      return [p[0] + u[0] * d, p[1] + l * (sin(up) * s * 1.15 - drop * 0.62 * s * s), p[2] + u[1] * d];
    },
    // narrow at its foot, widest before the middle, pointed
    W = (s) => w * (s < 0.35 ? 0.35 + 1.86 * s : 1 - 0.72 * ((s - 0.35) / 0.65) ** 1.4),
    at = (s, v) => {
      const q = R(s);
      return [q[0] - u[1] * v, q[1] - Math.abs(v) * 0.42, q[2] + u[0] * v];
    };
  for (let i = 0; i < cut; i++) {
    const s0 = 0.06 + (i / cut) * 0.86,
      s1 = 0.06 + ((i + 1) / cut) * 0.86,
      d = s1 - s0,
      e = tone(c, i / cut < 0.3 ? -0.14 : i / cut > 0.68 ? 0.12 : 0);
    // each cut is a tooth that points on towards the tip
    for (const q of [1, -1]) {
      const T = [R(s0), at(s0 + d * 0.72, q * W(s0) * 0.62), at(s1 + d * 0.62, q * W(s1)), R(s1)];
      out.poly(q > 0 ? T : T.reverse(), { m: 'leaf', c: q > 0 ? e : tone(e, -0.16), s: null, two: 1 });
    }
  }
  out.poly([R(0.92), at(0.99, w * 0.13), R(1.08), at(0.99, -w * 0.13)], { m: 'leaf', c: tone(c, 0.2), s: null, two: 1 });
}
export function crown(out, [x, y, z], k = 2, o = {}) {
  const r = dice((o.seed || 1) * 37 + 11),
    n = o.n || 13,
    cut = o.cut || 6,
    G = o.cols || GREENS;
  for (let i = 0; i < n; i++) {
    // from the youngest, that stand up in the middle, to the oldest, that hang
    const t = i / (n - 1),
      a = i * 2.39996 + r.in(-0.16, 0.16),
      up = 1.28 - 1.32 * t + r.in(-0.08, 0.08),
      l = k * (0.74 + 0.3 * sin(PI * (0.15 + 0.7 * t))) * r.in(0.92, 1.06);
    frond(out, [x + cos(a) * 0.05, y - 0.06 * t, z + sin(a) * 0.05], a, l, up, k * 0.17, G[Math.min(G.length - 1, (t * G.length) | 0)], cut, 0.8 + 0.5 * t); // prettier-ignore
  }
  for (let i = 0; i < (o.dry ?? 2); i++) frond(out, [x, y - 0.1, z], i * 2.7 + r() * 6, k * 0.62, -0.75, k * 0.11, i % 2 ? '#a8794c' : '#8f6448', max(3, cut - 2), 0.9); // prettier-ignore
}
export const stemAt = (x, y, z, h, lean = [0, 0]) => (t) => [x + lean[0] * t ** 1.8, y + h * t, z + lean[1] * t ** 1.8];
export function palm(out, x, y, z, h, o = {}) {
  const at = stemAt(x, y, z, h, o.lean),
    r = o.r || 0.17,
    [c, c2] = o.bark || ['#a2705c', '#855650'],
    n = max(5, Math.round(h / 0.42)),
    R = (t) => r * (1 - 0.34 * t + 0.75 * max(0, 0.1 - t) * 8);
  // ring on ring, each a little wider at its top, where an old frond has let go
  for (let i = 0; i < n; i++) {
    const a = at(i / n),
      b = at((i + 1) / n),
      m = (f) => a.map((v, j) => v + (b[j] - v) * f);
    out.rod(a, m(0.86), R(i / n) * 0.93, { m: 'wall', c: i % 2 ? c : tone(c, -0.08), s: null, r2: R((i + 1) / n) * 1.12, seg: 7, open: 1 }); // prettier-ignore
    out.rod(m(0.86), b, R((i + 1) / n) * 1.12, { m: 'wall', c: c2, s: null, r2: R((i + 1) / n) * 0.93, seg: 7, open: 1 });
  }
  const T = at(1),
    m = at(0.5);
  if (o.solid !== 0) out.hard({ t: 'cyl', c: out.P(m[0], y + h / 2, m[2]), r: r + 0.02, h: h / 2 }, { s: 'wood' });
  // the green sheath the fronds come out of
  out.lathe([T[0], T[1] - 0.12, T[2]], [[r * 0.72, 0], [r * 0.95, 0.1], [r * 0.6, 0.3], [0, 0.42]], { m: 'wall', c: '#6f9a58', s: null, seg: 8 }); // prettier-ignore
  if (o.nuts) for (let i = 0; i < 5; i++) out.ball([T[0] + cos(i * 1.3) * r * 1.25, T[1] - 0.12 - (i % 2) * 0.13, T[2] + sin(i * 1.3) * r * 1.25], r * 0.62, { m: 'wall', c: i % 2 ? o.nuts : tone(o.nuts, -0.14), s: null, seg: 8, rings: 5 }); // prettier-ignore
  crown(out, [T[0], T[1] + 0.08, T[2]], o.k || h * 0.42, o);
  return T;
}
export function potPalm(out, x, y, z, h, o = {}) {
  const r = dice((o.seed || 1) * 53 + 7),
    k = o.k || h * 0.62,
    G = o.cols || GREENS,
    B = o.bark || ['#a8794c', '#8f9a58'];
  for (let i = 0; i < (o.stems || 3); i++) {
    const a = i * 2.1 + r(),
      l = h * (0.62 - 0.13 * i),
      e = [x + cos(a) * 0.09 * h, y + l, z + sin(a) * 0.09 * h];
    out.rod([x + cos(a) * 0.04 * h, y, z + sin(a) * 0.04 * h], e, 0.026 * h, { m: 'wall', c: B[i % 2], s: null, r2: 0.017 * h, seg: 6, open: 1 }); // prettier-ignore
    for (let j = 0, n = o.n || 5; j < n; j++) {
      const t = j / (n - 1);
      frond(out, e, a + j * 2.39996, k * r.in(0.82, 1.05) * (1 - i * 0.1), 1.25 - 0.85 * t, k * 0.15, G[(i + j) % G.length], o.cut || 5, 0.75 + 0.4 * t); // prettier-ignore
    }
  }
  if (o.solid !== 0) out.hard({ t: 'cyl', c: out.P(x, y + h * 0.3, z), r: 0.09 * h, h: h * 0.3 }, { s: 'wood' });
}
