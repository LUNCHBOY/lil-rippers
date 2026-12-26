// The cave hotels without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/anatolia/map.js';
import { LINES, SECRETS, CUT } from '../game/js/rip/cities/anatolia/lines.js';
import { HIDDEN } from '../game/js/rip/cities/anatolia/hidden.js';
import { Flight, GLASSES, WON, far } from '../game/js/rip/cities/anatolia/flight.js';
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
// ---- Read the wind, then coast into the ring. A slow correction breaks the steady hover.
const fly = (want, late, seed) => {
    const F = new Flight(GLASSES.length, seed % 2, () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    let on = false,
      n = 0;
    while (!F.over) {
      const w = want(F);
      if (w === on) n = 0;
      else if (++n > late) ((on = w), (n = 0));
      F.step(1 / 60, on);
    }
    return F.score;
  },
  reads = (F) => {
    const [t, x, y] = F.route[F.i],
      d = x - F.x - F.vx * 1.45;
    return F.y + F.vy * 0.7 < (t - F.t > 1.7 && Math.abs(d) > 0.72 ? (d > 0 ? 8.9 : 2.1) : y);
  };
const wins = (f, late) => Array.from({ length: 100 }, (_, i) => fly(f, late, 4977 * (i + 1))).filter((n) => n >= WON).length;
const skilled = wins(reads, 9), late = wins(reads, 27), vertical = wins((F) => F.y < F.route[F.i][2], 6);
console.log('Flight wins in 100 attempts', { skilled, late, vertical });
assert.ok(skilled >= 95 && late <= 10 && !vertical);
for (const on of [true, false]) assert.equal(fly(() => on, 6, 1), 0);
// two baskets that touch, or a tray at the rim within an arm's length, always give a glass: yours is 0.7 m to its side, the tray 0.52
for (let x = -1.22; x <= 1.22; x += 0.02) for (let y = -0.9; y <= 1.3; y += 0.05) assert.ok(far(x, y) < 1, `a tray at ${x.toFixed(2)}, ${y.toFixed(2)}`); // prettier-ignore
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
