// Across the ravine the dyers follow the sun up the rock. Stone steps round the outside,
// five footholds straight up the west face. Both ways end at the high drying line.
import { RIDGE } from './plan.js';
import { tone } from '../kit/draw.js';
import { C } from './look.js';
import { block, plate, flags } from './terraces.js';
import { awake, cliff, steps } from './rock.js';
import { mural } from './mural.js';
import { parapet, rail } from './stone.js';
import { kilim } from './wool.js';
import { sofa, arbour, tray } from './things.js';
import { plant, woolLine } from './yard.js';
const { PI } = Math,
  [foot, tubs, middle, roof] = RIDGE,
  wool = [C.madder, C.saffron, C.indigo, C.rose, C.sea, C.cream, C.madder, C.saffron, C.sea];

// Strung on the crossing and on the skyline, so one can spot where to take the last thread.
function line(out, x, z, y, length, h) {
  for (const a of [z, z + length]) out.box([x, y + h / 2, a], [0.14, h, 0.14], { m: 'wall', s: 'rock', c: C.wood });
  woolLine(out, [x, y + h, z], [x, y + h, z + length], wool);
}

function bridge(out) {
  const y = foot + 0.08;
  block(out, 17.65, 3.1, 25.85, 6.5, y, y - 0.22);
  for (let i = 0; i < 25; i++)
    out.box([17.814 + i * 0.328, y - 0.11, 4.8], [0.328, 0.22, 3.44], {
      m: 'wall', c: [C.board, C.wood2, '#a96047', C.wood2][i % 4], s: null,
    });
  for (const z of [3.25, 6.35]) {
    out.box([21.75, y - 0.37, z], [8.3, 0.3, 0.26], { m: 'wall', c: C.wood, s: null });
    rail(out, [[18.12, z], [25.3, z]], y, { h: 0.8 });
    out.box([21.71, y + 0.835, z], [6.88, 0.07, 0.16], { m: 'wall', c: C.wood, s: null });
  }
  line(out, 18.6, 3.25, y, 3.1, 3.45);
}

