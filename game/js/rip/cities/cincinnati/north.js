// Everything that stands still behind the Elephant House: walks, elephant yard, penguin rocks, the canyon of the big cats, the butterfly
// house, the lagoon, places to eat and to climb. What moves there is in north-life.js.
import { piece, shell, surround, awning, bands, stairs, railing } from '../kit/build.js';
import { beam, dice, disc, floorOn, rect, ring, blob, lit, inside, shelf, goods, counter, flat, steam, holdOn, tone } from '../kit/draw.js'; // prettier-ignore
import { bench, bush, chair, flower, hedge, lampPost, parasol, pot, table } from '../kit/things.js'; // prettier-ignore
import { paving } from '../kit/ground.js';
import { bed, tulip, petals, leaves, lights, thicket } from './garden.js';
import { crag, mat, oval } from './animals.js';
import { sign } from './signs.js';
import { DECK, HALL, HILL, ROUND, TABLES, YARD } from './north-plan.js';
const { sin, cos, PI, abs, max, min, hypot, atan2, sqrt } = Math;
const pine = '#205753',
  jade = '#368d79',
  amber = '#ffbf52',
  chalk = '#fff0cc',
  wine = '#833645',
  clay = '#cb6343',
  ink = '#312942',
  wood = '#a8623f',
  brick = ['#e8bd94', '#e5b88e', '#ecc59e', '#ebc298'],
  terra = ['#d98a62', '#cf7d58', '#e0976d', '#d58560'],
  slate = ['#cfc3b4', '#c6b8a8', '#d8ccbc', '#c9bdae'];
