// The body of somebody who runs the saved lines (roam-lines.json: every move there is, on real walls, edges and roofs), drawn every tick.
// Nothing may break, no bone may become no number, and the simulation goes exactly the way it goes without a body.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { walker, anOf, BONES } from './anim-puppet.mjs';
const js = (f) => import(new URL('../game/js/' + f, import.meta.url)),
  { make, placeOf } = await js('map/core.js'),
  { Physics } = await js('physics.js'),
  { TICK } = await js('sim/sim.js'),
  { MOVE } = await js('sim/state.js'),
  { pack, BTN } = await js('sim/input.js'),
  { simOf } = await js('rip/roam/sim.js'),
  { WAY } = await js('rip/roam/walker.js'),
  { T } = await js('tuning.js'),
  _ = await js('controls.js'), // (how far a mouse turns the view)
  LINES = JSON.parse(fs.readFileSync(new URL('./roam-lines.json', import.meta.url))),
  { DOC } = await js('rip/alley/map.js'),
  outs = DOC.items.map(make),
  place = placeOf(DOC, outs);
place.holds = outs.flatMap((o) => o.holds || []);
void _;
const line = LINES.alley,
  seen = new Set();
for (const who of ['p04', 'p07', 'p09', 'p14']) {
  const phys = new Physics(place, []),
    sim = simOf(place, phys, { person: line.who }),
    p = sim.players[0],
    w = walker(who),
    an = anOf(w);
  w.phys = w.actor.phys = phys;
  let yaw = line.yaw,
    shuffled = 0;
  const [x, y, z] = line.from;
  Object.assign(p, { x, y, z, gy: y, vx: 0, vy: 0, vz: 0, mode: 0, modeT: 0, low: 0, yaw, look: yaw });
  for (let i = 0; i < line.turn.length; i++) {
    yaw -= line.turn[i] * 1.6 * T.look.mouse;
    sim.step([pack({ b: BTN.SPRINT | line.keys[i], mx: 0, mz: 1, yaw, pitch: -0.02 })]);
    const s = {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      vx: p.vx,
      vz: p.vz,
      move: p.mode,
      way: WAY[p.mode]?.map((n) => p[n]),
    };
    seen.add(p.mode);
    if (p.mode === MOVE.HANG && w.actor.phys.holds) shuffled++;
    const at = `${who} at ${(i * TICK).toFixed(2)} s, move ${p.mode}`;
    try {
      w.update(TICK, s, null);
    } catch (e) {
      assert.fail(`${at}: ${e.stack}`);
    }
    for (let b = 0; b < BONES.length; b++)
      assert.ok(an.rig.lq[b].every(Number.isFinite), `${at}: ${BONES[b].name || BONES[b]}`);
  }
  assert.ok(shuffled > 3, 'the line hangs from a real edge');
}
for (const m of ['WALLRUN', 'VAULT', 'MANTLE', 'HANG', 'SLIDE', 'ROLL'])
  assert.ok(seen.has(MOVE[m]), `the line has a ${m}`);
console.log('ok');
