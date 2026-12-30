// What stands on the promenade between the rail and the water: kitchens on wheels, tables, a stage, trees in boxes, tanks full of fish,
// an octopus one can climb. In the space of the waterfront model: +x north, +z inland, y 0 is the deck.
import { shell, awning, bands } from '../kit/build.js';
import { beam, dice, flat, floorOn, inside, goods, shelf, counter, rect, disc, steam, tone } from '../kit/draw.js';
import { bicycle, bulbs, bush, chair, crate, flower, lampPost, parasol, table, treeAt } from '../kit/things.js';
import { PIER, TABLES, WALK, downtown } from './pier-plan.js';
import { sign } from './signs.js';
const { PI, sin, cos } = Math;
const cream = '#fff1d6',
  navy = '#263954',
  teal = '#1f716d',
  gold = '#ffb936',
  red = '#e13b43',
  cedar = '#a75f45',
  paint = (c, o) => ({ m: 'wall', s: null, c, seg: 8, ...o });
/** trees on the deck: x, z in the model, how wide the box is */
export const BOXES = [
  [-17.9, -31.2, 1.4],
  [30, -31.8, 1.5],
  [30, -50.6, 1.4],
  [-30, -44.5, 1.4],
];
export const deckTrees = BOXES.map(([x, z], i) => {
  const [a, b] = downtown(x, z);
  return treeAt('deck-' + i, a, b, 3 + (i % 3) * 0.35, 4.5 + (i % 2) * 0.6, ['#5f9a4a', '#e58a45', '#6fa552'][i % 3], ['#b6cf5e', '#ffcf7a', '#cfe07a'][i % 3], { y: PIER.y + 0.5, seed: 240 + i, cell: 'pier', surf: 'wire' }); // prettier-ignore
});
/** light flags let into the planks where most people walk, waves along both edges */
function way(o) {
  const mark = { m: 'mark' },
    cs = ['#d9c7ae', '#cfbca3', '#e2d2ba', '#d4c2a9'];
  let i = 0;
  for (let x = PIER.left + 0.6; x < PIER.right - 1.2; x += 1.5)
    for (let j = 0; j < 4; j++, i++) {
      const z = -46.55 + j * 0.98,
        s = j % 2 ? 0.75 : 0;
      floorOn(o, rect(x + s + 0.012, z + 0.012, Math.min(PIER.right - 0.5, x + s + 1.488), z + 0.968), cs[(i * 7 + j) % 4], 0.0125, mark);
    }
  for (const z of [-46.86, -42.36])
    for (let x = PIER.left + 0.6, k = 0; x < PIER.right - 1; x += 0.8, k++)
      floorOn(o, [[x, z - 0.11], [x + 0.4, z - 0.02], [x + 0.8, z - 0.11], [x + 0.8, z + 0.07], [x + 0.4, z + 0.16], [x, z + 0.07]], k % 2 ? '#2f8a8c' : teal, 0.0125, mark); // prettier-ignore
}
/** a kitchen on wheels. Its hatch looks to +z */
function truck(o, name, c, c2, seed) {
  shell(o, 4.4, 2.95, 2.3, { rooms: [[-1.35, 1.75, 2.35, 1.7]], parapet: 0, c, side: tone(c, -0.08), top: tone(c, 0.3), s: 'metal' });
  inside(o, -1.35, 1.75, 2.35, 1.7, '#ffd9a0', { floor: '#8a5a44' });
  for (const y of [1.45, 1.9]) shelf(o, -1.25, 1.65, y, -1.66, 0.24), goods(o, -1.2, 1.6, y, -1.5, y < 1.6 ? 'jvbo' : 'sbjj', { k: 1, seed: seed + y });
  counter(o, -1.4, 1.8, -0.4, 0.3, 1.02, c2, cream);
  for (const [x, k] of [[-0.8, '#e8a05c'], [0.1, '#8f3a24']]) o.lathe([x, 1.02, -0.05], [[0.2, 0], [0.22, 0.24], [0.24, 0.26, gold], [0.2, 0.26, k], [0, 0.25, k]], paint('#6a7690', { seg: 14 })), steam(o, x, 1.35, -0.05, 0.24, 1); // prettier-ignore
  bands(o, -2.215, 2.215, [[0.38, 0.1, 0.03, c2], [0.52, 0.05, 0.03, cream]]);
  awning(o, -1.55, 1.95, 2.55, 0.36, 1.15, [c2, cream], { w: 0.35 });
  sign(o, name, 0.1, 3.18, -0.2, 3.7, { board: navy, t: 0.12 });
  for (const x of [-1.5, 1.5])
    for (const z of [0.02, -2.32]) o.rod([x, 0.32, z - 0.08], [x, 0.32, z + 0.08], 0.34, paint(navy, { seg: 14 })), o.rod([x, 0.32, z - 0.09], [x, 0.32, z + 0.09], 0.17, paint(cream, { seg: 10 })); // prettier-ignore
  // the cab, with a lamp and a step
  o.box([-2.75, 0.95, -1.15], [1.1, 1.5, 2.1], paint(c2, { s: 'metal' }));
  o.poly([[-2.2, 2.5, -0.1], [-3.3, 1.7, -0.1], [-3.3, 1.7, -2.2], [-2.2, 2.5, -2.2]], paint('#a8d3e2', { two: 1 }));
  for (const z of [-0.4, -1.9]) o.ball([-3.31, 0.95, z], 0.14, { m: 'glow', c: '#fff3c4', s: null, seg: 9, rings: 6 });
  // what there is today
  o.in(-1.95, 0, 0.95, 0.25, (q) => {
    q.box([0, 0.55, 0], [0.62, 1.05, 0.06], paint('#33424e', { s: 'wood', pitch: -0.12 }));
    for (let i = 0; i < 4; i++) flat(q, rect(-0.2, 0.3 + i * 0.16, 0.05 + (i % 3) * 0.07, 0.35 + i * 0.16), 0.13 - i * 0.02, i === 3 ? gold : cream);
  });
}
function eat(o) {
  o.in(-28.2, 0, -33.4, PI, (q) => truck(q, 'clam', '#3f8fa6', '#f0573c', 3));
  o.in(-22.3, 0, -33.4, PI, (q) => truck(q, 'donut', '#f2a0b4', '#7a4f9a', 8));
  const cols = [[red, cream], [teal, cream], [gold, '#f2855c'], ['#3f7fc4', cream]]; // prettier-ignore
  TABLES.forEach(([x, z], i) => {
    table(o, x, z, { r: 0.44, c: cream, foot: navy });
    for (const s of [-1, 1]) chair(o, x + s * 0.78, z, (-s * PI) / 2, { c: cols[i][0] });
    parasol(o, x, z, { r: 1.4, h: 2.25, cols: cols[i], c2: cedar });
    o.lathe([x - 0.15, 0.75, z + 0.1], [[0.08, 0], [0.13, 0.08], [0.11, 0.08, i % 2 ? '#f2a0b4' : '#f0dcb0'], [0, 0.09]], paint(cream, { seg: 12 })); // prettier-ignore
  });
  for (const [a, b] of [[[-30.5, -40.6], [-24.6, -35.2]], [[-24.6, -35.2], [-18.3, -40.2]]]) bulbs(o, [a[0], 3.7, a[1]], [b[0], 3.7, b[1]], 0.45, 12, ['#fff0bf', '#ffd18a']); // prettier-ignore
  for (const [x, z] of [[-30.5, -40.6], [-18.3, -40.2]]) o.box([x, 1.9, z], [0.12, 3.8, 0.12], paint(navy, { s: 'metal' }));
  // for the people of the ferry and of the wheel
  for (const [x, z, c, c2, name] of [[-24.9, -47, '#f0573c', cream, 'tickets']]) // prettier-ignore
    o.in(x, 0, z, 0, (q) => {
      shell(q, 1.7, 2.35, 1.4, { rooms: [[-0.6, 0.6, 2.05, 1]], parapet: 0, c, top: navy });
      inside(q, -0.6, 0.6, 2.05, 1, '#ffd38a');
      counter(q, -0.62, 0.62, -0.3, 0.14, 1, navy, c2);
      goods(q, -0.5, 0.5, 1.5, -0.8, 'tbo', { k: 1 });
      // the three sides without a counter: a wave under a sun
      for (const [u, v, a, w] of [[0, -1.4, PI, 1.7], [-0.85, -0.7, -PI / 2, 1.4], [0.85, -0.7, PI / 2, 1.4]])
        q.in(u, 0, v, a, (p) => {
          const l = w / 2 - 0.06,
            wave = (y, k) => Array.from({ length: 9 }, (_, i) => [l - (2 * l * i) / 8, y + 0.09 * sin(i * 1.6 + k)]);
          flat(p, disc(0.1, 1.5, 0.34, 16), 0.008, gold, { m: 'wall' });
          flat(p, [[-l, 0.24], [l, 0.24], ...wave(1.22, 0)], 0.014, cream, { m: 'wall' });
          flat(p, [[-l, 0.24], [l, 0.24], ...wave(0.92, 2)], 0.02, teal, { m: 'wall' });
          beam(p, [-w / 2 - 0.03, 0, 0], [w / 2 + 0.03, 0.26, 0.05], navy);
          beam(p, [-w / 2 - 0.08, 2.24, 0], [w / 2 + 0.08, 2.38, 0.08], navy);
          for (const s of [-1, 1]) beam(p, [(s * w) / 2 - 0.05, 0.26, -0.04], [(s * w) / 2 + 0.05, 2.24, 0.04], cream);
        });
      awning(q, -0.9, 0.9, 2.36, 0.3, 0.7, [c, cream], { w: 0.3 });
      sign(q, name, 0, 2.62, 0.02, 1.9, { board: navy });
    });
}
/** a small stage under a wooden wave, logs to sit on, grass on a slope */
function stage(o) {
  const x = 25.5,
    z = -32.4;
  o.box([x, 0.2, z], [6, 0.4, 3.2], paint('#8d4f3c', { s: 'wood' }));
  o.box([x, 0.42, z], [6.16, 0.06, 3.36], paint('#d49461', { s: 'deck' }));
  for (let i = 0; i < 12; i++) beam(o, [x - 3.05, 0.45, z - 1.65 + i * 0.275], [x + 3.05, 0.456, z - 1.4 + i * 0.275], i % 2 ? '#cd8651' : '#d99c69');
  beam(o, [x - 3.1, 0.02, z - 1.72], [x + 3.1, 0.4, z - 1.62], teal);
  const curve = (t) => [0.15 + 3.75 * sin(t * PI * 0.62), 1.35 - 3.1 * (1 - cos(t * PI * 0.5))];
  for (let j = 0; j < 15; j++) {
    const u = x - 3 + j * 0.4286,
      c = ['#c98a55', '#d99c69', '#b97848'][j % 3];
    for (let i = 0; i < 8; i++) {
      const [y0, z0] = curve(i / 8),
        [y1, z1] = curve((i + 1) / 8);
      o.poly([[u, y0 + 0.3, z + z0], [u + 0.41, y0 + 0.3, z + z0], [u + 0.41, y1 + 0.3, z + z1], [u, y1 + 0.3, z + z1]], paint(c, { two: 1, back: tone(c, -0.12) })); // prettier-ignore
    }
  }
  o.hardBox([x, 1.9, z + 1.42], [6.1, 3.4, 0.2], { s: 'wood' });
  for (let i = 0; i < 9; i++) o.ball([x - 2.7 + i * 0.675, 3.72, z - 1.5], 0.075, { m: 'glow', c: i % 2 ? '#ffd18a' : '#fff0bf', s: null, seg: 7, rings: 5 }); // prettier-ignore
  // an amplifier, a guitar case open for coins
  o.box([x + 1.5, 0.8, z + 0.2], [0.72, 0.7, 0.4], paint('#33304f', { s: 'wood' }));
  o.in(x + 1.5, 0.8, z - 0.01, PI, (q) => flat(q, disc(0, 0, 0.25, 14), 0.006, '#6a6590'));
  o.box([x - 0.3, 0.05, z - 2.5], [1.2, 0.1, 0.42], paint('#33304f'));
  beam(o, [x - 0.84, 0.1, z - 2.66], [x + 0.24, 0.112, z - 2.34], '#b8447a');
  for (let i = 0; i < 9; i++) o.lathe([x - 0.75 + ((i * 0.37) % 0.9), 0.112, z - 2.6 + ((i * 0.13) % 0.22)], [[0.028, 0], [0.028, 0.01], [0, 0.01]], paint(gold, { seg: 7 })); // prettier-ignore
  for (const [a, b, yaw] of [[23.1, -38.4, 0.22], [28, -38.3, -0.22]]) // prettier-ignore
    o.in(a, 0, b, yaw, (q) => {
      q.rod([-1.15, 0.24, 0], [1.15, 0.26, 0], 0.24, paint('#b88a66', { seg: 10 }));
      for (const s of [-1, 1]) q.rod([s * 1.15, 0.25, 0], [s * 1.17, 0.25, 0], 0.2, paint('#ecd0a4', { seg: 10 }));
      q.hardBox([0, 0.24, 0], [2.3, 0.46, 0.44], { s: 'wood' });
    });
}
function boxes(o) {
  const r = dice(17);
  BOXES.forEach(([x, z, w], i) => {
    o.box([x, 0.27, z], [w, 0.54, w], paint(cedar, { s: 'wood' }));
    for (const s of [-1, 1]) beam(o, [x - w / 2 - 0.04, 0.5, z + (s * w) / 2 - 0.06], [x + w / 2 + 0.04, 0.58, z + (s * w) / 2 + 0.06], '#d99c69'), beam(o, [x + (s * w) / 2 - 0.06, 0.5, z - w / 2], [x + (s * w) / 2 + 0.06, 0.58, z + w / 2], '#d99c69'); // prettier-ignore
    o.hard({ t: 'cyl', c: o.P(x, 1.7, z), r: 0.17, h: 1.2 }, { s: 'wood' });
    for (let k = 0; k < 6; k++) bush(o, x + (w / 2 - 0.25) * cos(k * 1.05), 0.62, z + (w / 2 - 0.25) * sin(k * 1.05), 0.24, { c: ['#5f8f4a', '#7ea950'][k % 2], bloom: k % 2 ? ['#f2552c', '#ffd56b', '#e8447a'][i % 3] : null, n: 6 }); // prettier-ignore
  });
  // long troughs of beach grass and lupins, where the promenade would be bare
  for (const [x, z, w] of [[12.8, -41.3, 2.4], [-4.4, -41.3, 1.8]]) { // prettier-ignore
    o.box([x, 0.24, z], [w, 0.48, 0.66], paint(teal, { s: 'wood' }));
    beam(o, [x - w / 2 - 0.04, 0.46, z - 0.37], [x + w / 2 + 0.04, 0.53, z + 0.37], gold);
    beam(o, [x - w / 2 + 0.05, 0.5, z - 0.28], [x + w / 2 - 0.05, 0.54, z + 0.28], '#5a3040');
    for (let i = 0; i < w * 16; i++) {
      const a = x - w / 2 + 0.15 + r() * (w - 0.3),
        b = z - 0.22 + r() * 0.44,
        h = 0.4 + r() * 0.42;
      o.poly([[a - 0.025, 0.52, b], [a + 0.025, 0.52, b], [a + (r() - 0.5) * 0.36, 0.52 + h, b + (r() - 0.5) * 0.2]], paint(i % 3 ? '#a9b45a' : '#d6c878', { two: 1 })); // prettier-ignore
    }
    for (let i = 0; i < w * 5; i++) flower(o, x - w / 2 + 0.2 + r() * (w - 0.4), 0.52, z - 0.2 + r() * 0.4, 0.42 + r() * 0.24, ['#7f6fd0', '#e8779a', '#fff1d6'][i % 3], 'spike', { k: 1.5 }); // prettier-ignore
  }
  for (const [x, z] of [[-10.7, -42.05], [14.6, -41.6], [-29.9, -47]]) lampPost(o, x, z, { c: navy, h: 3.7, arms: 2, yaw: PI / 2 }); // prettier-ignore
}
/** behind the glass of the aquarium and of the pavilion: water, weed, sand. The fish that move are in crowd-life.js */
function tank(o, x0, x1, y0, y1, z, seed) {
  const r = dice(seed),
    G = { m: 'glow', s: null };
  const q = (p, c, k) => o.poly(p.map(([x, y]) => [x, y, z + k]), { ...G, c }); // prettier-ignore
  const H = y1 - y0,
    W = x1 - x0;
  ['#0f5a86', '#17729c', '#2290b0', '#43b2c4'].forEach((c, i) => q(rect(x0, y0 + (H * i) / 4, x1, y0 + (H * (i + 1)) / 4), c, 0));
  // light falls in from above
  for (let i = 0; i < W; i++) q([[x0 + i + 0.1, y1], [x0 + i + 0.5, y1], [x0 + i + 0.15 + r() * 0.3, y0 + H * 0.3], [x0 + i - 0.05, y0 + H * 0.3]].map(([x, y]) => [Math.max(x0, x), y]).reverse(), i % 2 ? '#5cc3cf' : '#3aa6bd', 0.008 + (i % 2) * 0.006); // prettier-ignore
  const sand = Array.from({ length: 9 }, (_, i) => [x1 - (W * i) / 8, y0 + 0.16 + 0.12 * sin(i * 1.3 + seed)]);
  q([[x0, y0], [x1, y0], ...sand], '#e6c98f', 0.022);
  for (let i = 0; i < W * 1.6; i++) {
    const x = x0 + 0.3 + r() * (W - 0.6),
      c = ['#f2855c', '#e8779a', '#ffce6a', '#8f6fc4'][i % 4],
      h = 0.18 + r() * 0.3;
    for (let k = -1; k <= 1; k++) q(disc(x + k * 0.13, y0 + 0.2 + h * (k ? 0.6 : 1), 0.1 + r() * 0.05, 8), k ? tone(c, -0.14) : c, 0.03 + (i % 4) * 0.008 + (k ? 0 : 0.004));
  }
  for (let i = 0; i < W * 0.8; i++) {
    const x = x0 + 0.2 + r() * (W - 0.4),
      h = H * (0.45 + r() * 0.45);
    for (let k = 0; k < 6; k++) {
      const y = y0 + 0.12 + (h * k) / 6,
        a = 0.09 * sin(k * 1.4 + i),
        b = 0.09 * sin((k + 1) * 1.4 + i);
      q([[x + a - 0.035, y], [x + a + 0.035, y], [x + b + 0.035, y + h / 6], [x + b - 0.035, y + h / 6]], i % 2 ? '#2f7a4a' : '#56994c', 0.064 + i * 0.006);
      q([[x + a, y + 0.03], [x + a + (k % 2 ? 0.2 : -0.2), y + h / 8], [x + a, y + 0.1]].slice(0, 3), i % 2 ? '#3f9156' : '#6fb25a', 0.067 + i * 0.006);
    }
  }
}
export const TANKS = [
  [-5.45, -1.6, 0.35, 2.4, -48.2, 1],
  [0, 3.85, 0.35, 2.4, -48.2, 1],
  [-5.5, 5.5, 0.5, 2.6, -39.98, -1],
];
function sea(o) {
  for (const [a, b, y0, y1, z, side] of TANKS) {
    // the pavilion looks the other way
    o.in(0, 0, z, side > 0 ? 0 : PI, (q) => {
      const [x0, x1] = side > 0 ? [a, b] : [-b, -a];
      tank(q, x0, x1, y0, y1, 0, x1 + 7);
      for (const [u, v, w, h] of [[x0 - 0.12, y0 - 0.12, x1 + 0.12, y0], [x0 - 0.12, y1, x1 + 0.12, y1 + 0.12], [x0 - 0.12, y0, x0, y1], [x1, y0, x1 + 0.12, y1]]) beam(q, [u, v, -0.02], [w, h, 0.14], gold); // prettier-ignore
      for (let i = 1; i < Math.round((x1 - x0) / 1.9); i++) {
        const x = x0 + ((x1 - x0) * i) / Math.round((x1 - x0) / 1.9);
        beam(q, [x - 0.04, y0, 0.05], [x + 0.04, y1, 0.12], '#c7ede6');
      }
      beam(q, [x0 - 0.16, y0 - 0.26, 0], [x1 + 0.16, y0 - 0.12, 0.3], teal);
    });
  }
  // an otter in bronze at the door
  o.in(5, 0, -46.9, -0.5, (q) => {
    q.box([0, 0.2, 0], [0.9, 0.4, 0.7], paint('#8a7d7c', { s: 'stone' }));
    const c = '#c98a4a';
    q.hose([[-0.35, 0.5, 0], [0, 0.62, 0], [0.18, 0.95, 0], [0.2, 1.22, 0.02]], [0.13, 0.19, 0.16, 0.12], paint(c, { seg: 11 }));
    q.hose([[-0.3, 0.48, 0], [-0.55, 0.44, 0.14], [-0.6, 0.46, 0.4]], [0.1, 0.07, 0.03], paint(c, { seg: 8 }));
    q.ball([0.24, 1.36, 0.04], 0.16, paint(c, { seg: 12, rings: 8 })), q.ball([0.33, 1.32, 0.12], 0.09, paint(tone(c, 0.35), { seg: 10, rings: 6 })), q.ball([0.4, 1.35, 0.18], 0.03, paint(navy)); // prettier-ignore
    for (const s of [-1, 1]) q.ball([0.2 + s * 0.02, 1.48, 0.04 + s * 0.11], 0.045, paint(c)), q.ball([0.34 + (s < 0 ? 0.05 : -0.04), 1.41, 0.12 - s * 0.075], 0.022, paint(navy)); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.9, 0), r: 0.3, h: 0.5 }, { s: 'metal' });
  });
}
/** made of rusty red steel by somebody who lives here: arms to sit on, a head to stand on */
function octopus(o) {
  const c = '#e5553f',
    c2 = '#ffb37a',
    [x, z] = [20.9, -51.9];
  o.in(x, 0, z, 0, (q) => {
    floorOn(q, disc(0, 0, 2.7, 40), '#2f8a9c', 0.014, { m: 'mark' });
    floorOn(q, disc(0, 0, 2.45, 40), '#7cc7cf', 0.018, { m: 'mark' });
    q.lathe([0, 0.35, 0], [[0.8, 0], [0.78, 0.35], [0.62, 0.62], [0.86, 1.05], [0.98, 1.5], [0.82, 1.98], [0.46, 2.26], [0, 2.32]], paint(c, { seg: 18 })); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 1.3, 0), r: 0.86, h: 1.3 }, { s: 'metal' });
    for (const s of [-1, 1]) {
      q.ball([s * 0.42, 1.42, 0.78], 0.24, paint(cream, { seg: 14, rings: 9 }));
      q.ball([s * 0.42, 1.44, 0.93], 0.12, paint(navy, { seg: 10, rings: 7 }));
      q.ball([s * 0.42 + 0.04, 1.5, 1.03], 0.035, paint(cream));
    }
    q.hose([[-0.3, 0.98, 0.7], [0, 0.87, 0.8], [0.3, 0.98, 0.7]], [0.045, 0.06, 0.045], paint(navy, { seg: 7 }));
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (PI / 4),
        w = 0.35 * sin(i * 2.4),
        p = (r, y, t = 0) => [sin(a + t) * r, y, cos(a + t) * r],
        up = i % 3 === 0;
      q.hose([p(0.55, 0.62), p(1.05, 0.44, w * 0.3), p(1.55, 0.3, w * 0.7), p(2, up ? 0.62 : 0.24, w), p(2.12, up ? 1.05 : 0.34, w * 1.35), p(1.86, up ? 1.22 : 0.52, w * 1.5)], [0.3, 0.27, 0.22, 0.17, 0.12, 0.05], { ...paint(c, { seg: 10 }), ref: [0, 1, 0] }); // prettier-ignore
      for (let k = 0; k < 4; k++) q.ball(p(1.1 + k * 0.25, 0.62 - k * 0.09, w * (0.35 + k * 0.17)), 0.07 - k * 0.008, paint(c2, { seg: 8, rings: 5 }));
      q.hard({ t: 'rod', a: q.P(...p(0.6, 0.4)), b: q.P(...p(1.7, 0.22, w * 0.8)), r: 0.22, c: q.P(...p(1.15, 0.3, w * 0.5)), h: [0.8, 0.3, 0.8] }, { s: 'metal' }); // prettier-ignore
    }
  });
}
/** in the shade under Overlook Walk: bicycles to borrow, tables for chess, a long mosaic */
function under(o) {
  for (let i = 0; i < 4; i++) {
    const x = 9.4 + i * 0.86;
    o.tube([[x - 0.2, 0, -31.35], [x - 0.2, 0.72, -31.35], [x + 0.2, 0.72, -31.35], [x + 0.2, 0, -31.35]], 0.03, paint(teal, { seg: 6 }));
    if (i !== 2) bicycle(o, x, -31.55, { yaw: PI / 2, c: [red, '#3f7fc4', gold, teal, '#e8779a', '#8f6fc4'][i] });
  }
  o.in(10.7, 0, -30.4, PI, (q) => {
    for (const x of [-1.45, 1.45]) q.box([x, 1.35, 0], [0.1, 2.7, 0.1], paint(navy, { s: 'metal' }));
    sign(q, 'bikes', 0, 2.35, 0.06, 2.7, { board: navy });
  });
  for (const [x, z] of [[16.4, -34]]) { // prettier-ignore
    o.box([x, 0.36, z], [0.26, 0.72, 0.26], paint('#c1bfae'));
    o.box([x, 0.74, z], [0.86, 0.08, 0.86], paint(cream, { s: 'stone' }));
    o.hardBox([x, 0.38, z], [0.8, 0.76, 0.8], { s: 'stone' });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) floorOn(o, rect(x - 0.32 + i * 0.08, z - 0.32 + j * 0.08, x - 0.24 + i * 0.08, z - 0.24 + j * 0.08), navy, 0.783); // prettier-ignore
    for (let i = 0; i < 9; i++) o.lathe([x - 0.28 + ((i * 3) % 8) * 0.08, 0.784, z - 0.28 + ((i * 5) % 8) * 0.08], [[0.026, 0], [0.013, 0.05], [0.02, 0.07], [0, 0.095]], paint(i % 2 ? '#7a3f48' : '#f3ddb4', { seg: 7 })); // prettier-ignore
    for (const s of [-1, 1]) o.lathe([x + s * 0.86, 0, z], [[0.22, 0], [0.17, 0.2], [0.23, 0.45], [0, 0.45]], paint('#c1bfae', { seg: 12 })), o.hard({ t: 'cyl', c: o.P(x + s * 0.86, 0.225, z), r: 0.22, h: 0.225 }, { s: 'stone' }); // prettier-ignore
  }
  // the pavilion's side wall wears a school of salmon in small tiles
  o.in(6.33, 0, -35, PI / 2, (q) => {
    const r = dice(5);
    beam(q, [-4.5, 0.5, 0], [4.5, 2.5, 0.03], '#1c5c74');
    for (let i = 0; i < 150; i++) {
      const u = -4.4 + (i % 25) * 0.36,
        y = 0.55 + ((i / 25) | 0) * 0.33;
      flat(q, rect(u, y, u + 0.33, y + 0.3), 0.034, ['#2b7f94', '#3a97a6', '#256f88', '#4fb0b4'][(r() * 4) | 0]);
    }
    for (let i = 0; i < 7; i++) {
      const u = -3.7 + i * 1.2,
        y = 1.05 + 0.75 * ((i * 0.6) % 1),
        k = 0.95;
      flat(q, [[u - 0.42 * k, y], [u - 0.1 * k, y - 0.17 * k], [u + 0.28 * k, y - 0.1 * k], [u + 0.45 * k, y], [u + 0.28 * k, y + 0.1 * k], [u - 0.1 * k, y + 0.17 * k]], 0.04, i % 2 ? red : '#ff8a5c'); // prettier-ignore
      flat(q, [[u - 0.4 * k, y], [u - 0.66 * k, y + 0.18 * k], [u - 0.58 * k, y], [u - 0.66 * k, y - 0.18 * k]].reverse(), 0.04, teal);
      flat(q, disc(u + 0.3 * k, y + 0.03, 0.03, 7), 0.045, cream);
    }
  });
  for (const x of [7.8, 13.5]) bulbs(o, [x, 5.5, -31.8], [x, 5.5, -39.2], 0.4, 9);
}
/** the market on the terrace: more than three closed fronts */
function stalls(o) {
  o.in(0, WALK.y, 0, 0, (q) => {
    // large flags, a bed of darker ones round the edge
    for (let x = WALK.left + 0.25, i = 0; x < WALK.right - 0.3; x += 1.28, i++)
      for (let j = 0; j < 8; j++) {
        const z = -39.8 + j * 1.2,
          rim = i < 1 || j < 1 || x + 1.3 > WALK.right - 0.3;
        floorOn(q, rect(x + 0.015, z + 0.015, Math.min(x + 1.265, WALK.right - 0.2), Math.min(z + 1.185, -30.2)), rim ? '#c9a184' : ['#ead9ba', '#e0cba8', '#f0e2c6', '#d9c2a0'][(i * 5 + j * 3 + ((i * j) % 3)) % 4], 0.008, { m: 'mark' });
      }
    // fish on ice in boxes before the fishmonger, buckets before the flowers, baskets before the fruit
    for (const [x, c] of [[0.35, '#ff8a5c']]) crate(q, x, -34.0, 0.95, 0.42, 0.62, { c: teal, fill: c, r: 0.085 }); // prettier-ignore
    for (const [x, y, c, k] of [[5.55, 0, '#e8447a', 'big']]) // prettier-ignore
      for (let i = 0; i < 9; i++) {
        if (!i) q.lathe([x, y, -33.9], [[0.15, 0], [0.2, 0.36], [0, 0.34, '#3a4a5e']], paint(teal, { seg: 12 }));
        flower(q, x + 0.1 * cos(i * 2.4), 0.3, -33.9 + 0.1 * sin(i * 2.4), 0.42 + (i % 3) * 0.06, c, k, { k: 1.7, lean: 0.5, dir: i * 2.4 });
      }
    for (const [x, c] of [[11.1, '#f2552c']]) crate(q, x, -33.95, 0.74, 0.46, 0.6, { c: '#cf8456', fill: c, r: 0.09 });
    q.in(17.3, 0, -34.6, -PI / 2, (k) => {
      k.box([0, 0.45, 0], [2.2, 0.9, 0.7], paint(cedar, { s: 'wood' })), k.box([0, 0.93, 0], [2.4, 0.07, 0.9], paint(cream, { s: 'wood' }));
      goods(k, -1, 1, 0.965, 0.1, 'jvjojv', { k: 1.1, seed: 4 });
      for (const x of [-1.1, 1.1]) k.box([x, 1.4, -0.3], [0.08, 2.8, 0.08], paint(navy));
      awning(k, -1.3, 1.3, 2.75, 0.3, 1.2, [gold, cream], { w: 0.4 });
      sign(k, 'honey', 0, 3, -0.2, 2.4, { board: navy });
    });
    bulbs(q, [-0.7, 3.4, -35.4], [15.6, 3.4, -35.4], 0.5, 26, ['#fff0bf', '#ffd18a']);
    for (const x of [-0.7, 15.6]) q.box([x, 1.75, -35.4], [0.1, 3.5, 0.1], paint(navy, { s: 'metal' }));
  });
}
export function park(out) {
  out.in(0, PIER.y, -160, PI, (o) => {
    way(o), eat(o), stage(o), boxes(o), sea(o), octopus(o), under(o), stalls(o);
  });
}
