// The cave hotels without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/anatolia/map.js';
import { LINES, SECRETS, CUT } from '../game/js/rip/cities/anatolia/lines.js';
import { HIDDEN } from '../game/js/rip/cities/anatolia/hidden.js';
import { Flight, WON, SECS } from '../game/js/rip/cities/anatolia/flight.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { SIGNS } from '../game/js/rip/cities/anatolia/signs.js';
const t = Date.now(),
  r = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'from the balloon once round the bowl': [[13.6, 5.6, 1.05], [[10.2, 3.1, 1.05], [6.4, 3.1, 0], [-3.6, 3.6, 0], [-6.6, 4.2, 0], [-11, 4.2, 2.1], [-10.95, 8.6, 4.2], [-5, 10.2, 4.2], [4.8, 9.8, 4.2], [10.8, 9.8, 1.05]]],
      'down to the garden and up behind the tall rock': [[4, -3.6], [[6.25, -5.6, 0], [6.25, -7.6, 0], [1.4, -7.65, -2.2], [-8.4, -9.3, -2.2], [-16.1, -13.75, -2.2], [-16.1, -6.3, 2.1], [-12.6, -5.4, 2.1]]],
      'through the lamp room': [[-0.35, 5], [[-0.35, 8, 0], [-4.35, 8.4, 0], [-4.35, 5, 0]]],
      'round the rock onto its roof': [[-9.8, 9.4, 4.2], [[-11.6, 11.6, 4.2], [-12.55, 9.6, 5.7], [-13.2, 7.2, 7.4], [-15.4, 9.1, 7.5]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }), // prettier-ignore
  { bad, got, text, outs } = r,
  c = checkSecrets(r, Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])));
console.log(text, Date.now() - t, 'ms', got, c.got);
// Dropping through the gap marked by turquoise tiles should link up with the stair route at the same gate.
const shortcut = checkSecrets(r, { 'anatolia.run': { ...HIDDEN['anatolia.run'], line: CUT } });
console.log('garden shortcut', shortcut.got);
assert.deepEqual([...bad, ...c.bad, ...shortcut.bad], []);
// Keep steering as the hook descends. Leaving it over the initial position
// or sweeping and repeatedly casting on a metronome rarely catches all five.
const wins = { steer: 0, frozen: 0, fixed: 0, idle: 0 };
for (const hz of [30, 60, 144]) for (let k = 0; k < 100; k++) for (const mode of Object.keys(wins)) {
  let seed = k * 7931 + 32, last = false;
  const f = new Flight(() => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let j = 0; j < hz * SECS && !f.over; j++) {
    const q = f.trays.find((q) => q.active), dx = q.x - f.x;
    let mx = Math.abs(dx) > 0.16 ? Math.sign(dx) : 0;
    let held = !f.reel && (f.drop || Math.abs(dx) < 1.25);
    if (mode === 'frozen' && f.drop) mx = 0;
    if (mode === 'fixed') mx = Math.sign(Math.sin(f.t * 2.5)), held = f.t % 1.55 < 1;
    if (mode === 'idle') mx = 0;
    f.step(1 / hz, { mx, held, hit: held && !last });
    last = held;
  }
  if (f.score === WON) wins[mode]++;
}
console.log('Sky Crane wins in 300 runs per strategy', wins);
assert.ok(wins.steer >= 290 && wins.frozen < 35 && wins.fixed < 45 && !wins.idle);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
