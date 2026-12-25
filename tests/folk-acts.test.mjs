// Every habit in the day has a pose, the pose is sane at any moment, and no face in it is a hard one
import assert from 'node:assert';
import { ACTS, HOLDS } from '../game/js/rip/folk/acts.js';
import { ROUNDS } from '../game/js/rip/folk/habits.js';
import { STAND, NC } from '../game/js/anim/pose.js';
const KIND = ['neutral', 'happy', 'grin', 'wow', 'sleepy'],
  used = new Set(Object.values(ROUNDS).flatMap((r) => r.map((s) => s[1])).concat('duel', 'chat', 'cook', 'slurp', 'mind', 'plop', 'babble', 'reach', 'wave', 'joy', 'bravo')); // prettier-ignore
for (const a of used) assert(ACTS[a], 'nobody knows how to: ' + a);
for (const a in HOLDS) assert(ACTS[a], a);
// the rig that is asked for hands and seats, and does nothing
const deaf = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => 0) });
const o = Float64Array.from(STAND),
  was = new Float64Array(NC);
for (const a in ACTS)
  for (let n = 0; n < 4; n++)
    for (const duel of a === 'duel' ? ['wait', 'ready', 'rip', 'spin', 'won', 'lost'] : [''])
      for (let i = 0; i < 1500; i++) {
        const t = i / 60,
          p = { n, seat: 0.42, stir: 0, duel, duelT: t, down: () => 50, dangle: () => 0, first: n % 2, left: 9 },
          f = ACTS[a](o, t, p, deaf);
        if (!KIND.includes(f)) assert.fail(`${a} shows ${f}`);
        for (let k = 0; k < NC; k++) {
          if (!(Math.abs(o[k]) < 240)) assert.fail(`${a}: number ${k} is ${o[k]}`);
          if (i && Math.abs(o[k] - was[k]) >= 34)
            assert.fail(`${a} ${duel} snaps at ${t.toFixed(2)}: number ${k} by ${(o[k] - was[k]).toFixed(1)}`);
        }
        was.set(o);
      }
console.log('acts:', Object.keys(ACTS).length);
