// Looks for a line through a place: about 12 seconds without a stop that has every move in it. No test: a search, and a check of what it found.
//   node tests/roam-line.mjs alley | mexico [seconds to search] [seed]        writes tests/roam-lines.json
//   SHOW=1 node tests/roam-line.mjs alley          only runs the line that is there and says how it goes: speed, camera, what happens where
// A line is what two hands do: W held all the time, for every tick the turn of the mouse in counts, and which keys are down.
import fs from 'node:fs';
import { make, placeOf } from '../game/js/map/core.js';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { dice } from '../game/js/map/shape.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { T } from '../game/js/tuning.js';
import { Rig, lookPast } from '../game/js/camrig.js';
import '../game/js/controls.js';
const [, , at = 'alley', secs = 100, seed = 1] = process.argv,
  FILE = new URL('./roam-lines.json', import.meta.url),
  { hypot, abs, max, min, sin, cos, PI, round } = Math,
  /** radians the view turns by for one count of a mouse that is not captured (hands.js) */
  COUNT = 1.6 * T.look.mouse,
  WHO = 'p04',
  LONG = 12,
  STEP = 12; // ticks between two decisions
let place;
if (at === 'alley') {
  const { DOC } = await import('../game/js/rip/alley/map.js'),
    plan = await import('../game/js/rip/alley/plan.js'),
    outs = DOC.items.map(make);
  place = placeOf(DOC, outs);
  place.holds = outs.flatMap((o) => o.holds || []);
  place.spawn = plan.SPAWN;
  place.edge = plan.EDGE;
} else {
  const m = await import(`../game/js/rip/cities/${at}/map.js`);
  ({ place } = (await import('../game/js/rip/cities/kit/check.js')).solid(m.default || m.CITY || Object.values(m)[0]));
}
const phys = new Physics(place, []);
lookPast(phys);
const sim = simOf(place, phys, { person: WHO }),
  p = sim.players[0],
  NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k.toLowerCase()]));
