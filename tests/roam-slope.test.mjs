// Nobody sinks into a slope: hills of every steepness, as a skin of triangles (smooth and rough) and as tilted boxes, and people of four builds who
// run, sprint, jump, slide, jump out of a slide and drop onto them from high up, uphill, across and down.
//   node tests/roam-slope.test.mjs          SHOW=1: a table of where it went wrong instead of the first complaint
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { dice } from '../game/js/map/shape.js';
import { simOf } from '../game/js/rip/roam/sim.js';
const SHOW = !!process.env.SHOW,
  { hypot, sin, cos, max, min, floor, PI } = Math,
  LONG = 14, // metres of slope, with level ground before and after
  WIDE = 12,
  EACH = +process.env.EACH || 4; // starts of each kind, one per body
/** height of the hill at z: level, up, level, down again */
const hill = (s) => (z) => s * (max(0, min(LONG, z)) - max(0, min(LONG, z - LONG - 6)));
/** the hill as a net of triangles, a metre wide. rough: every corner of it up or down by as much */
function net(s, rough) {
  const h = hill(s),
    v = [],
    i = [],
    r = dice(91 + floor(s * 100)),
    A = -10,
    nx = WIDE * 2 + 1,
    nz = LONG * 2 + 6 - 2 * A + 1,
    Y = [];
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) v.push(a - WIDE, (Y[b * nx + a] = h(b + A) + (r() - 0.5) * 2 * rough), b + A); // prettier-ignore
  for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) i.push(b * nx + a, (b + 1) * nx + a, b * nx + a + 1, b * nx + a + 1, (b + 1) * nx + a, (b + 1) * nx + a + 1); // prettier-ignore
  const at = (x, z) => {
    const a = floor(x + WIDE),
      b = floor(z - A),
      u = x + WIDE - a,
      w = z - A - b,
      q = (c, d) => Y[(b + d) * nx + a + c];
    return u + w <= 1 ? q(0, 0) + u * (q(1, 0) - q(0, 0)) + w * (q(0, 1) - q(0, 0)) : q(1, 1) + (1 - u) * (q(0, 1) - q(1, 1)) + (1 - w) * (q(1, 0) - q(1, 1)); // prettier-ignore
  };
  return { col: [{ t: 'mesh', s: 'rock', v, i }], at };
}
/** the same hill out of thick boxes */
function boxes(s) {
  const T = 1,
    a = Math.atan(s),
    l = LONG / cos(a),
    slab = (z, dir) => ({ t: 'box', s: 'rock', c: [0, (s * LONG) / 2 - (T / 2) * cos(a), z + dir * (T / 2) * sin(a)], h: [WIDE, T / 2, l / 2], r: [0, -dir * a, 0] }), // prettier-ignore
    flat = (y, z0, z1) => ({ t: 'box', s: 'rock', c: [0, y - T / 2, (z0 + z1) / 2], h: [WIDE, T / 2, (z1 - z0) / 2] }),
    E = LONG * 2 + 6;
  return { col: [flat(0, -10, 0), slab(LONG / 2, 1), flat(s * LONG, LONG, LONG + 6), slab(LONG * 1.5 + 6, -1), flat(0, E, E + 10)], at: (x, z) => hill(s)(z) }; // prettier-ignore
}
const HOW = ['run', 'sprint', 'jump', 'jumps', 'slide', 'slidejump', 'drop'],
  WAY = [['up', 0], ['slant', 0.8], ['across', PI / 2], ['down', PI]], // prettier-ignore
  WHO = ['p01', 'p04', 'p09', 'p14'],
  SLOPES = (process.env.SLOPES || '.3,.5,.62,.7,.8,.87,.95,1.2').split(',').map(Number),
  bad = {};
let runs = 0,
  sunk = 0,
  most = 0;
for (const s of SLOPES)
  for (const [kind, make] of [
    ['net', () => net(s, 0)],
    ['rough', () => net(s, 0.12)],
    ['box', () => boxes(s)],
  ]) {
    // prettier-ignore
    const { col, at } = make(),
      place = { name: 'hill', surf: {}, col, more: [], dyn: [], low: -40 },
      phys = new Physics(place, []);
    for (const how of HOW)
      for (const [way, turn] of WAY)
        for (let k = 0; k < EACH; k++) {
          const r = dice(runs * 31 + 7),
            sim = simOf(place, phys, { person: WHO[k % 4] }),
            p = sim.players[0],
            yaw = turn,
            when = 6 + floor(r() * 20);
          p.x = (r() - 0.5) * 6;
          p.z = way === 'up' || way === 'slant' ? -3 + r() * 9 : 4 + r() * 8;
          p.y = p.gy = at(p.x, p.z) + (how === 'drop' ? 3 + r() * 6 : 0.02);
          p.vx = sin(yaw) * (how === 'drop' ? 8 : 4);
          p.vz = cos(yaw) * (how === 'drop' ? 8 : 4);
          if (how === 'drop') (p.mode = 1), (p.vy = -6 * r());
          let deep = 0;
          for (let n = 0; n < 60; n++) {
            let b = how === 'run' ? 0 : BTN.SPRINT;
            if ((how === 'jump' && n >= when && n < when + 14) || (how === 'jumps' && n % 9 > 3)) b |= BTN.JUMP;
            if ((how === 'slide' || how === 'slidejump') && n >= when) b |= BTN.SLIDE;
            if (how === 'slidejump' && n > when + 5 && n < when + 20) b |= BTN.JUMP;
            sim.step([pack({ b, mx: 0, mz: 1, yaw, pitch: 0 })], TICK);
            if (Math.abs(p.x) > WIDE - 1 || p.z < -9 || p.z > LONG * 2 + 15) break;
            deep = max(deep, at(p.x, p.z) - p.y);
          }
          runs++;
          most = max(most, deep);
          // a body is as wide as its steps are high: feet a little under a rough net are not sunk in
          if (deep > 0.3) {
            sunk++;
            const key = `${s.toFixed(2)} ${kind} ${how} ${way}`;
            (bad[key] ||= []).push(deep);
          }
        }
  }
if (SHOW)
  for (const [k, v] of Object.entries(bad))
    console.log(k.padEnd(30), `${v.length} of ${EACH}, ${max(...v).toFixed(2)} m deep`);
console.log(`${sunk} of ${runs} sank, the deepest foot ${most.toFixed(2)} m under the ground`);
if (!SHOW) assert.equal(sunk, 0, `${Object.keys(bad).slice(0, 5).join(', ')}`);
