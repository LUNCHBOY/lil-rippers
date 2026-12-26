// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { RUN } from '../game/js/rip/cities/orem/places.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { WEST } from '../game/js/rip/cities/orem/plan.js';
import { Dust, SPEED, FREE } from '../game/js/rip/cities/orem/dust.js';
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
// Follow the visible seams with straight and diagonal strokes. Rake the crust off,
// then turn back with the small brush to get between the toes or ribs.
const strokes = [
  { rake: [[-0.49,0.06],[0,0],[0.46,-0.11],[0.46,0.12],[0.1,0]],
    brush: [[0.48,-0.2],[0.16,-0.02],[0.46,0],[0.14,0],[0.44,0.2],[0.12,0],[0.02,-0.04],[-0.5,0.02],[-0.47,0.11],[0.13,0.04]] },
  { rake: [[-0.38,0.15],[-0.1,0.12],[0.12,0.02],[0.43,-0.26]],
    brush: [[0.1,-0.02],[-0.18,0.09],[-0.41,0.12],[-0.4,0.21],[-0.14,0.16],[0.11,0.08],[0.32,-0.12]] },
  { rake: [[-0.45,0.04],[0,-0.09],[0.47,0.04],[0.44,-0.11],[0,-0.19],[-0.36,-0.12]],
    brush: [[-0.4,0.1],[-0.33,-0.14],[-0.16,-0.2],[-0.19,0.04],[0.02,0],[0.09,-0.24],[0.3,-0.2],[0.23,0.04],[0.44,0.1],[0.51,-0.14],[0.44,0.11],[0,0],[-0.43,0.1]] },
];
const dig = (which, side, hz, path) => {
  const D = new Dust(which, side);
  let x = -0.384, z = 0, t = 0;
  for (const tool of ['rake', 'brush']) for (const [u, v] of path[tool]) {
    let n = 0;
    while (n++ < 200 && t < D.limit && !D.won && !D.lost) {
      const a = u * side - x, b = v - z, dx = Math.abs(a) > 0.015 ? Math.sign(a) : 0, dz = Math.abs(b) > 0.015 ? Math.sign(b) : 0;
      if (!dx && !dz) break;
      const k = SPEED / hz / Math.hypot(dx, dz);
      D.stroke(x, z, x += dx * k, z += dz * k, tool === 'rake');
      t += 1 / hz;
    }
  }
  return {t, D};
};

for (const which of [0, 1, 2]) for (const side of [1, -1]) {
  for (const hz of [24, 30, 60]) {
    const { D, t } = dig(which, side, hz, strokes[which]);
    const bone = D.sand.filter((s, k) => D.bone[k] > 0 && s < FREE).length;
    assert.ok(Math.abs(D.free - bone / D.n) < 1e-9);
    assert.ok(D.won && !D.lost && t <= D.limit, 'rake the outline then brush individual bones');
  }
  for (const tool of ['rake', 'brush']) {
    const path = { rake: [], brush: [] };
    path[tool] = [...strokes[which].rake, ...strokes[which].brush];
    assert.ok(!dig(which, side, 60, path).D.won);
  }
}
