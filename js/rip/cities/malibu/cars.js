// Cars of no make: they stand in a row behind the low wall, noses to the sea. A car's length runs along x, its nose is +x.
import { tone, beam, flat, rect, disc, floorOn } from '../kit/draw.js';
import { C } from './look.js';
import { board } from './beach.js';
const { PI, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  GLASS = '#4a6f88',
  SKY = '#a9d3e0';
/** an outline whose corners a hand has taken off, r metres. only: which corners, all if left out */
const soft = (P, r, only) =>
  P.flatMap((b, i) => {
    if (only && !only.includes(i)) return [b];
    const [m, n] = [P.at(i - 1), P[(i + 1) % P.length]].map((a) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]), d = Math.min(r, l * 0.45); return [0, 1].map((k) => b[k] + ((a[k] - b[k]) * d) / l); }); // prettier-ignore
    return [m, [0, 1].map((k) => 0.25 * m[k] + 0.5 * b[k] + 0.25 * n[k]), n];
  });
/** a wheel at x on the side that looks to +z */
const wheel = (q, x, b, r = 0.32) => {
  flat(q, disc(x, r + 0.03, r + 0.1, 20).filter((p) => p[1] > 0.24), b + 0.004, '#4a3a50');
  q.in(x, r, b - 0.1, 0, (t) => t.lathe([0, 0, 0], [[r, -0.08], [r, 0.09], [r * 0.9, 0.12], [0, 0.11]], W('#3f3548', { seg: 16, tilt: [0, PI / 2, 0] }))); // prettier-ignore
  flat(q, disc(x, r, r * 0.62, 16), b + 0.03, '#d5dce0'), flat(q, disc(x, r, r * 0.44, 14), b + 0.034, '#9aa3b4');
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + x, p = (e, k) => [x + r * k * Math.cos(a + e), r + r * k * Math.sin(a + e)]; flat(q, [p(-0.5, 0.12), p(-0.13, 0.46), p(0.13, 0.46), p(0.5, 0.12)], b + 0.038, '#e6ebee'); } // prettier-ignore
};
/** o: c colour, kind: 'sedan' 'wagon' 'pickup', far: 1 fewer parts and not solid, lights: 1 a bar of lamps on the roof, wood: 1 planks along its sides,
 *  gate: 1 its back stands open (a wagon), boards: [[across, how long, colours], ..] on the roof */
