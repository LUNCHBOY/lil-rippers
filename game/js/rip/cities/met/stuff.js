// What a museum has in every room: plinths, glass cases, labels, benches, ropes, lamps. Pure, runs in node. yaw: where its front looks, 0 is +z.
import { tone, rect, flat, disc, HUE, floorOn } from '../kit/draw.js';
import { C } from './look.js';
import { W, loft } from './clay.js';
const { PI, sin, cos } = Math;
/** a plinth with a foot and a head. Solid. Gives the height of its top */
export function plinth(out, x, y, z, w, h, d, c, o = {}) {
  const e = o.e ?? 0.05;
  out.span([x - w / 2 - e, y, z - d / 2 - e], [x + w / 2 + e, y + 0.14, z + d / 2 + e], W(tone(c, -0.12), { cap: c, skip: 'y' })); // prettier-ignore
  out.span([x - w / 2, y + 0.14, z - d / 2], [x + w / 2, y + h - 0.1, z + d / 2], W(c, { skip: 'yY' }));
  out.span([x - w / 2 - e, y + h - 0.1, z - d / 2 - e], [x + w / 2 + e, y + h, z + d / 2 + e], W(tone(c, 0.12), { cap: tone(c, 0.25) })); // prettier-ignore
  out.hardBox([x, y + h / 2, z], [w + e * 2, h, d + e * 2], { s: 'stone' });
  return y + h;
}
/** a small card with lines on it that nobody has to read. On a slanted holder of its own, or (wall) flat on a front */
export function label(out, x, y, z, yaw = 0, o = {}) {
  out.in(x, y, z, yaw, (q) => {
    const card = (g, a) => {
      g.box([0, a, 0], [0.34, 0.012, 0.24], { m: 'thin', c: '#fffaf0', s: null });
      for (let i = 0; i < 4; i++) g.poly([[-0.13, a + 0.009, -0.07 + i * 0.045], [i ? 0.12 - i * 0.03 : 0, a + 0.009, -0.07 + i * 0.045], [i ? 0.12 - i * 0.03 : 0, a + 0.009, -0.085 + i * 0.045], [-0.13, a + 0.009, -0.085 + i * 0.045]], { m: 'mark', c: i ? '#9a86a8' : HUE.plum, s: null }); // prettier-ignore
    };
    if (o.wall) {
      q.box([0, 0, 0.008], [0.3, 0.2, 0.016], { m: 'thin', c: '#fffaf0', s: null });
      for (let i = 0; i < 4; i++) flat(q, rect(-0.11, 0.05 - i * 0.04, i ? 0.1 - i * 0.02 : 0.02, 0.064 - i * 0.04), 0.018, i ? '#9a86a8' : HUE.plum); // prettier-ignore
      return;
    }
    q.rod([0, 0, 0], [0, 0.92, 0], 0.014, { m: 'metal', c: '#c98a3a', s: null, seg: 6 });
    q.lathe([0, 0, 0], [[0.12, 0], [0.12, 0.02], [0, 0.03]], W('#7a5a4a', { seg: 10 })); // prettier-ignore
    q.box([0, 0.94, 0.02], [0.38, 0.02, 0.27], W('#8a5a3c', { pitch: 0.5 }));
    q.box([0, 0.953, 0.026], [0.34, 0.012, 0.23], { m: 'thin', c: '#fffaf0', s: null, pitch: 0.5 });
    if (o.solid !== 0) q.hard({ t: 'cyl', c: q.P(0, 0.5, 0), r: 0.05, h: 0.5 }, { s: 'metal' });
    void card;
  });
}
/** a long low bench with a cushion */
export function bench(out, x, z, yaw, w = 2, c = '#b5463c', o = {}) {
  out.in(x, o.y || 0, z, yaw, (q) => {
    for (const s of [-1, 1]) q.span([s * (w / 2 - 0.2) - 0.06, 0, -0.2], [s * (w / 2 - 0.2) + 0.06, 0.34, 0.2], W(o.leg || C.wood2, { skip: 'yY' })); // prettier-ignore
    q.span([-w / 2, 0.34, -0.25], [w / 2, 0.4, 0.25], W(C.wood));
    for (let i = 0, n = Math.round(w / 0.6); i < n; i++) q.span([-w / 2 + 0.02 + (i * (w - 0.04)) / n, 0.4, -0.23], [-w / 2 + ((i + 1) * (w - 0.04)) / n, 0.47, 0.23], W(tone(c, i % 2 ? 0 : 0.06), { cap: tone(c, i % 2 ? 0.14 : 0.2), skip: 'y' })); // prettier-ignore
    q.hardBox([0, 0.23, 0], [w, 0.46, 0.5], { s: 'wood' });
  });
}
/** posts of brass with a red rope from one to the next. Drawn, and thin enough to jump over */
export function rope(out, pts, c = '#c2374a', y = 0) {
  pts.forEach(([x, z], i) => {
    out.lathe([x, y, z], [[0.13, 0], [0.13, 0.025], [0.025, 0.05], [0.022, 0.86], [0.045, 0.88], [0.03, 0.94], [0, 0.95]], { m: 'metal', c: '#e0a848', s: null, seg: 16 }); // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(x, y + 0.45, z), r: 0.04, h: 0.45 }, { s: 'metal' });
    const n = pts[i + 1];
    if (!n) return;
    const at = (t) => [x + (n[0] - x) * t, y + 0.84 - 0.2 * 4 * t * (1 - t), z + (n[1] - z) * t];
    for (let k = 0; k < 7; k++) out.rod(at(k / 7), at((k + 1) / 7), 0.02, { m: 'wall', c, s: null, seg: 5, open: 1 });
  });
}
/**
 * A glass case on a wooden foot: w along its front, d deep, foot high, all of it h high. draw(q, y): what is in it, y the height of its cloth.
 * lit: colour of the light in it. Things inside should be `glow` or lie in lamplight then
 */
