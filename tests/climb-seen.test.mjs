// Whoever climbs or vaults keeps a strictly fixed-orientation 3rd-person spring-arm camera: it never orbits, tilts, or arcs overhead,
// never clips inside a wall, and keeps the player framed across climbs in alley and home (allowing normal proximity fade when a wall
// sits directly behind the player after a climb instead of swinging the camera away).
//   PLACES=alley,home FPS=30 WHO=p04 SECS=240 SHOW=1 node tests/climb-seen.test.mjs
import assert from 'node:assert/strict';
import { gone, lookPast, Rig } from '../game/js/camrig.js';
import { LocalSession } from '../game/js/session.js';
import { airborne } from '../game/js/sim/mover.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { k as stat } from '../game/js/sim/stats.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { headroom, lend, small, stoop, under } from '../game/js/rip/roam/indoor.js';
import { T } from '../game/js/tuning.js';
import { damp } from '../game/js/util.js';
import { level, Solid } from '../tools/place.mjs';
const { sin, cos, tan, hypot, abs, max, PI } = Math,
  env = process.env,
  num = (s) => s.split(',').map(Number),
  CLIMBS = new Set([MOVE.VAULT, MOVE.MANTLE]),
  WIDE = 844 / 390,
  total = { climbs: 0, offClimbs: 0, n: 0, faded: 0, off: 0, steep: 0, orientBad: 0, clipped: 0 },
  AFTER = 0.8;
