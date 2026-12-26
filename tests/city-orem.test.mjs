// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { RUN } from '../game/js/rip/cities/orem/places.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { WEST } from '../game/js/rip/cities/orem/plan.js';
import { Dust, NX, SECS, FREE } from '../game/js/rip/cities/orem/dust.js';
import { SIGNS } from '../game/js/rip/cities/orem/signs.js';
const t = Date.now(),
  { bad, got, text, outs, place, phys } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'over the bridge to the big store': [[-53.9, WEST], [[-56.8, WEST, 0.32], [-59.45, WEST]]],
      'the steps round the trunk': [[-6.95, -35.4], [[-6.8, -36.9, 0.6], [-6.0, -38.3, 1.2], [-3.4, -39.05, 2.0], [-2.45, -37.1, 2.52]]],
      'along the ledge over the shops': [[8.72, -8.0, 3.42], [[8.72, -5.0, 3.42]]],
      'over the bowl on the planks': [[4.6, 3.3, 5.92], [[4.6, 0, 5.92], [4.6, -3.3, 5.92]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
// Both routes must take every flag in order with time to recover from a stumble.
for (const name of ['from one end to the other', 'from end to end by the climbing wall']) {
  const run = runLine(simOf(place, phys, { person: 'p04' }), LINES[name], { hand: 7 });
  let i = 0;
  for (const [x, y, z] of run.path) {
    const [a, b, c, r] = RUN.gates[i];
    if (Math.hypot(x - a, z - c) < r && Math.abs(y - b) < 1.7 && ++i === RUN.gates.length) break;
  }
  assert.equal(i, RUN.gates.length, name);
  assert.ok(run.t < RUN.secs - 3, name);
}
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
// Plan a short stroke from the visible dark sand, lift while moving to another patch,
// and only choose a new target five times a second.
function trace(which, turn, tap = 0.2) {
  const D = new Dust(which, turn);
  let x = -0.38, z = 0, t = 0;
  while (t < SECS && !D.won && !D.lost) {
    let m = 20, tx = x, tz = z;
    D.sand.forEach((s, k) => {
      if (s >= 0.84 || s < FREE || !D.bone[k]) return;
      const [u, v] = D.mid(k % NX, Math.floor(k / NX)), l = Math.hypot(u - x, v - z);
      if (l < m) m = l, tx = u, tz = v;
    });
    const hold = m <= 0.06 && !D.sore && !D.bare(x, z) && D.pressure < 0.7;
    for (let i = 0; i < Math.round(60 * tap); i++) {
      const d = Math.hypot(tx - x, tz - z), k = Math.min(1, 0.62 / 60 / (d || 1));
      x += (tx - x) * k;
      z += (tz - z) * k;
      if (hold) D.brush(x, z, 1 / 60);
      else D.lift(1 / 60);
      t += 1 / 60;
    }
  }
  return { D, t };
}
for (const which of [0, 1, 2]) for (const turn of [1, -1]) {
  for (const tap of [0.15, 0.2, 0.25]) {
    const { D, t } = trace(which, turn, tap);
    const bone = D.sand.filter((s, k) => D.bone[k] > 0 && s < FREE).length;
    assert.ok(Math.abs(D.free - bone / D.n) < 1e-9);
    assert.ok(D.won && !D.lost && t <= SECS, 'careful strokes along the bone');
    console.log('dig', which, turn, tap, t.toFixed(2));
  }
  const rough = new Dust(which, turn);
  for (let i = 0; i < 60 * SECS && !rough.lost; i++) rough.brush(0.1 * Math.sin(i / 20), 0.02, 1 / 60);
  assert.ok(rough.lost && !rough.won);
}
