// The shops, one function each. 0, 0, 0 is the middle of the front on the floor, +z the hall. Behind the glass everything is in
// lamplight: `lit` things in flat colours, which throw no shadow and cost little.
import { HUE, tone, mix, dice, beam, flat, rect, disc, lit, inside, shelf, goods, counter, pool, arc, cloth, steam } from '../kit/draw.js'; // prettier-ignore
import { wallWith } from '../kit/build.js';
import { C } from './look.js';
import { H } from './plan.js';
import { sign } from './signs.js';
import { ware, rack } from './wares.js';
import './wares2.js';
import { blade, necks } from './doorstep.js';
const { PI, cos, sin, abs, max, min, round } = Math,
  TOP = H.low - 0.12, // where the plain wall begins
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  L = (out, pts, z, c) => lit.flat(out, pts, z, c);
/**
 * A front: colour, holes with glass, a door, a band with the name.
 *   c colour, c2 its pilasters · sign [name, metres] · win [[x0, x1, foot], ..] · door [x0, x1] · d how deep one sees in · light, floor
 *   deck 0: no boards in the windows for the goods to stand on · back 0: nothing drawn behind the door, a shelf stands there
 *   open: no glass at all. room: one can walk in: its own solid sides
 */
export function front(out, w, o) {
  // warm shops are lit with a brighter lamp than the hall: seen from the far side of the court the windows are what shines
  const lamp = o.shine ? o.light : mix(o.light || C.lamp, '#ffeab0', 0.55),
    c = o.c,
    a = -w / 2,
    b = w / 2,
    d = o.d || 1.3,
    y1 = 2.55,
    k = o.c2 || C.frame,
    door = o.door,
    win = (o.win || []).map(([p, q, f = 0.42]) => [p, f, q, y1]),
    holes = [...win, ...(door ? [[door[0], 0, door[1], 2.35]] : [])];
  wallWith(out, a, 0, b, TOP, holes, { c, inner: tone(c, -0.35), depth: 0.14 });
  // pilasters with a foot and a head, the dark band for the name, and the shade that lies under the ledge
  // foot and head stand out a little on every side. Where two shops meet in a corner they are not equally high
  // side by side in one wall: every second one (o.alt) stands out a finger's breadth more
  const alt = o.alt ? 0.009 : 0,
    lift = (abs(sin(out.f.a)) > 0.5 ? 0.012 : 0) + alt;
  for (const [x, s] of [[a, 1], [b, -1]]) for (const [u, y0, y, z] of [[0.2, 0, TOP, 0.07], [0.25, 0, 0.3 + lift, 0.1], [0.25, 2.62, 2.74 + lift, 0.12]]) { const e = z > 0.07 ? x - s * 0.012 : x; beam(out, [min(e, x + s * u), y0, 0], [max(e, x + s * u), y, z + (z > 0.07 ? alt : 0)], z > 0.07 ? tone(k, 0.14) : k, { skip: z > 0.07 ? 'zy' : 'zyY' }); } // prettier-ignore
  beam(out, [a + 0.2, 2.74, 0], [b - 0.2, 3.2, 0.03], o.band || tone(c, -0.36), { skip: 'zxX' });
  beam(out, [a + 0.2, 3.14, 0], [b - 0.2, TOP, 0.034], tone(c, -0.62), { skip: 'zxX' });
  beam(out, [a + 0.2, y1 + 0.08, 0], [b - 0.2, y1 + 0.19, 0.13], tone(k, 0.14), { skip: 'z' });
  if (o.sign) sign(out, o.sign[0], o.sign[2] || 0, 2.95, 0.045, o.sign[1]);
  const x0 = min(...holes.map((h) => h[0])) - 0.2,
    x1 = max(...holes.map((h) => h[2])) + 0.2;
  out.in(0, 0, -0.14, 0, (q) => inside(q, x0, x1, y1 + 0.1, d, lamp, { floor: o.floor || '#8a4a40' }));
  // up under the ceiling and down by the floor it is darker
  L(out, rect(x0, 2.34, x1, 2.65), -d - 0.115, tone(lamp, -0.26)), L(out, rect(x0, 0, x1, 0.62), -d - 0.115, tone(lamp, -0.4)); // prettier-ignore
  for (const [p, f, q, t] of win) {
    // what stands in a window stands on boards
    if (f > 0.05 && o.deck !== 0) { const l = min(1.02, d - 0.1); lit.box(out, [(p + q) / 2, 0.012, -0.1 - l / 2], [q - p + 0.2, f - 0.024, l], mix(k, '#5a3040', 0.35)); } // prettier-ignore
    if (!o.shine) out.poly(rect(p + 0.08, 2.46, q - 0.08, 2.52).map(([u, v]) => [u, v, -0.3]), { m: 'glow', c: '#fff3cc', s: null }); // prettier-ignore
    if (f > 0.05) {
      beam(out, [p - 0.08, f - 0.08, 0], [q + 0.08, f, 0.13], tone(k, 0.14), { skip: 'z' });
      // panels under the glass
      const m = max(1, round((q - p) / 0.75)),
        l = (q - p) / m;
      for (let i = 0; i < m; i++) flat(out, rect(p + i * l + 0.05, 0.07, p + (i + 1) * l - 0.05, f - 0.12), 0.006, tone(c, -0.4)), flat(out, rect(p + i * l + 0.08, 0.1, p + (i + 1) * l - 0.05, f - 0.12), 0.01, tone(c, 0.12)); // prettier-ignore
    }
    const n = max(1, round((q - p) / 1.5));
    for (let i = 0; i <= n; i++) beam(out, [p + ((q - p) * i) / n - 0.03, f, -0.09], [p + ((q - p) * i) / n + 0.03, t, -0.01], k, { skip: 'zyY', m: 'mark' }); // prettier-ignore
    beam(out, [p, 2.16, -0.08], [q, 2.2, -0.02], k, { skip: 'z', m: 'mark' });
  }
  if (door) {
    const [p, q] = door,
      m = (p + q) / 2,
      B = -d - 0.106;
    // through its glass: the way to the room at the back, half a curtain before it
    if (o.back !== 0) {
      L(out, [[m - 0.44, 0.02], [m + 0.44, 0.02], ...arc(m, 1.72, 0.44, 0, PI, 10)], B, tone(lamp, -0.52)); // prettier-ignore
      L(out, [[m - 0.37, 0.02], [m + 0.37, 0.02], ...arc(m, 1.72, 0.37, 0, PI, 10)], B + 0.006, '#5a3048'); // prettier-ignore
      L(out, [[m - 0.37, 0.05], [m - 0.12, 0.05], [m - 0.2, 0.95], [m + 0.1, 1.72], [m + 0.06, 2.08], [m - 0.2, 2.03], [m - 0.37, 1.74]], B + 0.012, tone(c, 0.12)); // prettier-ignore
      L(out, [[m - 0.37, 0.05], [m - 0.27, 0.05], [m - 0.3, 0.95], [m - 0.16, 1.98], [m - 0.3, 1.94], [m - 0.37, 1.72]], B + 0.018, tone(c, -0.2)); // prettier-ignore
    }
    // a door of glass, shut: nobody can walk in, so it must not look open. A wide one has two leaves
    beam(out, [p, 2.25, -0.1], [q, 2.35, 0.03], tone(k, 0.14), { skip: 'z' });
    const two = q - p > 1.3,
      l = (q - p) / (two ? 2 : 1);
    for (let i = 0; i < (two ? 2 : 1); i++)
      out.in(p + i * l, 0, -0.06, 0, (r) => {
        r.poly([[0, 0.1, 0], [l, 0.1, 0], [l, 2.24, 0], [0, 2.24, 0]], { m: 'pane', c: '#dff0ff', s: null, two: 0 }); // prettier-ignore
        for (const [u, v, e, g] of [[0, 0, 0.09, 2.26], [l - 0.09, 0, l, 2.26], [0, 0, l, 0.5], [0, 2.14, l, 2.26]]) r.box([(u + e) / 2, (v + g) / 2, 0], [e - u, g - v, 0.05], { m: 'thin', c: k, s: null }); // prettier-ignore
        r.box([two && i ? 0.14 : l - 0.14, 1.1, 0.04], [0.035, 0.42, 0.05], { m: 'metal', c: C.butter, s: null });
        // a panel below, a card on two threads, and what hangs behind the glass: a striped blind, a half curtain on a rod, or a plain blind
        flat(r, rect(0.13, 0.07, l - 0.13, 0.42), 0.029, tone(k, -0.3)), flat(r, rect(0.15, 0.07, l - 0.13, 0.4), 0.034, tone(k, 0.14)); // prettier-ignore
        const look = (o.sign?.[0].length || 0) % 3,
          n = l > 0.9 ? 5 : 4,
          s = (l - 0.18) / n,
          x = two && i ? l * 0.56 : l * 0.44,
          y = [1.34, 1.62, 1.42][look];
        if (look === 0)
          for (let j = 0; j < n; j++) { const u = 0.09 + s * j; flat(r, [[u, 1.86], ...arc(u + s / 2, 1.86, s / 2, PI, 2 * PI, 6, 0.07).slice(1, -1), [u + s, 1.86], [u + s, 2.14], [u, 2.14]], 0.01, j % 2 ? C.cream : tone(c, 0.1)); } // prettier-ignore
        else if (look === 1) {
          flat(r, [[0.09, 0.52], [l * 0.36, 0.52], [l * 0.42, 1.2], [0.09, 1.2]], 0.01, tone(c, 0.16)), flat(r, [[l * 0.64, 0.52], [l - 0.09, 0.52], [l - 0.09, 1.2], [l * 0.58, 1.2]], 0.01, tone(c, 0.06)); // prettier-ignore
          flat(r, rect(0.08, 1.19, l - 0.08, 1.225), 0.016, C.butter);
        } else flat(r, rect(0.09, 1.78, l - 0.09, 2.14), 0.01, tone(c, 0.14)), flat(r, rect(0.09, 1.75, l - 0.09, 1.79), 0.016, C.cream); // prettier-ignore
        for (const q of [-1, 1]) flat(r, q < 0 ? [[x - 0.11, y + 0.08], [x - 0.095, y + 0.08], [x + 0.006, y + 0.25], [x - 0.006, y + 0.25]] : [[x + 0.095, y + 0.08], [x + 0.11, y + 0.08], [x + 0.006, y + 0.25], [x - 0.006, y + 0.25]], 0.022, HUE.plum); // prettier-ignore
        flat(r, rect(x - 0.15, y - 0.1, x + 0.15, y + 0.1), 0.022, C.cream), flat(r, rect(x - 0.1, y - 0.015, x + 0.1, y + 0.015), 0.028, tone(c, 0.05)); // prettier-ignore
      });
    // a mat, trodden on all day
    out.poly([[p + 0.04, 0.02, 0.62], [q - 0.04, 0.02, 0.62], [q - 0.04, 0.02, 0.03], [p + 0.04, 0.02, 0.03]], { m: 'ground', c: '#5a4060', s: null }); // prettier-ignore
    for (let i = 0; i < 4; i++) out.poly([[p + 0.1, 0.027, 0.16 + i * 0.13], [q - 0.1, 0.027, 0.16 + i * 0.13], [q - 0.1, 0.027, 0.11 + i * 0.13], [p + 0.1, 0.027, 0.11 + i * 0.13]], { m: 'ground', c: '#7a5a78', s: null }); // prettier-ignore
  }
  out.hardBox([0, H.low / 2, -d / 2], [w, H.low, d], { s: 'house' });
  // the light that falls out onto the floor
  if (o.pool !== 0) pool(out, (x0 + x1) / 2, 0.02, 0.75, (x1 - x0) * 0.47, 0.8, { c: o.shine || '#ffb860', a: 0.36 });
}
/** a doll of cloth in a coat. c coat, c2 scarf */
const doll = (out, x, z, c, c2, h = 1.62) => {
  const k = (h * 0.86) / 1.62,
    p = (pts, dz, col) => L(out, pts.map(([u, v]) => [x + u * k, 0.41 + v * k]), z + dz * 3.2, col); // prettier-ignore
  p(rect(-0.05, 0.05, 0.05, 0.6), 0, '#8a4f3e');
  p(disc(0, 0.05, 0.2, 10, 0.05), 0.002, '#8a4f3e');
  p([[-0.3, 0.5], [0.3, 0.5], [0.23, 1.0], [0.25, 1.32], [0.12, 1.42], [-0.12, 1.42], [-0.25, 1.32], [-0.23, 1.0]], 0.004, c); // prettier-ignore
  p([[0.02, 0.5], [0.3, 0.5], [0.23, 1.0], [0.25, 1.32], [0.12, 1.42], [0.02, 1.42]], 0.006, tone(c, -0.16)); // prettier-ignore
  for (const s of [-1, 1]) p((s > 0 ? (q) => q : (q) => q.map(([u, v]) => [-u, v]).reverse())([[0.2, 0.72], [0.33, 0.7], [0.34, 1.2], [0.25, 1.33]]), 0.008, tone(c, s > 0 ? -0.26 : 0.1)); // prettier-ignore
  for (const y of [0.72, 0.9, 1.08]) p(disc(-0.04, y, 0.022, 7), 0.012, C.cream);
  p(
    [
      [-0.15, 1.32],
      [0.15, 1.32],
      [0.13, 1.45],
      [-0.13, 1.45],
    ],
    0.014,
    c2,
  );
  p(
    [
      [0.03, 1.34],
      [0.13, 1.34],
      [0.16, 0.98],
      [0.05, 0.96],
    ],
    0.016,
    tone(c2, -0.1),
  );
  p(disc(0, 1.55, 0.1, 12, 0.12), 0.01, '#e9c9a4');
};
/** a framed picture on the wall between two shops */
const poster = (out, x, c, name, c1) => {
  beam(out, [x - 0.52, 0.75, 0], [x + 0.52, 2.3, 0.05], C.frame, { skip: 'z' });
  flat(out, rect(x - 0.45, 0.82, x + 0.45, 2.23), 0.056, c);
  for (let i = 0; i < 9; i++) { const [a, b] = [(i / 9) * 2 * PI, ((i + 0.5) / 9) * 2 * PI], P = (t) => [x + max(-0.45, min(0.45, cos(t) * 1.2)), 1.5 + max(-0.68, min(0.73, sin(t) * 1.2))]; flat(out, [[x, 1.5], P(a), P(b)], 0.059, tone(c, 0.18)); } // prettier-ignore
  flat(out, disc(x, 1.5, 0.4, 20), 0.062, '#ffe6bc'), ware(out, name, x, 1.24, 0.068, { k: 1.9, c: c1, c2: '#fff1d6' });
};
/** coats on a rail: what: colours */
const rail = (out, x0, x1, y, z, cols) => {
  const n = max(1, round((x1 - x0) / 0.2));
  lit.box(out, [(x0 + x1) / 2, y, z], [x1 - x0, 0.03, 0.03], '#6a5a9f', { flat: 1 });
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n,
      c = cols[i % cols.length],
      h = 0.62 + ((i * 7) % 4) * 0.07;
    L(out, [[x - 0.085, y - h], [x + 0.085, y - h], [x + 0.075, y - 0.12], [x + 0.02, y - 0.03], [x - 0.02, y - 0.03], [x - 0.075, y - 0.12]], z + 0.02 + (i % 2) * 0.012, c); // prettier-ignore
    L(out, rect(x + 0.02, y - h, x + 0.085, y - 0.13), z + 0.034 + (i % 2) * 0.012, tone(c, -0.2));
  }
};
export const SHOPS = {
  coats(out, [w]) {
    front(out, w, { c: '#8f2a4f', sign: ['coats', 2.9], win: [[-2.35, -0.35]], door: [0.05, 1.0], light: '#f6bd78', floor: '#7a4048', d: 1.5 }); // prettier-ignore
    rail(out, -2.45, 0.9, 2.2, -1.45, ['#3f5fb8', '#f7a63f', '#2f9d8f', '#fff1d6', '#8a5fa6', '#d8402f', '#5f8f5a']);
    rack(out, -2.5, 1.1, -1.55, [[0.62, 'folded boot folded hat rain'], [1.05, 'hat mitts folded hat']], { seed: 4, k: 1.1 }); // prettier-ignore
    for (const [x, c, e, h] of [[-2.0, '#2f7f78', '#ffd56b', 1.62], [-1.35, '#d8502f', '#fff1d6', 1.5], [-0.72, '#f2b84a', '#e8447a', 1.05]]) doll(out, x, -0.6 - h * 0.1, c, e, h); // prettier-ignore
    blade(out, -2.59, 'hat', '#8f2a4f', { k: 1.25, c1: '#ffc24a', c2: '#e8443f' }), necks(out, -1.9, 1.9, 5);
    poster(out, 1.85, '#2f5f78', 'mitts', '#e8443f');
  },
  fish(out, [w]) {
    front(out, w, { c: '#1a5f78', c2: '#8a5338', sign: ['fish', 2.7], win: [[-1.45, 1.0, 0.55]], door: [1.35, 2.4], light: '#3f6fc0', floor: '#34508f', shine: '#8fd0ff', d: 1.5 }); // prettier-ignore
    // tanks full of light. The fish that swim are in life.js; these are their plants and stones
    const tank = (x0, x1, y, h, c) => {
      lit.box(out, [(x0 + x1) / 2, y - 0.05, -1.12], [x1 - x0 + 0.08, h + 0.11, 0.24], '#2b2458');
      L(out, rect(x0, y, x1, y + h), -0.99, c);
      L(
        out,
        [
          [x0, y + h * 0.55],
          [x0 + (x1 - x0) * 0.4, y + h],
          [x0, y + h],
        ],
        -0.985,
        tone(c, 0.4),
      );
      L(out, [[x0, y], [x1, y], [x1, y + h * 0.13], [x0 + (x1 - x0) * 0.6, y + h * 0.2], [x0, y + h * 0.12]], -0.98, '#ffd0a0'); // prettier-ignore
      const n = round((x1 - x0) / 0.24);
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.1 + (i * (x1 - x0 - 0.2)) / max(1, n - 1),
          k = 0.3 + ((i * 5) % 4) * 0.1,
          g = ['#2f9d6f', '#e8447a', '#7fc06a', '#ff8f5e'][(i + round(x0 * 3 + 20)) % 4];
        L(out, [[x - 0.04, y + 0.05], [x + 0.04, y + 0.05], [x + 0.07, y + h * k * 0.6], [x + 0.01, y + h * k], [x - 0.05, y + h * k * 0.5]], -0.975, g); // prettier-ignore
      }
    };
    tank(-1.4, -0.3, 0.6, 0.8, '#4fb4e8');
    tank(-0.15, 0.95, 0.6, 0.8, '#3f8fe0');

    tank(-1.4, -0.3, 1.52, 0.68, '#5f9ff0');
    tank(-0.15, 0.95, 1.52, 0.68, '#4fc4d0');
    tank(1.3, 2.3, 0.6, 1.4, '#4fb4e8');
  },
  quilts(out, [w]) {
    front(out, w, { c: '#8a4f9a', c2: C.cream, sign: ['quilts', 3.0], win: [[-w / 2 + 0.35, 0.95]], door: [1.4, 2.5], light: '#ffe0b0', d: 1.6 }); // prettier-ignore
    // three quilts, each another old pattern, over a pole
    lit.box(out, [-1.0, 2.41, -1.46], [3.3, 0.05, 0.05], '#8a5338');
    const quilt = (x, y, n, k, pick, z) => {
      L(out, rect(x - 0.05, y - 0.05, x + n * k + 0.05, y + n * k + 0.05), z, pick(-1, -1)[0]);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const [a, b, how] = pick(i, j),
            u = x + i * k,
            v = y + j * k;
          L(out, rect(u, v, u + k, v + k), z + 0.004, a);
          if (how === 1)
            L(
              out,
              [
                [u, v],
                [u + k, v],
                [u + k, v + k],
              ],
              z + 0.008,
              b,
            );
          if (how === 2)
            L(
              out,
              [
                [u, v],
                [u + k, v],
                [u, v + k],
              ],
              z + 0.008,
              b,
            );
          if (how === 3)
            L(
              out,
              [
                [u + k / 2, v],
                [u + k, v + k / 2],
                [u + k / 2, v + k],
                [u, v + k / 2],
              ],
              z + 0.008,
              b,
            );
        }
    };
    const S = [HUE.red, C.butter, '#2f9d8f', HUE.pink, HUE.cobalt, C.honey];
    quilt(-2.55, 0.85, 6, 0.25, (i, j) => (i < 0 ? [HUE.cobalt] : (i + j) % 2 ? [C.cream, S[(i * 2 + j) % 6], 1 + ((i + j * 3) % 2)] : [S[(i + j * 2) % 6], C.cream, 0]), -1.5); // prettier-ignore
    quilt(-0.8, 0.95, 5, 0.29, (i, j) => (i < 0 ? ['#c2406a'] : abs(i - 2) + abs(j - 2) === 2 ? [C.butter, HUE.red, 3] : (i + j) % 2 ? ['#ffd9cf', '#c2406a', 0] : ['#fff1d6', HUE.pink, 3]), -1.45); // prettier-ignore
    lit.box(out, [-0.8, 0.42, -0.7], [2.6, 0.16, 0.4], '#b5663a');
    // bolts of cloth and wool in balls
    for (let i = 0; i < 9; i++) lit.box(out, [-1.98 + i * 0.13, 0.58, -0.72], [0.115, 0.3 + (i % 3) * 0.03, 0.24], S[(i * 5 + 1) % 6], {}); // prettier-ignore
    for (let i = 0; i < 6; i++) lit.ball(out, -0.6 + i * 0.2, 0.68 + (i % 2) * 0.02, -0.55 + (i % 2) * 0.02, 0.1, S[(i * 5 + 2) % 6]); // prettier-ignore
    shelf(out, 1.3, 2.6, 1.2, -1.6, 0.25), goods(out, 1.35, 2.6, 1.2, -1.45, 'os', { seed: 3 });
    shelf(out, 1.3, 2.6, 1.8, -1.6, 0.25), goods(out, 1.35, 2.6, 1.8, -1.45, 'so', { seed: 6 });
  },
  hair(out, [w]) {
    front(out, w, { c: '#2a6a5c', sign: ['hair', 3.1], win: [[-1.5, 1.2]], door: [1.65, 2.75], light: '#f3c98c', floor: '#7a5a58', d: 1.7, deck: 0 }); // prettier-ignore
    for (const [i, x] of [-1.05, 0.1, 1.1].entries()) {
      L(out, disc(x, 1.62, 0.36, 18, 0.5), -1.8, C.butter);
      L(out, disc(x, 1.62, 0.31, 18, 0.45), -1.795, '#a9dce8');
      L(
        out,
        [
          [x - 0.2, 1.3],
          [x - 0.02, 1.28],
          [x + 0.22, 1.9],
          [x + 0.04, 1.98],
        ],
        -1.79,
        '#dff4f4',
      );
      shelf(out, x - 0.4, x + 0.4, 0.95, -1.7, 0.25),
        goods(out, x - 0.36, x + 0.4, 0.95, -1.5, 'vv', { seed: i + 2, k: 0.8 });
      // a chair that turns
      const c = [HUE.red, HUE.pink, HUE.cobalt][i];
      lit.box(out, [x, 0.02, -0.9], [0.36, 0.05, 0.3], '#8b86a8');
      lit.box(out, [x, 0.05, -0.9], [0.07, 0.42, 0.07], '#c9c3ea');
      lit.box(out, [x, 0.46, -0.9], [0.52, 0.12, 0.4], c);
      lit.box(out, [x, 0.6, -0.72], [0.46, 0.5, 0.08], c);
    }
    necks(out, -1.9, 1.9, 5);
    poster(out, -2.2, '#7a2a48', 'clock', '#ffc24a');
    rack(
      out,
      1.5,
      2.85,
      -1.75,
      [
        [0.95, 'plant folded'],
        [1.4, 'sticks lightjar plant'],
        [1.85, 'folded clock'],
      ],
      { seed: 2 },
    );
    for (const [i, x] of [-1.35, -0.45, 0.62, 1.1].entries()) ware(out, ['plant', 'plant', 'radio', 'plant'][i], x, i === 2 ? 0.95 : 2.2, -1.5, { k: 0.95, seed: i, c: ['#e8443f', '#ffc24a', '#2f8f88', '#e8447a'][i] }); // prettier-ignore
    rail(out, -1.4, 1.3, 1.05, -1.62, ['#fff1d6', '#e8765a', '#2f8f88', '#ffc24a']);
  },
  /** three counters of the food court: open, one leans on them */
  ...Object.fromEntries(
    [
      [
        'soda',
        {
          c: '#ff9fb4',
          c2: C.cream,
          top: '#fff1d6',
          light: '#ffe9e0',
          sign: ['soda', 2.6],
          tile: ['#ffd0d8', '#fff6f0'],
        },
      ],
      [
        'fry',
        {
          c: '#d8483f',
          c2: C.butter,
          top: '#ffd56b',
          light: '#ffd8a0',
          sign: ['fry', 2.4],
          tile: ['#ffe9c0', '#f7b0a0'],
        },
      ],
      [
        'cups',
        {
          c: '#2f8f88',
          c2: C.honey,
          top: '#f7a63f',
          light: '#e8f0d0',
          sign: ['cups', 2.5],
          tile: ['#cfeadf', '#fff6e4'],
        },
      ],
      [
        'pizza',
        {
          c: '#c2402f',
          c2: C.cream,
          top: '#fff1d6',
          light: '#ffd090',
          sign: ['pizza', 2.9],
          tile: ['#f0b080', '#e09a6c'],
        },
      ],
      [
        'taco',
        {
          c: '#1f7f78',
          c2: '#ffc24a',
          top: '#f7a63f',
          light: '#ffe0a0',
          sign: ['taco', 2.7],
          tile: ['#e8765a', '#fff1d6'],
        },
      ],
      [
        'pie',
        {
          c: '#8f3f5a',
          c2: '#ffd9b0',
          top: '#fff1d6',
          light: '#ffd6a4',
          sign: ['pie', 2.8],
          tile: ['#ffe6c8', '#f0a8a0'],
        },
      ],
      [
        'rice',
        {
          c: '#3f7a4a',
          c2: '#fff1d6',
          top: '#d99a5a',
          light: '#f0ecc0',
          sign: ['rice', 3.0],
          tile: ['#cfe0a8', '#fff6e4'],
        },
      ],
      ['ice', { c: '#5f8fd0', c2: '#fff1f4', top: '#ffd0e0', light: '#ffeef0', sign: ['ice', 2.8], tile: ['#ffd9e6', '#dff0fa'] }], // prettier-ignore
    ].map(([id, o]) => [
      id,
      (out, [w, , d]) => {
        const a = -w / 2 + 0.28,
          b = w / 2 - 0.28,
          y1 = 2.5;
        wallWith(out, -w / 2, 0, w / 2, TOP, [[a, 0, b, y1]], { c: o.c, inner: tone(o.c, 0.3), depth: 0.2 });
        for (const x of [-w / 2 + 0.14, w / 2 - 0.14]) beam(out, [x - 0.14, 0, 0], [x + 0.14, TOP, 0.06], o.c2, { skip: 'zyY' }); // prettier-ignore
        beam(out, [a, y1, 0], [b, y1 + 0.06, 0.1], o.c2, { skip: 'z' });
        sign(out, o.sign[0], 0, 2.94, 0.03, o.sign[1]);
        out.in(0, 0, -0.2, 0, (q) =>
          inside(q, a - 0.012, b + 0.012, y1 + 0.05, d - 0.2, o.light, { floor: '#c98a5e' }),
        );
        // tiles behind, in two colours
        for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) L(out, rect(a + (i * (b - a)) / 10, 0.9 + j * 0.2, a + ((i + 1) * (b - a)) / 10, 1.1 + j * 0.2), -d + 0.03, o.tile[0]); // prettier-ignore
        sign(out, id + 'menu', -(b - a) / 2 + 0.95, 2.08, -d + 0.05, 1.5);
        counter(out, a, b, -0.75, -0.12, 1.02, o.c, o.top);
        for (let i = 0; i < 6; i++) flat(out, rect(a + 0.08 + (i * (b - a)) / 6, 0.14, a - 0.08 + ((i + 1) * (b - a)) / 6, 0.86), -0.115, i % 2 ? o.c2 : tone(o.c, 0.35)); // prettier-ignore
        out.hardBox([0, H.low / 2, -d - 0.2], [w, H.low, 0.4], { s: 'house' });
        for (const s of [-1, 1]) out.hardBox([s * (w / 2 - 0.14), H.low / 2, -d / 2], [0.28, H.low, d], { s: 'house' });
        out.hardBox([0, (y1 + H.low) / 2, -d / 2], [w, H.low - y1, d], { s: 'house' });
        out.hardBox([0, 1.6, -0.42], [b - a, 1.8, 0.4], { s: 'house' }); // nobody climbs over the counter
        pool(out, 0, 0.022, 0.8, (b - a) * 0.52, 0.85, { c: '#ffd890', a: 0.34 });
        FOOD[id]?.(out, a, b, d);
        till(out, b - 0.42, -0.42, o.c), trays(out, a + 0.36, -0.46, o.c2);
        necks(out, a + 0.3, b - 0.3, 4);
      },
    ]),
  ),
  arcade(out, [w, , d]) {
    // dark lilac inside, and every machine its own small light
    const a = -w / 2 + 0.3,
      b = 0.75; // beyond it lies the back room of the tops
    wallWith(out, -w / 2, 0, w / 2, TOP, [[a, 0, b, 2.6]], { c: '#4b3a9a', inner: '#8fe3cf', depth: 0.25 });
    // a barn of square lights, two birds over it
    L(out, rect(1.13, 0.62, 2.67, 2.42), 0.012, '#1f1a4a');
    ['....r....', '...rrr...', '..rrwrr..', '.rrwwwrr.', 'rrrrrrrrr', '.rrwrwrr.', '.rrrwrrr.', '.rrwrwrr.', 'ggggggggg'].forEach((l, j) =>
      [...l].forEach((k, i) => k !== '.' && L(out, rect(1.23 + i * 0.15, 2.02 - j * 0.15, 1.36 + i * 0.15, 2.15 - j * 0.15), 0.02, { r: '#ff5a6e', w: '#fff1d6', g: '#8fe3cf' }[k]))); // prettier-ignore
    for (const [x, y] of [[1.38, 2.2], [2.28, 2.24]]) for (const [i, d] of [[0, 0.06], [1, 0], [2, 0.06]]) L(out, rect(x + i * 0.06, y + d, x + 0.055 + i * 0.06, y + d + 0.055), 0.02, '#ffd56b'); // prettier-ignore
    for (const x of [a - 0.09, b + 0.09]) L(out, rect(x - 0.05, 0.1, x + 0.05, 2.62), 0.01, '#ff7ac0');
    L(out, rect(a - 0.14, 2.62, b + 0.14, 2.7), 0.01, '#ff7ac0');
    sign(out, 'arcade', 0, 3.0, 0.03, 3.3);
    out.in(0, 0, -0.25, 0, (q) => inside(q, a - 0.05, b + 0.05, 3.1, d - 0.25, '#5a45a8', { floor: '#3f348a' }));
    for (const [x0, x1, z0, z1] of [[-w / 2, a - 0.05, -d, 0], [b + 0.05, w / 2, -d, 0], [-w / 2, w / 2, -d - 0.4, -d]]) out.hardBox([(x0 + x1) / 2, H.low / 2, (z0 + z1) / 2], [x1 - x0, H.low, z1 - z0], { s: 'house' }); // prettier-ignore
    out.hardBox([0, 3.25, -d / 2], [w, 0.3, d], { s: 'house' });
    pool(out, 0, 0.022, 0.8, 2.6, 0.85, { c: '#ff9fd8', a: 0.36 });
  },
};
/** a till with its small screen, turned to whoever keeps the counter, and a cup for the change */
const till = (out, x, z, c) => {
    out.box([x, 1.1, z], [0.34, 0.16, 0.3], W(tone(c, -0.3))), out.box([x, 1.28, z + 0.04], [0.3, 0.2, 0.05], W('#4a3a5f', { pitch: 0.25 })); // prettier-ignore
    flat(out, rect(x - 0.11, 1.22, x + 0.11, 1.33), z + 0.085, '#ffd56b');
    out.lathe([x - 0.3, 1.02, z + 0.12], [[0.04, 0], [0.05, 0.09], [0.04, 0.09, '#5e2f3a'], [0, 0.07]], W('#8fe3cf', { seg: 9 })); // prettier-ignore
  },
  /** trays, one on the other, the top one crooked */
  trays = (out, x, z, c) => {
    for (let i = 0; i < 6; i++) out.box([x, 1.035 + i * 0.028, z], [0.46, 0.02, 0.34], W(i % 2 ? c : tone(c, -0.22), { yaw: [0, 0.04, -0.03, 0.05, 0, 0.22][i] })); // prettier-ignore
    out.lathe(
      [x + 0.05, 1.19, z],
      [
        [0.035, 0],
        [0.05, 0.13, '#fff8ea'],
        [0, 0.13],
      ],
      W('#e8443f', { seg: 9 }),
    );
  };