const input = (yaw, b) => [pack({ b: BTN.SPRINT | b, mx: 0, mz: 1, yaw, pitch: -0.02 })];
const put = ([x, y, z], yaw) => Object.assign(p, { x, y, z, gy: y, vx: 0, vy: 0, vz: 0, mode: 0, modeT: 0, low: 0, yaw, look: yaw }); // prettier-ignore
/** runs a line and says what happened: for every tick where the body is, how fast, and the camera */
function run(line) {
  const near = (m) => (x, y, z) => phys.near(x, y, z, 0, m, true),
    rig = new Rig(near('view'), near('sight')),
    s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -0.02, aim: false, power: 0, speed: 0, run: T.move.run, sprint: T.move.sprint, air: false, top: null, hand: 1, low: 0, tall: p.tall, arm: 1, wall: null, up: null, ball: null }, // prettier-ignore
    wall = { nx: 0, nz: 0 },
    film = [];
  rig.rooted = true; // as in the game (view.js)
  let yaw = line.yaw;
  put(line.from, yaw);
  for (let i = 0; i < line.turn.length; i++) {
    yaw -= line.turn[i] * COUNT;
    sim.step(input(yaw, line.keys[i]));
    const g = [MOVE.GROUND, MOVE.SLIDE, MOVE.LAND, MOVE.ROLL].includes(p.mode);
    wall.nx = p.wx;
    wall.nz = p.wz;
    Object.assign(s, {
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx + p.mvx,
      vz: p.vz + p.mvz,
      yaw,
      low: p.low,
      speed: hypot(p.vx, p.vz),
    });
    s.vy = g ? p.slope * s.speed : p.vy;
    s.air = [MOVE.AIR, MOVE.WALLRUN, MOVE.VAULT].includes(p.mode);
    s.wall = p.mode === MOVE.WALLRUN ? wall : null;
    const o = rig.update(TICK, s);
    film.push({ t: (i + 1) * TICK, x: p.x, y: p.y, z: p.z, mode: NAME[p.mode], ev: sim.events.map((e) => e.type).filter((e) => e !== 'step'), cam: [o.x, o.y, o.z], wall: phys.near(o.x, o.y, o.z, 0, 'view').d }); // prettier-ignore
  }
  return film;
}
/** how far the camera moves from one picture to the next, seen from the body */
const leap = (f, q) => hypot(...[0, 1, 2].map((k) => f.cam[k] - q.cam[k] - ([f.x, f.y, f.z][k] - [q.x, q.y, q.z][k])));
function tell(film) {
  let slow = 0,
    worst = 0,
    jump = 0,
    where = null,
    close = 9;
  const out = [],
    speed = film.map((f, i) => (i ? hypot(f.x - film[i - 1].x, f.y - film[i - 1].y, f.z - film[i - 1].z) / TICK : 0));
  for (let i = 1; i < film.length; i++) {
    const f = film[i],
      q = film[i - 1];
    if (f.mode !== q.mode)
      out.push(`${f.t.toFixed(1)} s ${f.mode} (${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)})`);
    slow = speed[i] < 1 && f.t > 0.4 ? slow + TICK : 0;
    worst = max(worst, slow);
    close = min(close, f.wall);
    const d = leap(f, q);
    if (i > 10 && d > jump) (jump = d), (where = f);
  }
  console.log(
    `${at}: ${film.at(-1).t.toFixed(1)} s, ${film.reduce((a, f, i) => a + speed[i] * TICK, 0).toFixed(0)} m, mean ${(speed.reduce((a, b) => a + b) / speed.length).toFixed(1)} m/s, slower than 1 m/s for at most ${worst.toFixed(2)} s, highest ${max(...film.map((f) => f.y)).toFixed(1)} m`,
  );
  console.log(
    `camera: moves at most ${(jump * 100).toFixed(0)} cm against the body in one picture (${where.t.toFixed(1)} s, ${where.mode}), never nearer than ${(close * 100).toFixed(0)} cm to a wall`,
  );
  console.log(out.join(' · '));
  const row = (v, top) => v.map((x) => ' .:-=+*#%@'[min(9, max(0, round((x / top) * 9)))]).join('');
  const every = (f) => film.filter((_, i) => i % 9 === 8).map(f);
  console.log(
    'speed  |' +
      row(
        every((f) => speed[film.indexOf(f)]),
        9,
      ) +
      '| 0 .. 9 m/s',
  );
  console.log(
    'height |' +
      row(
        every((f) => f.y),
        6,
      ) +
      '| 0 .. 6 m',
  );
}
const read = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : {}),
  lines = read();
if (process.env.SHOW) {
  tell(run(lines[at]));
  process.exit();
}
// ---- the search: many runners at once, the best ones go on
const r = dice(+seed * 7919 + 3),
  WORTH = { vault: 9, wallrun: 9, walljump: 12, hang: 14, mantle: 9, roll: 8, slide: 7 },
  JUMPS = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 10],
    [0, 4],
    [5, 12],
  ],
  WIDE = 200;
const rests = [];
for (let i = 0; i < 4000 && rests.length < 60; i++) {
  // anywhere on the ground with room
  const E = place.edge,
    a = E[(r() * E.length) | 0],
    b = E[(r() * E.length) | 0],
    c = E[(r() * E.length) | 0],
    X = (q) => q.x ?? q[0],
    Z = (q) => q.z ?? q[1],
    u = r(),
    v = r() * (1 - u),
    x = X(a) * u + X(b) * v + X(c) * (1 - u - v),
    z = Z(a) * u + Z(b) * v + Z(c) * (1 - u - v),
    y = phys.ground(x, 1.2, z, 0, 'crew');
  if (abs(y) < 0.3 && phys.near(x, y + 0.9, z, 0, 'crew').d > 0.45) rests.push([x, y, z]);
}
const end = performance.now() + +secs * 1000;
let best = null,
  tries = 0;
