// The land side: the low wall, the car park right behind it, the highway, the hut, the van, the boat house, the bus stop, the stall with the kites.
import { HUE, tone, dice, beam, flat, rect, disc, counter, floorOn, cloth, holdOn, topPic } from '../kit/draw.js'; // prettier-ignore
import { shell, boardsOn, stairs, surround, railing } from '../kit/build.js';
import { C } from './look.js';
import { TOP, WALL, IN, REAR } from './plan.js';
import { board } from './beach.js';
import { sign } from './signs.js';
import { workshop, painted } from './shack.js';
import { postsOf, sleepers, swell } from './paintings.js';
import { smooth } from '../kit/signs.js';
const { PI, sin, cos, abs, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the low wall of pale concrete, the car park right behind it, the highway, its poles and wires */
export function road(out) {
  const X = 90,
    y = TOP + 0.006,
    H = TOP + 0.6,
    gaps = [[11.15, 14.65], [19.2, 20.95]]; // prettier-ignore
  // everything behind the wall is one level plate
  out.span([-X, -0.6, WALL], [X, TOP, 38.2], { m: 'ground', c: C.lot, s: 'ground', skip: 'XxyZ' });
  // the wall: long slabs between posts that are a little wider and higher
  const part = (x0, x1, hard = 1) => {
    out.span([x0, -0.4, WALL - 0.02], [x1, H, WALL + 0.24], { m: 'wall', c: C.wall, cap: tone(C.wall, 0.3), s: hard ? 'stone' : null, skip: 'y' }); // prettier-ignore
    // on the beach side a post stands where one painted slab ends and the next begins, never before a picture
    for (const x of postsOf(x0, x1)) {
      beam(out, [x - 0.17, -0.3, WALL - 0.08], [x + 0.17, H + 0.07, WALL + 0.3], tone(C.wall, 0.14), { cap: tone(C.wall, 0.35), skip: 'y' }); // prettier-ignore
    }
  };
  part(-60, -20.95, 0), part(20.95, 88, 0);
  swell(out, 20.95, 88);
  // nobody steps round the end of the rail, and east of it the same rail runs on along the top of the wall: too high to climb from the beach
  out.hardBox([-23, TOP + 0.5, WALL + 0.11], [4.1, 1.2, 0.26], { s: 'stone' });
  railing(out, 20.98, 50, H, WALL + 0.11, { c: C.teal, h: 1.1, pitch: 0.42, solid: 0 });
  out.hardBox([35.48, TOP + 0.8, WALL + 0.11], [29.06, 1.8, 0.26], { s: 'metal' });
  let x = -20.95;
  for (const [a, b] of gaps) part(x, a), (x = b);
  // broken plates set into the wall where everybody comes past: a sea of them, and fish that swim to the steps
  const r = dice(27),
    frieze = (x0, x1) =>
      out.in(0, 0, WALL + 0.24, 0, (q) => {
        const n = Math.round((x1 - x0) / 0.17), P = []; // prettier-ignore
        for (let j = 0; j < 5; j++) P.push(Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (i % n ? r.in(-0.045, 0.045) : 0), TOP + 0.08 + j * 0.108 + (j % 4 ? r.in(-0.022, 0.022) : 0)])); // prettier-ignore
        for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
          const m = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]], cx = m.reduce((a, p) => a + p[0], 0) / 4, cy = m.reduce((a, p) => a + p[1], 0) / 4; // prettier-ignore
          const wave = cy < TOP + 0.24 + 0.07 * sin(cx * 4), f = ((cx + 100) % 1.5) - 0.75, fish = hypot(f / 0.36, (cy - TOP - 0.34) / 0.13) < 1 || (f > 0.3 && f < 0.52 && abs(cy - TOP - 0.34) < (f - 0.24) * 0.6); // prettier-ignore
          const c = fish ? r.of([HUE.red, '#ff8a5a', '#ffc93f']) : wave ? r.of(['#23688f', '#2f8fb0', '#3f5fa8']) : r.of(['#8fd6d0', '#bfe6de', '#fff3e0', '#6fc4c8']);
          flat(q, m.map(([a, b]) => [cx + (a - cx) * 0.88, cy + (b - cy) * 0.86]), 0.008, c);
        } // prettier-ignore
      });
  frieze(14.84, 18.95), frieze(8.1, 10.95);
  // A timber sign over the mosaic, facing the arriving players across the lot.
  out.in(9.58, H, WALL + 0.08, 0, (q) => {
    for (const x of [-1.36, 1.36]) {
      q.box([x, 1.296, 0], [0.17, 2.7, 0.16], { ...W(C.wood2), s: 'wood' });
      q.box([x, 2.67, 0], [0.21, 0.06, 0.21], W(C.wood));
    }
    sign(q, 'zuma', 0, 2.12, 0.083, 3.04, { board: C.deck3, edge: 0.05, s: 'board' });
    q.in(0, 0, 0, PI, (b) => sign(b, 'bye', 0, 2.12, 0.081, 3.04, { board: C.deck3, t: 0.04, edge: 0.05 }));
  });
  // Route 1 runs between the beach and the hills. Looking inland, northbound is left.
  out.in(8.35, TOP, 30.67, PI, (q) => {
    for (const x of [-1.61, 1.61]) q.box([x, 1.75, 0], [0.12, 3.5, 0.12], W('#859294'));
    sign(q, 'pch', 0, 2.97, 0.069, 4.46, { board: C.white, edge: 0.03 });
  });
  // a walk along the wall, the bays, their lines
  floorOn(out, rect(-X, WALL + 0.24, X, WALL + 1.1), '#d8c9b8', y);
  // a strip of dry ground, then the highway
  for (const [a, b] of [[-X, IN[0] - 0.35], [IN[1] + 0.35, X]]) floorOn(out, rect(a, REAR, b, 31.2), C.hill3, y); // prettier-ignore
  floorOn(out, rect(-X, 31.2, X, 37.6), C.road, y);
  floorOn(out, rect(-X, 31.45, X, 31.58), C.white, y + 0.005);
  for (const z of [34.2, 34.42]) floorOn(out, rect(-X, z, X, z + 0.11), '#ffc93f', y + 0.005);
  floorOn(out, rect(-X, 37.2, X, 37.33), C.white, y + 0.005);
}
/** wooden poles along the highway with their wires: one sees them from everywhere on this beach */
export function poles(out) {
  const L = [-66, -40, -14, 12, 38, 64, 90];
  L.forEach((x, i) => {
    out.rod([x, TOP, 30.5], [x, 9.6, 30.5], 0.14, W('#8a6656', { r2: 0.1, seg: 7 }));
    for (const y of [9.1, 8.3]) beam(out, [x - 0.07, y, 30.5 - 1.1], [x + 0.07, y + 0.13, 30.5 + 1.1], '#7a584e');
    if (!i) return;
    for (const [y, z] of [[9.28, -1], [9.28, 1], [8.48, -1], [8.48, 1]]) {
      const a = L[i - 1],
        p = (t) => [a + (x - a) * t, y - 0.75 * 4 * t * (1 - t), 30.5 + z];
      for (let k = 0; k < 6; k++) out.rod(p(k / 6), p((k + 1) / 6), 0.018, { m: 'thin', c: '#5f5268', s: null, seg: 4, open: 1 }); // prettier-ignore
    }
  });
}
/** the roof all buildings of this beach have: two very low slopes of red-brown tiles that reach over the walls. One can run on it */
export function lowRoof(out, w, h, d, k = 0.42) {
  const a = w / 2 + 0.35,
    z0 = -d - 0.2,
    z1 = 0.4,
    m = (z0 + z1) / 2,
    y = h - 0.02;
  out.poly([[-a, y, z1], [a, y, z1], [a, y + k, m], [-a, y + k, m]], { m: 'wall', c: C.tile, s: 'tiles' });
  out.poly([[a, y, z0], [-a, y, z0], [-a, y + k, m], [a, y + k, m]], { m: 'wall', c: tone(C.tile, -0.06), s: 'tiles' });
  for (const s of [-1, 1]) out.poly([[s * a, y, s * (z1 - m) + m], [s * a, y, -s * (z1 - m) + m], [s * a, y + k, m]], W(tone(C.tile, 0.2))); // prettier-ignore
  beam(out, [-a, y - 0.14, z0], [a, y, z1], '#7f4a44');
  for (const [z, r] of [[z1, 0], [z0, PI]]) out.in(0, 0, z, r, (q) => (beam(q, [-a - 0.02, y - 0.16, -0.05], [a + 0.02, y + 0.03, 0.03], '#8f5248'), holdOn(q, -a + 0.1, a - 0.1, y + 0.02, 0.03))); // prettier-ignore
  // rows of tiles
  for (let i = 1; i < 5; i++) for (const s of [1, -1]) {
    const t = i / 5, z = s > 0 ? z1 + (m - z1) * t : z0 + (m - z0) * t; // prettier-ignore
    out.poly([[-a, y + k * t + 0.006, z + 0.02], [a, y + k * t + 0.006, z + 0.02], [a, y + k * t + 0.006, z - 0.02], [-a, y + k * t + 0.006, z - 0.02]], { m: 'mark', c: '#94503f', s: null }); // prettier-ignore
  } // prettier-ignore
}
/** the shed of the boats: grey boards, a roof one can run along, a whale all along its western wall */
export function shed(out, [w, h, d]) {
  const a = w / 2,
    door = [-1.35, 0, 1.35, 2.35];
  shell(out, w, h, d, { c: '#efe3cf', side: '#7fc4d6', parapet: 0, top: C.tile, rooms: [[door[0], door[2], door[3], 3.05]], depth: 0.2, inner: C.grey, s: 'shed' }); // prettier-ignore
  workshop(out, door[0], door[2], door[3]);
  for (const s of [-1, 1]) out.in(s * 1.36, 0, 0.05, s > 0 ? 0 : PI, (q) => q.in(0, 0, 0, s > 0 ? -0.55 : 0.55, (p) => (boardsOn(p, 0, 0, 1.3, 2.33, 0.06, C.teal, { up: 1, n: 6 }), p.hardBox([0.65, 1.17, 0.03], [1.3, 2.33, 0.08], { s: 'wood' })))); // prettier-ignore
  // the door that stands open towards the steps has a wave painted on it
  out.in(1.36, 0, 0.05, 0, (q) => q.in(0, 0, 0, -0.55, (p) => p.in(0, 0.05, 0.075, 0, (o) => painted(o, 1.3, 2.2, 0))));
  surround(out, door, 0.13, C.white);
  for (let i = 1; i < 14; i++) {
    const x = -a + (w * i) / 14;
    for (const [y0, y1] of abs(x) < 1.5 ? [[2.5, h]] : [[0, h]]) flat(out, rect(x - 0.012, y0, x + 0.012, y1), 0.006, '#c9ab98'); // prettier-ignore
  }
  lowRoof(out, w, h, d);
  // the painted wall: sea below, sky above, a whale that is as long as the shed
  out.in(-a, 0, -d / 2, -PI / 2, (q) => {
    const z = 0.008,
      l = d / 2,
      wave = (y, k, ph) => Array.from({ length: 19 }, (_, i) => [l - (i / 18) * d, y + k * sin(i * 0.9 + ph)]);
    flat(q, rect(-l, 0, l, 0.9), z, '#1f6f9c');
    const strip = (y, k, ph, c, dz) => {
      const A = wave(y, k, ph);
      for (let i = 0; i < 18; i++) flat(q, [[A[i + 1][0], 0.02], [A[i][0], 0.02], A[i], A[i + 1]], z + dz, c);
    };
    strip(1.55, 0.13, 0.4, '#3f9fc4', 0.004);
    whale(q, z + 0.008);
    strip(0.62, 0.1, 2, '#1f6f9c', 0.034);
    strip(0.3, 0.06, 1, '#195a86', 0.039);
    flat(q, disc(-2.9, 2.5, 0.36, 20), z + 0.004, C.butter);
  });
  out.in(a, 0, -d / 2, PI / 2, (q) => sign(q, 'kelp', 0, 1.43, 0.012, d - 0.04));
}
function whale(q, z) {
  const S = (P, c, d) => flat(q, smooth(P, 6), z + d, c);
  // the flukes first, then the body over their root, the pale throat, the fin
  S([[2.2, 1.55], [2.75, 1.62], [3.3, 1.95], [3.42, 2.22], [2.95, 2.16], [2.66, 2.12], [2.62, 2.42], [2.36, 2.78], [2.12, 2.82], [2.12, 2.4], [2.24, 2.0]], '#22396e', 0); // prettier-ignore
  S([[-2.72, 1.22], [-2.45, 0.78], [-1.5, 0.5], [-0.2, 0.5], [1.0, 0.82], [1.9, 1.26], [2.5, 1.74], [2.42, 1.98], [1.6, 1.8], [0.6, 1.96], [-0.6, 2.16], [-1.8, 2.08], [-2.5, 1.7]], '#2b4a86', 0.005); // prettier-ignore
  S([[-2.7, 1.16], [-2.42, 0.8], [-1.5, 0.52], [-0.2, 0.52], [0.7, 0.74], [-0.3, 0.86], [-1.3, 0.98], [-2.1, 1.12]], C.white, 0.01);
  for (const [a, b, l] of [[-2.1, 0.86, 1.5], [-1.9, 0.72, 1.7]]) flat(q, [[a, b], [a + l * 0.5, b - 0.09], [a + l, b - 0.03], [a + l * 0.5, b - 0.055]], z + 0.0145, '#c3cfe0'); // prettier-ignore
  S([[-0.95, 1.02], [-0.5, 1.0], [-0.12, 0.62], [0.02, 0.24], [-0.22, 0.3], [-0.62, 0.62]], '#22396e', 0.018);
  flat(q, disc(-1.95, 1.36, 0.075, 14), z + 0.01, C.white), flat(q, disc(-1.95, 1.36, 0.045, 12), z + 0.0145, C.navy);
  for (const [x, y, r] of [[-1.35, 2.42, 0.1], [-1.6, 2.6, 0.13], [-1.05, 2.64, 0.12], [-1.32, 2.78, 0.09]]) flat(q, disc(x, y, r, 14), z + 0.004, C.white); // prettier-ignore
}
/** boards for hire in a rack beside the shed */
export function rack(out) {
  for (const x of [-0.95, 0.95]) {
    for (const z of [-0.24, 0.42]) out.rod([x, 0, z], [x, z > 0 ? 0.62 : 1.36, z], 0.045, { ...W(C.wood), s: 'wood', d: 1 });
    for (const y of [0.28, 0.72, 1.16]) out.rod([x, y + 0.14, -0.24], [x, y - 0.06, 0.42], 0.035, W(C.wood)), out.rod([x, y - 0.06, 0.42], [x, y + 0.06, 0.46], 0.03, W(C.wood)); // prettier-ignore
    out.rod([x, 0.6, 0.42], [x, 1.12, 0.42], 0.04, W(C.wood));
  }
  // they lie on their arms, tilted to whoever comes down the boards, and nobody's view of the sea is in the way
  const K = [[C.butter, C.teal, C.white], [C.white, HUE.red, HUE.red], [C.mint, C.white, C.teal], ['#ffb9a0', HUE.pink, C.white], [C.blue, C.navy, C.white]], // prettier-ignore
    a = 0.62;
  K.forEach((k, i) => {
    const y = [0.34, 0.34, 0.72, 0.72, 1.12][i] + (i % 2) * 0.09, z = 0.08 - (i % 2) * 0.05, e = [-0.12, 0.16, 0.1, -0.2, 0.02][i]; // prettier-ignore
    board(out, 2.35 + (i % 3) * 0.2, (u, v, w) => [u + e, y + v * sin(a) + w * cos(a), z - v * cos(a) + w * sin(a)], k, { marks: i % 2 ? [[-0.9, -0.35, k[1]], [0.35, 0.9, k[1]]] : undefined }); // prettier-ignore
  });
  out.hardBox([0, 0.6, 0.1], [2.5, 1.2, 0.56], { s: 'board' });
}
/** the stop of the coast bus: a roof on two posts, a bench, the map of the coast */
export function bus(out, [w, h, d]) {
  const a = w / 2;
  for (const x of [-a + 0.15, a - 0.15]) out.rod([x, 0, -d + 0.2], [x, h - 0.05, -d + 0.2], 0.05, { ...W(C.teal), s: 'post' });
  out.span([-a, h - 0.06, -d], [a, h + 0.06, 0.15], { m: 'wall', c: C.teal, cap: tone(C.teal, 0.3), s: 'wood' });
  beam(out, [-a - 0.05, h - 0.1, 0.1], [a + 0.05, h + 0.1, 0.2], C.butter);
  out.span([-a + 0.2, 0.42, -d + 0.25], [0.35, 0.5, -d + 0.68], { m: 'wall', c: C.deck, cap: C.deck3, s: 'wood' });
  for (const x of [-a + 0.35, 0.2]) beam(out, [x - 0.04, 0, -d + 0.3], [x + 0.04, 0.42, -d + 0.6], C.wood2);
  out.span([-a + 0.15, 0.7, -d + 0.16], [a - 0.15, 2.0, -d + 0.22], { m: 'wall', c: '#cfeaf0', s: 'stone' });
  sign(out, 'coast', 0.95, 1.38, -d + 0.23, 1.1);
  sign(out, 'bus', -0.6, 1.36, -d + 0.23, 1.86);
  // its back, which looks to the cars: the sea, the point and the sun, as big flat shapes
  out.in(0, 0, -d + 0.15, PI, (q) => {
    const l = a - 0.15;
    flat(q, rect(-l, 1.25, l, 2.0), 0.006, '#ffd891'), flat(q, disc(l * 0.45, 1.5, 0.3, 20), 0.01, C.coral);
    flat(q, [[-l, 1.25], [l * 0.05, 1.25], [-l * 0.02, 1.66], [-l * 0.35, 1.74], [-l, 1.55]], 0.014, C.moss);
    flat(q, rect(-l, 0.98, l, 1.3), 0.018, C.blue3), flat(q, rect(-l, 0.7, l, 1.0), 0.022, C.sand2);
    flat(q, rect(-l, 0.96, l, 1.02), 0.026, C.white);
  });
}
/** the stall that sells kites and tops. tour opens the stand here */
export function kites(out, [w, h, d]) {
  const a = w / 2;
  for (const x of [-a, a]) for (const z of [-d, 0]) out.rod([x, 0, z], [x, h + (z ? 0.3 : 0), z], 0.04, { ...W(C.deck3), s: 'post' }); // prettier-ignore
  counter(out, -a + 0.06, a - 0.06, -0.55, -0.02, 0.84, C.butter, C.white);
  out.poly([[-a - 0.2, h, 0.5], [a + 0.2, h, 0.5], [a + 0.2, h + 0.42, -d - 0.2], [-a - 0.2, h + 0.42, -d - 0.2]], { m: 'wall', c: HUE.red, s: 'cloth', two: 1, back: '#c9483a' }); // prettier-ignore
  for (let i = 0; i < 9; i++) cloth(out, [[-a - 0.2 + (i * (w + 0.4)) / 9, h, 0.5], [-a - 0.2 + ((i + 1) * (w + 0.4)) / 9, h, 0.5], [-a - 0.2 + ((i + 1) * (w + 0.4)) / 9, h - 0.24, 0.5], [-a - 0.2 + (i * (w + 0.4)) / 9, h - 0.24, 0.5]], i % 2 ? C.white : HUE.red, { amp: 0.04, ph: i * 0.6, n: [1, 2] }); // prettier-ignore
  out.span([-a, 0.84, -d - 0.02], [a, h + 0.2, -d + 0.03], { m: 'wall', c: '#e9b56c', s: 'wood' });
  flat(out, rect(-a + 0.03, 0.86, a - 0.03, h + 0.2), -d + 0.04, '#ffd891', { m: 'glow' });
  out.in(0, 0, -d - 0.02, PI, (q) => sign(q, 'kite', 0, (h + 1.04) / 2, 0.006, w - 0.08));
  const K = [HUE.red, HUE.butter, C.teal, HUE.pink, HUE.cobalt];
  for (let i = 0; i < 5; i++) topPic(out, -0.95 + i * 0.47, 0.86, -0.2 - (i % 2) * 0.12, 0.15, K[i], K[(i + 2) % 5]);
  for (let i = 0; i < 4; i++) {
    const x = -0.95 + i * 0.63,
      y = 1.72 + (i % 2) * 0.12;
    flat(out, [[x, y + 0.36], [x - 0.24, y + 0.04], [x, y - 0.36], [x + 0.24, y + 0.04]], -d + 0.05, K[(i + 1) % 5], { m: 'glow' }); // prettier-ignore
    flat(out, [[x, y + 0.36], [x - 0.24, y + 0.04], [x, y + 0.04]], -d + 0.056, K[(i + 3) % 5], { m: 'glow' });
    flat(out, [[x, y + 0.04], [x, y - 0.36], [x + 0.24, y + 0.04]], -d + 0.056, K[(i + 4) % 5], { m: 'glow' });
  }
}
/** eight broad steps from the car park down to the sand, before them a landing that juts out: from there you see the whole beach */
export const steps = (out, [w]) => (stairs(out, w, 8, { rise: TOP / 8, go: 0.29, c: C.wall, s: 'stone' }), out.span([-w / 2, 0, -3.14], [w / 2, TOP + 0.004, -2.32], { m: 'wall', c: C.wall, cap: tone(C.wall, 0.18), s: 'stone', skip: 'y' })); // prettier-ignore
/** a ramp of boards for wheels, at the eastern end */
export function ramp(out) {
  const [x0, x1, z0, z1] = [14.75, 19.4, 13.0, 14.48];
  out.poly([[x0, 0.02, z1], [x1, TOP, z1], [x1, TOP, z0], [x0, 0.02, z0]], { m: 'wall', c: C.deck, s: 'deck' });
  out.poly([[x0, -0.3, z0], [x1, -0.3, z0], [x1, TOP, z0], [x0, 0.02, z0]].reverse(), { m: 'wall', c: C.deck2, s: 'deck', two: 1 }); // prettier-ignore
  out.span([x1, 0, z0], [20.9, TOP, z1], { m: 'wall', c: C.deck2, cap: C.deck, s: 'deck' });
  // held up by old logs, on the side of the beach and at its end
  out.in(0, 0, z0, PI, (q) => sleepers(q, -20.9, -x0, (x) => Math.min(TOP, (TOP * (-x - x0)) / (x1 - x0)) - 0.03));
  out.in(20.9, 0, 0, PI / 2, (q) => sleepers(q, -z1, -z0, () => TOP - 0.03, 1));
  for (let i = 1; i < 16; i++) {
    const x = x0 + ((x1 - x0) * i) / 16;
    out.box([x, 0.03 + ((TOP - 0.02) * i) / 16, (z0 + z1) / 2], [0.05, 0.02, z1 - z0 - 0.05], W(C.deck3, { roll: 0.13 }));
  }
}
