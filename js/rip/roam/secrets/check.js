// The secrets of a place without a page: can everything be reached, climbed and run with the movement of the game? For tests, runs in node.
//
//   const W = solid(CITY)                          cities/kit/check.js, or { place, phys } made as tests/alley.test.mjs does
//   const { bad, got } = checkSecrets(W, HIDDEN)   bad: every complaint a sentence. got: what was measured
//   HIDDEN = { 'alley.roof': { at, r, way }, 'alley.run': { from, gates, secs, line }, .. }      the same numbers the place gives L.find and so on
//     at     [x, y, z], or for gather a list of them. Whoever cannot be reached on foot needs a way
//     way    [[x, z, y], [[x, z, height of the feet there], ..]]: goes there and jumps where it is stuck. Or a line, { from: [x, y, z], go }, for
//            what needs a jump at the right moment. gather: ways: { 2: way }, by its number
//     line   { by, go } as in cities/kit/line.js, begins at `from`        a course in a boat: step, start (what s has besides its place), hands(s, gate)
import { TICK } from '../../../sim/sim.js';
import { pack, BTN } from '../../../sim/input.js';
import { simOf } from '../sim.js';
import { runLine } from '../../cities/kit/line.js';
const { hypot, atan2, max, abs, floor, sin, cos, round } = Math,
  f = (n) => n.toFixed(2);
