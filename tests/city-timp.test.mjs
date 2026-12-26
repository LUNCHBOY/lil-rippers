// The mountain without a page: nothing broken, nobody in a rock, one can walk up to the summit, run up the letter and slide down again, and
// everything hidden can be reached.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/timp/map.js';
import { SIGNS } from '../game/js/rip/cities/timp/signs.js';
import { TRAIL, walk } from '../game/js/rip/cities/timp/plan.js';
import { LINES, WAYS, CAVES, SECRETS } from '../game/js/rip/cities/timp/lines.js';
import { HIDDEN, ROAST, Roast } from '../game/js/rip/cities/timp/hidden.js';
import { dice } from '../game/js/map/shape.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
const t = Date.now(),
  up = TRAIL.slice(1).map(([x, z]) => [x, z, walk(x, z)]),
  r = check(CITY, {
    show: process.env.SHOW,
    ways: { 'the whole trail, from the trees to the end of the ridge': [[TRAIL[1][0], TRAIL[1][1]], up], ...WAYS, ...CAVES },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }),
  { bad, got, text, outs } = r;
console.log(text, Date.now() - t, 'ms', got);
// the caves are narrow: a small and a large body go through them as well
for (const who of ['p04', 'p09']) {
  const q = check(CITY, { ways: CAVES, wander: 0, who });
  console.log(who, q.got);
  bad.push(...q.bad.map((b) => who + ' ' + b));
}
const c = checkSecrets(r, Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])));
console.log(c.got, Date.now() - t, 'ms');
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
assert.deepEqual([...bad, ...c.bad], []);
// ---- the marshmallows: whoever looks at the colour gets them golden, whoever does the same thing blindly does not.
// hand(g, t, r): is it held now
const roast = (hand, seed) => {
    const r = dice(seed), g = new Roast(r), h = hand(dice(seed + 999)); // prettier-ignore
    let t = 0;
    for (; t < 45 && !g.over; t += 1 / 60) g.step(1 / 60, h(g, t));
    return g.n >= ROAST.want;
  },
  wins = (hand, n = 400) => Array.from({ length: n }, (_, i) => roast(hand, i * 7 + 5)).filter(Boolean).length / n,
  /** sees it turn golden and lets go late: a hand needs that long, once a little more, once a little less */
  looks = (late) => (r) => {
    let seen = 0, wait = 0.4, need = late; // prettier-ignore
    return (g) => {
      if (g.wait > 0) return (seen = 0), (wait = 0.2 + 0.3 * r()), (need = late * (0.8 + 0.4 * r())), false;
      if ((wait -= 1 / 60) > 0) return false;
      if (g.k > ROAST.gold + 0.02) seen += 1 / 60;
      return seen < need;
    };
  },
  taps = (on, off) => () => (g, t) => t % (on + off) < on,
  /** the same length each time, counted from when a new one is on the stick */
  counts = (secs) => () => { let h = 0; return (g) => (g.wait > 0 ? ((h = 0), false) : (h += 1 / 60) < secs); }, // prettier-ignore
  any = () => (r) => { let h = 0, on = false; return () => ((h -= 1 / 60) < 0 && ((on = !on), (h = on ? 0.3 + 4 * r() : 0.4)), on); }; // prettier-ignore
const seen = [0.25, 0.3, 0.35].map((l) => wins(looks(l))),
  most = (l) => l.reduce((a, b) => (b[1] > a[1] ? b : a)),
  sweep = [];
for (let s = 0.3; s < 6; s += 0.15) sweep.push([`${s.toFixed(2)} s each`, wins(counts(s), 250)]);
const tapping = [];
for (const on of [0.1, 0.2, 0.4, 0.7, 1, 1.5, 2, 2.5, 3, 4]) for (const off of [0.1, 0.3, 0.6, 1.2]) tapping.push([`${on} on ${off} off`, wins(taps(on, off), 250)]); // prettier-ignore
const held = wins(() => () => true),
  luck = wins(any());
console.log('marshmallows: looking', seen, 'holding on', held, 'counting at best', most(sweep), 'tapping at best', most(tapping), 'anyhow', luck);
assert.ok(seen.every((q) => q > 0.7), 'whoever looks gets it in two or three tries'); // prettier-ignore
assert.equal(held, 0, 'holding on burns them all');
assert.ok(most(tapping)[1] < 0.06 && most(sweep)[1] < 0.06 && luck < 0.06, 'without looking it does not work');
assert.equal(wins(taps(0.2, 0.2)), 0, 'tapping leaves them white');