export function cased(out, x, z, yaw, [w, d, foot, h], draw, o = {}) {
  out.in(x, o.y || 0, z, yaw, (q) => {
    const c = o.c || C.wood2;
    q.span([-w / 2, 0, -d / 2], [w / 2, foot, d / 2], W(c, { cap: o.cloth || '#fff1d6', skip: 'y' }));
    q.span([-w / 2 - 0.03, 0, -d / 2 - 0.03], [w / 2 + 0.03, 0.1, d / 2 + 0.03], W(tone(c, -0.2), { skip: 'y' }));
    q.span([-w / 2 - 0.025, foot - 0.05, -d / 2 - 0.025], [w / 2 + 0.025, foot, d / 2 + 0.025], W(tone(c, 0.18), { skip: 'Y' })); // prettier-ignore
    if (o.lit) out.poly && q.poly([[-w / 2, foot + 0.004, d / 2], [w / 2, foot + 0.004, d / 2], [w / 2, foot + 0.004, -d / 2], [-w / 2, foot + 0.004, -d / 2]], { m: 'glow', c: o.lit, s: null }); // prettier-ignore
    draw?.(q, foot + 0.006);
    q.span([-w / 2 + 0.01, foot, -d / 2 + 0.01], [w / 2 - 0.01, h, d / 2 - 0.01], { m: 'pane', c: '#e6f6fb', s: null, skip: 'yY' }); // prettier-ignore
    for (const a of [-1, 1]) for (const b of [-1, 1]) q.span([a * (w / 2 - 0.012) - 0.012, foot, b * (d / 2 - 0.012) - 0.012], [a * (w / 2 - 0.012) + 0.012, h, b * (d / 2 - 0.012) + 0.012], { m: 'thin', c: '#c98a3a', s: null, skip: 'yY' }); // prettier-ignore
    q.span([-w / 2 - 0.01, h, -d / 2 - 0.01], [w / 2 + 0.01, h + 0.05, d / 2 + 0.01], W(tone(c, 0.1)));
    q.hardBox([0, (h + 0.05) / 2, 0], [w, h + 0.05, d], { s: 'wood' });
  });
}
/** a case let into a wall, or hung on it: a lit box one looks into. On a front: x its middle, y its foot */
export function niche(out, x, y, w, h, d, c, draw, o = {}) {
  const G = (p, k) => out.poly(p, { m: 'glow', c: tone(c, k), s: null }),
    [a, b, t] = [x - w / 2, x + w / 2, y + h];
  G([[a, y, 0.01], [b, y, 0.01], [b, t, 0.01], [a, t, 0.01]], 0); // prettier-ignore
  G([[a + 0.005, y, d], [a + 0.005, y, 0.01], [a + 0.005, t, 0.01], [a + 0.005, t, d]], -0.12), G([[b - 0.005, y, 0.01], [b - 0.005, y, d], [b - 0.005, t, d], [b - 0.005, t, 0.01]], -0.18); // prettier-ignore
  G([[a, y + 0.004, d], [b, y + 0.004, d], [b, y + 0.004, 0.01], [a, y + 0.004, 0.01]], 0.25);
  G([[a, t - 0.004, 0.01], [b, t - 0.004, 0.01], [b, t - 0.004, d], [a, t - 0.004, d]], 0.4);
  const f = o.frame || C.wood2, e = 0.07; // prettier-ignore
  for (const [p, q] of [[[a - e, y - e, 0], [a, t + e, d + 0.02]], [[b, y - e, 0], [b + e, t + e, d + 0.02]], [[a, y - e, 0], [b, y, d + 0.02]], [[a, t, 0], [b, t + e, d + 0.02]]]) out.span(p, q, W(f, { skip: 'z' })); // prettier-ignore
  draw?.(out, y + 0.006, d / 2);
  if (o.s !== null) out.hardBox([x, y + h / 2, d / 2], [w + e * 2, h + e * 2, d], { s: 'wood' });
}
/** a lamp on a long cable, for dim rooms */
export function hanging(out, x, y0, y1, z, c = '#ffdf9a', k = 1, o = {}) {
  out.rod([x, y0, z], [x, y1, z], 0.01, { m: 'thin', c: C.iron, s: null, seg: 4 });
  out.lathe([x, y0 - 0.26 * k, z], [[0.03 * k, 0], [0.09 * k, 0.018 * k], [0.135 * k, 0.065 * k], [0.15 * k, 0.13 * k], [0.13 * k, 0.2 * k], [0.09 * k, 0.24 * k]], { m: 'glow', c, s: null, seg: 18 }); // prettier-ignore
  out.lathe([x, y0 - 0.03 * k, z], [[0.16 * k, 0], [0.1 * k, 0.05 * k], [0.02, 0.1 * k]], W(o.c || '#c98a3a', { seg: 18 })); // prettier-ignore
}
/** big stone slabs: every fourth a little lighter, thin joints. Lies on a floor at y */
export function slabs(out, [x0, z0, x1, z1], n, c, o = {}) {
  const w = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / n)),
    d = (z1 - z0) / Math.max(1, Math.round((z1 - z0) / n)),
    y = o.y || 0,
    g = o.gap || 0.02;
  for (let i = 0; x0 + i * w < x1 - 0.01; i++)
    for (let j = 0; z0 + j * d < z1 - 0.01; j++) {
      const k = (i * 7 + j * 5 + ((i * j) % 3)) % 4;
      if (o.skip?.(x0 + (i + 0.5) * w, z0 + (j + 0.5) * d)) continue;
      if (o.checks ? (i + j) % 2 : k > 1) floorOn(out, rect(x0 + i * w + g, z0 + j * d + g, x0 + (i + 1) * w - g, z0 + (j + 1) * d - g), o.c2 || tone(c, k === 2 ? 0.2 : -0.07), y + 0.004); // prettier-ignore
    }
}
/** somebody's coat, bag, or book left on a bench or the floor */
export const bag = (out, x, y, z, c, k = 1) => {
  loft(out, [[y, 0.26 * k, 0.14 * k, x, z], [y + 0.2 * k, 0.3 * k, 0.16 * k, x, z], [y + 0.3 * k, 0.18 * k, 0.1 * k, x, z]], c); // prettier-ignore
  out.tube?.([[x - 0.07 * k, y + 0.28 * k, z], [x, y + 0.42 * k, z], [x + 0.07 * k, y + 0.28 * k, z]], 0.012, { m: 'thin', c: tone(c, -0.3), s: null, seg: 5 }); // prettier-ignore
};
export { W, loft, disc, PI, sin, cos };
