// Which moves a place offers: runners who sprint, jump at walls and edges, and slide, for half a minute each. Counts how often each move happens.
//   node tests/roam-moves.mjs alley | home | mexico [runners]        no test, a measurement: it never fails
import { make, placeOf } from '../game/js/map/core.js';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { dice } from '../game/js/map/shape.js';
import { simOf } from '../game/js/rip/roam/sim.js';
const [, , at = 'alley', many = 24] = process.argv,
  { sin, cos, PI, hypot } = Math;
let place, phys;
if (at === 'home') {
  const { EDGE } = await import('../game/js/rip/home/plan.js'),
    { furnish, SURF, SPAWN } = await import('../game/js/rip/home/rooms.js'),
    { col, more } = furnish();
  place = { name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, spawn: SPAWN, low: -2 };
  phys = new Physics(place, []);
} else if (at === 'alley') {
  const { DOC } = await import('../game/js/rip/alley/map.js'),
    plan = await import('../game/js/rip/alley/plan.js'),
    outs = DOC.items.map(make);
  place = placeOf(DOC, outs);
  place.holds = outs.flatMap((o) => o.holds || []);
  place.spawn = plan.SPAWN;
  place.edge = plan.EDGE;
  phys = new Physics(place, []);
} else {
  const m = await import(`../game/js/rip/cities/${at}/map.js`),
    C = m.default || m.CITY || Object.values(m)[0];
  ({ place, phys } = (await import('../game/js/rip/cities/kit/check.js')).solid(C));
}
const NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k])),
  got = {},
  long = {},
  where = {};
let top = 0,
  way = 0,
  stuck = 0,
  secs = 0;
const end = performance.now() + 40000;
for (let n = 0; n < many && performance.now() < end; n++) {
  const sim = simOf(place, phys, { person: ['p01', 'p04', 'p09', 'p14'][n % 4] }),
    p = sim.players[0],
    r = dice(n * 977 + 5);
  let yaw = r() * 2 * PI,
    turn = 0,
    jump = 0,
    slide = 0,
    was = 0,
    still = 0,
    lx = p.x,
    lz = p.z;
  for (let t = 0; t < 30; t += TICK) {
    const fx = -sin(yaw),
      fz = -cos(yaw),
      ahead = phys.near(p.x + fx * 0.8, p.y + 0.9, p.z + fz * 0.8, 0, 'crew').d,
      v = hypot(p.vx, p.vz);
    if (jump <= 0 && r() < (ahead < 0.35 ? 0.12 : 0.008)) jump = 0.25 + r() * 0.2;
    if (slide <= 0 && v > 5 && r() < 0.004) slide = 0.7;
    if ((turn -= TICK) < 0 || still > 0.7) {
      yaw += still > 0.7 ? PI * (0.5 + r()) : (r() - 0.5) * 1.6;
      turn = 0.5 + r() * 1.5;
      still = 0;
    }
    jump -= TICK;
    slide -= TICK;
    const b = BTN.SPRINT | (jump > 0.12 ? BTN.JUMP : 0) | (slide > 0 ? BTN.SLIDE : 0);
    sim.step([pack({ b, mx: 0, mz: 1, yaw, pitch: 0 })]);
    secs += TICK;
    if (p.mode !== was) {
      const k = NAME[p.mode];
      got[k] = (got[k] || 0) + 1;
      if (p.mode === MOVE.WALLRUN || p.mode === MOVE.HANG || p.mode === MOVE.VAULT) {
        const s = `${Math.round(p.x / 4) * 4},${Math.round(p.z / 4) * 4}`;
        (where[k] ||= new Set()).add(s);
      }
    }
    was = p.mode;
    long[NAME[p.mode]] = (long[NAME[p.mode]] || 0) + TICK;
    const d = hypot(p.x - lx, p.z - lz);
    way += d;
    still = d < 0.5 * TICK ? still + TICK : 0;
    if (d < 0.5 * TICK) stuck += TICK;
    lx = p.x;
    lz = p.z;
    top = Math.max(top, p.y);
  }
}
const per = (o, k) => ((o[k] || 0) / (secs / 60)).toFixed(1);
console.log(`${at}: ${Math.round(secs / 60)} minutes of running, ${(way / secs).toFixed(1)} m/s, standing against something ${((100 * stuck) / secs).toFixed(0)}% of the time, highest ${top.toFixed(1)} m`);
console.log('a minute: ' + ['VAULT', 'MANTLE', 'WALLRUN', 'HANG', 'SLIDE', 'ROLL', 'LAND'].map((k) => `${k.toLowerCase()} ${per(got, k)}`).join(' · '));
console.log('different corners of the place where it happens: ' + Object.entries(where).map(([k, s]) => `${k.toLowerCase()} ${s.size}`).join(' · '));
