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
// A jump moves this frame, follows a visible arc, and lands again. A down
// press drops the board immediately rather than fighting its momentum.
const board = new Surf();
board.step(1 / 60, { hit: true, mz: 0 });
assert.ok(board.lift > 0 && board.pitch > 0);
board.step(1 / 60, { mz: -1 });
assert.ok(board.h < 0.5);
const wins = { read: 0, early: 0, late: 0, repeat: 0, duck: 0 };
for (const hz of [30, 60, 144]) for (let i = 0; i < 60; i++) for (const mode of Object.keys(wins)) {
  let seed = i * 7919 + 13;
  const s = new Surf(() => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let j = 0; j < hz * SECS && !s.complete && !s.fell; j++) {
    const q = s.list.find((q) => !q.done), d = s.where(q) - s.u;
    let hit = !q.high && d < (mode === 'early' ? 6.8 : mode === 'late' ? 1.3 : 3.8) && !s.air;
    let mz = q.high && d < 5 ? -1 : 0;
    if (mode === 'repeat') hit = j % Math.round(hz * (0.8 + i / 100)) === 0;
    if (mode === 'duck') hit = false, mz = -1;
    s.step(1 / hz, { hit, mz });
  }
  if (s.complete && !s.fell) wins[mode]++;
}
console.log('Wave wins in 180 runs per strategy', wins);
assert.ok(wins.read === 180 && !wins.early && !wins.late && wins.repeat < 18 && !wins.duck);
// city.js names every file of this place and of the kit it needs, so that a browser asks for all of them at once
const CITIES = new URL('../game/js/rip/cities/', import.meta.url),
  asks = (url) => [...readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm)].map((m) => new URL(m[1], url).href).filter((u) => u.startsWith(CITIES.href)), // prettier-ignore
  first = asks(new URL('malibu/city.js', CITIES)),
  all = new Set(first);
for (const u of all) for (const v of asks(new URL(u))) all.add(v);
assert.deepEqual([...all].filter((u) => !first.includes(u)), [], 'add these to malibu/city.js'); // prettier-ignore
