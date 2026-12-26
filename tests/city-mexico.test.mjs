// Mexico City without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/mexico/map.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { LINES, ROUND } from '../game/js/rip/cities/mexico/lines.js';
import { SIGNS } from '../game/js/rip/cities/mexico/signs.js';
import { Hop, AIR, COLS, PLANS } from '../game/js/rip/cities/mexico/hop.js';
import { RUN, SHARDS } from '../game/js/rip/cities/mexico/plan.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'through the arch into the courtyard': [[-9, 0], [[-13, 0], [-17, 0], [-19.6, -1.6]]],
      'up the iron stair and over the arch': [[-19.8, 3.3], [[-14.6, 3.3, 3.5], [-13, 0, 3.5], [-13, -3, 3.5]]],
      'onto the flower stand': [[-4.6, -7.4], [[-6.06, -7.59, 0.75], [-7.27, -6.53, 2.3]]],
      'from the flowers to the balcony and the roofs': [[-7.27, -6.53, 2.3], [[-8.11, -5.61, 2.75], [-8.93, -6.43, 3.5], [-10.59, -4.76, 3.5], [-12.4, -3.4, 3.5]]],
      'up to the roof garden': [[-13.2, -3.4, 3.5], [[-13.6, -5.5, 4.5], [-13.45, -6.7, 7.0], [-9.4, -8.2, 7.0]]],
      'and back out of the yard': [[0.2, -27.2], [[0.65, -26.2, 0.62], [-0.72, -26.2, 1.24], [-0.6, -25.4, 3.4], [-0.6, -23.5, 0]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
// ---- the round: whoever knows the way passes every gate, in time and with some to spare
{
  const { place, phys } = solid(CITY);
  for (const w of ['p01', 'p09', 'p04']) {
    const r = runLine(simOf(place, phys, { person: w }), ROUND, { hand: w === 'p04' ? 7 : 0 });
    let i = 0;
    for (const [x, y, z] of r.path) if (i < RUN.gates.length && Math.hypot(x - RUN.gates[i][0], z - RUN.gates[i][2]) < RUN.gates[i][3] && Math.abs(y - RUN.gates[i][1]) < 1.4) i++; // prettier-ignore
    console.log('round the park', w, r.t.toFixed(1), 's of', RUN.secs, r.ok || '', 'gates', i);
    assert(!r.ok && i === RUN.gates.length && r.t < RUN.secs * 0.8 && r.t > RUN.secs * 0.68, 'round the park');
    const market = runLine(simOf(place, phys, { person: w }), LINES['through the market to the mural tile']),
      [a, b, c] = SHARDS[2];
    assert.ok(!market.ok && market.path.some(([x, y, z]) => Math.hypot(x - a, y - b, z - c) < 0.8), 'reach the market tile and return');
  }
}
// Try every trail on every board, including the left-handed version. The player must
// choose between routes. There is exactly one complete path on each board.
for (const [plan] of PLANS.entries()) for (const mirror of [true, false]) {
  const h = new Hop(plan, mirror);
  let ways = 0, deadEnds = 0;
  function visit() {
    if (h.won) return ways++;
    if (h.stuck) return deadEnds++;
    for (const d of [-COLS, -1, 1, COLS]) if (h.open(h.at + d)) {
      const at = h.at;
      h.step(0.01, d % COLS, Math.trunc(d / COLS));
      assert.ok(h.fly && h.fly.t > 0);
      h.step(AIR, 0, 0);
      assert.equal(h.at, at + d);
      if (h.won) {
        assert.equal(h.collected, h.flowers);
        ways++;
        h.path.pop();
      } else {
        visit();
        h.step(0.01, 0, 0, true);
        h.step(AIR, 0, 0);
      }
      assert.equal(h.at, at);
    }
  }
  visit();
  assert.equal(ways, 1);
  assert.ok(deadEnds > 10);
  assert.equal(h.collected, 0);
}