for (const id of (env.PLACES || 'alley,home').split(','))
  for (const fps of num(env.FPS || '30')) {
    const { place, starts } = await level(id),
      phys = new Solid(place, []),
      house = id === 'home',
      near = (x, y, z) => phys.near(x, y, z, 0, 'view', true),
      out = { climbs: 0, offClimbs: 0, n: 0, faded: 0, off: 0, jolt: 0, all: 0, allLost: 0, steep: 0, orientBad: 0, clipped: 0 },
      worst = [];
    lookPast(phys);
    for (const who of (env.WHO || 'p01,p04,p07,p10').split(',')) {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        sim = simOf(place, phys, { person: who }),
        p = sim.players[0],
        ses = new LocalSession(sim, 0),
        rig = new Rig(near, (x, y, z) => (house ? under : (q) => q)(phys.near(x, y, z, 0, 'sight', true)));
      rig.rooted = true;
      const pts = starts.map((s) => ({ x: s.x, y: s.y || 0, z: s.z }));
      const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -0.02, aim: false, power: 0, speed: 0, run: 0, sprint: 0, air: false, top: null, hand: 1, low: 0, tall: p.tall, arm: 1, wall: null, up: null, ball: null }; // prettier-ignore
      let yaw = 0, turn = 0, self = 0, k = 0, low = 0, since = 9, was = 0, hid = 0, one = null, old = null, wait = 0, still = 0; // prettier-ignore
      const legs = Math.round((+env.SECS || 240) / 6);
      for (let leg = 0; leg < legs; leg++) {
        const q = pts[Math.floor(rnd() * pts.length)];
        yaw = rnd() * 2 * PI;
        Object.assign(p, { x: q.x, y: q.y + 0.02, z: q.z, gy: q.y, vx: 0, vy: 0, vz: 0, mvx: 0, mvz: 0, mode: 0, modeT: 0, low: 0, yaw, look: yaw });
        ses.cut(0);
        rig.snap();
        self = 0;
        since = 9;
        one = old = null;
        for (let t = 0; t < 6; ) {
          const dt = fps ? 1 / fps : 0.008 + rnd() * 0.042;
          t += dt;
          // like a thumb: mostly ahead, now and then a turn of the view, a jump at whatever comes
          if ((wait -= dt) < 0) (wait = 0.5 + rnd()), (turn = rnd() < 0.6 ? 0 : (rnd() - 0.5) * 4);
          // somebody who gets nowhere looks for another way
          still = hypot(p.vx, p.vz) < 0.6 ? still + dt : 0;
          if (still > 0.7) turn = 3;
          yaw += turn * dt;
          ses.advance(dt, [pack({ b: BTN.SPRINT | (t % 0.75 < 0.2 ? BTN.JUMP : 0), mx: 0, mz: 1, yaw, pitch: 0 })]);
          const v = ses.view(0),
            m = p.mode;
          if (m === 0 && rnd() < 0.02 && pts.length < 300) pts.push({ x: p.x, y: p.y, z: p.z });
          const ground = m === MOVE.GROUND || m === MOVE.SLIDE || m === MOVE.LAND || m === MOVE.ROLL;
          Object.assign(s, { x: v.x, y: v.y, z: v.z, vx: p.vx + p.mvx, vz: p.vz + p.mvz, speed: hypot(p.vx, p.vz), yaw });
          s.vy = ground ? p.slope * s.speed : p.vy;
          s.run = T.move.run * stat(p.sSpeed, 'speed');
          s.sprint = T.move.sprint * stat(p.sSpeed, 'speed');
          s.air = airborne(p) && m !== MOVE.HANG && m !== MOVE.MANTLE;
          s.low = p.low;
          if (house) {
            const up = headroom(phys, p, yaw);
            k = rig.fresh ? small(up) : damp(k, small(up), 3, dt);
            const l = stoop(up, p.tall, k);
            low = rig.fresh ? l : damp(low, l, 9, dt);
            s.low = max(p.low, low);
          }
          const o = lend(k, () => rig.update(dt, s)),
            to = gone({ x: v.x, y: v.y, z: v.z, tall: p.tall }, o, null, 'in');
          self = damp(self, to, to > self ? 26 : 16, dt);
          // strictly fixed orientation on every frame
          if (abs(o.yaw - yaw) >= 1e-6 || abs(o.pitch - -0.02) >= 1e-6) out.orientBad++;
          if (o.pitch < -0.7) out.steep++;
          // never clip inside a wall
          if (near(o.x, o.y, o.z).d <= 0.05) out.clipped++;
          // in the picture: hips, chest or head
          let on = 0;
          for (const f of [0.5, 0.72, 0.92]) {
            const x = v.x - o.x,
              y = v.y + p.tall * f - o.y,
              z = v.z - o.z,
              a = x * sin(o.yaw) + z * cos(o.yaw),
              e = a * cos(o.pitch) + y * sin(o.pitch),
              u = y * cos(o.pitch) - a * sin(o.pitch),
              r = x * cos(o.yaw) - z * sin(o.yaw),
              h = tan((o.fov * PI) / 360) * 0.97;
            if (e > 0.05 && abs(u / e) < h && abs(r / e) < h * WIDE) on++;
          }
          const why = self > 0.35 ? 'faded' : !on ? 'off' : '';
          out.all++;
          if (why) out.allLost++;
          if (old) {
            const a = [o.x - old.o[0], o.y - old.o[1], o.z - old.o[2]].map((q) => q / dt);
            if (old.v && hypot(a[0] - old.v[0], a[1] - old.v[1], a[2] - old.v[2]) > 6) out.jolt++;
            old = { o: [o.x, o.y, o.z], v: a };
          } else old = { o: [o.x, o.y, o.z] };
          if (CLIMBS.has(m)) {
            if (was !== m) out.climbs++, (one = { who, m: m === MOVE.VAULT ? 'VAULT' : 'MANTLE', at: [p.x, p.y, p.z].map((q) => +q.toFixed(1)), yaw: +yaw.toFixed(2), faded: 0, off: 0 }), worst.push(one); // prettier-ignore
            since = 0;
          } else since += dt;
          was = m;
          if (since > AFTER || !one) continue;
          out.n++;
          if (why) (out[why] += dt), (one[why] += dt);
        }
      }
    }
    // a tenth of a second is a blink; normal proximity fade when backed against a wall is allowed
    const offClimbs = worst.filter((q) => q.off > 0.1);
    out.offClimbs = offClimbs.length;
    for (const q in total) total[q] += out[q];
    console.log(`${id} at ${fps || 'uneven'}: ${out.climbs} climbs, out-of-frame ${out.offClimbs} (${((100 * out.offClimbs) / max(1, out.climbs)).toFixed(1)}%), faded ${out.faded.toFixed(1)} s, off ${out.off.toFixed(1)} s; orientBad ${out.orientBad}, clipped ${out.clipped}, steep ${out.steep}, jolts ${((1000 * out.jolt) / out.all).toFixed(1)} of 1000`); // prettier-ignore
    if (env.SHOW) for (const q of offClimbs.sort((a, b) => b.off - a.off).slice(0, +env.SHOW)) console.log('  ', JSON.stringify(q));
  }
if (!env.SHOW) {
  assert.equal(total.orientBad, 0, `${total.orientBad} frames drifted from fixed yaw/pitch`);
  assert.equal(total.steep, 0, `${total.steep} frames pitched steeper than 40 degrees`);
  assert.equal(total.clipped, 0, `${total.clipped} frames clipped inside a wall (d <= 0.05)`);
  assert.ok(total.climbs > 60 && total.offClimbs / total.climbs < 0.1, `${total.offClimbs} of ${total.climbs} climbs went out of frame`);
}
