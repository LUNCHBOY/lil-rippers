// The great white letter in the gully behind the goats: rubble and rock, whitewashed again and again by people who carried the buckets up there.
// It is painted on the mountain itself: paint.js asks white() where the ground is white. Here are the stones that lie on it, and what grows
// over its edges. As in the valley where it belongs: thick strokes, slabs across its three ends, taller than wide.
import { dice, tone } from '../../../map/shape.js';
import { SLOPE, onSlope, ground, wave, H, TRACK, trodden } from './beds.js';
import { rock, pebbles, drift, cairn, grass } from './nature.js';
import { C } from './look.js';
const { hypot, max, min, abs } = Math;
/** its outline as one looks up at it, from the lower left corner round to the right. x: -0.5..0.5 of its width, y: 0..1 of its height */
const RIGHT = [[0, 0], [0.24, 0], [0.24, 0.075], [0.105, 0.075], [0.105, 0.43], [0.375, 0.915], [0.5, 0.915], [0.5, 1], [0.12, 1], [0.12, 0.915], [0.185, 0.915], [0, 0.585]]; // prettier-ignore
const LETTER = [...RIGHT.slice(1), ...RIGHT.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
/** where it lies: metres up the slope (seen on the map) from its foot to where it begins and ends, and its width */
export const LAY = { from: 2.4, to: 15.3, wide: 8.2 };
/** the outline in metres on the slope. It is steep: a metre on the map is so much on the ground */
const STEEP = 1.38,
  LINE = LETTER.map(([x, y]) => [x * LAY.wide, (LAY.from + (LAY.to - LAY.from) * y) * STEEP]);
/** how far inside its outline, in metres, less than 0 outside. u, s: beds.js slopeAt */
const inside = (u, s) => {
  const P = LINE,
    v = u * STEEP;
  let odd = false,
    d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay; // prettier-ignore
    if (by > v !== ay > v && s < ((ax - bx) * (v - by)) / (ay - by) + bx) odd = !odd;
    const t = max(0, min(1, ((s - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
    d = min(d, hypot(ax + dx * t - s, ay + dy * t - v));
  }
  return odd ? d : -d;
};
/** more than 0 where the ground is white: its edge is ragged, and here and there the rain has washed a place bare */
export function white(u, s) {
  if (u < LAY.from - 1 || u > LAY.to + 1 || abs(s) > LAY.wide / 2 + 0.8) return -1;
  // its foot has suffered most: rubble has slid out of it, in tongues
  const low = max(0, 1 - abs(u - LAY.from) / 0.9),
    e = inside(u, s) + 0.16 * wave(s, u, 3.6, 2) + 0.12 * wave(s, u, 9, 5) + low * (0.75 * wave(s, 0, 2.3, 7) + 0.3 * wave(s, 0, 6.1, 3) - 0.1);
  return min(e, 0.62 - 0.95 * max(0, wave(s, u, 3.4, 8)) - 0.35 * max(0, wave(s, u, 9, 1)));
}
const at = (u, s) => onSlope(s, u / SLOPE.l);
/** a flat, crooked stone that lies on the ground. c: its colour. Only drawn */
const stone = (out, u, s, r, h, c, q) => {
  const [x, z, y] = at(u, s);
  out.lathe([x, y - 0.05, z], [[r, 0], [r * q.in(0.8, 1.0), h * 0.75], [r * 0.35, h * q.in(0.9, 1.15)], [0, h]], { m: 'wall', c, s: null, seg: 5 + (q() > 0.6 ? 1 : 0), flat: 1, turn: q() * 6 }); // prettier-ignore
};
export function letter(out) {
  const q = dice(6),
    W = ['#ffffff', '#f6f1f0', '#fffaf2', '#e8e0e6'];
  // the rubble it is made of, thick, and thinner over its edge
  for (let i = 0; i < 760; i++) {
    const u = q.in(LAY.from - 0.5, LAY.to + 0.4), s = q.in(-0.56, 0.56) * LAY.wide, e = white(u, s); // prettier-ignore
    if (e < -0.35 || (e < 0 && q() < 0.5)) continue;
    const r = q.in(0.1, 0.27) * (e > 0.3 ? 1.15 : 0.85);
    stone(out, u, s, r, r * q.in(0.45, 0.8), e > 0 || q() < 0.35 ? q.of(W) : q.of([C.rock.low, C.rock.mid, C.rock.warm]), q);
  }
}
/** scrub oak, juniper and boulders in the gully, some of them over the edge of the letter, and the way one gets there */
export function besides(out) {
  const q = dice(31),
    OAK = [['#8a7a3c', '#b8703a'], ['#6f7a3c', '#a8923e'], ['#a0632f', '#c98a3e'], ['#7b8444', '#b39a48']], JUNIPER = [['#4d6a54', '#6f8a64'], ['#587258', '#7d9468']], // prettier-ignore
    bush = (x, z, h, kind, i) => { const [a, b] = kind[i % kind.length]; out.plants.push({ kind: 'bush', at: out.P(x, ground(x, z) - 0.12 * h, z), size: [h * q.in(1.1, 1.7), h, h * q.in(1.0, 1.5)], color: a, color2: b, share: 0.4, seed: i * 7 + 5, far: 1, dab: 0.17 }); }; // prettier-ignore
  let n = 0;
  // in the gully: thick at its sides, thin in the middle, and never across the strokes for long
  for (let i = 0; i < 260 && n < 62; i++) {
    const u = q.in(0.3, SLOPE.l + 0.5), side = i % 2 ? 1 : -1, s = side * (1.2 + 4.4 * q() ** 0.6), e = white(u, s); // prettier-ignore
    if (e > 0.12 || (e > -0.35 && q() < 0.72) || (abs(s) < 1.6 && u > LAY.from && q() < 0.6)) continue;
    const [x, z] = at(u, s);
    if (trodden(x, z) < 0.45) continue;
    bush(x, z, q.in(0.4, 1.15) * (abs(s) > 3.6 ? 1.2 : 0.8), q() < 0.3 ? JUNIPER : OAK, n++);
  }
  // loose rock between them, and a fan of it at the foot
  for (let i = 0; i < 90; i++) { const u = i < 40 ? q.in(-0.4, 3) : q.in(2, SLOPE.l), s = q.in(-4.6, 4.6), r = q.in(0.1, 0.34); if (white(u, s) < -0.25) stone(out, u, s, r, r * q.in(0.5, 0.9), tone(q.of([C.rock.low, C.rock.mid, C.rock.warm, C.rock.talus]), q.in(-0.1, 0.08)), q); } // prettier-ignore
  for (const [u, s, w, h, d] of [[1.2, 3.6, 1.5, 1.1, 1.2], [0.9, -3.4, 1.1, 0.7, 1.0], [4.6, 3.5, 1.3, 1.0, 1.4], [7.4, -3.9, 1.5, 1.2, 1.2], [11.4, 4.9, 1.2, 0.9, 1.1], [13.0, -5.2, 1.4, 1.3, 1.2], [3.2, -2.5, 0.8, 0.5, 0.9]]) { const [x, z, y] = at(u, s); rock(out, x, z, w, h, d, { y: y - 0.25, seed: u * 7 + s, moss: h > 1 }); } // prettier-ignore
  // the crest behind it. Low on the side one arrives at: the view back is what one has climbed for
  for (const [x, z, w, h, d] of [[-3.2, -53.2, 1.9, 1.5, 1.5], [-10.8, -51.6, 2.2, 1.9, 1.7], [-7.0, -53.0, 1.6, 1.2, 1.4]]) rock(out, x, z, w, h, d, { seed: x + z, y: H[10] - 0.1 });
  for (const [x, z, h] of [[-1.4, -52.8, 0.7], [-9.4, -53.0, 1.1], [-5.6, -54.0, 0.7], [-12.2, -50.6, 1.2]]) bush(x, z, h, JUNIPER, n++);
  // where one leaves the trail: a gap in the scrub, three stones on top of each other, boots in the dust
  cairn(out, -5.3, -28.0, 0.42);
  for (const [x, z, h] of [[-2.2, -26.9, 0.7], [-1.9, -30.2, 0.95], [-5.4, -30.2, 0.9], [-5.6, -31.8, 1.2], [-1.8, -32.4, 1.1], [-2.0, -34.0, 0.8], [-6.0, -29.2, 0.6]]) bush(x, z, h, OAK, n++);
  for (const [x, z] of TRACK.slice(1, 4)) pebbles(out, x + 0.6, z, 0.9, 7);
  grass(out, -4.9, -32.6, 1.6, 1.4, 6);
  drift(out, 'paintbrush', -3.6, -34.4, 1.0, 0.6, 9);
  drift(out, 'sunflower', -8.4, -51.0, 0.9, 0.6, 9);
}
