// The mountain without a page: nothing broken, nobody in a rock, one can walk up to the summit, run up the letter and slide down again, and
// everything hidden can be reached.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/timp/map.js';
import { SIGNS } from '../game/js/rip/cities/timp/signs.js';
import { TRAIL, walk } from '../game/js/rip/cities/timp/plan.js';
import { LINES, WAYS, SECRETS } from '../game/js/rip/cities/timp/lines.js';
import { HIDDEN } from '../game/js/rip/cities/timp/hidden.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
const t = Date.now(),
  up = TRAIL.slice(1).map(([x, z]) => [x, z, walk(x, z)]),
  r = check(CITY, {
    show: process.env.SHOW,
    ways: { 'the whole trail, from the trees to the end of the ridge': [[TRAIL[1][0], TRAIL[1][1]], up], ...WAYS },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }),
  { bad, got, text, outs } = r;
console.log(text, Date.now() - t, 'ms', got);
const c = checkSecrets(r, Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])));
console.log(c.got, Date.now() - t, 'ms');
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
assert.deepEqual([...bad, ...c.bad], []);
