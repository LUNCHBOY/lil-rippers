// Reading beats sitting still, a block in time turns a dash round, and every way to end a round really happens.
// Leaning, blocking and dashing against each other, with simple hands: node tests/ways.mjs list
import assert from 'node:assert';
import { fair } from './sim-fair.mjs';
import { tips } from './sim-tips.mjs';
import { build } from './sim-field.mjs';
import { Hand } from './sim-hands.mjs';
import { BTN, PHASE, ARENAS } from '../game/js/rip/words.js';
import { Battle } from '../game/js/rip/sim/battle.js';
const same = { core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string' };
// simple hands with eyes a quarter of a second late, starter against starter, in all arenas: steering in pays until it scrapes
const duel = (x, y, least, most = 100, times = 24) => {
  const spec = build({ ...same, level: 0 });
  let won = 0,
    n = 0;
  for (let i = 0; i < times; i++) {
    const f = i & 1,
      b = new Battle({ arena: ARENAS[(i >> 1) % 6], seed: 11 + i * 7, specs: [spec, spec], rules: { toWin: 4 } }),
      hands = [0, 1].map((s) => new Hand(s ^ f ? y : x, s, i * 31 + s * 57 + 5, 15));
    while (b.winner < 0) b.step(hands.map((h) => h.think(b)));
    won += b.points[f];
    n += b.points[0] + b.points[1];
  }
  const p = Math.round((100 * won) / n);
  console.log(`${x} against ${y}: ${p}% of ${n} rounds`);
  assert.ok(p >= least && p <= most, `${x} against ${y} ${p}%, not ${least} to ${most}`);
};
duel('feel', 'nothing', 80); // steer into them
duel('feel', 'lean', 65); // and let go when it scrapes: holding on all the time slows you down
duel('small50', 'feel', 0, 40); // a stick held a little in is no place to rest
duel('tap16-16', 'feel', 0, 45);
duel('dash', 'mix', 0, 100, 48);
duel('block', 'mix', 0, 100);
// Nobody wins by guarding alone (about one in eight against a dasher). But one guard at the right moment turns the dash round
{
  const N = { b: 0, x: 0, z: 0 },
    run = (guard) => {
      const b = new Battle({ seed: 5, specs: [build({ ...same, level: 0 }), build({ ...same, level: 0 })] });
      while (b.phase !== PHASE.FIGHT) b.step([0, 1].map(() => ({ b: b.phaseT < b.beat ? BTN.RIP : 0, x: 0, z: 0 })));
      const [r, o] = b.rippers;
      for (const [q, x] of [[r, -0.8], [o, 0]]) // prettier-ignore
        Object.assign(q, {
          x,
          z: 0,
          y: b.land.y(x, 0),
          vx: 0,
          vz: 0,
          spin: 0.8,
          ground: 1,
          thrown: 0,
          stun: 0,
          tilt: 0,
        });
      for (let t = 0; t < 60; t++) {
        const near = guard && Math.hypot(r.x - o.x, r.z - o.z) < 0.55;
        b.step([{ b: t ? 0 : BTN.DASH, x: 127, z: 0 }, near ? { b: BTN.GUARD, x: 0, z: 0 } : N]);
        const e = b.events.find((q) => q.type === 'hit');
        if (e) return { dasher: e.by ? e.hurt : e.back, other: e.by ? e.back : e.hurt, why: e.why };
      }
      assert.fail('the dash never landed');
    },
    open = run(false),
    held = run(true);
  console.log('a dash costs', open, 'into a guard in the very moment', held);
  assert.ok(open.other > open.dasher && open.other >= 0.12, 'a dash that lands is solid');
  assert.ok(held.why === 'back' && held.dasher > 3 * held.other, 'a guard in time gives it back');
}
// the real computer players, all six arenas in turn
// 800 battles are about 3,300 rounds: the share of ring outs is then right to about one point, so 20 and 27 cannot be taken for each other
const r = await fair('field', 800),
  l = r.flatMap((x) => x.rounds),
  part = (f, q = l) => Math.round((100 * q.filter(f).length) / q.length),
  how = (h, q) => part((x) => x.how === h, q),
  half = [...l].sort((a, b) => a.s - b.s)[l.length >> 1].s,
  at = (id) => r.filter((x) => x.arena === id).flatMap((x) => x.rounds);
console.log(`half of the rounds over at ${half.toFixed(1)} s, under 15 s: ${part((x) => x.s < 15)}%, under 3 s: ${part((x) => x.s < 3)}%. Spun out ${how('spent')}% ring out ${how('out')}% knockout ${how('broke')}%`); // prettier-ignore
assert.ok(half > 7 && half < 11);
assert.ok(part((x) => x.s < 15) >= 90 && part((x) => x.s < 3) <= 15);
// most rounds end with a knockout, some over the edge, few run out of spin: 75 / 20 / 5 is the aim
assert.ok(how('broke') >= 68 && how('broke') <= 84, 'knockouts');
assert.ok(how('out') >= 10 && how('out') <= 27, 'ring outs');
assert.ok(how('spent') >= 1 && how('spent') <= 11, 'spun out');
assert.ok(how('broke', at('deep')) > how('broke', at('round')) + 3, 'deep has more knockouts');
assert.ok(how('out', at('gaps')) > how('out', at('deep')) + 15, 'gaps throw out more');
// no part is at home on a floor (the owner took that rule out): the same battle, only the tip differs, and neither decides it
const PAIRS = [['deep', 'needle', 'flat'], ['hill', 'spring', 'cone'], ['gaps', 'rubber', 'spring'], ['track', 'wheel', 'rubber'], ['twin', 'cone', 'rubber']]; // prettier-ignore
const won = await tips(PAIRS);
PAIRS.forEach(([a, x, y], i) => console.log(`${a}: ${x} beats ${y} ${won[i]}%`));
PAIRS.forEach(([a, x, y], i) => assert.ok(won[i] >= 36 && won[i] <= 66, `${a}: ${x} beats ${y} ${won[i]}%`));
