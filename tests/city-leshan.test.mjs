// Leshan without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room, and nobody can stand on the Buddha.
import assert from 'node:assert/strict';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/leshan/map.js';
import { LINES } from '../game/js/rip/cities/leshan/lines.js';
import { SIGNS } from '../game/js/rip/cities/leshan/signs.js';
import { Y } from '../game/js/rip/cities/leshan/plan.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'round the bowl and into the tea house': [[53.9, 9.8, Y.q], [[50, 7.4, Y.q], [43.5, 7, Y.q], [44.5, 0.7, Y.q], [46.6, -2.6, 1.66], [48.3, -4.4, 1.66]]],
      'round the stand and back': [[43.5, 7, Y.q], [[42.9, 10.3, Y.q], [38.1, 10.3, Y.q], [38, 7.4, Y.q], [38.2, 3.6, Y.q], [38, -1.4, Y.q], [39.5, -3.4, Y.q]]],
      'the yard of the fishermen': [[53.8, 6.2, Y.q], [[60.4, 6.6, Y.q], [61.2, 2.2, Y.q]]],
      'from the river up the steps of the village': [[39.4, 17.4, Y.bed], [[39.4, 11.4, Y.q]]],
      'from the river up to its feet': [[-16, 20, Y.bed], [[-16, 14.6, Y.f]]],
      'round the head to the temple': [[-22.6, -4.4, Y.t], [[-17.8, -5, Y.t], [-17.6, -15.6, Y.t], [0, -16.9, Y.t], [0, -19.5, Y.c], [-2.4, -26.2, Y.c], [0, -28.6, 35.16]]],
      'to the pagoda': [[0, -16.9, Y.t], [[14.8, -16.9, Y.t], [15.9, -8, Y.t], [17.6, -5.2, Y.t]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
// ---- it is a holy place: whoever falls or jumps onto the Buddha slides down. Bodies dropped all over it, some that struggle to stay and some that do nothing at all
const { place, phys } = solid(CITY),
  stay = [];
let most = 0;
for (const calm of [0, 1])
for (let x = -10.5; x <= 10.5; x += 1.5)
  for (let z = -13.5; z <= 4.5; z += 1.5) {
    const top = phys.ground(x, 46, z, 0, 'crew');
    if (!(top > Y.f + 3.6)) continue;
    const sim = simOf(place, phys, { person: 'p01' }),
      p = sim.players[0];
    Object.assign(p, { x, y: top + 0.6, z, gy: top });
    let u = 0;
    for (; u < 18 && p.y > Y.f + 1.1 && p.z < 5; u += TICK) sim.step([pack({ b: !calm && u % 1 < 0.1 ? BTN.JUMP : 0, mx: 0, mz: calm ? +(u < 0.4) : u % 2 < 1 ? 1 : 0, yaw: x + z + u, pitch: 0 })]); // prettier-ignore
    most = Math.max(most, u);
    // behind z -14.9 it is the way round the head, and nobody has to leave that. Further out than x 11.6 it is the rock on both sides: from there one jumps down, or walks away over the terrace
    if (p.y > Y.f + 1.1 && p.z < 5 && p.z > -14.9 && Math.abs(p.x) < 11) stay.push(`${x}, ${z} from ${top.toFixed(1)}: stays at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
console.log('from the Buddha down to the ground in', most.toFixed(1), 's at most');
assert.deepEqual(stay, []);