function rock(out) {
  // Each shelf has its own floor and a continuous wall down to the one below it.
  for (const [x, z, u, v, y, low] of [
    [25.5, -11.5, 50.5, 12.5, foot, -12],
    [34.5, -11.5, 50.5, 12.5, tubs, foot],
    [34.5, -11.5, 50.5, -1.5, middle, tubs],
    [34.5, -11.5, 41.5, -1.5, roof, middle],
  ]) {
    block(out, x, z, u, v, y, low);
    // Only pave the exposed portions. The worn flags trace the turns.
    const right = y === foot ? 34.5 : u, back = y === tubs ? -1.5 : z, left = y === middle ? 41.5 : x;
    plate(out, left, back, right, v, y, y === foot ? '#d89c84' : C.floor);
    flags(out, left + 0.5, back + 0.5, right - 0.5, v - 0.5, y,
      (a, b) => (y === roof || (y <= tubs && b > 7 && b < 10) || (a > 46 && a < 49) || (y === middle && b < -7)) ? 0.87 : 0.18,
      { seed: 17 + x, s: 1.05 });
  }
  const face = (pts, y0, h, seed, amp = 0.15, holes) =>
    cliff(out, pts, { y0, h, amp, folds: 2.4, round: 0.16, bend: 0, hard: 0, seed, holes });
  face([[25.5, -11.5], [25.5, 12.5], [50.5, 12.5], [50.5, -11.5], [25.5, -11.5]], -13, foot, 18, 0.72);
  face([[34.5, 12.5], [50.5, 12.5], [50.5, -11.5], [41.5, -11.5]], foot, tubs, 5);
  face([[50.5, -1.5], [50.5, -11.5], [41.5, -11.5]], tubs, middle, 17);
  face([[34.5, -11.5], [34.5, -1.5]], foot, roof, 6);
  // The first thing one sees from the bridge: the painted wall, and over it the bright shutters of the dyers’ rooms.
  mural(out, face([[34.5, -1.5], [34.5, 12.5]], foot, tubs, 7, 0.1), 'dovetree', 0.75, foot + 0.2, 7.4, 2.0);
  const front = face([[34.5, -1.5], [41.5, -1.5]], tubs, roof, 21, 0.06,
    [C.blue, C.red, C.teal].map((c, i) => ({ at: [35.9 + i * 2, -1.5], y: 5.76, w: 0.95, h: 1.25, depth: 0.32, paint: C.lime, fill: awake({ c }) })));
  mural(out, front, 'caravan', 0.4, tubs + 0.3, 6.2, 1.75);
  face([[41.5, -1.5], [50.5, -1.5]], tubs, middle, 8);
  mural(out, face([[41.5, -1.5], [41.5, -11.5]], middle, roof, 14), 'wheels', 0.45, middle + 0.35, 5.0, 1.7);
  // a long carpet airs over the edge of the roof: that is where the climb ends
  kilim(out, 34.36, -2.75, 1.9, 3.2, -PI / 2, roof, 1, { hang: 1, two: 1 });
  face([[41.5, -11.5], [34.5, -11.5]], foot, roof, 12);

  for (const [x, y, z, turn] of [[29.7, foot, 8.5, -1], [47.2, tubs, 3.3, 0], [46.3, middle, -8.5, 1]])
    out.in(x, y, z, turn * PI / 2, (q) => steps(q, 2.8, 12, { go: 0.4, sides: 2 }));
  for (const [y, pts] of [
    [foot, [[25.75, 3.25], [25.75, -11.25], [34.5, -11.25]]],
    [foot, [[25.75, 6.35], [25.75, 12.25], [34.5, 12.25]]],
    [tubs, [[34.5, 12.25], [50.25, 12.25], [50.25, -1.5]]],
    [middle, [[50.25, -1.5], [50.25, -11.25], [41.5, -11.25]]],
    [roof, [[41.5, -11.25], [34.75, -11.25], [34.75, -10]]],
  ]) parapet(out, pts, y);
  // Big irregular strides, with an open landing beneath the climb for missed jumps.
  for (const [i, [x, z]] of [[31, 0.2], [33, -1.9], [33, -4.3], [33, -6.7], [33, -9.1]].entries()) {
    const height = (i + 1) * 1.2, y = foot + height;
    // each a piece of the same rock, washed round, with a worn slab on it
    out.hardBox([x, foot + height / 2, z], [3, height, 2.38], { s: 'rock' });
    const [a, b] = [1.5, 1.19];
    cliff(out, [[x + a, z - b], [x - a, z - b], [x - a, z + b], [x + a, z + b]], { y0: foot, h: y - 0.1, amp: 0.05, folds: 1.5, round: 0.12, bend: 0, batter: 0.03, hard: 0, seed: 31 + i });
    const S = [[-1.52, -1.16], [-1.44, 1.2], [-0.5, 1.23], [0.6, 1.18], [1.5, 1.2], [1.5, -1.19], [0.4, -1.22], [-0.7, -1.18]].map(([u, v]) => [x + u, z + v]); // prettier-ignore
    out.poly(S.map(([u, v]) => [u, y, v]), { m: 'ground', c: C.step, s: null });
    S.forEach(([u, v], j) => { const [m, n] = S[(j + 1) % 8]; out.poly([[u, y - 0.17, v], [m, y - 0.17, n], [m, y, n], [u, y, v]], { m: 'wall', c: j % 2 ? C.step2 : tone(C.step2, 0.12), s: null }); }); // prettier-ignore
    kilim(out, x, z, 1.4, 1.65, 0, y + 0.012, i % 2 ? 4 : 0);
  }
}

export function ridge(out) {
  bridge(out);
  rock(out);
  // The open vats hold three dyes from the carpet. A row of hanks dries over each batch.
  for (const [i, c] of [C.indigo, C.madder, C.saffron].entries()) {
    const x = 37.2 + i * 3.3, z = 2.85;
    out.lathe([x, tubs, z], [[1.05, 0], [1.26, 0.72], [1.3, 0.86], [1.07, 0.86], [1, 0.7]], {
      m: 'wall', c: '#b76542', s: null, seg: 14,
    });
    out.lathe([x, tubs + 0.72, z], [[1.06, 0], [0, 0.01]], { m: 'glow', c, s: null, seg: 14 });
    out.lathe([x, tubs, z], [[1.18, 0.36], [1.24, 0.54]], { m: 'wall', c, s: null, seg: 14 });
    out.hardBox([x, tubs + 0.41, z], [2.16, 0.82, 2.16], { s: 'clay' });
    line(out, x, 0.9, tubs, 3.9, 2.95);
  }
  line(out, 35.15, -7.2, roof, 4.85, 3.4);
  out.in(38.6, roof, -4, 0, (q) => arbour(q, 4.4, 3.4, 2.7, { cloth: wool, gaps: 0.16, seed: 5, vine: 1 }));
  sofa(out, 38.6, roof, -2.9, PI, 3.5, 1);
  tray(out, 38.6, roof, -4.35, { r: 0.55, n: 3, pot: 1 });
  kilim(out, 38.6, -4.1, 4, 3, 0, roof + 0.012, 3);
  for (const [x, z, y] of [[27, 10, foot], [27.7, -7.3, foot], [42.4, 10, tubs], [49, -5, middle], [36, -10.7, roof]]) {
    for (let j = 0; j < 8; j++) plant(out, x + Math.sin(j * 4), y, z + Math.cos(j) * 0.4, 0.23, j === 3 ? 1 : 2);
  }
}