/** what stands on and behind the counters */
const FOOD = {
  taco(out, a, b, d) {
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'taco sauce tomato taco bottle']], { seed: 1, sides: 0 });
    rack(
      out,
      0.12,
      b - 0.04,
      -d + 0.02,
      [
        [1.3, 'taco bottle tomato'],
        [1.72, 'sauce taco cupstack tomato'],
        [2.14, 'bottle sauce plant bottle'],
      ],
      { seed: 2, sides: 0 },
    );
    // paper cut into flags on a cord, a pan as wide as the arms of whoever stirs in it, tacos in a rack
    lit.box(out, [(a + b) / 2, 2.43, -0.495], [b - a, 0.02, 0.02], HUE.plum, { flat: 1 });
    for (let i = 0; i < 8; i++) {
      const x = a + 0.2 + i * 0.42,
        c = ['#e8443f', '#ffc24a', '#e8447a', '#8fe3cf'][i % 4];
      L(
        out,
        [
          [x - 0.16, 2.44],
          [x - 0.16, 2.2],
          [x - 0.08, 2.14],
          [x, 2.2],
          [x + 0.08, 2.14],
          [x + 0.16, 2.2],
          [x + 0.16, 2.44],
        ],
        -0.5,
        c,
      ),
        L(out, disc(x, 2.31, 0.045, 4), -0.496, '#fff1d6');
    }
    out.lathe(
      [-0.75, 1.02, -0.42],
      [
        [0.22, 0],
        [0.32, 0.07],
        [0.27, 0.07, '#c2402f'],
        [0, 0.07, '#e8765a'],
      ],
      W('#3a2f55', { seg: 14 }),
    ),
      steam(out, -0.75, 1.2, -0.42, 0.18, 0.7);
    for (let i = 0; i < 5; i++) ware(out, 'taco', 0.12 + i * 0.24, 1.02, -0.42 + (i % 2) * 0.05, { k: 0.85, seed: i });
  },
  pie(out, a, b, d) {
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'pie mug pie pie']], { seed: 1, sides: 0 }),
      rack(
        out,
        0.12,
        b - 0.04,
        -d + 0.02,
        [
          [1.3, 'pie pie mug'],
          [1.72, 'mug pie teapot'],
          [2.14, 'jar pie jar'],
        ],
        { seed: 4, sides: 0 },
      );
    // under glass on tall feet, still warm
    for (const [x, c] of [
      [-1.0, '#c2302f'],
      [-0.35, '#8fb84a'],
      [0.3, '#f08a3a'],
      [0.95, '#8a5fc0'],
    ])
      out.lathe(
        [x, 1.02, -0.42],
        [
          [0.12, 0],
          [0.03, 0.03],
          [0.03, 0.14],
          [0.22, 0.16],
          [0.22, 0.17],
          [0.19, 0.17, '#dc9448'],
          [0.17, 0.25, '#e8a85a'],
          [0.13, 0.25, c],
          [0, 0.27, c],
        ],
        W('#fff6e4', { seg: 14 }),
      );
    steam(out, 0.3, 1.3, -0.42, 0.14, 0.6);
    for (const x of [-1.2, -0.4, 0.4, 1.2])
      L(out, rect(x - 0.006, 2.3, x + 0.006, 2.55), -0.5, HUE.plum),
        L(
          out,
          [
            [x - 0.14, 2.16],
            [x + 0.14, 2.16],
            [x + 0.05, 2.32],
            [x - 0.05, 2.32],
          ],
          -0.496,
          '#e8443f',
        ),
        L(out, disc(x, 2.15, 0.07, 9, 0.04), -0.492, '#fffbe0');
  },
  rice(out, a, b, d) {
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'ricebowl bottle ricebowl plant']], { seed: 2, sides: 0 }),
      rack(
        out,
        0.12,
        b - 0.04,
        -d + 0.02,
        [
          [1.3, 'ricebowl tomato plant'],
          [1.72, 'bottle ricebowl cupstack'],
          [2.14, 'plant bottle ricebowl'],
        ],
        { seed: 1, sides: 0 },
      );
    // what goes into the bowls, in a row of dishes
    for (let i = 0; i < 6; i++) {
      const x = -1.05 + i * 0.38,
        c = ['#6fae5a', '#f7907a', '#ffc24a', '#c2302f', '#fff6e4', '#8fc06a'][i];
      out.lathe(
        [x, 1.02, -0.42],
        [
          [0.11, 0],
          [0.16, 0.1],
          [0.13, 0.1, c],
          [0, 0.15, tone(c, 0.15)],
        ],
        W(i % 2 ? '#fff1d6' : '#c9c3ea', { seg: 12 }),
      );
    }
    for (const x of [-1.25, 0, 1.25])
      L(out, rect(x - 0.005, 2.35, x + 0.005, 2.55), -0.5, HUE.plum),
        L(out, disc(x, 2.2, 0.15, 14, 0.16), -0.496, '#fff1c8'),
        L(out, rect(x - 0.13, 2.15, x + 0.13, 2.17), -0.492, '#e0b070'),
        L(out, rect(x - 0.14, 2.24, x + 0.14, 2.26), -0.492, '#e0b070');
  },
  ice(out, a, b, d) {
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'sundae cone shake sundae']], { seed: 1, sides: 0 }),
      rack(
        out,
        0.12,
        b - 0.04,
        -d + 0.02,
        [
          [1.3, 'sundae shake cone'],
          [1.72, 'cone sundae jar'],
          [2.14, 'jar shake sundae'],
        ],
        { seed: 3, sides: 0 },
      );
    // tubs in the counter, and one cone too large for anybody
    for (let i = 0; i < 8; i++) {
      const x = -1.2 + i * 0.25,
        c = ['#8a5fc0', '#ffd98a', '#8fe3cf', '#ffb0c4', '#c98a5a', '#fff6e4', '#e8447a', '#8fc06a'][i];
      out.lathe(
        [x, 1.02, -0.42],
        [
          [0.11, 0],
          [0.115, 0.05],
          [0.1, 0.05, c],
          [0.05, 0.1, tone(c, 0.2)],
          [0, 0.12, tone(c, 0.2)],
        ],
        W('#c9c3ea', { seg: 10 }),
      );
    }
    out.lathe(
      [a + 0.32, 1.02, -0.36],
      [
        [0.03, 0],
        [0.13, 0.42],
        [0, 0.42],
      ],
      W('#dc9a55', { seg: 10 }),
    );
    for (const [y, r, c] of [
      [0.5, 0.17, '#ffb0c4'],
      [0.7, 0.145, '#8fe3cf'],
      [0.87, 0.115, '#fff6e4'],
      [0.99, 0.035, '#e8443f'],
    ])
      out.ball([a + 0.32, 1.02 + y, -0.36], r, W(c, { seg: 10, rings: 7 }));
  },
  soda(out, a, b, d) {
    const S = ['#ff7a59', '#8fe3cf', '#ffd56b', '#b9a5e8', '#e8447a', '#8fd0ee'];
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'shake donut bottle shake donut']], { seed: 2, sides: 0 });
    rack(out, 0.12, b - 0.04, -d + 0.02, [[1.3, 'bottle shake bottle bottle donut'], [1.72, 'bottle bottle jar bottle'], [2.14, 'cupstack bottle donut bottle']], { seed: 3, sides: 0, cols: S }); // prettier-ignore
    ware(out, 'donut', 0.2, 1.02, -0.32, { c: '#ff9fb4' }), ware(out, 'donut', 0.44, 1.02, -0.3, { c: '#8fe3cf' });
    for (const [i, x] of [-0.9, -0.6, -0.3, 0.75].entries()) {
      out.lathe([x, 1.02, -0.4], [[0.045, 0], [0.065, 0.2, '#ffffff'], [0.075, 0.2, '#ffffff'], [0.05, 0.25, '#ffffff'], [0, 0.26]], W(S[i], { seg: 10 })); // prettier-ignore
      out.rod([x + 0.01, 1.2, -0.4], [x + 0.04, 1.4, -0.4], 0.008, { m: 'thin', c: HUE.red, s: null, seg: 4 });
    }
  },
  fry(out, a, b, d) {
    rack(out, 0.12, b - 0.04, -d + 0.02, [[1.86, 'cupstack tomato sauce fries burger'], [2.2, 'tomato burger cupstack shake']], { seed: 1, sides: 0 }); // prettier-ignore
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'burger fries shake burger sauce']], { seed: 2, sides: 0 });
    for (const [i, x] of [-1.35, -1.05, 0.95, 1.25].entries()) ware(out, i % 2 ? 'ladle' : 'pan', x, 2.1, -0.5, { k: 0.9 }); // prettier-ignore
    for (const [x, n, c] of [[0.28, 'burger'], [0.42, 'sauce', '#f7947a']]) ware(out, n, x, 1.02, -0.3, { k: 0.95, c }); // prettier-ignore
    // the fryer, and paper cones
    lit.box(out, [0.7, 1.1, -d + 0.3], [1.4, 0.5, 0.4], '#c9c3ea');
    for (const x of [0.35, 1.0]) lit.box(out, [x, 1.6, -d + 0.35], [0.46, 0.14, 0.24], '#ffb03e');
    for (const x of [-0.95, -0.65, 0.65]) {
      out.lathe(
        [x, 1.02, -0.4],
        [
          [0.04, 0],
          [0.09, 0.17],
          [0, 0.17],
        ],
        W(C.cream, { seg: 10 }),
      );
      for (let i = 0; i < 7; i++) out.rod([x + ((i % 3) - 1) * 0.035, 1.15, -0.4 + ((i % 2) - 0.5) * 0.05], [x + ((i % 3) - 1) * 0.06, 1.27 + (i % 4) * 0.02, -0.4 + ((i % 2) - 0.5) * 0.09], 0.011, { m: 'thin', c: '#ffc24a', s: null, seg: 4 }); // prettier-ignore
    }
    // the sauce
    for (const x of [-0.2, 0.0]) out.lathe([x, 1.02, -0.36], [[0.045, 0], [0.045, 0.14], [0.015, 0.18], [0.008, 0.24], [0, 0.24]], W('#f7947a', { seg: 10 })); // prettier-ignore
  },
  cups(out, a, b, d) {
    rack(out, 0.12, b - 0.04, -d + 0.02, [[1.74, 'noodles sauce noodles bottle'], [2.14, 'cupstack tomato noodles lantern']], { seed: 1, sides: 0 }); // prettier-ignore
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'noodles cupstack noodles sauce']], { seed: 3, sides: 0 });
    for (const [i, x] of [-1.3, -0.35, 0.35, 1.3].entries()) ware(out, 'lantern', x, 2.06 + (i % 2) * 0.05, -0.5, { k: 0.95, c: ['#e8443f', '#ffc24a', '#e8443f', '#e8765a'][i] }); // prettier-ignore
    for (const [i, x] of [0.05, 0.38].entries()) ware(out, 'noodles', x, 1.02, -0.32, { k: 0.95, c: ['#e8443f', '#2f5f9f'][i] }); // prettier-ignore
    lit.box(out, [0.75, 1.1, -d + 0.3], [1.3, 0.3, 0.4], '#6a5a9f');
    for (const x of [0.4, 1.05]) lit.box(out, [x, 1.4, -d + 0.35], [0.44, 0.3, 0.3], '#c9c3ea');
    for (const [i, x] of [-0.9, -0.55, 0.7].entries()) out.lathe([x, 1.02, -0.4], [[0.06, 0], [0.1, 0.18], [0.09, 0.18, ['#ffd56b', '#f0a050', '#8fc06a'][i]], [0, 0.17]], W([HUE.red, C.cream, HUE.cobalt][i], { seg: 12 })); // prettier-ignore
  },
  pizza(out, a, b, d) {
    rack(out, a + 0.08, 0.0, -d + 0.02, [[1.3, 'tomato bottle slice tomato sauce slice']], { seed: 1, sides: 0 });
    rack(out, 1.42, b - 0.04, -d + 0.02, [[1.3, 'tomato sauce'], [1.72, 'cupstack bottle'], [2.14, 'tomato plant']], { seed: 1, sides: 0 }); // prettier-ignore
    for (const [i, x] of [-1.4, -1.1, 0.0, 0.4].entries()) ware(out, i % 2 ? 'ladle' : 'pan', x, 2.1, -0.5, { k: 0.9 });
    // garlic and peppers on a string
    for (const [i, x] of [-0.7, 1.3, 1.62].entries()) for (let k = 0; k < 5; k++) L(out, disc(x + (k % 2 ? 0.035 : -0.035), 2.48 - k * 0.085, 0.045, 8, 0.05), -0.48 + k * 0.004, i % 2 ? '#fff1dc' : ['#e8443f', '#e8765a'][k % 2]); // prettier-ignore
    // the oven with its fire, and the slices under a lamp
    L(
      out,
      disc(0.75, 1.62, 0.75, 20, 0.62).filter(([, y]) => y >= 1.0),
      -d + 0.06,
      '#a84d4c',
    );
    L(out, arc(0.75, 1.15, 0.42, 0, PI, 12, 0.4), -d + 0.07, '#5a2f3a');
    L(out, [[0.42, 1.15], [1.08, 1.15], [0.98, 1.3], [0.9, 1.22], [0.8, 1.42], [0.68, 1.24], [0.58, 1.34]], -d + 0.08, '#ff8f3a'); // prettier-ignore
    L(
      out,
      [
        [0.6, 1.15],
        [0.92, 1.15],
        [0.82, 1.28],
        [0.72, 1.2],
      ],
      -d + 0.09,
      '#ffe28a',
    );
    for (const [i, x] of [-1.45, -0.95, -0.45].entries()) {
      out.lathe(
        [x, 1.02, -0.42],
        [
          [0.22, 0],
          [0.22, 0.02],
          [0, 0.02],
        ],
        W('#c9c3ea', { seg: 16 }),
      );
      out.lathe([x, 1.04, -0.42], [[0.2, 0], [0.2, 0.025], [0.17, 0.02, ['#ffd56b', '#f7b04a', '#ffe08a'][i]], [0, 0.02]], W('#d98f4a', { seg: 16 })); // prettier-ignore
      for (let k = 0; k < 6; k++) out.poly(disc(x + cos(k * 1.05) * 0.1, -0.42 + sin(k * 1.05) * 0.1, 0.03, 6).map(([u, v]) => [u, 1.064, v]).reverse(), { m: 'mark', c: ['#e8502f', '#c93a2f', '#f7c63f'][i], s: null }); // prettier-ignore
    }
  },
};
export { doll, dice, cloth };
