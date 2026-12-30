// Whoever climbs is still there afterwards, however fast or slow the pictures come. Until 30 Dec 2026 the first climb at fewer than 50 pictures
// a second put a number that is none into the body, and it stayed invisible for good.
//   FPS=30,20 node tests/climb-body.test.mjs      only these: several at once are done sooner. 0: now fast, now slow
import assert from 'node:assert/strict';
import { walker, anOf } from './anim-puppet.mjs';
import { LocalSession } from '../game/js/session.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { level, Solid } from '../tools/place.mjs';
const { place, starts } = await level('alley'),
  whole = (an) => [...an.rig.wp].every((v) => [...v].every(Number.isFinite)) && [...an.pose].every(Number.isFinite),
  bad = {},
  met = {};
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const fps of (process.env.FPS || '60,30,15,0').split(',').map(Number))
  for (const id of ['p01', 'p04', 'p06', 'p07', 'p10'])
    for (let n = 0; n < 6; n++) {
      const phys = (place.solid ||= new Solid(place, [])),
        sim = simOf(place, phys, { person: id }),
        p = sim.players[0],
        ses = new LocalSession(sim, 0),
        w = walker(id), // new every time: only somebody's first climb went wrong
        a = w.actor,
        s = starts[Math.floor(rnd() * starts.length)],
        yaw = rnd() * 6.283,
        way = new Set();
      a.phys = phys;
      a.tall = p.tall;
      ses.cut(0);
      Object.assign(p, { x: s.x, y: s.y || 0, z: s.z, gy: s.y || 0, yaw, look: yaw });
      ses.cut(0);
      let gone = '';
      for (let t = 0; t < 2.5; ) {
        const dt = fps ? 1 / fps : 0.006 + rnd() * 0.08;
        t += dt;
        ses.advance(dt, [pack({ b: BTN.SPRINT | (t % 0.7 < 0.25 ? BTN.JUMP : 0), mx: 0, mz: 1, yaw, pitch: 0 })]);
        const v = ses.view(0);
        a.pos.set(v.x, v.y, v.z);
        a.vel.set(p.vx, 0, p.vz);
        a.yaw = v.yaw;
        a.gy = p.gy;
        a.view = v;
        a.alpha = ses.alpha;
        a.update(dt, p.gy);
        if (p.mode !== MOVE.GROUND) way.add(Object.keys(MOVE).find((k) => MOVE[k] === p.mode));
        if (!whole(anOf(w))) gone ||= [...way].at(-1) || 'GROUND';
      }
      for (const k of way) met[k] = (met[k] || 0) + 1;
      if (gone) (bad[`${fps || 'uneven'} a second`] ||= []).push(`${id} ${gone}`);
    }
console.log('moves met:', JSON.stringify(met));
for (const k in bad) console.log(`${k}: ${bad[k].length} of 30 bodies gone for good, e.g. ${bad[k].slice(0, 6).join(', ')}`);
assert.ok(met.MANTLE > 8, 'too few climbs to prove anything');
assert.deepEqual(bad, {}, 'somebody is not there any more');
