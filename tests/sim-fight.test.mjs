// A timed guard turns a dash back on the attacker.
import assert from 'node:assert';
import { build } from './sim-field.mjs';
import { BTN, PHASE } from '../game/js/rip/words.js';
import { Battle } from '../game/js/rip/sim/battle.js';
const same = { core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string' };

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
