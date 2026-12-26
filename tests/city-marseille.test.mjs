// The old port of Marseille without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, everything hidden can be reached,
// the ferry comes and goes, and the boules roll as boules do.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/marseille/map.js';
import { LINES, WAYS, SECRETS } from '../game/js/rip/cities/marseille/lines.js';
import { SIGNS } from '../game/js/rip/cities/marseille/signs.js';
import { HIDDEN } from '../game/js/rip/cities/marseille/hidden.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { start, sail, ashore, call } from '../game/js/rip/cities/marseille/crossing.js';
import { Field, BASE } from '../game/js/rip/cities/marseille/field.js';
const t = Date.now(),
  r = check(CITY, { show: process.env.SHOW, ways: WAYS, lines: LINES, wander: +(process.env.WANDER || 10) }),
  { bad, got, text, outs } = r;
console.log(text, Date.now() - t, 'ms', got);
const H = Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])),
  c = checkSecrets(r, H);
console.log(c.got, Date.now() - t, 'ms');
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
assert.deepEqual([...bad, ...c.bad], []);
// ---- the ferry: there and back in under a minute, one gets off at both quays and nowhere between, and it comes when one rings
const q = start(),
  s = {},
  seen = new Set();
let wet = 0;
for (let i = 0; i < 60 * 45; i++) {
  sail(q, s, 1 / 60, i / 60);
  const a = ashore(q);
  if (a) seen.add(q.side);
  else wet++;
}
assert.deepEqual([...seen].sort(), [0, 1]);
assert.ok(wet > 60 * 15);
while (!(q.wait > 0 && q.side === 0)) sail(q, s, 1 / 60, 0);
assert.equal(call(q, 0), false);
assert.equal(call(q, 1), true);
// Aim is the promised resting spot for a clear roll. The ball moves immediately, even on a coarse frame.
for (const hz of [20, 60, 144]) for (const side of [-1, 1]) {
  const f = new Field(() => 0.5);
  f.aim(side, 0, 0.92);
  const b = f.throw();
  assert.equal(b.z, BASE);
  f.step(1 / hz);
  assert.ok(b.z < BASE);
  while (f.step(1 / hz));
  assert.ok(Math.hypot(f.x - b.x, f.z - b.z) < 1e-5);
  assert.equal(f.points(), 0);
}
const headOn = new Field();
headOn.aim(0, -1, 2);
headOn.throw();
while (headOn.step(1 / 30));
assert.ok(headOn.out && headOn.over, 'the jack cannot leave the circle');