while (performance.now() < end) {
  tries++;
  const from = rests[(r() * rests.length) | 0];
  let all = Array.from({ length: 12 }, () => {
    const yaw = r() * 2 * PI;
    put(from, yaw);
    return { s: sim.save(), yaw, yaw0: yaw, rate: 0, turn: [], keys: [], got: {}, last: {}, score: 0, seen: new Set(), slow: 0, top: 0 }; // prettier-ignore
  });
  const n = round(LONG / TICK / STEP);
  for (let k = 0; k < n; k++) {
    const next = [];
    for (const q of all)
      for (let c = 0; c < 9; c++) {
        const to = [-13, -7, -3, 0, 0, 0, 3, 7, 13][(r() * 9) | 0],
          [j0, j1] = JUMPS[(r() * JUMPS.length) | 0],
          sl = r() < 0.12 ? BTN.SLIDE : 0;
        sim.load(q.s);
        const w = { ...q, turn: q.turn.slice(), keys: q.keys.slice(), got: { ...q.got }, last: { ...q.last }, seen: new Set(q.seen) }; // prettier-ignore
        let was = p.mode;
        for (let i = 0; i < STEP; i++) {
          w.rate += max(-1.4, min(1.4, to - w.rate));
          const m = round(w.rate),
            b = (i >= j0 && i < j1 ? BTN.JUMP : 0) | sl,
            ox = p.x,
            oy = p.y,
            oz = p.z;
          w.yaw -= m * COUNT;
          w.turn.push(m);
          w.keys.push(b);
          sim.step(input(w.yaw, b));
          const v = hypot(p.x - ox, p.y - oy, p.z - oz) / TICK,
            t = w.turn.length * TICK;
          // speed is what it is about. Standing against something is the end of a line
          w.score += (min(v, 8) - 4.5) * 0.02 - abs(m) * 0.002;
          w.slow = v < 1.2 && t > 0.5 ? w.slow + 1 : 0;
          if (w.slow > 9) w.score -= p.mode === MOVE.HANG ? 0.05 : 1.2;
          w.top = max(w.top, p.y);
          for (const e of sim.events) {
            const g = WORTH[e.type];
            if (!g || t - (w.last[e.type] ?? -9) < 1.2) continue;
            const c = (w.got[e.type] = (w.got[e.type] || 0) + 1);
            w.last[e.type] = t;
            w.score += c === 1 ? g : c === 2 ? 3 : 0.5;
          }
          // once over the roofs, and down again
          if (p.y > 2.6 && !w.got.roof) (w.got.roof = 1), (w.score += 10);
          if (w.got.roof && p.y < 0.4 && !w.got.drop) (w.got.drop = 1), (w.score += 6);
          was = p.mode;
        }
        const cell = round(p.x / 1.5) + ',' + round(p.z / 1.5) + ',' + round(p.y / 1.5);
        if (w.seen.has(cell)) w.score -= 1.2;
        w.seen.add(cell);
        w.s = sim.save();
        w.key = cell + ',' + round(w.yaw / 0.7) + ',' + was + ',' + Object.keys(w.got).length;
        next.push(w);
      }
    // of those who are in the same corner only the best goes on, or soon everybody runs the same way
    next.sort((a, b) => b.score - a.score);
    const taken = new Set();
    all = next.filter((w) => !taken.has(w.key) && taken.add(w.key)).slice(0, WIDE);
  }
  // the camera has a say too: of the best runs the one it can follow without a jump. 0.25 m in one picture is what a wall costs that pulls it in
  let w = null;
  for (const q of all.slice(0, 60)) {
    let cost = 0;
    const film = run({ from, yaw: q.yaw0, turn: q.turn, keys: q.keys });
    for (let i = 11; i < film.length; i++) cost += max(0, leap(film[i], film[i - 1]) - 0.25) * 30;
    q.score -= cost;
    if (!w || q.score > w.score) w = q;
  }
  if (!best || w.score > best.score) {
    best = { ...w, from };
    console.log(`${tries}: ${w.score.toFixed(1)} ${JSON.stringify(w.got)} from ${from.map((v) => v.toFixed(1))}`);
    if (!(lines[at]?.score > w.score))
      (lines[at] = { who: WHO, score: +w.score.toFixed(1), from, yaw: w.yaw0, turn: w.turn, keys: w.keys }), fs.writeFileSync(FILE, JSON.stringify({ ...read(), [at]: lines[at] })); // prettier-ignore
  }
}
tell(run(lines[at]));
