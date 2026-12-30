// What floats in the old port: the small wooden boats, pointed at both ends, with their post standing up at the bow; white yachts; the old ship
// with two masts; the ferry; the raft where nets dry; jetties; and the floats that close the basin towards the sea. Pure, runs in node.
// A boat lies along z with its bow to +z, 0 is the height of the quay, the water is at SEA.
import { egg } from './egg.js';
import { HUE, flat, disc, rect, tone, arc, dice, floorOn, holdOn, cable, cloth, lit } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { crate, pot } from '../kit/things.js';
import { C } from './look.js';
import { SEA, BED, JETTY, PONTOON, RAFT, SHIP, FERRY, BOOM, BOATS, YACHTS } from './plan.js';
import { sign } from './signs.js';
const { PI, cos, sin, abs, max, round, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  lerp = (a, b, t) => a + (b - a) * t;
/**
 * A hull of smooth planks. l long, w wide, y its deck amidships. o: c hull, c2 upper plank, c3 under water, sheer: how much the ends rise, aft: how wide the
 * stern is (0: as pointed as the bow), n pieces along. Gives back P(t, k): a point of the side at t 0 stern .. 1 bow, k 0 edge .. 1 under water; s -1 or 1
 */
export function hull(out, l, w, y, o = {}) {
  const n = o.n || 14,
    aft = o.aft || 0,
    sheer = o.sheer ?? 0.26,
    b = (t) => {
      const q = 2 * t - 1;
      return max(0.012, q < 0 ? max(aft, (1 - abs(q) ** 2.5) ** 0.72) : (1 - q ** (o.bow || 2.3)) ** 0.78);
    },
    lift = (t) => sheer * abs(2 * t - 1) ** 2.2 * (t < 0.5 ? (o.aftLift ?? 0.8) : 1),
    K = [[1, 0], [1.0, 0.13], [0.955, 0.42], [0.8, 0.72], [0.45, 1]], // prettier-ignore
    deep = y - (SEA - 0.45),
    P = (t, k, s) => {
      const [q, d] = K[k],
        r = (o.rake ?? 0.1) * (2 * t - 1) * (1 - d);
      return [(s * w * b(t) * q) / 2, y + lift(t) - d * (deep + lift(t) * 0.7), (t - 0.5) * l + r];
    },
    col = [o.c2 || HUE.cream, o.c, o.c, o.c3 || tone(o.c, -0.35)];
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 4; k++) {
        const u = i / n,
          v = (i + 1) / n,
          q = [P(u, k + 1, s), P(v, k + 1, s), P(v, k, s), P(u, k, s)];
        out.poly(s < 0 ? q : q.reverse(), W(col[k], { m: 'prop' }));
      }
  // the deck, a hand under the edge; the inside of the edge; the rail. lid: 0, whoever calls lays a deck of their own, lower down
  const D = (t, s, q = 0.93) => [(s * w * b(t) * q) / 2, y + lift(t) - 0.09, P(t, 0, s)[2] * 0.985];
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n];
    if (o.lid !== 0)
      out.poly(
        [D(u, 1), D(u, -1), D(v, -1), D(v, 1)],
        W(i % 2 ? o.deck || C.plank : tone(o.deck || C.plank, 0.08), { m: 'prop' }),
      );
    for (const s of [-1, 1]) {
      const a = P(u, 0, s), c = P(v, 0, s), d = D(v, s), e = D(u, s); // prettier-ignore
      if (o.lid !== 0)
        out.poly(s < 0 ? [a, c, d, e] : [e, d, c, a], W(tone(o.c2 || HUE.cream, -0.12), { m: 'prop', two: 1 }));
      out.rod(a, c, o.rail || 0.035, { m: 'prop', c: o.wood || C.wood, s: null, seg: 5, open: 1 });
    }
  }
  // the stern leans like the planks beside it
  if (aft) for (let k = 0; k < 4; k++) out.poly([P(0, k + 1, 1), P(0, k + 1, -1), P(0, k, -1), P(0, k, 1)], W(k > 2 ? col[3] : o.c, { m: 'prop' }));
  return { P, b, lift, D };
}
/** the thing one feels of a boat: slices down to the bed, as wide as the hull H is drawn there. Their top is the deck and rises with it, or lies flat */
const feel = (out, H, w, top, o = {}) => {
  const T = [0.015, 0.06, 0.13, 0.22, 0.34, 0.66, 0.78, 0.87, 0.94, 0.985];
  for (let i = 1; i < T.length; i++) {
    const [u, v] = [T[i - 1], T[i]], a = H.P(u, 1, 1)[2], b = H.P(v, 1, 1)[2], y = top + (o.flat ? 0 : (H.lift(u) + H.lift(v)) / 2); // prettier-ignore
    out.hardBox([0, (y + BED) / 2, (a + b) / 2], [(w * (H.b(u) + H.b(v)) * (o.k || 0.97)) / 2, y - BED, b - a], { s: o.s || 'boat' }); // prettier-ignore
  }
};
const coil = (out, x, y, z, r = 0.16, c = '#f0dcae') => {
  for (let i = 0; i < 3; i++)
    floorOn(out, disc(x, z, r - i * 0.045, 12), i % 2 ? tone(c, -0.18) : c, y + 0.012 + i * 0.012);
};
/** a pot one feels up to the top of its plant: who jumps on it stands on the leaves */
export const tub = (out, x, z, r, h, c) => {
  const top = (h + r * 2.5) / 2;
  out.hard({ t: 'cyl', c: out.P(x, top, z), r, h: top }, { s: 'stone' });
  return pot(out, x, z, { r, h, c, s: null });
};
/** a sail rolled up along its yard, tied every so often: thick between the knots, thin at them */
const furled = (out, a, b, r, n) => {
  const P = [], K = [], at = (t) => a.map((v, i) => lerp(v, b[i], t)); // prettier-ignore
  for (let i = 0; i <= n * 4; i++) P.push(at(i / (n * 4))), K.push(r * (0.35 + 0.65 * Math.min(1, 5 * (i / (n * 4)) * (1 - i / (n * 4)) + 0.1)) * (i % 4 ? 1.08 : 0.72)); // prettier-ignore
  out.hose(P, K, W('#fbeed6', { m: 'prop', seg: 8, ref: [1, 0, 0] }));
  for (let i = 1; i < n; i++)
    out.rod(at(i / n - 0.012), at(i / n + 0.012), r * 0.86, W('#c0704a', { m: 'prop', seg: 8 }));
};
/** a heap of net with its floats */
export const nets = (out, x, y, z, r, c = '#e07a5a', n = 5, fl = '#ffc53a') => {
  for (const [a, b, k, q] of [[0, 0, 1, 0], [0.5, 0.3, 0.7, 0.15], [-0.45, 0.35, 0.66, -0.12]]) egg(out, [x + a * r, y + r * 0.12 * k, z + b * r], [r * k * 0.8, r * 0.36 * k, r * k * 0.7], W(tone(c, q), { m: 'prop', seg: 9, rings: 5 })); // prettier-ignore
  for (let i = 0; i < n; i++) out.ball([x + cos(i * 2.4) * r * 0.62, y + r * (0.3 + 0.12 * (i % 2)), z + sin(i * 2.4) * r * 0.55], r * 0.12, W(fl, { m: 'prop', seg: 7, rings: 5 })); // prettier-ignore
};
/** the boat of this harbour. o: c, c2, name, kit: what lies in it */
export function barquette(out, i, c, c2, name) {
  const l = 4.5,
    w = 1.78,
    y = 0.16,
    H = hull(out, l, w, y, { c, c2, c3: c === C.hull[1] ? '#3a4f9c' : '#b5413a', n: 13 }),
    { P } = H,
    top = y - 0.09;
  feel(out, H, w, top + 0.02);
  // the post at the bow: every one has it, its owner carves it
  const [bx, by, bz] = P(1, 0, 1);
  out.box([0, by + 0.12, bz + 0.01], [0.09, 0.62, 0.12], W(c2, { m: 'prop' })), egg(out, [0, by + 0.46, bz + 0.01], [0.075, 0.1, 0.085], W(i % 2 ? HUE.red : '#ffc53a', { m: 'prop', seg: 8, rings: 6 })); // prettier-ignore
  out.box([bx * 0, by + 0.05, -bz * 0.985], [0.08, 0.36, 0.1], W(c2, { m: 'prop' }));
  // the hold with its boards, a rim round it
  const z0 = -1.15, z1 = 0.95; // prettier-ignore
  floorOn(out, rect(-0.52, z0, 0.52, z1), '#6b4356', top + 0.012);
  for (let k = 0; k < 6; k++) if (k !== (i % 3) + 2) floorOn(out, rect(-0.5, z0 + 0.04 + k * 0.345, 0.5, z0 + 0.34 + k * 0.345), tone(c2, -0.08 - (k % 2) * 0.06), top + 0.03); // prettier-ignore
  for (const s of [-1, 1])
    out.box([s * 0.54, top + 0.05, (z0 + z1) / 2], [0.05, 0.1, z1 - z0 + 0.05], W(C.wood, { m: 'prop' }));
  for (const z of [z0, z1]) out.box([0, top + 0.05, z], [1.1, 0.1, 0.05], W(C.wood, { m: 'prop' }));
  const KIT = [
    () => (out.box([0, top + 0.19, -0.4], [0.62, 0.34, 0.72], { m: 'prop', c: c2, cap: tone(c, 0.15), s: 'wood', d: 1, bevel: 0.03 }), out.drum([0.18, top + 0.36, -0.55], 0.035, 0.28, W(C.iron, { m: 'prop', seg: 7 }))), // the engine under its box
    () => (nets(out, 0, top, 0.3, 0.42, '#3aa79c'), out.box([0, top + 0.14, -0.72], [0.5, 0.24, 0.36], W('#ffc53a', { m: 'prop' }))),
    () => (nets(out, 0.02, top, -0.55, 0.45, '#e07a5a', 5, HUE.cream), out.lathe([0.2, top, 0.55], [[0.1, 0], [0.14, 0.24], [0.12, 0.24], [0.09, 0.05], [0, 0.05]], W('#5fb0d8', { m: 'prop', seg: 10 }))),
  ]; // prettier-ignore
  KIT[i % 3]();
  // thwart, tiller, oars or a mast with the slanting yard, its sail rolled up
  if (i % 3 === 1 || i === 8) {
    out.drum([0, top, 0.95], 0.05, 3.1, { m: 'prop', c: C.wood2, s: 'mast', seg: 8, d: 0.6 });
    const a = [0, 0.95, 1.95], b = [0, 3.35, -1.75]; // prettier-ignore
    out.rod(a, b, 0.032, W(C.wood2, { m: 'prop', seg: 6 }));
    furled(out, [0.02, a[1] + 0.02, a[2] - 0.06], [0.02, b[1] - 0.16, b[2] + 0.1], 0.075, 6);
    for (const s of [-1, 1]) cable(out, [0, 3.1, 0.95], [s * 0.8, 0.17, 0.4], 0, '#8a6a78', 0.008);
  } else for (const s of [-1, 1]) out.rod([s * 0.42, top + 0.14, -1.3], [s * 0.3, top + 0.15, 1.35], 0.022, W(C.wood2, { m: 'prop', seg: 6 })), out.box([s * 0.44, top + 0.14, -1.55], [0.14, 0.025, 0.5], W(s < 0 ? HUE.cream : c2, { m: 'prop' })); // prettier-ignore
  coil(out, 0, y + 0.02, 1.45, 0.17);
  // fenders over the side, the name at the bow on both sides
  for (const s of [-1, 1]) {
    for (const z of [-0.75, 0.6]) egg(out, [s * (w / 2 + 0.04), y - 0.3, z], [0.075, 0.17, 0.085], W(z < 0 ? '#ffffff' : '#ff9a5a', { m: 'prop', seg: 8, rings: 6 })); // prettier-ignore
    if (name)
      out.in(s * w * 0.475, 0, 1.0, (s * PI) / 2 - s * 0.33, (o) =>
        sign(o, name, 0, y - 0.2, 0.03, name === 'zou' ? 0.45 : 0.8),
      );
  }
  if (i % 4 === 0) out.lathe([0.28, top, -1.62], [[0.1, 0, C.red], [0.1, 0.05, C.red], [0.07, 0.07, C.red], [0.07, 0.2, '#fff0b0'], [0.1, 0.23, C.red], [0, 0.31, C.red]], W(C.red, { m: 'prop', seg: 9 })); // prettier-ignore
}
export const boats = (out) => {
  BOATS.forEach(([id, x, z, deg, c, c2, name], i) =>
    out.in(x, 0, z, (deg * PI) / 180, (o) => barquette(o, i, C.hull[c], C.hull[c2], name)),
  );
  // each on two ropes: to the jetty or the quay, and to a buoy
  for (const [, x, z, deg] of BOATS) {
    const s = deg ? -1 : 1,
      q = z > 5 ? (deg ? 8.0 : 6.6) : -9;
    if (abs(q - (z + s * 2.4)) < 1.6)
      for (const d of [-0.3, 0.3]) cable(out, [x, 0.4, z + s * 2.25], [x + d, 0.1, q], 0.1, '#e9d6b0', 0.014);
    out.ball(
      [x + 0.35, SEA + 0.06, z - s * 2.9],
      0.15,
      W(z > 0 ? '#ff8a3c' : '#ffffff', { m: 'prop', seg: 9, rings: 6 }),
    );
  }
};
/** a yacht with one mast, its sail put away under blue cloth */
export function yacht(out, l, mast, stripe, o = {}) {
  const w = l * 0.32,
    y = 0.42,
    c = C.hull[stripe],
    H = hull(out, l, w, y, { c: '#ffffff', c2: c, c3: '#2c3f7c', aft: 0.72, aftLift: 0, n: 11, bow: 1.7, rake: 0.22, sheer: 0.24, deck: '#f0dcc0', wood: '#ffffff', rail: 0.03 }), // prettier-ignore
    { P, D } = H,
    top = y - 0.09;
  feel(out, H, w, top + 0.02);
  // the cabin with its dark windows, the open part behind it with a wheel
  const a = -l * 0.12,
    b = l * 0.24;
  out.prism([[a, top], [b + 0.5, top], [b, top + 0.42], [a, top + 0.52]].map(([z, h]) => [-z, h]).reverse(), 0, 0.001, W('#ffffff', { m: 'prop' })); // prettier-ignore
  const q = w * 0.3;
  for (const s of [-1, 1]) {
    const f = [[s * q, top, a], [s * q * 0.8, top, b + 0.5], [s * q * 0.66, top + 0.4, b], [s * q * 0.86, top + 0.5, a]], g = f.map(([x, h, z], i) => [x + s * 0.012, lerp(top + 0.26, h, 0.45), lerp((a + b) / 2, z, [0.86, 0.72, 0.8, 0.86][i])]); // prettier-ignore
    out.poly(s > 0 ? f.slice().reverse() : f, W('#fdf8ee', { m: 'prop', two: 1 })), out.poly(s > 0 ? g.reverse() : g, W('#33457f', { m: 'prop', two: 1 })); // prettier-ignore
  }
  out.poly(
    [
      [-q * 0.86, top + 0.5, a],
      [q * 0.86, top + 0.5, a],
      [q * 0.66, top + 0.4, b],
      [-q * 0.66, top + 0.4, b],
    ],
    W('#ffffff', { m: 'prop' }),
  );
  out.poly(
    [
      [-q * 0.66, top + 0.4, b],
      [q * 0.66, top + 0.4, b],
      [q * 0.8, top, b + 0.5],
      [-q * 0.8, top, b + 0.5],
    ],
    W('#e8f0f6', { m: 'prop' }),
  );
  out.poly(
    [
      [q, top, a],
      [-q, top, a],
      [-q * 0.86, top + 0.5, a],
      [q * 0.86, top + 0.5, a],
    ],
    W('#a8643f', { m: 'prop' }),
  );
  out.hardBox([0, top + 0.22, (a + b) / 2 + 0.1], [q * 1.7, 0.46, b - a + 0.3], { s: 'boat' });
  // mast, boom, the blue cover, the wires. The boom hangs so high that one stands under it, also on the cabin
  const m = l * 0.13;
  out.drum([0, top, m], 0.055, mast, { m: 'prop', c: '#eef3f8', s: 'mast', seg: 7, d: 0.5 });
  for (const h of [0.45, 0.72])
    out.rod([-w * 0.3, mast * h, m], [w * 0.3, mast * h, m], 0.02, W('#eef3f8', { m: 'prop', seg: 5 }));
  out.rod([0, 2.74, m], [0, 2.7, -l * 0.34], 0.04, W('#eef3f8', { m: 'prop', seg: 6 }));
  out.rod([0, 2.87, m - 0.05], [0, 2.81, -l * 0.32], 0.13, { m: 'prop', c: o.cover || '#2f5fb0', s: 'mast', d: 1, seg: 8 });
  for (const [e, k] of [[P(1, 0, 1), 1], [[0, P(0, 0, 1)[1], P(0, 0, 1)[2]], 1], [P(0.63, 0, 1), 0.98], [P(0.63, 0, -1), 0.98]]) cable(out, [0, top + mast * k, m], e, 0, '#7f8fb8', 0.009); // prettier-ignore
  // a rail at the bow, a buoy of cork behind
  for (const s of [-1, 1]) {
    const u = P(0.72, 0, s), v = P(0.9, 0, s); // prettier-ignore
    for (const p of [u, v]) out.rod(p, [p[0], p[1] + 0.5, p[2]], 0.014, W('#dfe8f2', { m: 'prop', seg: 5 }));
    out.rod([u[0], u[1] + 0.5, u[2]], [v[0], v[1] + 0.5, v[2]], 0.014, W('#dfe8f2', { m: 'prop', seg: 5 })), out.rod([v[0], v[1] + 0.5, v[2]], [0, P(1, 0, 1)[1] + 0.5, l * 0.5], 0.014, W('#dfe8f2', { m: 'prop', seg: 5 })); // prettier-ignore
  }
  out.lathe(
    [w * 0.3, top + 0.01, D(0.1, 1)[2]],
    [
      [0.2, 0],
      [0.24, 0.05],
      [0.2, 0.1],
      [0.12, 0.1],
      [0.1, 0.05],
      [0.12, 0],
    ],
    W('#ff7a3a', { m: 'prop', seg: 12 }),
  );
}
export const yachts = (out) => {
  YACHTS.forEach(([x, z, deg, l, mast, c], i) => out.in(x, 0, z, PI / 2 + (deg * PI) / 180, (o) => yacht(o, l, mast, c, { cover: ['#2f5fb0', '#1f8f8a', '#2f5fb0', '#a8455a'][i % 4] }))); // prettier-ignore
};
// ---------- the old ship: two masts, dark blue with a yellow line. Its boom and its platform are the way up ----------
export const TOP = { boom: 4.45, nest: 6.35, x: SHIP.x + 0.9, r: 0.85 };
export function ship(out) {
  const { l, w, y } = SHIP,
    m = 0.9; // the main mast, from the middle towards the stern. Here the bow is +x of a space turned west
  out.in(SHIP.x, 0, SHIP.z, -PI / 2, (o) => {
    // now z+ is the bow, in the west; x+ is the quay side (north)
    const top = y + 0.42,
      H = hull(o, l, w, top, { c: C.navy, c2: '#ffc53a', c3: '#9c3a3a', aft: 0.62, aftLift: 0.6, n: 16, bow: 2.0, sheer: 0.55, rake: 0.35, lid: 0, rail: 0.06 }); // prettier-ignore
    // what one feels: the deck, and the raised edge round it with a gap for the plank
    feel(o, H, w, y, { s: 'deck', flat: 1, k: 0.95 });
    for (let i = 0; i < 16; i++) floorOn(o, [[-1, i / 16], [1, i / 16], [1, (i + 1) / 16], [-1, (i + 1) / 16]].map(([s, t]) => { const p = H.P(t, 0, s); return [p[0] * 0.9, p[2] * 0.96]; }), i % 2 ? '#cf9a62' : '#d9a86f', y + 0.004); // prettier-ignore
    for (let i = 0; i < 16; i++)
      for (const s of [-1, 1]) {
        const a = H.P(i / 16, 0, s), b = H.P((i + 1) / 16, 0, s), f = (p) => [p[0] * 0.93, y, p[2] * 0.975], g = (p) => [p[0] * 0.95, p[1], p[2] * 0.98]; // prettier-ignore
        const q = [f(a), f(b), g(b), g(a)];
        o.poly(s > 0 ? q : q.reverse(), W('#f4ead6', { m: 'prop' }));
        if (i > 0 && i < 15 && !(s > 0 && (i === 5 || i === 6)))
          o.skin([f(a), f(b), g(b), g(a)], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], { s: 'boat' });
      }
    // bowsprit, windlass, hatch
    o.rod([0, top + 0.3, l * 0.42], [0, top + 1.25, l * 0.72], 0.1, { m: 'prop', c: C.wood2, s: 'mast', seg: 8 });
    o.box([0, y + 0.2, 1.7], [1.3, 0.4, 1.2], { m: 'prop', c: C.wood, cap: tone(C.wood, 0.25), s: 'wood' });
    for (let k = 0; k < 4; k++) floorOn(o, rect(-0.6, 1.16 + k * 0.28, 0.6, 1.38 + k * 0.28), '#e2b67c', y + 0.407);
    // the deckhouse: windows in lamplight, its roof is the first step up
    const z0 = -4.0, z1 = -1.75, h = 2.72; // prettier-ignore
    o.span([-0.95, y, z0], [0.95, h - 0.1, z1], W('#fbeed2', { skip: 'y', m: 'wall' })),
      o.span([-1.08, h - 0.1, z0 - 0.12], [1.08, h, z1 + 0.12], W(C.wood, { cap: '#dcb888', d: 1 }));
    o.hardBox([0, (h + y) / 2, (z0 + z1) / 2], [2.1, h - y, z1 - z0 + 0.2], { s: 'deck' });
    for (const s of [-1, 1]) {
      o.in(s * 0.95, 0, (z0 + z1) / 2, (s * PI) / 2, (e) => {
        for (const x of [-0.55, 0.55])
          lit.flat(e, disc(x, y + 1.0, 0.24, 14), 0.01, '#ffd58c'),
            flat(e, arc(x, y + 1.0, 0.31, 0, 2 * PI, 18).slice(0, -1), 0.006, '#d9a441');
        flat(e, rect(-1.1, y, 1.1, y + 0.42), 0.006, C.wood);
      });
      o.holdOn, holdOn(o, -0.9, 0.9, h, 0); // the ends are felt
    }
    o.in(0, 0, z1, 0, (e) => (lit.flat(e, rect(-0.36, y, 0.36, h - 0.25), 0.01, '#ffcf86'), flat(e, rect(-0.36, y, 0.36, y + 0.8), 0.016, C.wood), flat(e, rect(-0.43, y, -0.36, h - 0.2), 0.02, C.wood), flat(e, rect(0.36, y, 0.43, h - 0.2), 0.02, C.wood))); // prettier-ignore
    // the wheel behind it
    o.in(0, y + 0.95, z0 - 0.75, PI, (e) => {
      for (let k = 0; k < 4; k++)
        e.rod(
          [cos(k * 0.785) * 0.5, sin(k * 0.785) * 0.5, 0],
          [-cos(k * 0.785) * 0.5, -sin(k * 0.785) * 0.5, 0],
          0.022,
          W(C.wood2, { m: 'prop', seg: 6 }),
        );
      e.tube(Array.from({ length: 13 }, (_, k) => [cos((k / 12) * 2 * PI) * 0.36, sin((k / 12) * 2 * PI) * 0.36, 0]), 0.03, W(C.wood, { m: 'prop' })), e.box([0, -0.45, -0.12], [0.24, 1.0, 0.2], W(C.wood, { m: 'prop', d: 1 })); // prettier-ignore
    });
    // the main mast with boom and sail, the platform high on it; the fore mast
    o.drum([0, y, -m], 0.15, 10.2, { m: 'prop', c: '#c98a55', s: 'mast', seg: 10 }), o.drum([0, y, 3.2], 0.13, 8.6, { m: 'prop', c: '#c98a55', s: 'mast', seg: 10 }); // prettier-ignore
    const B = TOP.boom;
    o.rod([0, B - 0.42, -m - 0.1], [0, B - 0.42, -5.9], 0.08, W('#c98a55', { m: 'prop', seg: 8 }));
    furled(o, [0, B - 0.17, -m - 0.3], [0, B - 0.17, -m - 4.85], 0.21, 7);
    for (let k = 0; k < 4; k++) o.tube([[-0.31, B - 0.16, 0], [0, B + 0.012, 0], [0.31, B - 0.16, 0], [0.18, B - 0.44, 0], [-0.18, B - 0.44, 0], [-0.31, B - 0.16, 0]].map(([a, b]) => [a, b, -m - 1.1 - k * 1.12]), 0.018, W('#a86a4a', { m: 'prop' })); // prettier-ignore
    o.hardBox([0, B - 0.2, -m - 2.55], [0.62, 0.4, 4.7], { s: 'cloth' });
    for (const s of [-1, 1]) o.in(0, 0, -m - 2.55, (s * PI) / 2, (e) => holdOn(e, -2.3, 2.3, B, 0.31)); // prettier-ignore
    // the platform: planks in a ring of iron, a low rim, a lantern
    const N = TOP.nest, R = TOP.r; // prettier-ignore
    o.lathe(
      [0, N - 0.1, -m],
      [
        [0.2, -0.45],
        [R * 0.72, -0.08],
        [R, 0],
        [R, 0.1],
        [0, 0.1],
      ],
      { m: 'prop', c: '#b9774a', cap: '#dcb07a', s: 'deck', seg: 14 },
    );
    for (let k = 0; k < 9; k++) if (k !== 4 && k !== 5) { const a = -PI / 2 + ((k - 4.5) / 9) * 2 * PI + PI; o.rod([sin(a) * (R - 0.05), N, -m + cos(a) * (R - 0.05)], [sin(a) * (R - 0.05), N + 0.32, -m + cos(a) * (R - 0.05)], 0.018, W(C.wood, { m: 'prop', seg: 5 })); } // prettier-ignore
    // the gaffs, ropes and wires, a string of flags from end to end
    for (const [z, h, e] of [[-m, 8.4, -4.4], [3.2, 7.2, 0.6]]) o.rod([0, h, z], [0, h + 1.1, e], 0.05, W('#c98a55', { m: 'prop', seg: 7 })); // prettier-ignore
    for (const [z, h] of [[-m, 9.6], [3.2, 8.2]]) for (const s of [-1, 1]) for (const d of [-0.5, 0.35]) cable(o, [0, h, z], [s * w * 0.46, top, z + d], 0, '#6d5a78', 0.012); // prettier-ignore
    const F = [[0, top + 1.2, l * 0.7], [0, y + 8.6, 3.2], [0, y + 10.1, -m], [0, top + 0.6, -l * 0.5]], K = ['#ffc53a', C.red, '#ffffff', '#35a0d6', '#ffffff', '#1f9a92']; // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const a = F[i], b = F[i + 1], n = round(hypot(a[1] - b[1], a[2] - b[2]) / 0.62); // prettier-ignore
      cable(o, a, b, 0.12, '#8a7a98', 0.01);
      for (let k = 1; k < n; k++) {
        const t = k / n, p = [0, lerp(a[1], b[1], t) - 0.12 * 4 * t * (1 - t), lerp(a[2], b[2], t)]; // prettier-ignore
        o.poly(
          [
            [0, p[1], p[2] - 0.15],
            [0.03, p[1] - 0.36, p[2]],
            [0, p[1], p[2] + 0.15],
          ],
          { m: 'cloth', c: K[(k + i) % 6], s: null, two: 1 },
        );
      }
    }
    // the name on both sides of the stern, a lantern on its arm, tyres on ropes
    const side = (z, k, s) => H.P(z / l + 0.5, k, s),
      along = (z, s) => (s * PI) / 2 + Math.atan2(side(z + 1, 1, s)[0] - side(z - 1, 1, s)[0], 2);
    for (const s of [-1, 1])
      o.in(side(-3.6, 2, s)[0], 0, -3.6, along(-3.6, s), (e) => sign(e, 'tramontane', 0, 0.62, 0.05, 2.0));
    lit.ball(o, 0, top + 0.55, -l * 0.485, 0.11, '#ffe0a0'), o.rod([0, top + 0.1, -l * 0.485], [0, top + 0.46, -l * 0.485], 0.025, W(C.iron, { m: 'prop', seg: 5 }));
    for (const z of [-2.6, 0.4, 2.6]) o.in(side(z, 1, 1)[0], 0, z, along(z, 1), (e) => (e.rod([0, 0.4, 0.08], [0, side(z, 0, 1)[1], 0.05], 0.014, W('#f0dcae', { m: 'prop', seg: 4 })), e.tube(Array.from({ length: 9 }, (_, k) => [cos((k / 8) * 2 * PI) * 0.2, 0.2 + sin((k / 8) * 2 * PI) * 0.2, 0.05]), 0.075, W('#3a3860', { m: 'prop' })))); // prettier-ignore
  });
  // the plank to the quay, with ribs
  const x = SHIP.x + 0.4;
  out.in(x, 0, -9, 0, (o) => {
    const L = [[-0.42, 0.03, -0.55], [0.42, 0.03, -0.55], [0.42, y + 0.02, 0.86], [-0.42, y + 0.02, 0.86]]; // prettier-ignore
    o.poly([L[1], L[0], L[3], L[2]], { m: 'wall', c: C.plank, s: 'deck', two: 1 });
    for (let k = 1; k < 7; k++) { const t = k / 7, [, a, b] = L[0], [, c, d] = L[3]; o.poly([[0.4, lerp(a, c, t) + 0.012, lerp(b, d, t) - 0.03], [-0.4, lerp(a, c, t) + 0.012, lerp(b, d, t) - 0.03], [-0.4, lerp(a, c, t) + 0.03, lerp(b, d, t) + 0.03], [0.4, lerp(a, c, t) + 0.03, lerp(b, d, t) + 0.03]], W(C.wood)); } // prettier-ignore
  });
}
// ---------- the ferry: the same at both ends, a roof with solar panels, benches along the sides. 0 is the floor where one stands ----------
export function ferry(out) {
  const { l, w } = FERRY,
    a = l / 2,
    b = w / 2,
    q = 1.0;
  // the hull: blunt at both ends, white with a blue line
  const O = [[-b, -a + q], [-b * 0.6, -a], [b * 0.6, -a], [b, -a + q], [b, a - q], [b * 0.6, a], [-b * 0.6, a], [-b, a - q]]; // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = O[i], [x1, z1] = O[(i + 1) % 8]; // prettier-ignore
    for (const [y0, y1, c, k0, k1] of [[-1.0, -0.42, '#2c3f7c', 0.86, 0.97], [-0.42, -0.16, '#ffffff', 0.97, 1], [-0.16, 0.0, C.blue2, 1, 1.02], [0.0, 0.1, '#ffffff', 1.02, 1.02]]) out.poly([[x1 * k0, y0, z1 * k0], [x0 * k0, y0, z0 * k0], [x0 * k1, y1, z0 * k1], [x1 * k1, y1, z1 * k1]], W(c, { m: 'prop' })); // prettier-ignore
    if (i !== 1 && i !== 5) {
      out.poly([[x0, 0, z0], [x1, 0, z1], [x1, 0.5, z1], [x0, 0.5, z0]], W('#f4f7fa', { m: 'prop' })), out.poly([[x1 * 1.02, 0, z1 * 1.02], [x0 * 1.02, 0, z0 * 1.02], [x0 * 1.02, 0.5, z0 * 1.02], [x1 * 1.02, 0.5, z1 * 1.02]], W('#ffffff', { m: 'prop' })); // prettier-ignore
      out.rod([x0 * 1.01, 0.52, z0 * 1.01], [x1 * 1.01, 0.52, z1 * 1.01], 0.035, W(C.wood2, { m: 'prop', seg: 6 }));
    }
  }
  floorOn(out, O, '#b98a66', 0.0);
  for (let i = 0; i < 9; i++)
    floorOn(out, rect(-b * 0.96, -a + 0.95 + i * 0.55, b * 0.96, -a + 0.99 + i * 0.55), '#a87858', 0.004);
  // benches, posts, the roof: cream with a scalloped edge, blue panels on it
  for (const s of [-1, 1]) {
    out.box([s * (b - 0.24), 0.41, 0], [0.4, 0.06, 3.9], W(C.wood2, { m: 'prop' })),
      out.box([s * (b - 0.2), 0.19, 0], [0.24, 0.38, 3.8], W(C.blue, { m: 'prop' }));
    for (const z of [-1.95, 0, 1.95])
      out.rod([s * (b - 0.04), 0.1, z], [s * (b - 0.04), 2.2, z], 0.035, W('#ffffff', { m: 'prop', seg: 7 }));
  }
  out.box([0, 2.26, 0], [w + 0.24, 0.12, 4.5], { m: 'prop', c: '#fff4dd', cap: '#fffaf0', s: null });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) out.in(s * 0.74, 2.325, -1.4 + i * 1.4, 0, (o) => (floorOn(o, rect(-0.64, -0.62, 0.64, 0.62), '#2b3f86', 0.012), [-0.32, 0, 0.32].forEach((x) => floorOn(o, rect(x - 0.012, -0.62, x + 0.012, 0.62), '#6f93d8', 0.018)), floorOn(o, rect(-0.64, -0.012, 0.64, 0.012), '#6f93d8', 0.018))); // prettier-ignore
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) out.in(s * (b + 0.125), 2.2, -2.045 + i * 0.409, (s * PI) / 2, (o) => o.poly([[-0.2, 0.0], [-0.12, -0.14], [0.12, -0.14], [0.2, 0.0]].map(([x, y]) => [x, y, 0]), W(i % 2 ? '#fff4dd' : C.blue2, { two: 1 }))); // prettier-ignore
  // the wheelhouse in the middle: the tiller is inside, a cushion, a thermos, and a friendly helmsman
  out.box([0, 0.55, 0], [0.7, 1.1, 0.8], W(C.blue2, { m: 'prop', cap: C.wood2 }));
  out.drum([0.2, 1.1, 0.18], 0.05, 0.24, W(C.red, { m: 'prop', seg: 8 })),
    out.box([-0.12, 1.13, -0.1], [0.3, 0.05, 0.3], W('#ffc53a', { m: 'prop' }));
  out.in(0, 0, -0.58, 0, (h) => {
    for (const s of [-1, 1]) {
      h.box([s * 0.1, 0.06, 0.04], [0.11, 0.11, 0.22], W('#4a3a44', { m: 'prop' }));
      h.rod([s * 0.1, 0.12, 0], [s * 0.1, 0.78, 0], 0.075, W('#2f4a8f', { m: 'prop', seg: 8 }));
      h.rod([s * 0.21, 1.24, 0], [s * 0.17, 1.08, 0.26], 0.052, W('#fff6e8', { m: 'prop', seg: 7 }));
      h.ball([s * 0.17, 1.07, 0.29], 0.046, W('#f6d0b0', { m: 'prop', seg: 8, rings: 6 }));
    }
    egg(h, [0, 1.04, 0], [0.22, 0.3, 0.15], W('#fff6e8', { m: 'prop', seg: 10, rings: 7 }));
    h.lathe([0, 1.27, 0], [[0.18, 0], [0.19, 0.07], [0.12, 0.09], [0, 0.09]], W('#2467c9', { m: 'prop', seg: 10 }));
    h.drum([0, 1.33, 0], 0.052, 0.1, W('#f6d0b0', { m: 'prop', seg: 8 }));
    h.ball([0, 1.54, 0.01], 0.135, W('#f6d0b0', { m: 'prop', seg: 12, rings: 8 }));
    for (const s of [-1, 1]) {
      h.ball([s * 0.048, 1.55, 0.125], 0.016, W('#242030', { m: 'prop', seg: 7, rings: 5 }));
      h.ball([s * 0.082, 1.51, 0.105], 0.022, W('#f2a294', { m: 'prop', seg: 7, rings: 5 }));
    }
    h.box([0, 1.495, 0.13], [0.12, 0.028, 0.036], W('#ece4e0', { m: 'prop' }));
    h.lathe([0, 1.6, 0], [[0.145, 0], [0.155, 0.05], [0.125, 0.11], [0, 0.13]], W('#24306b', { m: 'prop', seg: 12 }));
    h.box([0, 1.605, 0.13], [0.18, 0.024, 0.12], W('#1a2350', { m: 'prop' }));
    h.ball([0, 1.73, 0], 0.024, W('#ffc53a', { m: 'prop', seg: 8, rings: 5 }));
  });
  for (const s of [-1, 1]) out.in(0, 0, 0, s > 0 ? 0 : PI, (o) => (o.box([0, 2.55, 2.22], [2.0, 0.4, 0.04], W(C.blue2, { m: 'prop' })), o.in(0, 0, a - 0.06, 0, (e) => { for (const x of [-0.62, 0.62]) e.rod([x, 0.1, 0], [x, 0.95, 0], 0.03, W('#ffffff', { m: 'prop', seg: 6 })); cable(e, [-0.62, 0.86, 0], [0.62, 0.86, 0], 0.09, '#e9d6b0', 0.018); }))); // prettier-ignore
  for (const s of [-1, 1]) for (const z of [-1.9, 1.9]) out.lathe([s * (b + 0.06), 0.02, z], [[0.02, -0.42], [0.11, -0.36], [0.11, -0.06], [0.02, 0]], W('#ff9a5a', { m: 'prop', seg: 8 })); // prettier-ignore
}
// ---------- jetties, raft, floats ----------
const planks = (out, x0, z0, x1, z1, y, c = C.plank, along = 0) => {
  const L = along ? z1 - z0 : x1 - x0,
    n = round(L / 0.3),
    r = dice(round(abs(x0 * 7 + z0 * 3)) + 5);
  for (let i = 0; i < n; i++) {
    const a = (i * L) / n + 0.012,
      b = ((i + 1) * L) / n - 0.012,
      e = r.in(-0.03, 0.03);
    floorOn(
      out,
      along ? rect(x0 + e, z0 + a, x1 + e, z0 + b) : rect(x0 + a, z0 + e, x0 + b, z1 + e),
      tone(c, r.in(-0.12, 0.12)),
      y + 0.004,
    );
  }
};
export function jetty(out) {
  const { x0, x1, z0, z1, y } = JETTY;
  out.span([x0, y - 0.16, z0], [x1 + 0.02, y, z1], { m: 'wall', c: C.wood, cap: tone(C.wood, -0.3), s: 'deck' });
  planks(out, x0, z0, x1, z1, y);
  out.hardBox([(x0 + x1) / 2, (y + BED) / 2, (z0 + z1) / 2], [x1 - x0 - 0.7, y - BED, 0.3], { s: 'wood' });
  for (let x = x0 + 0.2; x < x1; x += 2.1) for (const z of [z0 + 0.12, z1 - 0.12]) out.drum([x, BED, z], 0.11, 1.95, { m: 'prop', c: C.wood, s: 'wood', seg: 8, cap: '#e8c89a', d: 1 }); // prettier-ignore
  // at its end a post with a lamp and a ring to hold on to
  crate(out, x0 + 0.55, z1 - 0.4, 0.55, 0.42, 0.45, { y, c: C.plank2 });
}
export function pontoon(out) {
  const { x0, x1, z0, z1, y } = PONTOON;
  out.span([x0, y - 0.3, z0], [x1, y, z1 + 0.02], { m: 'wall', c: '#dfe4ea', cap: '#c2a486', s: 'deck' });
  planks(out, x0 + 0.08, z0 + 0.05, x1 - 0.08, z1, y, '#cba98a', 1);
  out.hardBox([(x0 + x1) / 2, (y + BED) / 2, (z0 + z1) / 2], [0.4, y - BED, z1 - z0 - 0.6], { s: 'wood' });
  for (const [x, z] of [[x0 + 0.05, 3.2], [x1 - 0.05, 6.0], [x0 + 0.05, 9.2]]) out.drum([x, BED, z], 0.13, 2.7, { m: 'prop', c: '#f4f7fa', cap: C.blue2, s: 'wood', seg: 9 }); // prettier-ignore
  for (const z of [4.6, 7.8]) out.box([(x0 + x1) / 2, y + 0.45, z], [0.22, 0.9, 0.18], { m: 'prop', c: C.blue2, cap: '#fff0b0', s: 'metal' }), lit.box(out, [(x0 + x1) / 2, y + 0.86, z], [0.24, 0.12, 0.2], '#ffe6a8'); // prettier-ignore
}
/** the raft where the nets dry on a rack */
export function raft(out) {
  const { x, z, w, d, y } = RAFT;
  out.in(x, 0, z, 0, (o) => {
    o.span([-w / 2, y - 0.14, -d / 2], [w / 2, y, d / 2], { m: 'wall', c: C.wood, cap: tone(C.wood, -0.2), s: 'deck' });
    planks(o, -w / 2, -d / 2, w / 2, d / 2, y, '#cfa67e');
    // A second float lashed to the right of the net. Its yellow end gives
    // a clear takeoff towards the next boat and a way back out of the water.
    const edge = -d / 2, end = edge - 1.4;
    o.span([0.45, y - 0.14, end], [2.8, y, edge], { m: 'wall', c: C.wood, s: 'deck' });
    planks(o, 0.45, end, 2.8, edge, y, '#cfa67e', 1);
    for (const s of [0.8, 2.4]) {
      o.rod([s, y - 0.4, end + 0.25], [s, y - 0.4, edge - 0.12], 0.26, W('#3f8fd0', { seg: 10 }));
      o.box([s, y + 0.012, end + 0.12], [0.64, 0.02, 0.2], W('#ffca37'));
    }
    // Move the drying net to the left end so the jump is visible on landing.
    o.in(-0.75, 0, 0, 0, (net) => {
      for (const s of [-1, 1])
        net.rod([s * 0.95, y, -0.7], [s * 0.95, y + 1.5, -0.7], 0.045, { m: 'prop', c: C.wood2, s: 'mast', seg: 7 });
      net.rod([-1.1, y + 1.48, -0.7], [1.1, y + 1.48, -0.7], 0.035, W(C.wood2, { m: 'prop', seg: 7 }));
      cloth(net, [[-0.9, y + 0.35, -0.55], [0.8, y + 0.45, -0.52], [0.85, y + 1.5, -0.7], [-0.95, y + 1.5, -0.7]], '#3aa79c', { amp: 0.1, n: [6, 3], ph: 1 });
      for (let i = 0; i < 6; i++)
        net.ball([-0.88 + i * 0.32, y + 0.36 + (i % 2) * 0.05, -0.5], 0.06, W('#ffc53a', { m: 'prop', seg: 7, rings: 5 }));
    });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.lathe([a * (w / 2 - 0.4), SEA - 0.4, b * (d / 2 - 0.3)], [[0.24, 0], [0.26, 0.1], [0.26, y + 0.26 - SEA]], W('#3f8fd0', { m: 'prop', seg: 10 })); // prettier-ignore
    o.hardBox([0, (y + BED) / 2, 0], [w - 1, y - BED, 0.6], { s: 'wood' });
    crate(o, -1.52, 0.35, 0.6, 0.45, 0.5, { y, c: '#4f9fd0' });
  });
}
/** a rope of floats as big as a pony from the fort to the fish hall. Beyond it is the sea */
export function boom(out) {
  const [[ax, az], [bx, bz]] = BOOM,
    L = hypot(bx - ax, bz - az),
    n = round(L / 1.35);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = lerp(ax, bx, t),
      z = lerp(az, bz, t);
    out.in(x, SEA, z, Math.atan2(bx - ax, bz - az), (o) => {
      egg(o, [0, 0.1, 0], [0.36, 0.34, 0.5], W(i % 5 === 2 ? '#fff6e4' : '#ff8436', { m: 'prop', seg: 10, rings: 7 }));
      o.tube(
        [
          [0, 0.12, 0.45],
          [0, 0.0, 0.7],
          [0, 0.12, 0.92],
        ],
        0.03,
        W('#e9d6b0', { m: 'prop' }),
      );
    });
  }
  // two marks, red and green, where a boat may pass
  for (const [t, c] of [
    [0.36, C.red],
    [0.64, C.green2],
  ]) {
    // prettier-ignore
    const x = lerp(ax, bx, t) - 0.9, z = lerp(az, bz, t); // prettier-ignore
    out.lathe([x, SEA - 0.4, z], [[0.5, 0], [0.55, 0.45], [0.42, 0.6], [0.16, 0.75], [0.1, 2.1], [0, 2.1]], W(c, { m: 'prop', seg: 12 })), lit.ball(out, x, SEA + 1.85, z, 0.14, tone(c, 0.5)); // prettier-ignore
  }
  // and a wall for who swims or climbs along it
  const a = Math.atan2(bx - ax, bz - az);
  out.in((ax + bx) / 2, 0, (az + bz) / 2, a, (o) =>
    o.hardBox([-0.1, (SEA + 0.3 + BED) / 2, 0], [0.5, SEA + 0.3 - BED, L], { s: 'boat' }),
  );
}
export { nets as netheap, wallWith, pot };
