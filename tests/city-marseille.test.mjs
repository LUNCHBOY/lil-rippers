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
import { Field, R, reach } from '../game/js/rip/cities/marseille/field.js';
import { PLAY } from '../game/js/rip/cities/marseille/hidden.js';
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
// ---- the boules: the ball comes to lie where the ring was, unless it meets another one, and what touches the chalk circle counts
let seed = 3,
  alone = 0,
  in_ = 0;
const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let g = 0; g < 60; g++)
  for (let p = 0; p <= 1; p += 0.05) {
    const F = new Field(dice),
      a = F.to + (dice() - 0.5) * 0.1;
    const lay = JSON.stringify([F.small, F.his]);
    F.throw(p, a);
    while (F.step(1 / 60));
    const [b] = F.mine,
      off = Math.hypot(b.x - PLAY.x - Math.sin(a) * reach(p), b.z - PLAY.z + Math.cos(a) * reach(p)),
      seen = F.away(b) - R < Math.min(...F.his.map((q) => F.away(q)));
    if (lay === JSON.stringify([F.small, F.his])) alone++, assert.ok(off < 0.06, `the ring was ${off.toFixed(2)} m from where the ball lies`);
    assert.equal(F.points() > 0, seen, 'on the chalk or in it, and only then');
    in_ += seen;
  }
console.log('boules: thrown', 60 * 21, 'alone', alone, 'in the circle', in_);
assert.ok(alone > 600 && in_ > 80);