export function car(out, o = {}) {
  // far ones throw no shadow of their own, they stand in rows
  const W = (c, e) => ({ m: o.far ? 'thin' : 'wall', c, s: null, ...e }),
    c = o.c || C.teal,
    k = o.kind || 'sedan',
    l = k === 'pickup' ? 5.0 : 4.4,
    a = l / 2,
    b = 0.88,
    mid = k === 'pickup' ? 1.02 : 0.92,
    top = k === 'pickup' ? 1.72 : k === 'wagon' ? 1.52 : 1.42,
    // the cabin: foot from x0 to x1, roof from r0 to r1
    [x0, r0, r1, x1] = { sedan: [-1.75, -1.05, 0.25, 0.95], wagon: [-2.1, -1.85, 0.3, 1.0], pickup: [-0.35, -0.22, 0.7, 1.3] }[k]; // prettier-ignore
  if (o.gate) load(out, { a, b, mid, top, x0, r0, r1, x1, c, W });
  else if (o.bed) bed(out, { a, b, mid, top, x0, r0, r1, x1, c, W });
  else {
    const R = o.far ? (P) => P : soft;
    out.prism(R([[-a, 0.42], [-a + 0.1, 0.3], [a - 0.12, 0.3], [a, 0.44], [a - 0.03, mid - 0.2], [a - 0.25, mid - 0.09], [x1, mid], [-a + 0.05, mid]], 0.1), -b, b, W(c)); // prettier-ignore
    out.prism(R([[x0, mid], [x1, mid], [r1, top - 0.03], [r1 - 0.12, top], [r0 + 0.1, top], [r0, top - 0.04]], 0.06, [2, 3, 4, 5]), -b + 0.1, b - 0.1, W(o.c2 || tone(c, 0.12))); // prettier-ignore
  }
  for (const s of [1, -1])
    out.in(0, 0, 0, s > 0 ? 0 : PI, (q) => {
      const X = (p) => (s > 0 ? p : p.map(([x, y]) => [-x, y]).reverse()),
        z = b - 0.1 + 0.008,
        lo = mid + 0.05,
        hi = top - 0.1,
        at = (y, u, v) => u + ((v - u) * (y - mid)) / (top - mid), // along a slanted post
        L = (y) => at(y, x0, r0) + 0.09,
        R = (y) => at(y, x1, r1) - 0.09,
        m = k === 'pickup' ? null : (x0 + x1) / 2 + 0.05;
      const pane = (f, g) => flat(q, X([[f(lo), lo], [g(lo), lo], [g(hi), hi], [f(hi), hi]]), z, GLASS);
      if (m === null) pane(L, R);
      else pane(L, () => m - 0.04), pane(() => m + 0.04, R);
      if (o.wood) {
        const [u, v] = [-a + 0.12, x1 - 0.32];
        flat(q, X(rect(u, 0.58, v, mid - 0.03)), b + 0.007, '#c98a52');
        for (const y of [0.56, mid - 0.08]) beam(q, [s > 0 ? u : -v, y, b], [s > 0 ? v : -u, y + 0.06, b + 0.025], '#f0cd96');
        for (let i = 0; i < 4; i++) { const x = u + ((v - u) * i) / 3; beam(q, [s * x - 0.03, 0.58, b], [s * x + 0.03, mid - 0.03, b + 0.022], '#f0cd96'); } // prettier-ignore
      }
      if (!o.far) {
        flat(q, X([[R(lo) - 0.62, lo + 0.06], [R(lo) - 0.42, lo + 0.06], [R(hi) - 0.16, hi - 0.03], [R(hi) - 0.36, hi - 0.03]]), z + 0.004, SKY); // prettier-ignore
        for (const x of k === 'pickup' ? [x0 + 0.02, x1 - 0.25] : [m, x1 - 0.2, x0 + 0.55]) flat(q, X(rect(x - 0.01, 0.4, x + 0.01, mid - 0.03)), b + 0.009, tone(c, -0.3)); // prettier-ignore
        beam(q, [-a + 0.1, 0.5, b], [a - 0.1, 0.55, b + 0.02], tone(c, -0.2));
        const h = s * (k === 'pickup' ? x0 + 0.24 : m - 0.24); // the handle of a door
        beam(q, [h - 0.08, mid - 0.16, b], [h + 0.08, mid - 0.13, b + 0.022], '#d5dce0');
      }
      for (const x of [a - 0.85, -a + 0.88])
        if (o.far) flat(q, disc(s * x, 0.33, 0.38, 16).map(([u, v]) => [u, max(0.02, v)]), b + 0.02, '#3f3548'), flat(q, disc(s * x, 0.33, 0.21, 12), b + 0.03, '#d5dce0'); // prettier-ignore
        else wheel(q, s * x, b);
    });
  for (const [x, e, r] of [[a, 1, PI / 2], [-a, -1, -PI / 2]])
    out.in(x, 0, 0, r, (q) => {
      beam(q, [-b - 0.025, 0.32, -0.06], [b + 0.025, 0.5, 0.07], '#cfd8dc'); // wider than the body, or their sides lie in one plane
      if (!o.far) {
        if (e > 0) for (let i = 0; i < 4; i++) flat(q, rect(-0.4, 0.545 + i * 0.045, 0.4, 0.57 + i * 0.045), 0.012, i % 2 ? '#cfd8dc' : '#4a3a50'); // prettier-ignore
        flat(q, rect(-0.2, 0.355, 0.2, 0.465), 0.076, '#fff3cf'), flat(q, rect(-0.14, 0.39, 0.14, 0.43), 0.081, '#33427a');
      }
      for (const s of [-1, 1]) flat(q, e > 0 ? disc(s * 0.6, 0.64, 0.12, 12) : rect(s * 0.64 - 0.14, 0.58, s * 0.64 + 0.14, 0.72), 0.012, e > 0 ? '#fff3cf' : '#d8402f'); // prettier-ignore
    });
  // front and back window
  const g = (p, q, s) => {
    const n = [[p[0], p[1]], [q[0], q[1]]], w = b - 0.2, d = 0.012; // prettier-ignore
    out.poly(s > 0 ? [[n[0][0] + d, n[0][1] + d, w], [n[0][0] + d, n[0][1] + d, -w], [n[1][0] + d, n[1][1] + d, -w + 0.05], [n[1][0] + d, n[1][1] + d, w - 0.05]] : [[n[0][0] - d, n[0][1] + d, -w], [n[0][0] - d, n[0][1] + d, w], [n[1][0] - d, n[1][1] + d, w - 0.05], [n[1][0] - d, n[1][1] + d, -w + 0.05]], { m: 'mark', c: GLASS, s: null }); // prettier-ignore
  };
  const on = (u, v, t) => [u + (v - u) * t, mid + (top - mid) * t];
  g(on(x1, r1, 0.1), on(x1, r1, 0.86), 1);
  if (!o.gate) g(on(x0, r0, 0.14), on(x0, r0, 0.84), -1);
  if (k === 'pickup' && !o.bed) {
    out.poly([[-a + 0.12, mid + 0.006, b - 0.1], [x0 - 0.05, mid + 0.006, b - 0.1], [x0 - 0.05, mid + 0.006, -b + 0.1], [-a + 0.12, mid + 0.006, -b + 0.1]], { m: 'mark', c: tone(c, -0.45), s: null }); // prettier-ignore
  }
  if (o.lights) beam(out, [0.0, top, -0.5], [0.24, top + 0.13, 0.5], '#e8452c');
  if (o.boards) {
    const m = (r0 + r1) / 2 - 0.05;
    for (const x of [m - 0.55, m + 0.55]) beam(out, [x - 0.025, top + 0.05, -b + 0.16], [x + 0.025, top + 0.09, b - 0.16], '#3f3548');
    o.boards.forEach(([z, l, k], i) => board(out, l, (u, v, e) => [u + m - 0.1 + i * 0.12, top + 0.135 + e + (i % 2) * 0.02, z - v], k));
  }
  if (o.far) return;
  if (o.bed) {
    out.hardBox([(-a + x0) / 2, BED / 2 + 0.05, 0], [a + x0, BED, b * 2], { s: 'van' });
    out.hardBox([(x0 + a) / 2, mid / 2 + 0.05, 0], [a - x0, mid - 0.1, b * 2], { s: 'van' });
    out.hardBox([(x0 + x1 + r0 + r1) / 4, (mid + top) / 2 - 0.05, 0], [(x1 - x0 + r1 - r0) / 2, top - mid + 0.1, b * 2 - 0.2], { s: 'van' }); // prettier-ignore
    return;
  }
  if (o.gate) {
    // its open back is a bench: one sits there, or takes it as a step up to the roof
    out.hardBox([(GATE + a) / 2, mid / 2 + 0.05, 0], [a - GATE, mid - 0.1, b * 2], { s: 'van' });
    out.hardBox([(-a + GATE) / 2, 0.28, 0], [GATE + a, 0.56, b * 2], { s: 'van' });
    out.hardBox([(GATE + x1 + GATE + r1) / 4, (mid + top) / 2 - 0.05, 0], [(x1 - GATE + r1 - GATE) / 2, top - mid + 0.1, b * 2 - 0.2], { s: 'van' }); // prettier-ignore
    return;
  }
  out.hardBox([0, mid / 2 + 0.05, 0], [l - 0.27, mid - 0.1, b * 2 - 0.08], { s: 'van' });
  out.hardBox([(x0 + x1 + r0 + r1) / 4, (mid + top) / 2 - 0.05, 0], [(x1 - x0 + r1 - r0) / 2, top - mid + 0.1, b * 2 - 0.2], { s: 'van' }); // prettier-ignore
}
/** how high the floor of an open pickup lies */
export const BED = 0.66;
/** a pickup whose back flap hangs down: one sees into it, and the dog sees out */
function bed(out, { a, b, mid, top, x0, r0, r1, x1, c, W }) {
  out.prism(soft([[x0, 0.3], [a - 0.12, 0.3], [a, 0.44], [a - 0.03, mid - 0.2], [a - 0.25, mid - 0.09], [x1, mid], [x0, mid]], 0.1, [1, 2, 3, 4]), -b, b, W(c)); // prettier-ignore
  out.prism([[-a, 0.42], [-a + 0.1, 0.3], [x0, 0.3], [x0, BED], [-a, BED]], -b, b, W(c, { cap: tone(c, -0.45) }));
  out.prism([[x0, mid], [x1, mid], [r1, top - 0.03], [r1 - 0.12, top], [r0 + 0.1, top], [r0, top - 0.04]], -b + 0.1, b - 0.1, W(tone(c, 0.12))); // prettier-ignore
  for (const s of [-1, 1]) out.span([-a + 0.03, BED, s > 0 ? b - 0.09 : -b], [x0, mid, s > 0 ? b : -b + 0.09], W(c, { cap: tone(c, 0.25) }));
  floorOn(out, rect(-a + 0.02, -b + 0.09, x0, b - 0.09), tone(c, -0.45), BED + 0.006);
  for (let i = 0; i < 5; i++) floorOn(out, rect(-a + 0.05, -0.62 + i * 0.29, x0 - 0.03, -0.56 + i * 0.29), tone(c, -0.3), BED + 0.01);
  out.span([-a - 0.44, BED - 0.07, -b + 0.06], [-a - 0.01, BED - 0.02, b - 0.06], W(c, { cap: tone(c, -0.3) }));
}
/** how far the load space of an open wagon reaches in */
const GATE = -1.25;
/** a wagon whose back stands open: floor, sides, the flap over it, and dark warm air inside */
function load(out, { a, b, mid, top, x0, r0, r1, x1, c, W }) {
  const c2 = tone(c, 0.12),
    glow = (p, k) => out.poly(p, { m: 'glow', c: k, s: null });
  out.prism(soft([[GATE, 0.3], [a - 0.12, 0.3], [a, 0.44], [a - 0.03, mid - 0.2], [a - 0.25, mid - 0.09], [x1, mid], [GATE, mid]], 0.1, [1, 2, 3, 4]), -b, b, W(c)); // prettier-ignore
  out.prism([[-a, 0.42], [-a + 0.1, 0.3], [GATE, 0.3], [GATE, 0.56], [-a, 0.56]], -b, b, W(c));
  out.prism([[GATE, mid], [x1, mid], [r1, top - 0.03], [r1 - 0.12, top], [GATE, top]], -b + 0.1, b - 0.1, W(c2));
  for (const s of [-1, 1]) {
    const z = (u, v) => (s > 0 ? [u, v] : [-v, -u]);
    out.prism([[-a + 0.02, 0.56], [GATE, 0.56], [GATE, mid], [-a + 0.05, mid]], ...z(b - 0.08, b), W(c));
    out.prism([[x0, mid], [GATE, mid], [GATE, top], [r0 + 0.1, top], [r0, top - 0.04]], ...z(b - 0.17, b - 0.1), W(c2));
  }
  out.span([r0 + 0.05, top - 0.05, -b + 0.12], [GATE, top - 0.002, b - 0.12], W(c2));
  const [f, z, u] = [0.566, b - 0.085, -a + 0.04];
  glow([[GATE - 0.005, f, -z], [GATE - 0.005, f, z], [GATE - 0.005, top - 0.05, z - 0.09], [GATE - 0.005, top - 0.05, -z + 0.09]], '#6b4650'); // prettier-ignore
  glow([[u, f, z], [GATE, f, z], [GATE, f, -z], [u, f, -z]], '#a5705a');
  for (const s of [-1, 1]) { const p = [[u, f, s * z], [GATE, f, s * z], [GATE, mid, s * z], [u, mid, s * z]]; glow(s > 0 ? p.reverse() : p, '#7f5260'); } // prettier-ignore
  // the flap, held up by two rods
  const e = [-a - 0.62, top + 0.3];
  out.prism([[e[0], e[1]], [e[0] + 0.03, e[1] - 0.06], [r0 + 0.02, top - 0.06], [r0 + 0.04, top]], -b + 0.1, b - 0.1, W(c2));
  for (const s of [-1, 1]) out.rod([x0 + 0.05, mid + 0.05, s * (b - 0.13)], [(e[0] + r0) / 2, (e[1] + top) / 2 - 0.05, s * (b - 0.13)], 0.012, W('#3f3548', { seg: 4 })); // prettier-ignore
}
