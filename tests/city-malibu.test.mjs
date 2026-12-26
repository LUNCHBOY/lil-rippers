// Zuma Beach without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/malibu/map.js';
import { LINES, SECRETS } from '../game/js/rip/cities/malibu/lines.js';
import { HIDDEN } from '../game/js/rip/cities/malibu/hidden.js';
import { Surf, SECS, RUSH, OVER, UNDER } from '../game/js/rip/cities/malibu/surf.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { SIGNS } from '../game/js/rip/cities/malibu/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'the boardwalk up East Point': [[19.9, -4.8], [[24, -4.8, 1], [31, -4.8, 1], [37.5, -4.8, 3.7], [42, -4.8, 4.6]]],
      'the driftwood and the gulls': [[20, 5], [[28.4, 5.3], [42, 5], [42, -10.5]]],
      'up the trail': [[-18.1, 10.6], [[-18.1, 6, 1.8], [-18.1, 3.2, 3.2]]],
      'over the arch': [[-16.4, -6.6, 3.2], [[-14.4, -8.6, 3.2], [-13.8, -14, 3.9]]],
      'through the arch to the pools': [[-10.6, -11], [[-14.2, -11.1], [-16.4, -11.2]]],
      'up the ramp of the tower': [[0.6, -12.2], [[-3.0, -10.0, 1.0], [-5.6, -8.7, 1.9]]],
      'up the steps to the car park': [[12.9, 9.9], [[12.9, 15.6, 1.75]]],
      'up the ramp to the car park': [[14.0, 12.3], [[15.2, 13.7], [19.9, 13.7, 1.75], [20, 16, 1.75]]],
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
// ---- the six secrets: on foot, by their way, in time
const h = Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])),
  c = checkSecrets(solid(CITY), h);
console.log(c.got);
assert.deepEqual(c.bad, []);
// ---- the wave: what one sees is what counts. Board, floats, head and pelican are drawn from the same numbers (surf.js): over the floats from OVER up,
// under the bird from UNDER down, for every size of person, wherever on the wave, and nowhere a height that is safe from both
for (const tall of [1.15, 1.4, 1.7, 1.95])
  for (const u of [0.5, 2, 4, 6.5, 9])
    for (const up of [false, true])
      for (let h = 0.04; h < 0.965; h += 0.01) {
        const s = new Surf(Math.random, tall);
        Object.assign(s, { u, h, vh: 0 });
        let met = false;
        for (let d = -2; d < 2; d += 0.02) met ||= s.touch({ t: (u + d - 17) / RUSH, high: up });
        if (up ? h < UNDER - 0.05 : h > OVER + 0.01) assert(!met, `${up ? 'bird' : 'floats'} at ${h.toFixed(2)}: clear in the picture, and it counts`);
        if (up ? h > UNDER + 0.01 : h < OVER - 0.02) assert(met, `${up ? 'bird' : 'floats'} at ${h.toFixed(2)}: through it in the picture, and it does not count`); // prettier-ignore
      }
// Compare an early read, late reactions and blind riding with the same
// obstacles. The player estimates board drift from its visible pitch.
const watch = (hz, seed, delay) => {
  let q = seed;
  const s = new Surf(() => ((q = (q * 1664525 + 1013904223) >>> 0) / 2 ** 32)),
    seen = [],
    at = (t) => { let i = seen.length - 1; while (i && seen[i][0] > t) i--; return seen[i]; }; // prettier-ignore
  while (!s.fell && s.t < SECS) {
    const c = s.list.find((q) => !q.done && s.where(q) - s.u > -1.6);
    seen.push([s.t, s.h, c && s.where(c) - s.u < 6.7 ? c : null]);
    const c1 = at(s.t - delay)[2];
    s.step(1 / hz, s.h + s.vh * 0.08 < (c1 ? (c1.high ? 0.23 : 0.74) : 0.48) ? 1 : -1);
  }
  return !s.fell;
};
for (const hz of [30, 60, 144]) {
  const part = (delay) => Array.from({ length: 100 }, (_, i) => watch(hz, i * 7919 + 13, delay)).filter(Boolean).length,
    [sees, late, blind] = [part(0.2), part(0.4), part(Infinity)];
  console.log('Wave wins in 100 attempts', { hz, sees, late, blind });
  assert(sees >= 95 && late <= 10 && !blind);
}
// ---- the wave: whoever moves out of the way rides it to the end, whoever does nothing or only holds on to one key does not
const ride = (hands, clean) => {
    const s = new Surf();
    while (s.t < SECS && !s.fell) s.step(1 / 60, hands(s));
    return !s.fell && !(clean && s.hits);
  },
  to = (s, y) => (Math.abs(y - s.h) < 0.05 ? 0 : Math.sign(y - s.h)),
  dodge = (s) => {
    const q = s.list.find((q) => !q.done && s.where(q) - s.u < 7);
    return to(s, !q ? 0.48 : q.high ? 0.23 : 0.74);
  };
for (let i = 0; i < 60; i++) {
  assert(ride(dodge, true), 'whoever moves in time rides the wave and is not touched once');
  for (const k of [-1, 0, 1]) assert(!ride(() => k), `nobody rides the wave with ${k} all the time`);
}
// city.js names every file of this place and of the kit it needs, so that a browser asks for all of them at once
const CITIES = new URL('../game/js/rip/cities/', import.meta.url),
  asks = (url) => [...readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm)].map((m) => new URL(m[1], url).href).filter((u) => u.startsWith(CITIES.href)), // prettier-ignore
  first = asks(new URL('malibu/city.js', CITIES)),
  all = new Set(first);
for (const u of all) for (const v of asks(new URL(u))) all.add(v);
assert.deepEqual([...all].filter((u) => !first.includes(u)), [], 'add these to malibu/city.js'); // prettier-ignore
