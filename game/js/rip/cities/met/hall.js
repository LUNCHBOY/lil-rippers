// THE GREAT HALL and what belongs to it: the stairs, the entry, the café. Things and colours; the walls are in rooms.js. Pure, runs in node.
import { tone, rect, flat, disc, floorOn, ring, goods, shelf, inside, pool, dice, TOYS } from '../kit/draw.js'; // prettier-ignore
import { awning as striped } from '../kit/build.js';
import { table, chair, bunch, pot } from '../kit/things.js';
import { C } from './look.js';
import { U, STEP, BALCONY, SLAB, DOMES, STAIR, ROOMS, TABLES } from './plan.js';
import { onWall } from './shell.js';
import { W, loft, mot } from './clay.js';
import { plinth, bench, rope, niche, hanging, slabs, bag } from './stuff.js';
import { catStatue, palm } from './egypt.js';
import { sign } from './signs.js';
import { FALL, chequer } from './light.js';
const { PI, sin, cos, floor, abs } = Math,
  INK = '#3a2148',
  GOLD = '#e0a848',
  GREEN = '#2f5f5a';
/** a picture in a golden frame. kind: hills, sea, cat, fruit, flowers, top, night. x, y: its middle */
export function painting(q, x, y, w, h, kind, seed = 1) {
  const r = dice(seed * 7.3 + x), z = 0.05, // prettier-ignore
    [a, b, c, d] = [x - w / 2, y - h / 2, x + w / 2, y + h / 2],
    F = (p, k, i = 0) => flat(q, p, z + 0.004 + i * 0.002, k),
    e = 0.09;
  for (const [p, s, k] of [[[a - e, b - e], [c + e, b], 0], [[a - e, d], [c + e, d + e], 0.25], [[a - e, b], [a, d], 0.1], [[c, b], [c + e, d], -0.1]]) q.span([...p, 0], [...s, 0.09], W(tone(GOLD, k), { skip: 'z' })); // prettier-ignore
  const wave = (y0, amp, n, p = 0) => [[a, b], [c, b], ...Array.from({ length: n + 1 }, (_, i) => [c - (w * i) / n, b + h * (y0 + amp * sin(i * 1.9 + p + seed))])]; // prettier-ignore
  if (kind === 'hills') F(rect(a, b, c, d), ['#ffd9a0', '#bfe0e8', '#f6b9a0'][seed % 3]), F(disc(x + w * 0.2, b + h * 0.68, h * 0.11, 14), '#fff6dc', 1), F(wave(0.5, 0.07, 6), '#8a9ac8', 2), F(wave(0.34, 0.06, 5, 2), '#5f9f7a', 3), F(wave(0.16, 0.05, 6, 4), '#3f6f52', 4), [0, 1, 2].forEach((i) => F([[a + w * (0.16 + i * 0.09), b + h * 0.12], [a + w * (0.22 + i * 0.09), b + h * 0.12], [a + w * (0.19 + i * 0.09), b + h * (0.4 - i * 0.05)]], '#24485a', 5)); // prettier-ignore
  else if (kind === 'sea') F(rect(a, b, c, d), '#ffe0b8'), F(rect(a, b, c, b + h * 0.44), '#2f7f9a', 1), F(rect(a, b + h * 0.2, c, b + h * 0.24), '#5fb0b8', 2), F([[x - w * 0.2, b + h * 0.36], [x + w * 0.16, b + h * 0.36], [x + w * 0.22, b + h * 0.46], [x - w * 0.26, b + h * 0.46]], '#7a3a48', 3), F([[x - w * 0.02, b + h * 0.48], [x + w * 0.18, b + h * 0.5], [x - w * 0.02, b + h * 0.88]], '#fff6e6', 3), F([[x - w * 0.05, b + h * 0.48], [x - w * 0.2, b + h * 0.5], [x - w * 0.05, b + h * 0.8]], '#e8443f', 3); // prettier-ignore
  else if (kind === 'cat') F(rect(a, b, c, d), '#6a2f45'), F(rect(a, b, c, b + h * 0.2), '#c9563f', 1), mot(q, 'cat', x, b + h * 0.12, h * 0.78, z + 0.008, ['#f0a050', '#2f8f8a', INK]), F([[x + h * 0.1, b + h * 0.6], [x - h * 0.02, b + h * 0.52], [x + h * 0.2, b + h * 0.52]], '#fff6e6', 7); // prettier-ignore
  else if (kind === 'fruit') F(rect(a, b, c, d), GREEN), F(rect(a, b, c, b + h * 0.32), '#fff1d6', 1), F(disc(x, b + h * 0.34, w * 0.34, 18, h * 0.08), '#3f5fa8', 2), [[-0.18, 0.44, '#e8443f'], [0.02, 0.46, '#ffb03a'], [0.2, 0.42, '#c9d25a'], [-0.06, 0.6, '#ffd56b'], [0.12, 0.6, '#e8443f']].forEach(([u, v, k], i) => F(disc(x + w * u, b + h * v, w * 0.115, 12), k, 3 + i)); // prettier-ignore
  else if (kind === 'flowers') F(rect(a, b, c, d), '#24386f'), F([[x - w * 0.12, b + h * 0.08], [x + w * 0.12, b + h * 0.08], [x + w * 0.18, b + h * 0.36], [x - w * 0.18, b + h * 0.36]], '#e6dfe2', 1), Array.from({ length: 11 }, (_, i) => mot(q, 'flower', x + w * (r() - 0.5) * 0.66, b + h * (0.32 + r() * 0.36), h * (0.16 + r() * 0.08), z + 0.008 + i * 0.0015, [['#ff7a59', '#ffd56b', '#fff1d6', '#e8447a'][i % 4], '#f2b84a'])); // prettier-ignore
  else if (kind === 'top') F(rect(a, b, c, d), '#ffd9a0'), F(rect(a, b, c, b + h * 0.3), '#c9826f', 1), mot(q, 'top', x, b + h * 0.18, h * 0.66, z + 0.008, ['#e8443f', '#ffd56b', '#2f6f88']); // prettier-ignore
  else F(rect(a, b, c, d), '#24305f'), F(disc(x + w * 0.24, b + h * 0.74, h * 0.1, 14), '#ffe9a0', 1), F(wave(0.3, 0.05, 6), '#1b2248', 2), Array.from({ length: 9 }, (_, i) => mot(q, 'star', a + w * (0.08 + r() * 0.84), b + h * (0.44 + r() * 0.44), h * 0.07, z + 0.007, ['#ffe9a0'])), [0, 1, 2, 3].forEach((i) => F(rect(a + w * (0.2 + i * 0.13), b + h * 0.2, a + w * (0.24 + i * 0.13), b + h * 0.27), '#ffb45e', 4)); // prettier-ignore
}
/** a banner that hangs over the edge of a balcony, on its front: x its middle, y its top */
export const banner = (q, x, y, w, h, c, name, cols, k = 0.62) => {
  q.rod([x - w / 2 - 0.08, y, 0.09], [x + w / 2 + 0.08, y, 0.09], 0.028, W(GOLD, { seg: 6 }));
  q.span([x - w / 2, y - h, 0.05], [x + w / 2, y, 0.085], W(c, { skip: 'z' }));
  flat(q, [[x - w / 2, y - h], [x, y - h - w * 0.28], [x + w / 2, y - h]], 0.085, c, { m: 'wall', two: 1 });
  for (const s of [-1, 1]) flat(q, rect(x + s * (w / 2 - 0.09) - 0.02, y - h + 0.03, x + s * (w / 2 - 0.09) + 0.02, y - 0.04), 0.088, cols[0]); // prettier-ignore
  mot(q, name, x, y - h + (h - w * k) / 2 - 0.05, w * k, 0.089, cols);
};
/** a great vase of stone, full of flowers and branches, taller than a person */
export function bouquet(out, x, z, seed, k = 1) {
  const h = plinth(out, x, 0, z, 0.72, 0.7, 0.72, C.lime2),
    r = dice(seed),
    K = ['#ff7a59', '#ffd56b', '#fff6e2', '#e8447a', '#ffb03a', '#c8b0ff'];
  out.lathe([x, h, z], [[0.2, 0], [0.2, 0.06], [0.09, 0.12], [0.3, 0.42], [0.36, 0.62], [0.3, 0.68], [0.27, 0.66]], { m: 'wall', c: '#3f6f9a', s: 'stone', seg: 14 }); // prettier-ignore
  const y = h + 0.6;
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + seed, l = (0.8 + r() * 0.5) * k, e = [x + cos(a) * l * 0.55, y + l * 0.95, z + sin(a) * l * 0.55]; out.rod([x, y, z], e, 0.014, W('#5a4a3a', { seg: 4, open: 1 })); for (let j = 1; j < 5; j++) { const t = 0.35 + j * 0.16, p = [x + (e[0] - x) * t, y + (e[1] - y) * t, z + (e[2] - z) * t]; for (const s of [-1, 1]) out.poly([p, [p[0] - sin(a) * s * 0.07, p[1] + 0.05, p[2] + cos(a) * s * 0.07], [p[0] - sin(a) * s * 0.17, p[1] + 0.12, p[2] + cos(a) * s * 0.17], [p[0] - sin(a) * s * 0.05, p[1] + 0.12, p[2] + cos(a) * s * 0.05]], { m: 'thin', c: j % 2 ? '#6f9f5a' : '#4f8258', s: null, two: 1 }); } } // prettier-ignore
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, t = i / 26, R = (0.18 + 0.36 * Math.sqrt(t)) * k, c = K[floor(r() * 6)], q = 0.1 + r() * 0.06, p = [x + cos(a) * R, y + 0.52 * k - t * 0.42 * k + r() * 0.12, z + sin(a) * R]; // prettier-ignore
    for (let j = 0; j < 6; j++) { const b = (j / 6) * 2 * PI, P = (u, l, v) => [p[0] + cos(u) * l + cos(a) * v * 0.6, p[1] + v, p[2] + sin(u) * l + sin(a) * v * 0.6]; out.poly([P(b, 0.01, 0), P(b + 0.45, q * 0.75, 0.03), P(b, q, 0.02), P(b - 0.45, q * 0.75, 0.03)], { m: 'thin', c: j % 2 ? c : tone(c, 0.2), s: null, two: 1 }); } // prettier-ignore
    out.ball(p, q * 0.28, { m: 'thin', c: '#f2b84a', s: null, seg: 6, rings: 4 });
  }
}
/** a coat on a hanger, seen from its side line */
const coat = (q, x, y, z, c, l) => (loft(q, [[y - l, 0.09, 0.42, x, z, 0.3], [y - l * 0.5, 0.085, 0.36, x, z, 0.3], [y - 0.08, 0.09, 0.4, x, z, 0.3], [y, 0.05, 0.12, x, z, 0.3]], c), q.rod([x, y, z], [x, y + 0.1, z], 0.008, { m: 'thin', c: GOLD, s: null, seg: 4 })); // prettier-ignore
const i2 = (x) => x > 8;
/** a lamp on a tall foot, its shade of cloth, light on the floor */
export function lampOn(out, x, y, z, c = '#ffd98a') {
  out.lathe([x, y, z], [[0.17, 0], [0.16, 0.04], [0.025, 0.07], [0.025, 1.36]], { m: 'metal', c: GOLD, s: null, seg: 10 });
  out.lathe([x, y + 1.3, z], [[0.24, 0], [0.15, 0.32]], { m: 'glow', c, s: null, seg: 14 });
  out.hard({ t: 'cyl', c: out.P(x, y + 0.82, z), r: 0.17, h: 0.82 }, { s: 'metal' });
  pool(out, x, y + 0.014, z, 0.85, 0.75, { c: '#ffb45e', a: 0.4 });
}
export function hallThings(out) {
  const r = ROOMS.hall;
  // the floor: large slabs, a border of dark green, a red carpet from the door to the bowl and on to the stairs
  const e = r.x1 - BALCONY.w, f = r.z1 - BALCONY.w, g = e - 6, // so far reaches the shade of the balconies
    dark = (x, z) => abs(x) > e || (abs(z) > f && abs(x) > g);
  chequer(out, [r.x0 + 0.7, r.z0 + 0.7, r.x1 - 0.7, r.z1 - 0.7], 1.4, ['#d9b795', '#efd6b2'], ['#7d5a72', '#946e80'], dark, [-e, -g, g, e], [-f, f], (x, z) => x * x + z * z < 12); // prettier-ignore
  // where the beams land: the slabs shine, a paler step round it
  for (const d of DOMES) pool(out, d.x + FALL.x, 0.016, d.z + FALL.z, FALL.r * 1.28, FALL.r * 1.28, { c: '#fff2c4', a: 0.72 });
  // lamps in the shade, and their light on the floor
  for (const s of [-1, 1]) for (const [x, z] of [[12.6, -3.1], [12.6, 3.1], [12.6, 0], [8.2, 6.6]]) hanging(out, s * x, 3.35, U - 0.42, z, '#ffd98a', 1.15), pool(out, s * x, 0.013, z, 1.15, 1.0, { c: '#ffb45e', a: 0.5 }); // prettier-ignore
  for (const [a, b, c, d] of [[r.x0 + 0.42, r.z0 + 0.42, r.x1 - 0.42, r.z0 + 0.6], [r.x0 + 0.42, r.z1 - 0.6, r.x1 - 0.42, r.z1 - 0.42], [r.x0 + 0.42, r.z0 + 0.6, r.x0 + 0.6, r.z1 - 0.6], [r.x1 - 0.6, r.z0 + 0.6, r.x1 - 0.42, r.z1 - 0.6]]) floorOn(out, rect(a, b, c, d), GREEN, 0.004); // prettier-ignore
  ring(out, 0, 0, 3.9, 4.3, GREEN, 0.0075, { n: 48 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, P = (t, R) => [cos(a + t) * R, sin(a + t) * R]; floorOn(out, [P(0, 3.45), P(0.07, 3.65), P(0, 3.85), P(-0.07, 3.65)], '#ffd98a', 0.0112); } // prettier-ignore
  for (const [a, b] of [[4.32, 8.99], [-9, -4.32]]) floorOn(out, rect(-1.25, a, 1.25, b), '#b8354a', 0.0075), [-1.12, 1.02].forEach((x) => floorOn(out, rect(x, a, x + 0.1, b), '#ffd98a', 0.0112)); // prettier-ignore
  // plinths to climb: a pair of cats in the south, a pair of owls in the north, dark stone
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const x = s * (k < 0 ? 8.2 : 7.6), z = k * (8 - BALCONY.w - STEP.out), w = STEP.w, c = k < 0 ? '#7a5f8c' : '#4f7f7a'; // prettier-ignore
      out.span([x - w / 2, 0, z - w / 2], [x + w / 2, 0.24, z + w / 2], W(tone(c, -0.2), { skip: 'y' }));
      out.span([x - w / 2 + 0.05, 0.24, z - w / 2 + 0.05], [x + w / 2 - 0.05, STEP.h - 0.2, z + w / 2 - 0.05], W(c, { skip: 'yY' })); // prettier-ignore
      out.span([x - w / 2, STEP.h - 0.2, z - w / 2], [x + w / 2, STEP.h, z + w / 2], W(tone(c, 0.12), { cap: tone(c, 0.35) }));
      out.hardBox([x, STEP.h / 2, z], [w, STEP.h, w], { s: 'stone' });
      for (let i = 0; i < 4; i++) out.in(x, 0, z, (i * PI) / 2, (q) => (flat(q, rect(-0.46, 0.42, 0.46, 1.82), w / 2 - 0.046, tone(c, -0.16)), mot(q, k < 0 ? 'owl' : 'lion', 0, k < 0 ? 0.56 : 0.74, k < 0 ? 1.1 : 0.7, w / 2 - 0.043, ['#ffe0b0', tone(c, 0.3), tone(c, -0.5)]))); // prettier-ignore
    }
  // banners over the balconies: each wing has its colour and its animal
  const B = [[-1, 0, 'spinner', '#b5463c', '#ffe0b0'], [1, 0, 'hippo', '#1f6f7a', '#ffd98a']]; // prettier-ignore
  for (const [s, z, n, c, k] of B) out.in(s * 11, 0, 0, (-s * PI) / 2, (q) => banner(q, z, U + 0.5, 1.6, 1.9, c, n, [k, tone(c, 0.35), tone(c, -0.4)], n === 'hippo' ? 0.5 : 0.8)); // prettier-ignore
  for (const [x, n, c, k] of [[-10.1, 'horse', '#5a3f86', '#ffd9a0'], [10.1, 'goose', '#1f6b5a', '#ffd98a'], [-6.2, 'lion', '#5a3f86', '#ffd9a0'], [6.2, 'owl', '#1f6b5a', '#ffd98a']]) out.in(x, 0, -5, 0, (q) => banner(q, 0, U + 0.5, 1.1, 1.5, c, n, [k, tone(c, 0.35), tone(c, -0.4)], 0.62)); // prettier-ignore
  // names of the wings on the walls beside their arches
  for (const [w, n] of [['w', 'greece'], ['e', 'egypt']]) onWall(out, 'hall', w, (q, a, b, X) => { for (const z of [6.4]) sign(q, n, X(z), 2.75, 0.02, 2.0, { board: '#fff1d6', edge: 0.04 }); }); // prettier-ignore
  onWall(out, 'hall', 'n', (q) => { sign(q, 'music', -8.9, 2.9, 0.02, 1.7, { board: '#fff1d6', edge: 0.04 }), sign(q, 'knights', 8.9, 2.9, 0.02, 1.7, { board: '#fff1d6', edge: 0.04 }); }); // prettier-ignore
  onWall(out, 'hall', 's', (q, a, b, X) => {
    sign(q, 'children', X(-10.7), 3.72, 0.02, 1.8, { board: '#fff1d6', edge: 0.04 }), sign(q, 'cafe', X(10), 3.72, 0.02, 1.5, { board: '#fff1d6', edge: 0.04 }); // prettier-ignore
    for (const [x, n] of [[-6.4, 'p1'], [-8.0, 'p3'], [6.2, 'p2'], [7.4, 'p4']]) sign(q, n, X(x), 1.75, 0.02, 0.86, { board: INK, edge: 0.05 });
  });
  // pictures on the upper floor
  onWall(out, 'hall', 's', (q, a, b, X) => { [[-7, 1.5, 1.1, 'hills'], [7, 1.5, 1.1, 'sea'], [12.6, 1.2, 1.5, 'flowers'], [-13, 0.9, 1.1, 'fruit']].forEach(([x, w, h, k], i) => painting(q, X(x), U + 1.75, w, h, k, i + 1)); }); // prettier-ignore
  onWall(out, 'hall', 'n', (q) => { [[-12.4, 1.4, 1.2, 'sea'], [-9.4, 1.9, 1.3, 'night'], [9.4, 1.9, 1.3, 'hills'], [12.4, 1.1, 1.4, 'cat']].forEach(([x, w, h, k], i) => painting(q, x, U + 1.75, w, h, k, i + 5)); }); // prettier-ignore
  bouquet(out, -13.1, 6.7, 3), bouquet(out, 13.1, 6.7, 8), bouquet(out, -7.65, -7.3, 5), bouquet(out, 7.65, -7.3, 11);
  out.in(13.68, 0, 5.52, -PI / 2, trolley);
  for (const s of [-1, 1]) for (const k of [-1, 1]) if (s > 0 || k < 0) bench(out, s * 8.1, k * 1.85, PI / 2, 1.7, '#c2374a'); // prettier-ignore
  bag(out, -8.1, 0.47, -1.8, '#3f8fd0'), bag(out, 8.05, 0.47, 2.3, '#ffc24a'), bag(out, 8.6, 0, 2.1, '#5fae7a', 0.9);
  coats(out), shop(out);
  // the balconies: a long runner, seats with their backs to the wall, a lamp on a foot, small bronze animals on posts
  for (const s of [-1, 1]) {
    const a = s < 0 ? -13.1 : 11.75, R = s < 0 ? '#2f6f78' : '#8f3a52'; // prettier-ignore
    floorOn(out, rect(a, -7.2, a + 1.35, 7.2), R, U + 0.005), [0.08, 1.2].forEach((x) => floorOn(out, rect(a + x, -7.1, a + x + 0.07, 7.1), '#ffd98a', U + 0.008));
    for (let i = 0; i < 9; i++) floorOn(out, [[a + 0.675, -6.7 + i * 1.6], [a + 0.93, -6.4 + i * 1.6], [a + 0.675, -6.1 + i * 1.6], [a + 0.42, -6.4 + i * 1.6]], tone(R, 0.3), U + 0.008); // prettier-ignore
    for (const x of [6.6, 9.2]) floorOn(out, rect(s * x - 1.0, 5.75, s * x + 1.0, 7.1), i2(x) ? '#c98a5a' : '#8f5a5e', U + 0.005), floorOn(out, rect(s * x - 0.86, 5.88, s * x + 0.86, 6.97), i2(x) ? '#a8623f' : '#73465a', U + 0.008); // prettier-ignore
    bench(out, s * 9.2, 7.55, 0, 1.7, '#c2374a', { y: U });
    lampOn(out, s * 10.45, U, 7.5), lampOn(out, s * 13.55, U, -7.5);
    for (const z of [-4.2, 4.2]) if (s > 0) { const h = U + 2.6; out.span([13.55, h - 0.1, z - 0.2], [14, h, z + 0.2], W('#6a4862', { cap: '#8d6a7c' })), catStatue(out, 13.74, h, z, -PI / 2, 0.55, z < 0 ? '#c98a3a' : '#3f6f6a'); } // prettier-ignore
  }
}
/** the coats: a dark corner full of colours, a counter, a bell */
function coats(out) {
  out.in(-14, 0, -6.35, PI / 2, (q) => {
    // x: along the wall, z: into the room
    q.span([-1.55, 0, 0], [1.55, 3.5, 0.035], W('#3a2850', { skip: 'zy' })), q.span([-1.6, 3.5, 0], [1.6, 3.66, 1.75], W('#5a3a68')); // prettier-ignore
    q.span([-1.6, 0, 0], [-1.52, 3.5, 1.7], W('#4a3060', { skip: 'y' }));
    for (const [y, z] of [[2.0, 0.42], [3.2, 0.42]]) q.rod([-1.5, y, z], [1.5, y, z], 0.02, { m: 'metal', c: GOLD, s: null, seg: 6 });
    const K = ['#e8443f', '#2f6f88', '#ffc24a', '#6a4f9a', '#3f8f6f', '#fff1d6', '#c9563f', '#2f3f7f', '#e8447a', '#8a5a3c', '#5fae9a', '#d8a868', '#394a78'], r = dice(4); // prettier-ignore
    for (const [y, l, n] of [[1.86, 0.95, 16], [3.06, 0.72, 14]]) for (let i = 0; i < n; i++) coat(q, -1.36 + (i * 2.72) / (n - 1), y, 0.42, K[(i * 5 + (y > 2 ? 3 : 0)) % 13], l * (0.8 + r() * 0.2)); // prettier-ignore
    q.span([-1.57, 0, 1.28], [1.3, 0.98, 1.72], W('#7a3a48', { skip: 'y' })), q.span([-1.64, 0.98, 1.22], [1.34, 1.05, 1.78], W('#c98a52', { cap: '#e8b27a' })); // prettier-ignore
    for (let i = 0; i < 4; i++) flat(q, rect(-1.45 + i * 0.7, 0.18, -0.87 + i * 0.7, 0.84), 1.723, '#93485a');
    q.hardBox([-0.15, 0.52, 1.5], [2.98, 1.05, 0.56], { s: 'wood' }), q.hardBox([0, 1.75, 0.45], [3.1, 3.5, 0.9], { s: 'cloth' }), q.hardBox([0, 3.58, 0.875], [3.2, 0.16, 1.75], { s: 'wood' }), q.hardBox([-1.56, 1.75, 0.85], [0.08, 3.5, 1.7], { s: 'wood' }); // prettier-ignore
    // hats, a bell, numbers on hooks, an umbrella someone forgot
    for (const [x, c] of [[-1.1, '#e8443f'], [-0.66, '#2f3f7f']]) q.lathe([x, 1.05, 1.5], [[0.19, 0], [0.19, 0.02], [0.11, 0.03], [0.1, 0.13], [0, 0.15]], W(c, { seg: 12 })); // prettier-ignore
    q.lathe([0.85, 1.05, 1.55], [[0.075, 0], [0.075, 0.015], [0.06, 0.05], [0.02, 0.075], [0, 0.09]], { m: 'metal', c: GOLD, s: null, seg: 10 }); // prettier-ignore
    q.rod([1.42, 0, 1.55], [1.44, 0.86, 1.5], 0.03, W('#e8443f', { seg: 6 }));
    sign(q, 'coats', 0, 3.42, 1.72, 1.5, { board: '#4a2a5a', edge: 0.06 });
    for (const x of [-0.8, 0.8]) hanging(q, x, 2.72, 3.5, 1.35, '#ffd98a', 0.8);
    pool(q, 0, 0.012, 2.1, 1.3, 0.6, { c: '#ffc070', a: 0.34 });
  });
}
/** the little shop: a stand with a striped roof, full to the top */
function shop(out) {
  out.in(13.95, 0, -6.4, -PI / 2, (q) => {
    const w = 1.42;
    q.span([-w, 0, 0], [w, 2.9, 0.03], W('#7a2f48', { skip: 'zy' }));
    for (const s of [-1, 1]) q.span([s * w - 0.05, 0, 0], [s * w + 0.05, 2.75, 1.16], W('#8f3a50', { skip: 'y' }));
    q.in(0, 0.95, 0.62, 0, (e) => inside(e, -w + 0.05, w - 0.05, 1.75, 0.58, '#ffb45e'));
    q.span([-w + 0.05, 0, 0.62], [w - 0.05, 0.95, 1.15], W('#b8354a', { skip: 'y', cap: '#ffd98a' })), q.span([-w - 0.06, 0.92, 0.58], [w + 0.06, 0.98, 1.24], W('#ffd98a')); // prettier-ignore
    for (let i = 0; i < 5; i++) flat(q, rect(-w + 0.08 + i * 0.55, 0.14, -w + 0.55 + i * 0.55, 0.84), 1.164, i % 2 ? '#fff1d6' : '#d8566a'), mot(q, ['top', 'hippo', 'cat', 'owl', 'top'][i], -w + 0.315 + i * 0.55, 0.32, [0.36, 0.26, 0.36, 0.36, 0.36][i], 1.168, i % 2 ? ['#2f9fd6', '#1f74a8', INK] : ['#fff1d6', '#ffd56b', INK]); // prettier-ignore
    [[0.99, 'ttbjot'], [1.46, 'bkbsbt'], [1.95, 'jobvkb'], [2.38, 'sbtbkj']].forEach(([y, s], i) => (i && shelf(q, -w + 0.05, w - 0.05, y, 0.1, 0.3, '#a8483f'), goods(q, -w + 0.1, w - 0.08, y, 0.24, s, { seed: i * 3 + 2, k: 1.05 }))); // prettier-ignore
    // what lies on the counter: tops in a tray, cards, a jar of pencils
    goods(q, -w + 0.12, w - 0.5, 0.985, 0.95, 'tbt_so', { seed: 9, k: 0.9 });
    q.lathe([w - 0.28, 0.98, 0.95], [[0.07, 0], [0.08, 0.17]], W('#2f8f8a', { seg: 10 })), [0, 1, 2, 3, 4].forEach((i) => q.rod([w - 0.28 + (i - 2) * 0.018, 1.0, 0.95], [w - 0.28 + (i - 2) * 0.045, 1.3 + (i % 2) * 0.04, 0.95 + (i % 3) * 0.02], 0.008, { m: 'thin', c: TOYS[i], s: null, seg: 4 })); // prettier-ignore
    striped(q, -w - 0.12, w + 0.12, 2.95, 0.34, 1.75, ['#e8443f', '#fff1d6'], { w: 0.3 });
    sign(q, 'shop', 0, 3.28, 0.05, 2.5, { board: '#b8354a', edge: 0.07 });
    q.hardBox([0, 0.5, 0.9], [w * 2 + 0.1, 1.0, 0.6], { s: 'wood' }), q.hardBox([0, 1.5, 0.3], [w * 2 + 0.1, 3.0, 0.62], { s: 'wood' }); // prettier-ignore
    pool(q, 0, 0.012, 1.8, 1.5, 0.7, { c: '#ffc070', a: 0.36 });
  });
  // a rack of cards that turns
  out.in(11.7, 0, -7.45, 0.4, (q) => {
    q.lathe([0, 0, 0], [[0.26, 0], [0.24, 0.05], [0.03, 0.09], [0.03, 1.75], [0.07, 1.8], [0, 1.86]], W(C.iron, { seg: 10 }));
    for (let k = 0; k < 4; k++) q.in(0, 0, 0, (k * PI) / 2, (e) => { for (let j = 0; j < 5; j++) e.span([-0.14, 0.4 + j * 0.27, 0.14], [0.14, 0.61 + j * 0.27, 0.165], W(['#ffd56b', '#2f9fd6', '#e8443f', '#5fae7a', '#fff1d6', '#8a6fc8'][(j * 2 + k) % 6])), mot(e, ['top', 'cat', 'goose', 'flower', 'owl', 'star'][(j + k * 2) % 6], 0, 0.43 + j * 0.27, 0.14, 0.168, ['#fffaf0', INK, INK]); }); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.9, 0), r: 0.22, h: 0.9 }, { s: 'metal' });
  });
}
export function stairThings(out) {
  const { w, z, n, rise, go, rest, top } = STAIR,
    R = '#b8354a',
    r = ROOMS.stairs;
  // the runner, step by step, and rods of brass that hold it
  for (const [f, y] of [[z, 0], [z - go * n - rest, rise * n]])
    for (let i = 0; i < n; i++) {
      const a = f - go * i, h = y + rise * (i + 1); // prettier-ignore
      out.poly([[-1.25, h - rise, a + 0.006], [1.25, h - rise, a + 0.006], [1.25, h, a + 0.006], [-1.25, h, a + 0.006]], { m: 'mark', c: tone(R, -0.16), s: null }); // prettier-ignore
      floorOn(out, rect(-1.25, a - go, 1.25, a + 0.006), R, h + 0.005);
      if (i % 2 === 0) out.rod([-1.4, h - rise + 0.02, a + 0.016], [1.4, h - rise + 0.02, a + 0.016], 0.011, { m: 'thin', c: '#ffd98a', s: null, seg: 4 }); // prettier-ignore
      for (const x of [-1.13, 1.03]) floorOn(out, rect(x, a - go, x + 0.1, a + 0.006), '#ffd98a', h + 0.008);
    }
  floorOn(out, rect(-1.25, z - go * n - rest, 1.25, z - go * n), R, rise * n + 0.005), floorOn(out, rect(-1.25, r.z0, 1.25, top), R, U + 0.005), floorOn(out, rect(-1.25, z, 1.25, -9), R, 0.0075); // prettier-ignore
  // lamps of brass at the foot, the landing, the top
  for (const s of [-1, 1])
    for (const [a, y] of [[z - 0.1, 0.62], [z - go * n - rest / 2, rise * n + 0.62]]) {
      const x = s * (w + 0.15); // prettier-ignore
      out.lathe([x, y, a], [[0.14, 0], [0.12, 0.08], [0.03, 0.16], [0.03, 0.95], [0.07, 1.0]], { m: 'metal', c: GOLD, s: null, seg: 10 }), out.ball([x, y + 1.17, a], 0.18, { m: 'glow', c: '#ffe9b0', s: null, seg: 14, rings: 10 }); // prettier-ignore
    }
  // down in the side halls: lit boxes in the flank of the stairs, pictures and a bench on the other side
  for (const s of [-1, 1]) {
    out.in(s * (w + 0.3), 0, -20.0, (s * PI) / 2, (q) => niche(q, 0, 0.95, 2.6, 1.3, 0.3, '#e0a35a', (e, f, d) => { [-0.95, -0.35, 0.3, 0.92].forEach((x, i) => (i % 2 ? catStatue(e, x, f, d + 0.02, 0, 0.5, '#5a3f86') : e.lathe([x, f, d], [[0.05, 0], [0.13, 0.16], [0.1, 0.34], [0.05, 0.42], [0.08, 0.5]], { m: 'glow', c: ['#e8443f', '#2f9fa0'][i / 2], s: null, seg: 12 }))); }, { frame: '#6a2f48' })); // prettier-ignore
    onWall(out, 'stairs', s < 0 ? 'w' : 'e', (q, a, b, X) => {
      painting(q, X(-10.9), 1.9, 1.7, 1.25, s < 0 ? 'top' : 'night', 11 + s), painting(q, X(-19.2), 1.9, 2.2, 1.4, s < 0 ? 'sea' : 'flowers', 14 + s);
      painting(q, X(-11.6), U + 1.75, 1.9, 1.35, s < 0 ? 'cat' : 'fruit', 17 + s), painting(q, X(-18.2), U + 1.8, 2.0, 1.45, s < 0 ? 'hills' : 'top', 20 + s), painting(q, X(-21.8), U + 1.7, 1.2, 1.5, s < 0 ? 'flowers' : 'cat', 23 + s); // prettier-ignore
    });
    pot(out, s * 6.5, -23.4, { r: 0.24, h: 0.42, c: '#2f6f88', y: U, s: null }), bunch(out, s * 6.5, U + 0.3, -23.4, '#ff7a59', { pot: 0, r: 0.24, up: 0.5, k: 1.7, n: 11, c2: '#ffd56b', kind: 'big' }); // prettier-ignore
  }
  onWall(out, 'stairs', 'n', (q) => { sign(q, 'music', 0, U + 3.98, 0.02, 1.9, { board: '#fff1d6', edge: 0.04 }); for (const s of [-1, 1]) sign(q, 'knights', s * 5.5, 3.62, 0.02, 1.7, { board: '#fff1d6', edge: 0.04 }), sign(q, 'ways', s * 6.25, U + 1.6, 0.02, 0.85, { board: GOLD, edge: 0.05 }); }); // prettier-ignore
}
export function entryThings(out) {
  const r = ROOMS.entry;
  floorOn(out, rect(-1.25, 8.99, 1.25, r.z1 - 0.3), '#b8354a', 0.0075), [-1.12, 1.02].forEach((x) => floorOn(out, rect(x, 8.99, x + 0.1, r.z1 - 0.3), '#ffd98a', 0.0112)); // prettier-ignore
  slabs(out, [r.x0 + 0.3, r.z0, r.x1 - 0.3, r.z1 - 0.2], 1.2, C.lime2, { checks: 1, c2: '#efe0c8', skip: (x) => abs(x) < 1.0 });
  // the desk where one asks: maps in three colours, flowers, a lamp
  out.in(-3.5, 0, 12.2, PI / 2, (q) => {
    q.span([-1.3, 0, -0.35], [1.3, 1.0, 0.35], W(GREEN, { skip: 'y' })), q.span([-1.38, 1.0, -0.42], [1.38, 1.07, 0.46], W('#c98a52', { cap: '#e8b27a' })), q.hardBox([0, 0.53, 0], [2.76, 1.07, 0.86], { s: 'wood' }); // prettier-ignore
    for (let i = 0; i < 3; i++) flat(q, rect(-1.16 + i * 0.8, 0.14, -0.44 + i * 0.8, 0.88), 0.353, tone(GREEN, 0.18));
    sign(q, 'ask', 0, 0.52, 0.36, 1.3);
    ['#e8443f', '#ffc24a', '#2f9fd6'].forEach((c, i) => [0, 1, 2].forEach((k) => q.box([0.4 + i * 0.27, 1.08 + k * 0.012, 0.16], [0.18, 0.012, 0.26], W(tone(c, k * 0.1), { yaw: k * 0.08 })))); // prettier-ignore
    bunch(q, -1.0, 1.07, 0, '#ffd56b', { h: 0.26, pot: '#fff1d6', c2: '#ff7a59', k: 1.4 });
    q.lathe([-0.45, 1.07, 0], [[0.1, 0], [0.1, 0.02], [0.015, 0.05], [0.015, 0.36]], { m: 'metal', c: GOLD, s: null, seg: 10 }), q.lathe([-0.45, 1.38, 0], [[0.17, 0], [0.09, 0.17]], { m: 'glow', c: '#ffdf9a', s: null, seg: 12 }); // prettier-ignore
  });
  // on the other side: umbrellas, and what is where
  out.in(4.95, 0, 11.2, -PI / 2, (q) => sign(q, 'ways', 0, 1.75, 0.02, 1.3, { board: GOLD, edge: 0.06 }));
  out.hard({ t: 'cyl', c: out.P(4.3, 0.275, 12.8), r: 0.24, h: 0.275 }, { s: 'wood' }), out.lathe([4.3, 0, 12.8], [[0.22, 0], [0.26, 0.55], [0.22, 0.55]], W('#5a3a68', { seg: 12 })), ['#e8443f', '#ffc24a', '#2f3f7f', '#5fae7a'].forEach((c, i) => out.rod([4.3 + (i - 1.5) * 0.06, 0.05, 12.8], [4.3 + (i - 1.5) * 0.17, 0.92, 12.76 + (i % 2) * 0.1], 0.03, W(c, { seg: 6 }))); // prettier-ignore
  palm(out, 4.3, 14.2, 0, 1.3), palm(out, -4.3, 14.3, 0, 1.3);
  rope(out, [[2.0, 11.0], [2.0, 13.0]]), rope(out, [[-1.9, 11.0], [-1.9, 13.0]]);
  // the lamp of the entry: a ring of brass with twelve lights
  out.rod([0, 6.2, 12.6], [0, 8.2, 12.6], 0.02, W(C.iron, { seg: 5 }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI, p = (t, y = 6.0) => [cos(t) * 1.05, y, 12.6 + sin(t) * 1.05]; out.rod(p(a), p(b), 0.03, { m: 'metal', c: GOLD, s: null, seg: 6, open: 1 }), out.ball(p(a, 6.13), 0.085, { m: 'glow', c: '#fff0c0', s: null, seg: 8, rings: 6 }); if (i % 3 === 0) out.rod(p(a), [0, 6.9, 12.6], 0.012, W(GOLD, { seg: 4 })); } // prettier-ignore
}
export function cafeThings(out) {
  const r = ROOMS.cafe,
    h = r.h;
  slabs(out, [r.x0, r.z0, r.x1, r.z1], 0.8, '#a8584a', { checks: 1, c2: '#f4dcb4' });
  // the counter by the east wall: cakes under glass, a machine that hisses, shelves up to the ceiling
  out.in(14, 0, 11.6, -PI / 2, (q) => {
    q.span([-1.9, 0, 0], [1.9, 3.4, 0.03], W('#5a2a44', { skip: 'zy' }));
    q.span([-1.8, 0.95, 0.03], [1.8, 1.0, 0.42], W('#c98a52')), q.span([-1.8, 0, 0.03], [1.8, 0.95, 0.4], W('#7a3a48', { skip: 'y' }));
    for (const [y, s] of [[1.75, 'jvojjv'], [2.28, 'bjbsjo']]) shelf(q, -1.75, 1.75, y, 0.04, 0.24, '#a8483f'), goods(q, -1.7, 1.7, y, 0.14, s, { seed: y * 5 }); // prettier-ignore
    q.span([0.5, 1.0, 0.06], [1.4, 1.55, 0.4], { m: 'metal', c: '#d98a5a', s: null }), q.lathe([0.95, 1.55, 0.23], [[0.2, 0], [0.16, 0.12], [0, 0.2]], { m: 'metal', c: '#e0a848', s: null, seg: 12 }), q.span([0.62, 1.12, 0.4], [1.28, 1.2, 0.5], W(INK)); // prettier-ignore
    goods(q, -1.7, 0.3, 1.0, 0.22, 'jbvo', { seed: 8 });
    // the front counter
    q.span([-1.75, 0, 1.05], [1.75, 0.92, 1.55], W('#2f6f6a', { skip: 'y' })), q.span([-1.82, 0.92, 1.0], [1.82, 0.99, 1.62], W('#ffe9c0')), q.hardBox([0, 0.5, 1.3], [3.64, 1.0, 0.62], { s: 'wood' }), q.hardBox([0, 0.5, 0.2], [3.7, 1.0, 0.42], { s: 'wood' }), q.hardBox([0, 1.77, 0.13], [3.7, 1.54, 0.26], { s: 'wood' }), q.hardBox([0, 1.7, 0.015], [3.8, 3.4, 0.03], { s: 'wood' }); // prettier-ignore
    for (let i = 0; i < 6; i++) flat(q, rect(-1.68 + i * 0.57, 0.12, -1.18 + i * 0.57, 0.82), 1.553, i % 2 ? '#3f8a80' : '#24584f');
    for (const [x, c, k] of [[-1.35, '#e8447a', 0.15], [-0.85, '#8a5a3c', 0.17], [-0.32, '#ffd56b', 0.14]]) cake(q, x, 0.99, 1.3, c, k);
    q.span([-1.66, 0.99, 1.06], [-0.05, 1.34, 1.54], { m: 'pane', c: '#e6f6fb', s: null, skip: 'yY' }), q.span([-1.68, 1.34, 1.04], [-0.03, 1.37, 1.56], W('#c98a3a')); // prettier-ignore
    for (let i = 0; i < 5; i++) q.lathe([0.42 + i * 0.13, 0.99, 1.28 + (i % 2) * 0.1], [[0.035, 0], [0.05, 0.09], [0.042, 0.09]], W(TOYS[i], { seg: 9 }));
    sign(q, 'menu', 0, 2.95, 0.05, 1.0, { board: '#c98a52', edge: 0.05 });
    for (const x of [-1.2, 0, 1.2]) hanging(q, x, 2.35, h, 1.3, '#ffd98a', 1.1, { c: '#e8443f' });
  });
  for (const [x, z, a] of TABLES) {
    table(out, x, z, { r: 0.42, c: '#fff6e6', foot: '#5a3a48' });
    chair(out, x + cos(a) * 0.78, z - sin(a) * 0.78, -PI / 2 + a, { c: '#e8443f', frame: '#7a3a48' }), chair(out, x - cos(a) * 0.78, z + sin(a) * 0.78, PI / 2 + a, { c: '#2f8f8a', frame: '#7a3a48' }); // prettier-ignore
    bunch(out, x, 0.73, z, '#ffd56b', { h: 0.12, r: 0.045, n: 4, up: 0.14, k: 0.8, pot: '#3f6fa8' });
    out.lathe([x + 0.2, 0.73, z + 0.1], [[0.085, 0], [0.09, 0.012], [0, 0.013]], W('#fffaf0', { seg: 12 })), out.lathe([x + 0.2, 0.743, z + 0.1], [[0.03, 0], [0.045, 0.06]], W('#e8443f', { seg: 10 })); // prettier-ignore
    hanging(out, x, 2.4, h, z, '#ffd98a', 1.2, { c: '#2f6f6a' });
  }
  onWall(out, 'cafe', 'w', (q, a, b, X) => { painting(q, X(11.2), 1.95, 1.5, 1.1, 'fruit', 31), painting(q, X(13.2), 2.0, 1.0, 1.3, 'cat', 32), painting(q, X(15.2), 1.95, 1.5, 1.1, 'flowers', 33); }); // prettier-ignore
  palm(out, 13.3, 16.3);
}
/** Desmond's trolley, its long side to the wall: a sack, cloths, bottles, two mops and a bucket on wheels. Local: the wall is at -z */
function trolley(q) {
  const T = '#2f8f8a', R = '#e8443f', wood = '#d9a066'; // prettier-ignore
  for (const [x, z] of [[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.2], [0.36, 0.2]]) q.rod([x, 0.06, z - 0.02], [x, 0.06, z + 0.02], 0.06, W(INK, { seg: 9 })); // prettier-ignore
  q.span([-0.44, 0.12, -0.27], [0.44, 0.18, 0.27], W(tone(T, -0.15), { cap: T }));
  for (const [x, z] of [[-0.42, -0.25], [0.42, -0.25], [-0.42, 0.25], [0.42, 0.25]]) q.rod([x, 0.18, z], [x, 0.98, z], 0.014, { m: 'metal', c: GOLD, s: null, seg: 6 }); // prettier-ignore
  // the sack for paper, open at the top
  q.lathe([-0.22, 0.18, 0], [[0.17, 0], [0.2, 0.3, '#ffcf5a'], [0.18, 0.66], [0.2, 0.7, '#fff1c0'], [0.17, 0.7, '#a86a28'], [0, 0.56, '#7a4a28']], W('#f0b03a', { seg: 11 })); // prettier-ignore
  // two shelves with cloths, brushes, bottles
  for (const y of [0.52, 0.84]) q.span([0.0, y, -0.26], [0.43, y + 0.025, 0.26], W(tone(T, -0.1), { cap: tone(T, 0.2) }));
  for (const [x, z, c, w] of [[0.12, 0.12, '#fff1dc', 0.1], [0.32, 0.12, '#f7a8b8', 0.08]]) for (let i = 0; i < 3; i++) q.span([x - w, 0.547 + i * 0.05, z - 0.11], [x + w, 0.592 + i * 0.05, z + 0.11], W(tone(c, -i * 0.08))); // prettier-ignore
  for (const [x, z, c] of [[0.08, 0.14, '#3f6fd8'], [0.2, 0.16, '#ff8f3e'], [0.32, 0.13, '#6fbf5a'], [0.14, -0.06, '#e8447a']]) q.lathe([x, 0.868, z], [[0.042, 0], [0.042, 0.13], [0.014, 0.17, '#fff6e6'], [0.014, 0.2, '#fff6e6'], [0.026, 0.205, R], [0.02, 0.24, R], [0, 0.24, R]], W(c, { seg: 8 })); // prettier-ignore
  q.lathe([0.32, 0.868, -0.1], [[0.07, 0], [0.085, 0.13], [0.07, 0.13, tone(wood, -0.3)], [0, 0.06, INK]], W(wood, { seg: 9 }));
  // mops, heads up, leaning on the wall side
  for (const [x, a, c] of [[-0.3, -0.05, R], [0.1, 0.07, '#fff1dc']]) {
    q.rod([x, 0.2, -0.24], [x + a, 1.42, -0.27], 0.014, W(wood, { seg: 6 }));
    for (let i = 0; i < 5; i++) q.rod([x + a, 1.42, -0.27], [x + a + (i - 2) * 0.055, 1.16 + abs(i - 2) * 0.03, -0.2], 0.026, W(tone(c, i % 2 ? -0.12 : 0), { seg: 5, r2: 0.016 })); // prettier-ignore
  }
  q.hardBox([0, 0.5, -0.02], [0.9, 1.0, 0.6], { s: 'metal' });
  // the bucket fills the gap to the flowers: nobody shall slip in there
  q.lathe([0.62, 0.05, 0], [[0.12, 0], [0.16, 0.3], [0.14, 0.3, '#e0a030'], [0, 0.22, '#8fd0dc']], W('#ffc83f', { seg: 12 }));
  q.hard({ t: 'cyl', c: q.P(0.62, 0.18, -0.08), r: 0.2, h: 0.18 }, { s: 'metal' });
}
/** a cake on its foot, one slice gone */
function cake(q, x, y, z, c, r) {
  q.lathe([x, y, z], [[r * 0.6, 0], [r * 0.2, 0.03], [r * 0.2, 0.08], [r * 1.2, 0.1], [r * 1.2, 0.115], [0, 0.116]], W('#fffaf0', { seg: 14 })); // prettier-ignore
  q.lathe([x, y + 0.117, z], [[r, 0], [r, 0.05, tone(c, -0.2)], [r, 0.06, '#fff1d6'], [r, 0.12, c], [r * 0.9, 0.14], [0, 0.14]], W(c, { seg: 16 })); // prettier-ignore
  for (let i = 0; i < 7; i++) q.ball([x + cos(i * 0.9) * r * 0.7, y + 0.27, z + sin(i * 0.9) * r * 0.7], 0.018, W(i % 2 ? '#fff6e6' : '#e8443f', { seg: 6, rings: 4 })); // prettier-ignore
}