/** somebody who climbs: goes from point to point and jumps where it does not go on. '' or where they are stuck */
export function climb({ place, phys }, [start, way], who = 'p01') {
  const sim = simOf(place, phys, { person: who }),
    p = sim.players[0];
  Object.assign(p, { x: start[0], y: start[2] || 0, z: start[1], gy: start[2] || 0 });
  for (const [i, [x, z, y = 0]] of way.entries()) {
    let t = 0,
      still = 0,
      o = [p.x, p.y, p.z];
    for (; t < 7; t += TICK) {
      const dx = x - p.x,
        dz = z - p.z,
        l = hypot(dx, dz);
      if (l < 0.35 && abs(p.y - y) < 0.45) break;
      still = hypot(p.x - o[0], p.y - o[1], p.z - o[2]) < 0.01 ? still + TICK : 0;
      o = [p.x, p.y, p.z];
      const jump = still > 0.12 && floor(t / 0.3) % 2 === 0;
      sim.step([pack({ b: jump ? BTN.JUMP : 0, mx: 0, mz: l > 0.8 ? 1 : max(0.35, l), yaw: atan2(dx, dz), pitch: 0 })]);
    }
    if (t >= 7) return `stuck before ${i} (${x}, ${z}, ${y}) at ${f(p.x)}, ${f(p.z)}, ${f(p.y)}`;
  }
  // and there one can stand
  for (let t = 0; t < 0.6; t += TICK) sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 })]);
  const [x, z, y = 0] = way.at(-1);
  return p.mode === 0 && hypot(p.x - x, p.z - z) < 0.7 && abs(p.y - y) < 0.6
    ? ''
    : `slips off at ${f(p.x)}, ${f(p.z)}, ${f(p.y)}`;
}
/** the same as a line (cities/kit/line.js), by three people */
const leap = ({ place, phys }, { from: [x, y, z], go }) => {
  for (const w of ['p01', 'p09', 'p04']) {
    const r = runLine(simOf(place, phys, { person: w }), { from: [x, z, y], go }, { hand: w === 'p04' ? 7 : 0 });
    if (r.ok) return `${w} ${r.ok}`;
  }
  return '';
};
/** every spot one gets to on foot, without a jump: near(x, y, z, r) */
export function walks({ place, phys }, step = 0.25) {
  const { spawn } = place,
    seen = new Map(),
    key = (i, j, y) => `${i},${j},${round(y)}`,
    all = [],
    todo = [[0, 0, spawn.y || 0]];
  seen.set(key(...todo[0]), 1);
  while (todo.length && all.length < 60000) {
    const [i, j, y] = todo.pop();
    all.push([spawn.x + i * step, y, spawn.z + j * step]);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const x = spawn.x + (i + a) * step,
        z = spawn.z + (j + b) * step,
        g = phys.ground(x, y + 0.45, z, 0, 'crew');
      if (!(abs(g - y) < 0.42) || seen.has(key(i + a, j + b, g))) continue;
      if (phys.near(x, g + 0.75, z, 0, 'crew').d < 0.24 || phys.near(x, g + 1.4, z, 0, 'crew').d < 0.24) continue;
      seen.set(key(i + a, j + b, g), 1);
      todo.push([i + a, j + b, g]);
    }
  }
  return {
    all,
    near: (x, y, z, r) => all.some((p) => hypot(p[0] - x, p[2] - z) < r && p[1] - y < 1 && y - p[1] < 2.1),
  };
}
const passed = (o, path, dt) => {
  let i = 0;
  for (const [k, [x, y, z]] of path.entries()) {
    const [gx, gy, gz, r = 1.2] = o.gates[i];
    if (hypot(x - gx, z - gz) < r && abs(y - gy) < (o.high || 1.7) && ++i === o.gates.length) return { i, t: k * dt };
  }
  return { i, t: Infinity };
};
/** a course in a boat, steered by somebody who only ever looks at the next gate */
function sail(o) {
  const [x, y, z, yaw = 0] = o.from,
    s = { x, y, z, yaw, pitch: 0, roll: 0, with: {}, ...o.start },
    path = [];
  let i = 0;
  for (let t = 0; t < o.secs * 1.5 && i < o.gates.length; t += 1 / 60) {
    const [gx, , gz, r = 1.2] = o.gates[i],
      d = atan2(gx - s.x, gz - s.z) - s.yaw,
      a = atan2(sin(d), cos(d)),
      m = max(-1, Math.min(1, -a * 2.5)),
      h = o.hands?.(s, o.gates[i]) || { mx: m, mz: abs(a) < 1 ? 1 : 0.4 };
    o.step(
      s,
      {
        x: h.mx,
        y: h.mz,
        held: false,
        hit: false,
        let: false,
        use: false,
        jump: false,
        slide: false,
        sprint: false,
        device: 'keys',
        ...h,
      },
      1 / 60,
    );
    path.push([s.x, s.y, s.z]);
    if (hypot(s.x - gx, s.z - gz) < r) i++;
  }
  return path;
}
export function checkSecrets(W, HIDDEN, { who = ['p01', 'p09', 'p04'], most = 0.8 } = {}) {
  const bad = [],
    got = {};
  let on = null;
  const foot = (id, [x, y, z], r, way) => {
    if (way) {
      const s = way.go ? leap(W, way) : climb(W, way),
        [a, b, c = 0] = (way.go || way[1]).at(-1);
      if (s) bad.push(`${id}: ${s}`);
      else if (hypot(a - x, b - z) > r || abs(c - y) > 2.1)
        bad.push(`${id}: its way ends ${f(hypot(a - x, b - z))} m beside it`);
      got[id] = s || 'by its way';
    } else if (!(on ||= walks(W)).near(x, y, z, r * 0.9))
      bad.push(`${id}: nobody gets there on foot, and it has no way`);
    else got[id] = 'on foot';
  };
  for (const [id, o] of Object.entries(HIDDEN)) {
    if (o.gates) {
      if (o.step) {
        const { i, t } = passed(o, sail(o), 1 / 60);
        got[id] = `${f(t)} of ${o.secs} s`;
        if (!(t < o.secs * most)) bad.push(`${id}: gate ${i} of ${o.gates.length}, ${f(t)} s of ${o.secs}`);
        continue;
      }
      const [x, y, z] = o.from;
      if (!o.start) foot(id, [x, y, z], 1.3, o.way);
      got[id] = who
        .map((w) => {
          const r = runLine(simOf(W.place, W.phys, { person: w }), { ...o.line, from: [x, z, y] }, { hand: w === 'p04' ? 7 : 0 }),
            { i, t } = passed(o, r.path, TICK);
          if (r.ok) bad.push(`${id} (${w}): ${r.ok}`);
          else if (!(t < o.secs * most)) bad.push(`${id} (${w}): gate ${i} of ${o.gates.length}, ${f(t)} s of ${o.secs}`);
          return `${w} ${f(t)}`;
        })
        .join(', ') + ` of ${o.secs} s`; // prettier-ignore
    } else if (Array.isArray(o.at[0])) o.at.forEach((p, i) => foot(`${id} ${i}`, p, o.r || 0.9, o.ways?.[i]));
    else foot(id, o.at, o.r || 1.2, o.way);
  }
  return { bad, got };
}
