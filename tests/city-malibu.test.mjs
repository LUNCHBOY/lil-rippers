// Zuma Beach without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/malibu/map.js';
import { LINES, SECRETS } from '../game/js/rip/cities/malibu/lines.js';
import { HIDDEN } from '../game/js/rip/cities/malibu/hidden.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { SIGNS } from '../game/js/rip/cities/malibu/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'the boardwalk up East Point': [[19.9, -4.8], [[24, -4.8, 1], [31, -4.8, 1], [37.5, -4.8, 3.7], [42, -4.8, 4.6]]],
      'the driftwood and the gulls': [[20, 5], [[28.4, 5.3], [42, 5], [42, -10.5]]],
      'the Point Dume boardwalk': [[-21.18, 3.1, 3.2], [[-21.18, -1.2, 3.2], [-21.14, -5.8, 3.2]]],
      'up the trail': [[-21.1, 10.6], [[-21.1, 6, 1.8], [-21.1, 3.2, 3.2]]],
      'over the arch': [[-19.4, -6.6, 3.2], [[-17.4, -8.6, 3.2], [-16.8, -14, 3.9]]],
      'through the arch to the pools': [[-13.6, -11], [[-17.2, -11.1], [-19.4, -11.2]]],
      'up the ramp of the tower': [[-2.4, -12.2], [[-6.0, -10.0, 1.0], [-8.6, -8.7, 1.9]]],
      'up the steps to the car park': [[12.9, 14.9], [[12.9, 20.6, 1.75]]],
      'up the ramp to the car park': [[14.0, 17.3], [[15.2, 18.7], [19.9, 18.7, 1.75], [20, 21, 1.75]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
for (const id of ['zuma', 'pch', 'lagoon', 'eleven', 'up', 'surf']) assert(used.has(id), id);
assert.equal(CITY.wade(27.7, 1.65, 0), 0.55, 'Trancas Lagoon widens behind the bridge');
assert.equal(CITY.wade(25.5, -9.9, 0), 1, 'the sandbar separates the lagoon from the surf');
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
// ---- the five secrets: on foot, by their way, in time
const h = Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])),
  c = checkSecrets(solid(CITY), h);
console.log(c.got);
assert.deepEqual(c.bad, []);
// city.js names every file of this place and of the kit it needs, so that a browser asks for all of them at once
const CITIES = new URL('../game/js/rip/cities/', import.meta.url),
  asks = (url) => [...readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm)].map((m) => new URL(m[1], url).href).filter((u) => u.startsWith(CITIES.href)), // prettier-ignore
  first = asks(new URL('malibu/city.js', CITIES)),
  all = new Set(first);
for (const u of all) for (const v of asks(new URL(u))) all.add(v);
assert.deepEqual([...all].filter((u) => !first.includes(u)), [], 'add these to malibu/city.js'); // prettier-ignore