/** a wooden rail from a to b, [x, z]. Only drawn: the edge of the walk is what holds people back */
function rail(o, a, b, c = ['#674038', '#b96937', '#354859', '#efad57']) {
  const L = hypot(b[0] - a[0], b[1] - a[1]),
    n = max(1, Math.round(L / 1.9));
  o.in((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => {
    for (let i = 0; i <= n; i++) {
      const x = -L / 2 + (L * i) / n;
      beam(q, [x - 0.08, 0, -0.1], [x + 0.08, 1.05, 0.1], c[0]);
      beam(q, [x - 0.1, 1.03, -0.12], [x + 0.1, 1.13, 0.12], c[3]);
    }
    for (const h of [0.26, 0.61, 0.95]) beam(q, [-L / 2, h, -0.04], [L / 2, h + 0.08, 0.055], h > 0.9 ? c[1] : c[2]);
  });
}
/** a rough block of stone, a foot broad, seven sides */
function rock(o, x, y, z, r, h, c, seed = 1) {
  const u = dice(seed * 3.7 + x);
  o.lathe([x, y, z], [[r, 0], [r * (0.86 + u() * 0.1), h * 0.45], [r * (0.62 + u() * 0.14), h * 0.88], [r * 0.3, h], [0, h * 1.02]], mat(c, 7)); // prettier-ignore
}
function floors(o) {
  // the two walks beside the house
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-17.05, -12.75] : [12.75, 17.05];
    floorOn(o, rect(a - 0.1, -25.6, b + 0.1, s < 0 ? -9.7 : -8.2), '#bb8166', 0.014);
    paving(o, a, -25.4, b, s < 0 ? -9.8 : -8.3, { half: 1, w: 0.97, l: 0.61, y: 0.017, gap: 0.012, cs: brick });
    for (const x of [a + 0.28, b - 0.28]) floorOn(o, rect(x - 0.09, -25.3, x + 0.09, -10), '#bd684c', 0.026);
    // along the elephants
    const [c, d] = s < 0 ? [-12.62, -YARD.x - 0.1] : [YARD.x + 0.1, 12.62];
    paving(o, c, -32.3, d, -23.6, { half: 1, w: 0.97, l: 0.61, y: 0.004, gap: 0.012, cs: brick, joint: '#bb8166' });
  }
  // round the carousel
  paving(o, -15.1, -49.8, 15.1, -32.3, { half: 1, w: 0.97, l: 0.7, y: 0.005, gap: 0.012, cs: brick, joint: '#bb8166' });
  const { x, z, out } = ROUND;
  for (const [a, b, c, n] of [
    [out - 0.6, out + 0.5, '#28847c', 48],
    [out + 0.5, out + 0.66, '#fff0bf', 48],
    [out + 1.62, out + 1.76, '#b75746', 48],
  ])
    ring(o, x, z, a, b, c, 0.024, { n, gap: 0.012, cs: c === '#28847c' ? (k) => (k % 2 ? '#217870' : '#56ad90') : null });
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    floorOn(o, disc(x + (out + 1.14) * cos(a), z + (out + 1.14) * sin(a), 0.15, 4), i % 2 ? '#ffe39b' : '#fff1ce', 0.026);
  }
  // to the butterfly house, on to the lagoon and to the tables
  paving(o, -3, HALL.z0 + 0.02, 3, -49.84, { w: 1, l: 0.75, y: 0.005, gap: 0.014, cs: slate, joint: '#9b8f86' });
  paving(o, -11.3, -76, -8.25, -49.84, { half: 1, w: 0.76, l: 0.55, y: 0.004, gap: 0.014, cs: slate, joint: '#9b8f86' });
  paving(o, 8.3, -71.38, 21.9, -49.84, { check: 1, w: 0.85, y: 0.004, gap: 0.016, cs: [terra[0], '#efc79a'], joint: '#b06a4c' }); // prettier-ignore
  paving(o, -8.2, -76, 13, HALL.z1 - 0.4, { half: 1, w: 0.76, l: 0.55, y: 0.004, gap: 0.014, cs: slate, joint: '#9b8f86' });
  // sand under the climbing blocks, clipped lawn by the green animals
  blob(o, 17.4, -29.6, 4.1, 3.2, '#e9c98d', 0.014, 2);
  blob(o, -17.6, -29.6, 4, 3.2, '#8fb757', 0.014, 4);
}
/** the other three sides of the Elephant House: nobody saw them before */
function backs(o) {
  const trims = [
    [0, 0.42, 0.14, wine],
    [4.26, 0.13, 0.12, clay],
    [4.41, 0.28, 0.09, wine],
    [4.7, 0.14, 0.19, chalk],
    [5.2, 0.32, 0.19, pine],
    [5.51, 0.21, 0.35, amber],
    [5.72, 0.17, 0.39, wine],
  ];
  const arch = (q, x, w, y0, y1, rise) => {
    const h = [x - w / 2, y0, x + w / 2, y1, rise];
    surround(q, h, 0.17, chalk, { d: 0.12, key: 1, sill: y0 > 0 });
    const top = Array.from({ length: 11 }, (_, i) => [x + (w / 2) * cos((i * PI) / 10), y1 - rise + rise * sin((i * PI) / 10)]);
    flat(q, [[x - w / 2, y0], [x + w / 2, y0], ...top], 0.02, ink, { m: 'wall' });
    for (let j = -1; j <= 1; j++) {
      const u = x + j * w * 0.3;
      lit.flat(q, rect(u - w * 0.12, y0 + 0.14, u + w * 0.12, y1 - rise), 0.03, j ? '#eb8858' : '#ffce7c');
      lit.flat(q, rect(u - w * 0.12, y0 + 0.14, u + w * 0.12, y0 + (y1 - y0) * 0.36), 0.034, '#944548');
    }
    lit.flat(q, disc(x, y1 - rise * 0.55, w * 0.17, 10), 0.03, '#ffbd5a');
  };
  o.in(0, 0, -23.12, PI, (q) => {
    flat(q, rect(-11.5, 0, 11.5, 5.8), 0.004, '#efba7c', { m: 'wall' });
    bands(q, -11.5, 11.5, trims);
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.05;
      if (i) arch(q, x, 1.75, 1.06, 3.6, 0.87);
      if (i > -3) beam(q, [x - 1.68, 0.42, 0], [x - 1.37, 4.26, 0.16], '#fae0ac');
    }
    // the big gate the elephants come through, half open
    arch(q, 0, 2.5, 0, 3.9, 1.25);
    for (const s of [-1, 1])
      q.in(s * 1.34, 0, 0.1, s * 1.05, (p) => {
        const [a, b] = s < 0 ? [0, 1.2] : [-1.2, 0];
        beam(p, [a, 0.06, -0.05], [b, 2.5, 0.05], jade);
        for (const y of [0.35, 1.2, 2.1]) beam(p, [a - 0.012, y, -0.075], [b + 0.012, y + 0.16, 0.075], amber);
      });
    for (let i = -14; i <= 14; i++)
      flat(q, [[i * 0.78, 4.88], [i * 0.78 + 0.26, 5.015], [i * 0.78, 5.16], [i * 0.78 - 0.26, 5.015]], 0.011, i % 2 ? wine : pine); // prettier-ignore
  });
  for (const s of [-1, 1]) {
    o.in(s * 11.52, 0, -19.6, (s * PI) / 2, (q) => {
      bands(q, -3.5, 3.5, trims);
      for (const x of [-2.1, 0.2, 2.4]) arch(q, x, 1.3, 1.05, 3.4, 0.65);
    });
    hedge(o, [[s * 12.05, -17.9], [s * 12.05, -23]], 0.62, 0.62, '#4d8a4a', { bloom: '#ff9548' }); // prettier-ignore
  }
}
/** hedges, trees and an arch of leaves over each walk */
function walks(o) {
  const r = dice(41);
  for (const s of [-1, 1]) {
    const z0 = s < 0 ? -10.4 : -9.2;
    hedge(o, [[s * 17.45, z0], [s * 17.45, -24.8]], 0.78, 0.6, '#3f7f4c'); // prettier-ignore
    for (let i = 0; i < 9; i++)
      thicket(o, s * (18.7 + r() * 0.7), z0 - 0.9 - i * 1.62, 1.25, 1.7 + r() * 0.5, leaves[i % 4], i % 4 === 1 ? { bloom: petals[i % 5] } : null);
    for (let i = 0; i < 5; i++) thicket(o, s * (20.9 + r()), z0 - 1.8 - i * 2.5, 1.9, 2.9 + r() * 0.5, leaves[(i + 1) % 4]);
    for (let i = 0; i < 26; i++)
      tulip(o, s * (17 - 0.14 * (i % 2)), 0, z0 - 0.6 - i * 0.54, 0.24 + r() * 0.14, petals[(i >> 2) % 5]);
    lampPost(o, s * 13.1, -15.6, { c: '#235550', h: 3.37 });
    lampPost(o, s * 13.1, -23.6, { c: '#235550', h: 3.37 });
    // the arch says what comes behind it
    o.in(s * 14.95, 0, -12.6, 0, (q) => {
      for (const x of [-2.3, 2.3])
        for (const z of [-0.45, 0.45]) q.box([x, 1.55, z], [0.15, 3.1, 0.15], { m: 'wall', c: pine, s: 'wood' });
      const top = (t, z, k = 0) => [2.3 * cos(PI * t), 3.05 + (0.95 + k) * sin(PI * t), z];
      for (let i = 0; i < 12; i++)
        for (const z of [-0.45, 0.45]) q.rod(top(i / 12, z), top((i + 1) / 12, z), 0.06, mat(jade, 6));
      for (let i = 1; i < 12; i++) {
        q.rod(top(i / 12, -0.5), top(i / 12, 0.5), 0.035, mat(pine, 5));
        const [x, y] = top(i / 12, 0, 0.07);
        bush(q, x, y, (r() - 0.5) * 0.5, 0.36 + r() * 0.1, { c: leaves[i % 4], bloom: petals[i % 5] });
      }
      for (const x of [-2.3, 2.3])
        for (let j = 0; j < 4; j++) bush(q, x, 0.4 + j * 0.78, 0.1 * (j % 2 ? 1 : -1), 0.36, { c: leaves[j % 4], bloom: petals[(j + 2) % 5] }); // prettier-ignore
      sign(q, s < 0 ? 'west' : 'east', 0, 2.86, 0.56, 3.9, { board: ink, back: 1 });
    });
  }
}
function elephantYard(o) {
  const { x, z0, z1 } = YARD,
    r = dice(9);
  floorOn(o, rect(-x, z0, x, z1), '#d9a566', 0.02);
  blob(o, 2.4, -27.2, 5, 3.1, '#e6b877', 0.026, 3);
  blob(o, -4.9, -28.2, 2.8, 2.2, '#b57a4c', 0.03, 5);
  // where they bathe
  for (const [k, y, c] of [[1.16, 0.036, '#9b6540'], [1, 0.05, '#4fb0b4'], [0.78, 0.058, '#2f97a6']]) blob(o, -4.9, -28.3, 2.2 * k, 1.7 * k, c, y, 5); // prettier-ignore
  for (let i = 0; i < 9; i++)
    rock(o, -4.9 + 2.75 * cos(i * 0.7 + 0.3), 0, -28.3 + 2.15 * sin(i * 0.7 + 0.3), 0.26 + r() * 0.24, 0.24 + r() * 0.3, i % 2 ? '#b98f72' : '#a57c66', i); // prettier-ignore
  for (const [u, v, k, h] of [[7.4, -24.6, 1.1, 1.7], [6.2, -24.2, 0.8, 1.05], [-7.7, -24.5, 1, 1.35], [7.7, -26, 0.6, 0.8]]) rock(o, u, 0, v, k, h, '#a57c66', u); // prettier-ignore
  // a tree to scratch on, a heap of hay, a ball
  o.hose([[6, 0, -28.6], [6.1, 1.2, -28.5], [5.8, 2.5, -28.4], [6.3, 3.5, -28.2]], [0.42, 0.3, 0.26, 0.15], mat('#94624a', 9)); // prettier-ignore
  o.rod([5.9, 2.1, -28.4], [4.9, 3.1, -28.7], 0.13, mat('#94624a', 7));
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      d = 0.75 * sqrt(i / 26);
    o.rod([0.6 + d * cos(a), 0.05, -25 + d * sin(a)], [0.6 + d * 0.3 * cos(a + 1), 0.85 - d * 0.5, -25 + d * 0.3 * sin(a + 1)], 0.09, mat(i % 3 ? '#e8c264' : '#cf9f45', 4)); // prettier-ignore
  }
  o.ball([-1.6, 0.42, -29.6], 0.42, { ...mat('#ef4540'), stripes: ['#ef4540', '#fff1ce', '#3f7fc4', '#fff1ce'], seg: 16 });
  rail(o, [-x, z0], [x, z0]);
  for (const s of [-1, 1]) rail(o, [s * x, z0], [s * x, z1 - 0.2]);
  o.in(0, 0, z0 - 0.12, PI, (q) => sign(q, 'herd', 0, 0.62, 0.02, 3.2, { board: ink, back: 1 }));
  for (const s of [-1, 1]) bench(o, s * 5.7, z0 - 0.75, PI);
}
/** the carousel's floor, steps and fence. Its turning part is in north-life.js */
function round(o) {
  const { x, z, out, y } = ROUND;
  o.lathe([x, 0, z], [[out - 0.05, 0], [out - 0.05, 0.12, amber], [out - 0.25, 0.12, wine], [out - 0.25, y - 0.05, wine], [0, y - 0.05, wood]], mat(wine, 40)); // prettier-ignore
  // nobody walks in, but it is hollow: whoever rides has the camera in there with them
  o.hard({ t: 'cyl', c: o.P(x, 2.6, z), r: 1.15, h: 2.6 }, { s: 'wood' });
  for (let i = 0; i < 24; i++) o.in(x, 0, z, (i * PI) / 12, (q) => q.hardBox([0, 2.6, out - 0.12], [1.16, 5.2, 0.14], { s: 'wood' }));
  for (let i = 0; i < 40; i++) {
    // open towards the ticket booth, where one gets on
    if (i === 9 || i === 10) continue;
    const at = (k) => [x + out * cos((k * PI) / 20), z + out * sin((k * PI) / 20)],
      [a, b] = at(i),
      [c, d] = at(i + 1);
    o.rod([a, 0, b], [a, 0.92, b], 0.035, mat(pine, 6));
    o.ball([a, 0.98, b], 0.066, mat(amber, 8));
    for (const h of [0.24, 0.84]) o.rod([a, h, b], [c, h, d], 0.024, mat(jade, 5));
  }
  // the booth
  o.in(4.4, 0, -37.4, PI, (q) => {
    shell(q, 1.5, 2.3, 1.3, { rooms: [[-0.58, 0.58, 2.05, 0.9]], parapet: 0, c: '#b03837', top: pine });
    inside(q, -0.58, 0.58, 2.05, 0.9, '#7a3047');
    counter(q, -0.6, 0.6, -0.3, 0.12, 0.98, amber, chalk);
    goods(q, -0.5, 0.5, 1.45, -0.7, 'tob', { k: 1.1 });
    awning(q, -0.85, 0.85, 2.32, 0.3, 0.6, [chalk, '#f25b42'], { w: 0.28 });
    // striped like a tent on the three sides without a counter, with a ticket on each
    for (const [x, z, a, w] of [[0, -1.3, PI, 1.5], [-0.75, -0.65, -PI / 2, 1.3], [0.75, -0.65, PI / 2, 1.3]])
      q.in(x, 0, z, a, (p) => {
        for (let i = -1; i <= 1; i++) flat(p, rect(i * 0.5 - 0.125, 0.3, i * 0.5 + 0.125, 2.24), 0.008, chalk, { m: 'wall' });
        beam(p, [-w / 2 - 0.03, 0, 0], [w / 2 + 0.03, 0.3, 0.05], jade);
        for (const s of [-1, 1]) beam(p, [s * (w / 2) - 0.05, 0.3, -0.04], [s * (w / 2) + 0.05, 2.24, 0.04], jade);
        flat(p, rect(-0.36, 1.2, 0.36, 1.62), 0.016, amber, { m: 'wall' });
        flat(p, rect(-0.3, 1.26, 0.3, 1.56), 0.022, '#fff0cb', { m: 'wall' });
        flat(p, disc(0, 1.41, 0.1, 5), 0.028, clay, { m: 'wall' });
      });
    q.box([0, 2.31, -0.65], [1.86, 0.14, 1.66], mat(chalk));
    const E = [[-0.93, 0.18], [0.93, 0.18], [0.93, -1.48], [-0.93, -1.48]];
    E.forEach(([x, z], i) => q.poly([[x, 2.38, z], [E[(i + 1) % 4][0], 2.38, E[(i + 1) % 4][1]], [0, 3.35, -0.65]], { m: 'wall', c: i % 2 ? pine : jade, s: null })); // prettier-ignore
    q.ball([0, 3.4, -0.65], 0.12, mat(amber, 9));
  });
  for (const s of [-1, 1]) {
    bed(o, s * 9.9, -39.6, 1.05, 1.9, 4 + s);
    bed(o, s * 9.9, -44.9, 1.05, 1.9, 7 + s);
    lampPost(o, s * 9.9, -37.1, { c: '#235550', h: 3.5, arms: 3 });
    bench(o, s * 5.6, -49.3, 0);
  }
}
function penguins(o) {
  const r = dice(77);
  o.in(0, 0, 0, 0, (q) => {
    // white rock behind, higher towards the back
    floorOn(q, rect(-24, -48.4, -15.25, -33.6), '#e9eef2', 0.03);
    for (let i = 0; i < 17; i++)
      rock(q, -23.6 + r() * 1.2, 0, -48.6 + i * 0.95, 1.5 + r() * 0.5, 2.6 + r() * 2.2, i % 3 ? '#dfe7ee' : '#c3d3e2', i);
    for (let i = 0; i < 9; i++)
      rock(q, -21.6 + r() * 0.9, 0, -47.6 + i * 1.72, 1.1 + r() * 0.3, 1.1 + r() * 0.8, i % 2 ? '#f4f6f6' : '#d3e0ea', i + 20);
    // the beach where they stand, in three steps
    for (const [d, y, c] of [[0, 0.62, '#d7e2ea'], [0.75, 0.92, '#e8eff3'], [1.5, 1.24, '#f7f9f8']]) // prettier-ignore
      q.span([-22.4 + d * 0.04, 0, -46.9 + d * 0.7], [-18.6 - d, y, -35.2 - d * 0.6], { ...mat(c), cap: c });
    // the water in front of them stands behind glass, up to one's chest
    q.span([-18.6, 0, -47.2], [-15.52, 0.78, -34.9], { ...mat('#2f8fb8'), cap: '#57bdd2', skip: 'y' });
    for (let i = 0; i < 26; i++)
      floorOn(q, disc(-18.3 + r() * 2.5, -46.8 + r() * 11.6, 0.1 + r() * 0.24, 8, 0.03), i % 3 ? '#a5e2e4' : '#e9fbf8', 0.787 + i * 0.0004);
    for (let i = 0; i < 30; i++) {
      const z = -46.9 + r() * 11.7,
        y = 0.08 + r() * 0.6;
      q.poly([[-15.51, y, z], [-15.51, y + 0.03, z + 0.1], [-15.51, y, z + 0.34 + r() * 0.3], [-15.51, y - 0.03, z + 0.1]], { ...mat('#5fc0d6'), two: 1 }); // prettier-ignore
    }
    q.poly([[-15.4, 0.02, -34.9], [-15.4, 0.02, -47.2], [-15.4, 1.12, -47.2], [-15.4, 1.12, -34.9]], { m: 'pane', c: '#dff4ff', s: null, two: 1 }); // prettier-ignore
    for (let i = 0; i <= 6; i++) beam(q, [-15.47, 0, -47.25 + i * 2.06], [-15.34, 1.16, -47.13 + i * 2.06], '#3b5b78');
    beam(q, [-15.5, 1.1, -47.3], [-15.3, 1.2, -34.8], '#efad57');
    beam(q, [-15.52, 0, -47.3], [-15.28, 0.12, -34.8], '#3b5b78');
    q.in(-20.6, 0, -41, PI / 2, (p) => {
      for (const x of [-2.1, 2.1]) p.box([x, 1.9, 0], [0.16, 2.6, 0.16], { ...mat('#3b5b78') });
      sign(p, 'penguins', 0, 2.85, 0.1, 4.4, { board: ink });
    });
    // three rows to sit on and watch
    for (const [z, c] of [[-39.9, 0], [-45.2, 1]]) bench(q, -11.9, z, -PI / 2, { back: 0, c: ['#3f8fb0', '#5aa9c2'][c] }); // prettier-ignore
  });
}
/** an arch the weather left standing: broken blocks, thick at the feet, with a bed of paler stone along its back. It runs along x */
function rockArch(o) {
  const n = 7,
    d = [0.62, 0.55, 0.5, 0.46, 0.44, 0.48, 0.54, 0.62],
    out = [1, 0.93, 1.03, 0.95, 1.04, 0.96, 1.02, 0.98],
    at = (i, k) => {
      const a = (i * PI) / n;
      return [2.45 * k * out[i] * cos(a), 2.95 * (k > 0.8 ? k : k * 0.94) * out[i] * sin(a)];
    };
  for (let i = 0; i < n; i++) {
    const t = [-0.08, 0.05, -0.02, 0.08, 0, -0.06, 0.04][i];
    for (const [k0, k1, c] of [[0.56, 0.86, '#c4683f'], [0.86, 1, '#e08a54']]) {
      const [p, q, u, v] = [at(i, k0), at(i, k1), at(i + 1, k1), at(i + 1, k0)],
        m = mat(tone(c, t)),
        [e, f] = [d[i] * (k1 === 1 ? 1.12 : 1), d[i + 1] * (k1 === 1 ? 1.12 : 1)];
      o.poly([[...p, e], [...q, e], [...u, f], [...v, f]], m);
      o.poly([[...v, -f], [...u, -f], [...q, -e], [...p, -e]], m);
      if (k1 === 1) o.poly([[...q, e], [...q, -e], [...u, -f], [...u, f]], mat(tone(c, t + 0.08)));
      else o.poly([[...p, -e], [...p, e], [...v, f], [...v, -f]], mat(tone(c, t - 0.1)));
      if (k1 === 1) for (const s of [-1, 1]) o.poly(s > 0 ? [[...p, d[i]], [...p, e], [...v, f], [...v, d[i + 1]]] : [[...v, -d[i + 1]], [...v, -f], [...p, -e], [...p, -d[i]]], m); // prettier-ignore
    }
  }
}
/** a flat stone with broken edges, a paler bed on top. w, d: half its size */
function slab(o, x, z, w, d, h, c, top) {
  const out = [1.02, 0.94, 1.05, 0.98, 1.03, 0.92, 1.04, 0.97],
    ring = (k, y) => out.map((q, i) => {
      const a = -(i + 0.35) * (PI / 4), // around, seen from above
        e = 1 / max(abs(cos(a)), abs(sin(a))) ** 0.6;
      return [x + cos(a) * w * q * e * k, y, z + sin(a) * d * q * e * k];
    }),
    rows = [ring(1, 0), ring(0.95, h * 0.66), ring(1.01, h * 0.66), ring(0.97, h)];
  for (const j of [0, 1, 2])
    rows[j].forEach((p, i) => {
      const n = (i + 1) % 8;
      o.poly([p, rows[j][n], rows[j + 1][n], rows[j + 1][i]], mat(j === 2 ? tone(top, -0.06 * (i % 2)) : tone(c, [0, 0.07, -0.06][i % 3])));
    });
  o.poly(rows[3], mat(top));
}
function canyon(o) {
  const r = dice(23),
    { x0, x1, z0, z1, y } = DECK;
  floorOn(o, rect(15.05, -49, 26, -34), '#cf9a55', 0.03);
  blob(o, 19.6, -41.6, 4, 6, '#e0b06a', 0.036, 6);
  // red walls, layer on layer
  for (let i = 0; i < 12; i++) {
    const z = -49 + i * 1.39,
      x = 24.3 + r() * 0.8,
      h = 3.2 + r() * 1.2 + (i % 3 === 1 ? 1.1 : 0);
    crag(o, x, 0, z, 2.05, h, i % 2 ? '#c4683f' : '#cf744a', i, '#e59a62');
    if (i % 3 === 1) bush(o, x - 0.4, h * 0.98, z, 0.9, { c: leaves[i % 4] });
  }
  for (const [x, z, k, h] of [[17, -35.3, 1.1, 1.7], [18.7, -35, 1.3, 2.4], [21, -35.2, 1.5, 2.9], [16.9, -48, 1.1, 1.6], [18.8, -48.5, 1.3, 2.3], [21.2, -48.4, 1.5, 3]]) crag(o, x, 0, z, k * 1.05, h, '#c4683f', z, '#e08a54'); // prettier-ignore
  // the slab where the old one sleeps, and an arch to walk under
  slab(o, 21.6, -39.3, 1.5, 1.8, 0.95, '#b5573c', '#e08a54');
  slab(o, 20.3, -39.15, 0.85, 1.35, 0.5, '#c4683f', '#e59a62');
  o.in(20.35, 0, -45.15, atan2(2.9, 3.1), (q) => rockArch(q));
  // water comes over the edge, breaks on a ledge and falls on into the pool
  for (const [x, z, k, h, i] of [[22.95, -41.75, 0.8, 3.1, 3], [22.95, -44.45, 0.85, 3.3, 5], [22.75, -43.1, 0.95, 1.15, 8]]) crag(o, x, 0, z, k, h, '#c4683f', i, '#e59a62'); // prettier-ignore
  const fall = [[23.3, 3.02, 0.62], [22.62, 2.92, 0.6], [22.3, 2.05, 0.52], [22.1, 1.2, 0.58], [21.78, 1.08, 0.74], [21.62, 0.55, 0.7], [21.56, 0.06, 0.78]], // prettier-ignore
    tint = ['#5fb9cc', '#8fd8e4', '#e9fbf8', '#a5e2e4', '#6cc4d4'],
    edge = [-1, -0.62, -0.2, 0.14, 0.56, 1];
  for (let j = 1; j < fall.length; j++)
    for (let i = 0; i < 5; i++) {
      const at = (r, e) => [fall[r][0] - 0.05 * sin(e * 5 + r), fall[r][1], -43.1 + fall[r][2] * (edge[e] + 0.07 * sin(e * 4 + r * 2.3))];
      o.poly([at(j, i), at(j, i + 1), at(j - 1, i + 1), at(j - 1, i)], { ...mat(j === 4 ? '#e9fbf8' : tint[(i + (j > 4 ? 1 : 0)) % 5]), two: 1 });
    }
  for (const [k, h, c] of [[1.15, 0.044, '#a5673f'], [1, 0.052, '#4fb0b4'], [0.7, 0.06, '#2f97a6']]) blob(o, 21.2, -43, 1.1 * k, 1.5 * k, c, h, 8); // prettier-ignore
  for (let i = 0; i < 6; i++) floorOn(o, disc(21.38 - 0.1 * (i % 2), -43.75 + i * 0.26, 0.15 + 0.05 * (i % 3), 8), '#e9fbf8', 0.066 + i * 0.004);
  for (let i = 0; i < 26; i++) {
    const u = 15.8 + r() * 6,
      v = -47.6 + r() * 12.4;
    if (hypot(u - 18.6, v + 41) < 2.7) continue;
    for (let j = 0; j < 7; j++) {
      const a = u + r() * 0.4,
        b = v + r() * 0.4,
        h = 0.4 + r() * 0.5;
      o.poly([[a - 0.04, 0.03, b], [a + 0.04, 0.03, b], [a + 0.12 * (r() - 0.3), h, b + 0.2 * (r() - 0.5)]], { ...mat(j % 2 ? '#a9a04a' : '#7f9a45'), two: 1 }); // prettier-ignore
    }
  }
  // a boardwalk, so that one looks down at them
  o.box([(x0 + x1) / 2, y / 2 - 0.05, (z0 + z1) / 2], [x1 - x0, y - 0.1, z1 - z0], { m: 'wall', c: '#c9683c', s: 'wood' });
  o.box([(x0 + x1) / 2, y - 0.05, (z0 + z1) / 2], [x1 - x0 + 0.1, 0.1, z1 - z0], { m: 'wall', c: '#9f593e', s: 'deck' });
  for (let i = 0; i < 28; i++) {
    const p = (z1 - z0) / 28;
    beam(o, [x0 - 0.05, y, z0 + i * p + 0.008], [x1 + 0.05, y + 0.014, z0 + (i + 1) * p - 0.008], i % 2 ? '#cd8651' : '#d49461'); // prettier-ignore
  }
  for (let i = 0; i <= 6; i++) beam(o, [x0 - 0.09, 0, z0 + i * 1.333 - 0.09], [x0 + 0.02, y - 0.02, z0 + i * 1.333 + 0.09], pine);
  const w = x1 - x0,
    n = 8;
  o.in((x0 + x1) / 2, 0, z1 + n * 0.28, 0, (q) => stairs(q, w, n, { rise: 0.19, go: 0.28, c: '#bd7748', s: 'deck', rail: 'l' })); // prettier-ignore
  o.in((x0 + x1) / 2, 0, z0 - n * 0.28, PI, (q) => stairs(q, w, n, { rise: 0.19, go: 0.28, c: '#bd7748', s: 'deck', rail: 'r' })); // prettier-ignore
  o.in(x1 + 0.06, y, 0, 0, (q) => rail(q, [0, z0], [0, z1]));
  o.in(x0 + 0.05, 0, (z0 + z1) / 2, -PI / 2, (q) => {
    railing(q, -(z1 - z0) / 2, (z1 - z0) / 2, y, 0, { c: pine, h: 0.95, pitch: 0.4 });
    sign(q, 'cats', 0, 0.76, 0.19, 3.5, { board: ink });
    // a tiger's coat between the posts
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const u = -4 + i * 1.333 + 0.12 + (j + 0.5) * 0.275,
          k = 0.085 + 0.02 * sin(i * 2.7 + j * 1.9),
          l = 0.56 + 0.18 * sin(i * 1.3 + j * 2.4),
          up = j % 2;
        flat(q, up ? [[u - k, 1.4], [u + 0.05, 1.4 - l], [u + k, 1.4]] : [[u - k, 0.02], [u + k, 0.02], [u - 0.05, l]], 0.056, '#5b2b35', { m: 'wall' }); // prettier-ignore
      }
  });
  for (const z of [z0 - 0.2, z1 + 0.2]) lampPost(o, x0 - 0.5, z, { c: '#235550', h: 3.4 });
}
/** a house of glass and iron, with a street of flowers through it */
function hall(o) {
  const { w, z0, z1, h, up } = HALL,
    W = w / 2,
    D = z0 - z1,
    iron = '#e9f0dc',
    foot = '#a8573f',
    r = dice(61),
    pane = (q, p) => q.poly(p, { m: 'pane', c: '#dff6ee', s: null, two: 1 }),
    // the roof is a low vault
    top = (t) => [-W * cos(PI * t), h + up * sin(PI * t)];
  floorOn(o, rect(-W, z1, W, z0), '#7a5140', 0.01);
  paving(o, -1.5, z1, 1.5, z0, { check: 1, w: 0.6, y: 0.014, gap: 0.012, cs: ['#f3e3c4', '#5fa08c'], joint: '#c8b296' });
  ring(o, 0, (z0 + z1) / 2, 0, 4.1, '#ecd9b6', 0.02, { n: 36, gap: 0.014, cs: (i) => (i % 2 ? '#e6cfa8' : '#f3e3c4') });
  // the two long sides
  for (const s of [-1, 1])
    o.in(s * W, 0, (z0 + z1) / 2, (s * PI) / 2, (q) => {
      q.box([0, 0.3, 0], [D, 0.6, 0.3], { m: 'wall', c: foot, s: 'stone' });
      beam(q, [-D / 2, 0.6, -0.2], [D / 2, 0.7, 0.2], chalk);
      q.hardBox([0, h / 2, 0], [D, h, 0.16], { s: 'metal' });
      for (let i = 0; i <= 8; i++) q.box([-D / 2 + (D * i) / 8, h / 2 + 0.325, 0], [0.13, h - 0.65, 0.13], mat(iron));
      for (let i = 0; i < 8; i++) {
        const a = -D / 2 + (D * i) / 8,
          b = a + D / 8;
        pane(q, [[a, 0.7, 0], [b, 0.7, 0], [b, h, 0], [a, h, 0]]);
        beam(q, [a, 2.3, -0.04], [b, 2.38, 0.04], iron);
        for (let j = 0; j < 6; j++) q.rod([(a + b) / 2 + (D / 16) * cos((j * PI) / 6), 2.38 + 1.1 * sin((j * PI) / 6), 0], [(a + b) / 2 + (D / 16) * cos(((j + 1) * PI) / 6), 2.38 + 1.1 * sin(((j + 1) * PI) / 6), 0], 0.03, mat(iron, 5)); // prettier-ignore
      }
      beam(q, [-D / 2 - 0.1, h - 0.06, -0.14], [D / 2 + 0.1, h + 0.12, 0.14], jade);
    });
  // the two ends, each with an open door in the middle
  for (const s of [-1, 1])
    o.in(0, 0, s > 0 ? z0 : z1, s > 0 ? 0 : PI, (q) => {
      for (const k of [-1, 1]) {
        const a = k > 0 ? 1.55 : -W,
          b = k > 0 ? W : -1.55,
          m = (a + b) / 2;
        q.box([m, 0.3, 0], [b - a, 0.6, 0.3], { m: 'wall', c: foot, s: 'stone' });
        beam(q, [a, 0.6, -0.2], [b, 0.7, 0.2], chalk);
        q.hardBox([m, h / 2, 0], [b - a, h, 0.16], { s: 'metal' });
        for (let i = 0; i <= 4; i++) q.box([a + ((b - a) * i) / 4, h / 2 + 0.325, 0], [0.13, h - 0.65, 0.13], mat(iron));
        pane(q, [[a, 0.7, 0], [b, 0.7, 0], [b, h, 0], [a, h, 0]]);
        beam(q, [a, 2.3, -0.04], [b, 2.38, 0.04], iron);
        // a door leaf that stands open
        q.in(k * 1.6, 0, 0.12, -k * 1.2, (p) => {
          const [c, d] = k > 0 ? [0, 1.3] : [-1.3, 0];
          p.hardBox([(c + d) / 2, 1.3, 0], [1.3, 2.6, 0.08], { s: 'metal', d: 1 });
          beam(p, [c, 0.04, -0.03], [d, 0.74, 0.03], jade);
          for (const x of [c, d]) beam(p, [x - 0.04, 0.04, -0.04], [x + 0.04, 2.6, 0.04], jade);
          beam(p, [c, 2.5, -0.04], [d, 2.6, 0.04], jade);
          pane(p, [[c, 0.74, 0], [d, 0.74, 0], [d, 2.5, 0], [c, 2.5, 0]]);
        });
      }
      beam(q, [-1.6, 2.72, -0.09], [1.6, 2.9, 0.09], jade);
      beam(q, [-W - 0.1, h - 0.06, -0.14], [W + 0.1, h + 0.12, 0.14], jade);
      pane(q, [[-1.55, 2.9, 0], [1.55, 2.9, 0], [1.55, h, 0], [-1.55, h, 0]]);
      // the round gable
      const g = Array.from({ length: 17 }, (_, i) => top(i / 16));
      pane(q, g.map(([x, y]) => [x, y, 0]).reverse());
      for (let i = 0; i < 16; i++) q.rod([...g[i], 0], [...g[i + 1], 0], 0.11, mat(jade, 7));
      for (let i = 2; i < 15; i += 2) q.rod([0, h, 0], [...g[i], 0], 0.042, mat(iron, 5));
      for (let i = 0; i < 8; i++) q.rod([2.2 * cos((i * PI) / 8), h + 0.95 * sin((i * PI) / 8), 0.01], [2.2 * cos(((i + 1) * PI) / 8), h + 0.95 * sin(((i + 1) * PI) / 8), 0.01], 0.05, mat(amber, 5)); // prettier-ignore
      if (s > 0) sign(q, 'glass', 0, 3.42, 0.16, 5.6, { board: ink });
    });
  for (let i = 0; i <= 8; i++) {
    const z = z0 - (D * i) / 8;
    for (let k = 0; k < 14; k++) {
      const a = top(k / 14),
        b = top((k + 1) / 14);
      if (i && i < 8) o.rod([...a, z], [...b, z], 0.05, mat(iron, 5));
      if (i < 8) pane(o, [[...a, z], [...b, z], [...b, z - D / 8], [...a, z - D / 8]]);
      if (!i && k && k % 2 === 0) o.rod([...a, z0], [...a, z1], 0.04, mat(iron, 5));
    }
  }
  beam(o, [-0.35, h + up, z1], [0.35, h + up + 0.32, z0], jade);
  for (let i = 0; i <= 10; i++) o.ball([0, h + up + 0.42, z1 + (D * i) / 10], 0.1, mat(amber, 8));
  // four beds, each a little jungle. One can lean over the edge, and climb nothing
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      const c = (z0 + z1) / 2 + e * 4.15,
        [a, b] = [s * 2.05, s * 7.55],
        x0 = min(a, b),
        x1 = max(a, b);
      o.span([x0, 0, c - 1.9], [x1, 0.42, c + 1.9], { m: 'wall', c: foot, cap: '#5d3b34', s: 'stone' });
      for (const [p, q] of [[c - 1.9, c - 1.72], [c + 1.72, c + 1.9]]) beam(o, [x0, 0.42, p], [x1, 0.5, q], chalk);
      for (const x of [x0, x1 - 0.18]) beam(o, [x, 0.42, c - 1.9], [x + 0.18, 0.5, c + 1.9], chalk);
      for (let i = 0; i < 9; i++) bush(o, x0 + 0.5 + r() * 4.5, 0.62, c - 1.4 + r() * 2.8, 0.34 + r() * 0.2, { c: leaves[i % 4], foot: 0.41, bloom: petals[(i + (s > 0 ? 2 : 0)) % 5] }); // prettier-ignore
      for (let i = 0; i < 24; i++) {
        const x = x0 + 0.3 + r() * 4.9,
          z = c + (i % 2 ? 1 : -1) * (1.2 + r() * 0.4);
        flower(o, x, 0.42, z, 0.36 + r() * 0.34, petals[(i + e + 1) % 5], ['big', 'daisy', 'spike', 'ball'][i % 4], { k: 1.6 });
      }
      palm(o, s * 5.7, 0.42, c, 2.9 + r() * 0.6, i4(s, e));
      banana(o, s * 3.3, 0.42, c + e * 0.3, r);
    }
  // a small fountain where the ways meet
  const m = (z0 + z1) / 2;
  o.lathe([0, 0, m], [[1.25, 0], [1.25, 0.4], [1.36, 0.42, chalk], [1.36, 0.52, chalk], [1.12, 0.52, chalk], [1.12, 0.4, '#3fa9b6'], [0.3, 0.42, '#7fd0de'], [0.16, 0.46, jade], [0.12, 1.1, jade], [0.6, 1.24, amber], [0.62, 1.32, amber], [0.5, 1.32, '#7fd0de'], [0.08, 1.36, amber], [0.06, 1.8, amber], [0, 1.95, amber]], mat(foot, 26)); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(0, 0.26, m), r: 1.34, h: 0.26 }, { s: 'stone' });
  o.hard({ t: 'cyl', c: o.P(0, 1, m), r: 0.4, h: 1 }, { s: 'stone' });
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    o.tube([[0.5 * cos(a), 1.3, m + 0.5 * sin(a)], [0.72 * cos(a), 1.25, m + 0.72 * sin(a)], [0.86 * cos(a), 0.45, m + 0.86 * sin(a)]], 0.022, mat('#dff4f2', 4)); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    lights(o, [s * 4, 3.9, z0 - 0.2], [s * 4, 3.9, z1 + 0.2], 0.5, 13);
    bench(o, s * 5.4, m, (-s * PI) / 2, { c: jade });
  }
}
const i4 = (s, e) => (s > 0 ? 2 : 0) + (e > 0 ? 1 : 0);
function palm(o, x, y, z, h, seed) {
  const r = dice(seed + 4);
  o.hose([[x, y, z], [x + 0.1, y + h * 0.5, z + 0.05], [x + 0.02, y + h, z]], [0.17, 0.12, 0.1], mat('#9a6a48', 7));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + r() * 0.2,
      l = 1.15 + r() * 0.4,
      at = (t, v) => {
        const d = l * t,
          up = 0.55 * sin(t * 2.3) - 0.62 * t * t;
        return [x + cos(a) * d - sin(a) * v, y + h + up, z + sin(a) * d + cos(a) * v];
      };
    for (let j = 0; j < 5; j++) {
      const t = j / 5,
        k = (j + 1) / 5,
        w = (q) => 0.2 * sin(PI * min(1, q * 0.9 + 0.1));
      for (const s of [-1, 1])
        o.poly([at(t, 0), at(k, 0), at(k, s * w(k)), at(t, s * w(t))], { ...mat((i + j) % 2 ? '#4d9a4f' : '#67ad4d'), two: 1, back: '#3c7d49' }); // prettier-ignore
    }
  }
}
function banana(o, x, y, z, r) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.3,
      l = 1 + r() * 0.5,
      at = (t, v) => [x + cos(a) * l * 0.62 * t - sin(a) * v, y + 0.2 + l * 1.25 * sin(t * 2.1) * 0.9, z + sin(a) * l * 0.62 * t + cos(a) * v]; // prettier-ignore
    for (let j = 0; j < 4; j++) {
      const w = [0.03, 0.17, 0.22, 0.16, 0.01];
      for (const s of [-1, 1])
        o.poly([at(j / 4, 0), at((j + 1) / 4, 0), at((j + 1) / 4, s * w[j + 1]), at(j / 4, s * w[j])], { ...mat(s > 0 ? '#7fbf4e' : '#5fa64a'), two: 1 }); // prettier-ignore
    }
  }
}
function lagoon(o) {
  const r = dice(31),
    shore = [[-11.9, -56], [-11.8, -61], [-11.9, -66], [-13.6, -70], [-17, -71.6], [-21, -70.4], [-23.4, -66], [-23.8, -60], [-22.6, -54], [-19, -50.6], [-15.4, -50.4], [-13, -52.4]]; // prettier-ignore
  for (const [k, y, c] of [[1.05, 0.02, '#c9a873'], [1, 0.036, '#8ac5a2'], [0.93, 0.052, '#48acaa'], [0.78, 0.068, '#2b99a8'], [0.5, 0.084, '#2c8296']]) floorOn(o, shore.map(([x, z]) => [-17.6 + (x + 17.6) * k, -61 + (z + 61) * k]), c, y); // prettier-ignore
  for (let i = 0; i < 54; i++) {
    const a = r() * 6.28,
      d = sqrt(r());
    floorOn(o, disc(-17.6 + 4.8 * d * cos(a), -61 + 8.4 * d * sin(a), 0.1 + 0.3 * r(), 7, 0.035), i % 4 ? '#78d0c5' : '#d8f0dc', 0.1 + i * 0.0004);
  }
  // an island, reeds and lilies
  for (const [k, y, c] of [[1.2, 0.13, '#c9a873'], [1, 0.16, '#7ea950']]) blob(o, -18.4, -62.6, 2 * k, 1.5 * k, c, y, 3);
  for (let i = 0; i < 5; i++) bush(o, -19.4 + i * 0.5, 0.5, -62.9 + (i % 2) * 0.7, 0.55, { c: leaves[i % 4], foot: 0.1, bloom: i % 2 ? '#ff8092' : null }); // prettier-ignore
  for (const [x, z] of [[-12.8, -54.6], [-14.6, -51.9], [-12.6, -67.4], [-14.4, -69.9], [-20.2, -69.8], [-22.4, -56.4], [-22.8, -64.4]]) {
    for (let i = 0; i < 16; i++) {
      const u = x + r() * 0.9 - 0.45,
        v = z + r() * 0.9 - 0.45,
        h = 0.5 + 0.9 * r();
      o.poly([[u - 0.05, 0.04, v], [u + 0.05, 0.04, v], [u + 0.16, h, v + r() * 0.4 - 0.2]], { ...mat(i % 2 ? '#81a846' : '#3e8040'), two: 1 }); // prettier-ignore
      if (i % 5 === 0) o.rod([u, 0.04, v], [u, h, v], 0.013, mat(pine, 4)), o.rod([u, h - 0.05, v], [u, h + 0.12, v], 0.036, mat('#a25935', 5)); // prettier-ignore
    }
    for (let j = 0; j < 5; j++) {
      const u = x + (-17.6 - x) * 0.24 + 1.2 * (r() - 0.5),
        v = z + (-61 - z) * 0.14 + 1.2 * (r() - 0.5);
      floorOn(o, disc(u, v, 0.15 + 0.12 * r(), 9), j % 2 ? '#90ba57' : '#458e53', 0.125 + j * 0.004);
      if (!j) for (let k = 0; k < 5; k++) o.ball([u + 0.07 * sin(k * 1.257), 0.11, v + 0.07 * cos(k * 1.257)], 0.055, mat('#ffc6dc', 5)); // prettier-ignore
    }
  }
  for (let i = 0; i < 15; i++) {
    const a = 1.75 + i * 0.21;
    bush(o, -17.6 + 7.4 * cos(a), 0.7, -61 + 11.4 * sin(a), 1.2 + r() * 0.5, { c: leaves[i % 4], foot: 0, bloom: i % 3 ? null : '#f68199' });
  }
  const c = ['#4a3f63', '#d9728c', '#2f6a66', '#ffc6a4'];
  rail(o, [-12.7, -50.3], [-11.55, -56], c);
  rail(o, [-11.55, -56], [-11.55, -66], c);
  rail(o, [-11.55, -66], [-13.05, -70], c);
  o.in(-11.62, 0, -60.5, PI / 2, (q) => sign(q, 'flamingos', 0, 0.62, 0.2, 3.4, { board: ink, back: 1 }));
}
function meerkats(o) {
  const { x, z, r, h } = HILL;
  o.lathe([x, 0, z], [[r, 0], [r, h - 0.1], [r + 0.09, h - 0.08, chalk], [r + 0.09, h, chalk], [r - 0.14, h, chalk], [r - 0.14, h - 0.16, '#d99c58'], [r * 0.55, h + 0.02, '#e2ab66'], [r * 0.25, h + 0.2, '#e9b974'], [0, h + 0.22, '#e9b974']], mat('#b3603f', 30)); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(x, h / 2 + 0.06, z), r: r + 0.04, h: h / 2 + 0.06 }, { s: 'stone' });
  for (let i = 0; i < 7; i++) rock(o, x + 1.05 * cos(i * 0.9 + 0.2), h - 0.1, z + 1.05 * sin(i * 0.9 + 0.2), 0.17, 0.2, i % 2 ? '#b98f72' : '#a57c66', i); // prettier-ignore
  for (const s of [-1, 1]) beam(o, [x + s * 0.9 - 0.05, 0, z + r + 0.2], [x + s * 0.9 + 0.05, 0.95, z + r + 0.3], pine);
  sign(o, 'meerkats', x, 1.02, z + r + 0.31, 2.1, { board: ink, back: 1 });
}
function food(o) {
  // the kitchen looks over the tables
  o.in(21, 0, -60, -PI / 2, (q) => {
    shell(q, 8.4, 3.7, 4.4, { rooms: [[-3.2, 3.2, 2.6, 2.6]], parapet: 0.5, c: '#d9583f', side: '#c24a38', top: '#8a4a48', cap: chalk });
    inside(q, -3.2, 3.2, 2.6, 2.6, '#f0b765', { floor: '#8a4a48' });
    for (const y of [1.05, 1.55, 2.05]) shelf(q, -3, 3, y, -2.55, 0.3), goods(q, -2.9, 2.9, y, -2.3, y < 1.2 ? 'jjsv' : y < 1.8 ? 'vbjo' : 'sbjb', { k: 1.25, seed: y * 9 }); // prettier-ignore
    counter(q, -3.2, 3.2, -0.6, 0.25, 1, wine, chalk);
    // two big pots, a heap of buns, cones on a stand
    for (const x of [-2.4, -1.5]) q.lathe([x, 1, -0.2], [[0.27, 0], [0.29, 0.34], [0.32, 0.36, amber], [0.27, 0.36, '#8f3a24'], [0, 0.35, '#8f3a24']], mat('#51607c', 16)), steam(q, x, 1.45, -0.2, 0.3, 1.1); // prettier-ignore
    // five, on them four, on them three
    for (let i = 0; i < 12; i++) oval(q, 0.05 + (i < 5 ? i : i < 9 ? i - 4.5 : i - 8) * 0.2, i < 5 ? 1.06 : i < 9 ? 1.17 : 1.28, -0.2, 0.09, 0.07, 0.17, i % 2 ? '#e8ab58' : '#f0bd6c', 9); // prettier-ignore
    for (let x = -3; x <= 3; x += 0.46) flat(q, rect(x - 0.18, 0.12, x + 0.18, 0.86), 0.262, x > 2.6 ? amber : '#a84452');
    bands(q, -4.2, 4.2, [[2.95, 0.14, 0.1, chalk], [3.62, 0.2, 0.2, pine]]); // prettier-ignore
    awning(q, -3.6, 3.6, 2.98, 0.5, 1.3, [chalk, '#f2a63c']);
    sign(q, 'chili', 0, 3.72, 0.24, 5.2, { board: ink, t: 0.14 });
    for (const x of [-3.75, 3.75]) pot(q, x, 0.5, { r: 0.3, h: 0.5, c: jade }), bush(q, x, 0.72, 0.5, 0.36, { c: leaves[1], bloom: '#ffce46' });
  });
  // what lies behind it is hedge
  hedge(o, [[21.7, -50.2], [21.7, -55.4]], 0.95, 0.6, '#3f7f4c'); // prettier-ignore
  hedge(o, [[21.7, -64.7], [21.7, -71.8]], 0.95, 0.6, '#3f7f4c'); // prettier-ignore
  const cols = [['#f2552c', chalk], ['#28847c', chalk], ['#ffbf52', '#f68199'], ['#3f7fc4', chalk], ['#b9508a', chalk]]; // prettier-ignore
  TABLES.forEach(([x, z], i) => {
    table(o, x, z, { r: 0.44, c: chalk, foot: pine });
    chair(o, x - 0.78, z, PI / 2, { c: cols[i][0] });
    chair(o, x + 0.78, z, -PI / 2, { c: cols[i][0] });
    parasol(o, x, z, { r: 1.5, h: 2.25, cols: cols[i], c2: '#8a5a44' });
    // somebody has eaten here
    o.lathe([x - 0.17, 0.75, z + 0.12], [[0.07, 0], [0.13, 0.03], [0, 0.02, i % 2 ? '#c9542f' : '#e8ab58']], mat(chalk, 12));
    o.lathe([x + 0.18, 0.75, z - 0.1], [[0.032, 0], [0.042, 0.13], [0, 0.12, '#8f3a24']], mat(cols[i][0], 9));
  });
  // ice cream from a cart with two big wheels
  o.in(10.4, 0, -72.7, 0.35, (q) => {
    q.box([0, 0.74, 0], [1.7, 0.6, 0.8], { m: 'wall', c: '#f7b7cc', s: 'wood' });
    q.hardBox([0, 0.55, 0], [1.7, 1.1, 0.8], { s: 'wood' });
    beam(q, [-0.92, 1.03, -0.45], [0.92, 1.11, 0.45], chalk);
    for (const s of [-1, 1]) {
      q.rod([s * 0.52, 0.34, 0.41], [s * 0.52, 0.34, 0.47], 0.34, mat('#5d3568', 18)), q.rod([s * 0.52, 0.34, 0.46], [s * 0.52, 0.34, 0.49], 0.24, mat('#ffd9e4', 14)); // prettier-ignore
      q.rod([s * 0.86, 1.1, -0.36], [s * 0.86, 2.3, -0.36], 0.03, mat(chalk, 6));
      q.rod([s * 0.86, 1.1, 0.36], [s * 0.86, 2.18, 0.36], 0.03, mat(chalk, 6));
    }
    awning(q, -1, 1, 2.36, 0.22, 0.62, ['#5d3568', '#ffd9e4'], { w: 0.25 });
    q.in(0, 0, 0, PI, (p) => awning(p, -1, 1, 2.36, 0.22, 0.62, ['#5d3568', '#ffd9e4'], { w: 0.25 }));
    ['#7a3f7f', '#fff1d6', '#e8779a', '#8a5a44'].forEach((c, i) => {
      q.lathe([-0.62 + i * 0.4, 1.1, 0.06], [[0.15, 0], [0.16, 0.09, chalk], [0.12, 0.11, c], [0.05, 0.2, c], [0, 0.22, c]], mat('#b9c3d6', 14));
    });
    sign(q, 'ices', 0, 0.87, 0.42, 1.55, {});
  });
  for (const [a, b] of [[[8.6, -51.2], [20.8, -56]], [[20.8, -56], [8.6, -60.4]], [[8.6, -60.4], [20.8, -64.4]], [[20.8, -64.4], [8.6, -70.6]]]) lights(o, [a[0], 4.1, a[1]], [b[0], 4.1, b[1]], 0.65, 15, ['#fff0bf', '#ffd18a']); // prettier-ignore
  for (const [x, z] of [[8.6, -51.2], [8.6, -60.4], [8.6, -70.6], [20.8, -56], [20.8, -64.4]]) o.box([x, 2.1, z], [0.12, 4.2, 0.12], { m: 'wall', c: pine, s: 'wood' }); // prettier-ignore
}
/** the head of a tiger cub cut out of boards and painted, a metre and a half across */
function cub(o) {
  const fur = '#f28b3c',
    egg = (x, y, a, b, n = 16) => disc(x, y, a, n, b),
    on = (pts, z, c) => flat(o, pts, z, c, { m: 'wall' });
  for (const s of [-1, 1]) {
    o.prism(egg(s * 0.5, 0.42, 0.25, 0.25, 12), -0.06, 0, mat('#d9702f'));
    on(egg(s * 0.5, 0.4, 0.14, 0.14, 10), 0.005, '#ffce9a');
  }
  o.prism(egg(0, 0, 0.74, 0.6, 20), -0.07, 0.05, mat(fur));
  on(egg(0, -0.24, 0.4, 0.27), 0.056, '#fff1ce');
  for (const s of [-1, 1]) {
    on(egg(s * 0.29, 0.07, 0.13, 0.15, 12), 0.056, '#fff1ce');
    on(egg(s * 0.27, 0.05, 0.075, 0.1, 10), 0.062, ink);
    on(egg(s * 0.25, 0.09, 0.028, 0.034, 6), 0.068, chalk);
    for (const y of [0.02, -0.2]) on(s > 0 ? [[0.52, y], [0.71, y - 0.06], [0.71, y + 0.07]] : [[-0.52, y], [-0.71, y + 0.07], [-0.71, y - 0.06]], 0.056, wine); // prettier-ignore
    on(s > 0 ? [[0.02, -0.27], [0.16, -0.36], [0.27, -0.28], [0.17, -0.41]].reverse() : [[-0.02, -0.27], [-0.16, -0.36], [-0.27, -0.28], [-0.17, -0.41]], 0.062, wine);
  }
  for (const [x, l] of [[-0.17, 0.2], [0, 0.27], [0.17, 0.2]]) on([[x - 0.05, 0.56 - Math.abs(x) * 0.18], [x, 0.56 - l], [x + 0.05, 0.56 - Math.abs(x) * 0.18]], 0.056, wine); // prettier-ignore
  on([[-0.1, -0.12], [0, -0.23], [0.1, -0.12]], 0.062, '#e77f7a');
}
/** logs and boxes, higher and higher: up to a den with a view over the elephants */
function climb(o) {
  const at = [[14.6, -31.9, 0.55, 0.5], [15.9, -32.1, 0.55, 0.9], [17.2, -31.8, 0.6, 1.35], [18.4, -31.1, 0.6, 1.8]]; // prettier-ignore
  at.forEach(([x, z, r, h], i) => {
    o.lathe([x, 0, z], [[r, 0], [r, h - 0.05], [r + 0.04, h - 0.04, chalk], [r + 0.04, h, chalk], [r - 0.09, h, ['#ef8f5a', '#ffce46', '#44b5aa', '#f68199'][i]], [0, h, ['#ef8f5a', '#ffce46', '#44b5aa', '#f68199'][i]]], mat(['#b8623a', '#c97b3f', '#2f8a80', '#b04a6a'][i], 14)); // prettier-ignore
    // a paw print on top says where to put your foot
    for (const [a, b, k] of [[0, 0.09, 0.15], [-0.17, -0.09, 0.055], [-0.06, -0.16, 0.06], [0.06, -0.16, 0.06], [0.17, -0.09, 0.055]]) floorOn(o, disc(x + a * r * 1.6, z + b * r * 1.6, k * r * 1.6, 10), chalk, h + 0.006); // prettier-ignore
    o.hard({ t: 'cyl', c: o.P(x, h / 2, z), r: r + 0.03, h: h / 2 }, { s: 'wood' });
  });
  o.in(18.6, 0, -28.7, 0, (q) => {
    q.box([0, 1.12, 0], [2.7, 2.24, 2.5], { m: 'wall', c: '#2f8a80', s: 'wood' });
    q.box([0, 2.27, 0], [2.86, 0.1, 2.66], { m: 'wall', c: amber, s: 'deck' });
    for (const [a, w] of [[0, 2.5], [PI, 2.5], [-PI / 2, 2.7]])
      q.in(0, 0, 0, a, (p) => {
        const d = w === 2.7 ? 1.36 : 1.26;
        // a paw as big as a door
        flat(p, disc(0, 0.9, 0.36, 16, 0.3), d, '#ffe39b');
        for (let i = -1.5; i <= 1.5; i++) flat(p, disc(i * 0.3, 1.42 - Math.abs(i) * 0.09, 0.13, 10, 0.16), d, '#ffe39b');
        holdOn(p, -1.2, 1.2, 2.32, d + 0.07);
      });
    for (const [x, z] of [[-1.3, -1.2], [1.3, -1.2], [-1.3, 1.2], [1.3, 1.2]]) q.box([x, 3.3, z], [0.12, 2, 0.12], { m: 'wall', c: wine, s: 'wood' }); // prettier-ignore
    // a striped roof like the ticket booth's, and on its front a cub looks out over the yard
    for (const [x, z] of [[-1.35, 0], [1.35, 0]]) beam(q, [x - 0.07, 4.22, z - 1.3], [x + 0.07, 4.34, z + 1.3], wine);
    for (const z of [-1.25, 1.25]) beam(q, [-1.35, 4.22, z - 0.07], [1.35, 4.34, z + 0.07], wine);
    const E = [[-1.62, 1.52], [1.62, 1.52], [1.62, -1.52], [-1.62, -1.52]];
    E.forEach((a, i) => {
      const b = E[(i + 1) % 4],
        e = (t) => [a[0] + (b[0] - a[0]) * t, 4.3, a[1] + (b[1] - a[1]) * t];
      for (let j = 0; j < 4; j++) {
        const [u, v, c] = [e(j / 4), e((j + 1) / 4), j % 2 ? chalk : '#f28b3c'];
        q.poly([u, v, [0, 5.35, 0]], { ...mat(c), two: 1, back: '#b8623a' });
        q.poly([[u[0], 4.16, u[2]], [v[0], 4.16, v[2]], v, u], { ...mat(c), two: 1 });
      }
    });
    q.in(0, 4.92, 1.42, 0, (p) => cub(p));
    railing(q, -1.3, 1.3, 2.32, 1.24, { c: wine, h: 0.8, pitch: 0.32 });
    q.in(1.34, 0, 0, PI / 2, (p) => railing(p, -1.2, 1.2, 2.32, 0, { c: wine, h: 0.8, pitch: 0.32 }));
    sign(q, 'play', 0, 1.9, 1.29, 1.9, { board: ink });
    // and down again: a slide
    q.in(-1.4, 0, 0.2, -PI / 2, (p) => {
      const n = 9,
        y = (t) => 2.3 * (1 - t) ** 1.35 + 0.16 * t,
        z = (t) => 3.1 * t;
      for (let i = 0; i < n; i++) {
        const a = i / n,
          b = (i + 1) / n;
        p.poly([[-0.38, y(b), z(b)], [0.38, y(b), z(b)], [0.38, y(a), z(a)], [-0.38, y(a), z(a)]], { ...mat('#ffce46'), two: 1 });
        for (const s of [-1, 1]) p.poly([[s * 0.4, y(a), z(a)], [s * 0.4, y(b), z(b)], [s * 0.4, y(b) + 0.2, z(b)], [s * 0.4, y(a) + 0.2, z(a)]], { ...mat('#ef4540'), two: 1 }); // prettier-ignore
      }
      p.skin([[-0.42, 0, 0], [0.42, 0, 0], [0.42, 0, 3.1], [-0.42, 0, 3.1], [-0.42, 2.3, 0], [0.42, 2.3, 0], [0.42, 0.14, 3.1], [-0.42, 0.14, 3.1]], [4, 7, 6, 4, 6, 5, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5], { s: 'wood' }); // prettier-ignore
    });
  });
}
/** animals cut out of green: a big elephant, a giraffe, a little hippo */
function topiary(o) {
  const g = '#5ca24f',
    b = (x, y, z, r, c = g, more) => bush(o, x, y, z, r, { c, tufts: 5, ...more });
  // the elephant
  const [ex, ez] = [-17.2, -30.9];
  const dark = '#43854a',
    leg = (x, z, r, h, c) => o.lathe([x, 0, z], [[r * 1.12, 0], [r * 1.12, 0.1], [r, 0.16], [r * 0.92, h * 0.6], [r * 1.2, h]], mat(c, 9)),
    ear = (x, y, z, w, h) => o.plant({ kind: 'bush', at: [x, y, z], size: [w, h, 0.42], color: '#6fae52', color2: '#8cc062', seed: 7, dab: 0.16 }); // prettier-ignore
  for (const [u, v] of [[-0.75, -0.42], [0.62, -0.42], [-0.75, 0.42], [0.62, 0.42]]) leg(ex + u, ez + v, 0.3, 1.15, dark);
  b(ex - 0.5, 1.6, ez, 0.86), b(ex + 0.35, 1.68, ez, 0.88), b(ex + 1.35, 2.1, ez, 0.62);
  for (const s of [-1, 1]) {
    ear(ex + 0.98, 1.42, ez + s * 0.68, 1.15, 1.2);
    o.hose([[ex + 1.7, 1.75, ez + s * 0.3], [ex + 1.98, 1.5, ez + s * 0.38], [ex + 2.25, 1.46, ez + s * 0.4], [ex + 2.46, 1.58, ez + s * 0.38]], [0.08, 0.07, 0.05, 0.012], mat(chalk, 8)); // prettier-ignore
    o.ball([ex + 1.78, 2.24, ez + s * 0.4], 0.055, mat(ink, 8));
  }
  o.hose([[ex + 1.75, 2, ez], [ex + 2.12, 1.72, ez], [ex + 2.27, 1.25, ez], [ex + 2.34, 0.82, ez], [ex + 2.58, 0.6, ez], [ex + 2.84, 0.74, ez]], [0.32, 0.25, 0.18, 0.14, 0.12, 0.09], mat(g, 12)); // prettier-ignore
  o.hose([[ex - 1.25, 1.8, ez], [ex - 1.5, 1.45, ez], [ex - 1.52, 1, ez]], [0.07, 0.05, 0.04], mat(dark, 6));
  o.hardBox([ex + 0.2, 1.2, ez], [2.9, 2.4, 1.5], { s: 'plant' });
  o.hardBox([ex + 2.2, 0.95, ez], [0.6, 1.9, 0.5], { s: 'plant' });
  // the giraffe
  const [gx, gz] = [-19.9, -31.6];
  const tall = { flat: 1, bloom: '#ffce46' };
  for (const [u, v] of [[-0.45, -0.28], [0.42, -0.28], [-0.45, 0.28], [0.42, 0.28]]) leg(gx + u, gz + v, 0.14, 1.35, '#5f9042');
  b(gx - 0.3, 1.62, gz, 0.52, '#7faf4a', tall), b(gx + 0.25, 1.72, gz, 0.52, '#7faf4a', tall);
  o.hose([[gx + 0.45, 1.8, gz], [gx + 0.75, 2.5, gz], [gx + 0.95, 3.2, gz], [gx + 1.1, 3.8, gz]], [0.36, 0.25, 0.2, 0.19], mat('#7faf4a', 9)); // prettier-ignore
  b(gx + 1.15, 3.88, gz, 0.31, '#7faf4a', { flat: 0.9 }), b(gx + 1.48, 3.76, gz, 0.2, '#94c05a');
  for (const s of [-1, 1]) {
    o.rod([gx + 1.05, 4.05, gz + s * 0.12], [gx + 1.02, 4.42, gz + s * 0.15], 0.035, mat('#5f9042', 5));
    o.ball([gx + 1.02, 4.44, gz + s * 0.15], 0.07, mat('#ffce46', 7));
    o.ball([gx + 1.36, 3.98, gz + s * 0.19], 0.045, mat(ink, 7));
  }
  o.hardBox([gx, 1.1, gz], [1.2, 2.2, 1], { s: 'plant' });
  // and somebody small in front
  b(-15.4, 0.42, -31.9, 0.44, '#3f7f4c'), b(-14.85, 0.5, -31.9, 0.32, '#3f7f4c');
  o.hardBox([-15.2, 0.4, -31.9], [1.2, 0.8, 0.7], { s: 'plant' });
  for (let i = 0; i < 30; i++) tulip(o, -20.9 + i * 0.22, 0, -32.75 + 0.12 * (i % 2), 0.26, petals[(i >> 2) % 5]);
  bench(o, -20.6, -27.9, 2.2);
  lampPost(o, -18.4, -26.7, { c: '#235550', h: 3.37 });
  lampPost(o, 20.7, -27.2, { c: '#235550', h: 3.37 });
}
/** the strip behind the butterfly house, and what closes the gardens off on all sides */
function borders(o) {
  const r = dice(52);
  for (const [x, z, a, b, k] of [[5.6, -55.6, 1.5, 0.95, 4], [-2.6, -75.1, 1.7, 0.7, 3], [3.2, -75.1, 1.7, 0.7, 6], [6.9, -75, 1.3, 0.75, 8]]) bed(o, x, z, a, b, k); // prettier-ignore
  bench(o, 0.3, -75.3, 0);
  for (const s of [-1, 1]) lampPost(o, s * 3.5, -56.4, { c: '#235550', h: 3.4 });
  lampPost(o, -8.7, -75.5, { c: '#235550', h: 3.4 }), lampPost(o, 7.9, -72.2, { c: '#235550', h: 3.4 });
  const row = (a, b, n, k = 1.2) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      bush(o, a[0] + (b[0] - a[0]) * t, 0.7 + r() * 0.2, a[1] + (b[1] - a[1]) * t, k + r() * 0.3, { c: leaves[i % 4], foot: 0, bloom: i % 4 === 2 ? petals[i % 5] : null }); // prettier-ignore
    }
  };
  // a step further back than the others: with your back to it the camera has to fit in between
  row([-13.9, -79.7], [13.6, -79.7], 16), row([13.9, -79.1], [23.5, -74], 6);
  row([23.3, -72], [23.6, -65], 5), row([23.3, -55], [23.3, -50], 4);
  for (const s of [-1, 1]) row([s * 22.8, -26.4], [s * 22.8, -33.2], 6, 1.3), row([s * 19.4, -23.6], [s * 23, -24.4], 4, 1.1);
  row([-23.4, -34.5], [-20.6, -35], 3, 0.8), row([-15.6, -48.6], [-13.8, -50.4], 2, 0.8);
}
export const NORTH = [
  piece('northern walks', [0, 0, 0], 0, floors),
  piece('Elephant House back', [0, 0, 0], 0, backs),
  piece('arches', [0, 0, 0], 0, walks),
  piece('elephant yard', [0, 0, 0], 0, elephantYard),
  piece('carousel floor', [0, 0, 0], 0, round),
  piece('Penguin Cove', [0, 0, 0], 0, penguins),
  piece('Cat Canyon', [0, 0, 0], 0, canyon),
  piece('Butterfly House', [0, 0, 0], 0, hall),
  piece('Flamingo Lagoon', [0, 0, 0], 0, lagoon),
  piece('meerkat hill', [0, 0, 0], 0, meerkats),
  piece('food court', [0, 0, 0], 0, food),
  piece('Cub Climb', [0, 0, 0], 0, climb),
  piece('topiary', [0, 0, 0], 0, topiary),
  piece('borders', [0, 0, 0], 0, borders),
];
