// Walk the five museum finds and run the gallery course.
import assert from 'node:assert/strict';
import { solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/met/map.js';
import { PATHS } from '../game/js/rip/cities/met/plan.js';
import { LINES } from '../game/js/rip/cities/met/lines.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { PLACES } from '../game/js/rip/cities/met/secrets.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { at } from '../game/js/rip/secrets/index.js';
const { hypot, atan2, abs } = Math,
  show = (...a) => process.env.SHOW && console.log(...a);
assert.deepEqual(at('met').map((s) => s.id).sort(), ['met.crayon', 'met.ledge', 'met.run', 'met.scarab', 'met.shards', 'met.whistle']); // prettier-ignore
// ---- one gets there on foot, from the next points of the ways
const { place, phys } = solid(CITY),
  walk = (x, y, z, r) =>
    PATHS.points
      .filter((q) => abs(q[1] - y) < 0.3)
      .sort((a, b) => hypot(a[0] - x, a[2] - z) - hypot(b[0] - x, b[2] - z))
      .slice(0, 3)
      .some((q) => {
        const sim = simOf(place, phys, { person: 'p01' }), p = sim.players[0]; // prettier-ignore
        Object.assign(p, { x: q[0], y: q[1], z: q[2], gy: q[1] });
        for (let t = 0; t < 7; t += TICK) {
          if (hypot(x - p.x, z - p.z) < r && abs(p.y - y) < 0.5) return true;
          sim.step([pack({ b: 0, mx: 0, mz: 0.8, yaw: atan2(x - p.x, z - p.z), pitch: 0 })]);
        }
        show('from', q, 'ends', p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2));
        return false;
      });
for (const [k, l] of Object.entries({ shard: PLACES.shards, scarab: [PLACES.scarab], crayon: [PLACES.crayon], whistle: [PLACES.whistle] }))
  for (const [i, [x, y, z]] of l.entries()) {
    assert.ok(abs(phys.ground(x, y + 0.6, z, 0, 'crew') - y) < 0.03, `${k} ${i} lies on the floor, not at ${phys.ground(x, y + 0.6, z, 0, 'crew')}`); // prettier-ignore
    assert.ok(walk(x, y, z, 0.9), `one gets to ${k} ${i}`);
  }
// ---- the line: every wreath hangs in its way, and there is time
{
  const { from, gates, secs } = PLACES.run, line = LINES['over all five wings']; // prettier-ignore
  assert.ok(hypot(line.from[0] - from[0], line.from[1] - from[2]) < 0.1);
  assert.equal(PLACES.run.tips.length, gates.length);
  for (const [x, y, z] of gates) {
    const floor = phys.ground(x, y + 0.25, z, 0, 'crew');
    assert.ok(abs(y - floor) <= 0.15, `unsafe restart at ${x},${y},${z} · floor ${floor}`);
  }
  let sim = simOf(place, phys, { person: 'p01' }), n = 0, t = 0, last = 0; // prettier-ignore
  const step = sim.step.bind(sim);
  sim.step = (q) => {
    const r = step(q), p = sim.players[0], g = gates[n]; // prettier-ignore
    t += TICK;
    if (g && hypot(p.x - g[0], p.z - g[2]) < 1.4 && abs(p.y - g[1]) < 1.7) show('wreath', n++, (last = t).toFixed(1)), process.env.SHOW || n;
    return r;
  };
  const r = runLine(sim, line, {});
  assert.ok(!r.ok, r.ok);
  assert.equal(n, gates.length, `all wreaths, not ${n}`);
  show('the line takes', last.toFixed(1), 's of', secs);
  assert.ok(last * 1.27 < secs && last * 1.55 > secs, `${last} s of ${secs}`);
}
console.log('met-secrets ok');
