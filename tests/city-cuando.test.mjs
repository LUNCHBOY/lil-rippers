// The river between Zambia and Angola without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room, and
// every boat finds its way over and back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/cuando/map.js';
import { HIDDEN } from '../game/js/rip/cities/cuando/plan.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { LINES } from '../game/js/rip/cities/cuando/lines.js';
import { SIGNS } from '../game/js/rip/cities/cuando/signs.js';
import { swim, settle, ashore } from '../game/js/rip/cities/cuando/boats.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'out on the landing stage': [[1.6, 2.2], [[-1.2, 1.5, 0.14], [-7.0, 1.5, 0.14]]],
      'over the ford': [[0.2, -16.6], [[-6, -16.5, -0.24], [-14, -16.6, -0.22], [-22, -16.4, -0.4], [-28.4, -14.6]]],
      'into the hide': [[2.6, 17.0], [[0.6, 16.95]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
// what is hidden can be reached, climbed, and paddled through
const { bad: lost, got: found } = checkSecrets(solid(CITY), { ...HIDDEN, 'cuando.reeds': { ...HIDDEN['cuando.reeds'], start: { vx: 0, vz: 0, spin: 0 }, step: (s, h, dt) => swim(s, h, dt, (s.beat = ((s.beat || 0) + dt) % 1.8) < 0.9 ? 1 : 0, []) } }); // prettier-ignore
console.log(found);
assert.deepEqual(lost, []);
// over the river and back: about nine seconds each way, and firm ground at both ends
for (const [x, z, yaw, end] of [
  [-4.5, -0.16, -Math.PI / 2, -21.8],
  [-20.5, 0.6, Math.PI / 2, -5],
]) {
  // prettier-ignore
  const s = settle(x, z, yaw);
  let n = 0;
  while ((s.x - end) * Math.sign(x - end) > 0 && n < 1800)
    swim(s, { mx: 0, mz: 1 }, 1 / 60, n++ % 108 < 54 ? 1 : 0, []);
  assert.ok(n < 1100, `the boat needs ${(n / 60).toFixed(1)} s`);
  for (let i = 0; i < 240; i++) swim(s, { mx: 0, mz: 1 }, 1 / 60, 1, []);
  assert.ok(ashore(s), 'and one gets off there');
}
// city.js names every file of this place and of the kit it needs, so that a browser asks for all of them at once
const CITIES = new URL('../game/js/rip/cities/', import.meta.url),
  asks = (url) => [...readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm)].map((m) => new URL(m[1], url).href).filter((u) => u.startsWith(CITIES.href)), // prettier-ignore
  first = asks(new URL('cuando/city.js', CITIES)),
  all = new Set(first);
for (const u of all) for (const v of asks(new URL(u))) all.add(v);
assert.deepEqual([...all].filter((u) => !first.includes(u)), [], 'add these to cuando/city.js'); // prettier-ignore
