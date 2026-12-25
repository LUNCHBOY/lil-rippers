// The walking camera in every room of the house: the engine's own rig with the numbers for indoors (rip/roam/view.js), behind somebody who
// stands anywhere there is room and looks round. It never ends in a wall or in furniture, and never outside.
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { Rig } from '../game/js/camrig.js';
import { headroom, lend, small, stoop, under } from '../game/js/rip/roam/indoor.js';
import { EDGE, NOOKS, ROOMS, roomAt } from '../game/js/rip/home/plan.js';
import { furnish, SURF, SPAWN } from '../game/js/rip/home/rooms.js';
const { col, more } = furnish(),
  phys = new Physics({ name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, spawn: SPAWN, low: -2 }, []),
  see = (x, y, z) => phys.near(x, y, z, 0, 'view', true),
  bad = [],
  told = {};
// the two beds in the walls of the den are open to it, and one may look out of them
const D = ROOMS.den,
  inBed = (o) => NOOKS.some((q) => o.x > q.x[0] && o.x < q.x[1] && o.y > D.y + q.y && o.y < D.y + q.top && o.z > D.z[0] - q.deep && o.z < D.z[1] + q.deep); // prettier-ignore
let n = 0,
  tight = 99;
for (const id in ROOMS) {
  const r = ROOMS[id],
    t = (told[id] = { n: 0, close: 0 });
  for (let x = r.x[0] + 0.4; x < r.x[1] - 0.3; x += 0.75)
    for (let z = r.z[0] + 0.4; z < r.z[1] - 0.3; z += 0.75) {
      const y = phys.ground(x, r.y + 1.0, z, 0, 'crew');
      if (!(y > r.y - 2 && y < r.y + 0.4)) continue;
      if (Math.min(...[0.5, 1, 1.6].map((h) => phys.near(x, y + h, z, 0, 'crew').d)) < 0.3) continue;
      for (let a = 0; a < 6; a++) {
        const yaw = a * 1.0472 + 0.2,
          pitch = [-0.02, -0.4, 0.3][a % 3],
          rig = new Rig(see, (...q) => under(phys.near(...q, 0, 'sight', true))),
          p = { x, y, z, vx: 0, vz: 0 },
          up = headroom(phys, p, yaw),
          k = small(up),
          s = { x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch, aim: false, power: 0, speed: 0, run: 0, sprint: 0, air: false, top: null, hand: 1, low: stoop(up, 1.74, k), tall: 1.74, arm: 1, wall: null, up: null, ball: null }; // prettier-ignore
        rig.rooted = true; // as in the game (view.js)
        rig.snap();
        let o;
        for (let i = 0; i < 6; i++) o = lend(k, () => rig.update(0.05, s));
        const d = phys.near(o.x, o.y, o.z, 0, 'view').d,
          far = Math.hypot(o.x - x, o.y - y - 1.4, o.z - z);
        n++;
        t.n++;
        tight = Math.min(tight, d);
        if (far < 0.45) t.close++;
        const at = `${id}: from ${x.toFixed(1)}, ${z.toFixed(1)} yaw ${yaw.toFixed(1)} the camera at ${o.x.toFixed(2)}, ${o.y.toFixed(2)}, ${o.z.toFixed(2)}`;
        if (!(d > 0.06)) bad.push(`${at} is ${d.toFixed(2)} m from something`);
        else if (!roomAt(o.x, o.y, o.z, 0.3) && !inBed(o)) bad.push(`${at} is outside`);
      }
    }
}
if (process.env.SHOW) console.table(told);
assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${n}`);
console.log(
  `${n} looks round in ${Object.keys(ROOMS).length} rooms, never nearer than ${tight.toFixed(2)} m to anything`,
);
