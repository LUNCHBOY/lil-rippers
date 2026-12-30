// The battle camera: inside the walls, and both Lil Rippers in the picture, wherever they are and however small the room
import assert from 'node:assert/strict';
import { BattleCam } from '../game/js/rip/stage/camera.js';
import { bowlY } from '../game/js/rip/sim/bowl.js';
import { BOWL, STAND } from '../game/js/rip/words.js';
const ROOMS = [
  { min: { x: -4.2, y: 0, z: -3.2 }, max: { x: 4.2, y: 2.7, z: 4 } },
  { min: { x: -3.5, y: 0, z: -3 }, max: { x: 3.5, y: 2.6, z: 3 } },
];
let worst = 0,
  small = 1;
for (const room of ROOMS)
  for (const yaw of [Math.PI / 2, 0])
    for (const me of [0, 1, -1]) {
      const c = new BattleCam({ place: { x: 0, y: 0.04, z: 0, yaw }, room, me });
      const still = { x: 0, z: 0 };
      const inside = () => {
        for (const k of ['x', 'y', 'z']) assert(c.pos[k] > room.min[k] && c.pos[k] < room.max[k], `${c.name} outside: ${k} ${c.pos[k]}`); // prettier-ignore
        assert(c.fov < 80, `${c.name} too wide ${c.fov}`);
      };
      for (const seat of [0, 1])
        for (const tall of [0.85, 1.98])
          for (const n of ['launch', 'person', 'joy', 'all', 'end', 'finish']) {
            // the battle says who is there: the two who played
            const all = n === 'all' ? [-STAND, STAND].map((z) => ({ x: 0, z, r: 0.5, lo: 0, hi: tall * 1.2 })) : undefined;
            c.shot(n, { seat, tall, step: tall < 1.3 ? 0.4 : 0, x: 1.2, z: seat ? 1 : -1, all }, true);
            const at = n === 'finish' ? { x: 1.2, z: seat ? 1 : -1 } : still;
            for (let i = 0; i < 200; i++) (c.update(1 / 60, seat ? still : at, seat ? at : still), inside());
            if (n === 'person') {
              const head = c.see(0, tall + (tall < 1.3 ? 0.4 : 0) - 0.12 * tall, seat ? STAND : -STAND);
              assert(Math.abs(head[0]) < 0.4 && Math.abs(head[1]) < 0.75, 'head out of the picture ' + head);
            }
            // cheering: from the shoes to the hands over the head, in the middle of a jump
            if (n === 'joy' || (n === 'all' && me >= 0))
              for (const y of [0, n === 'joy' ? tall * 1.3 + 0.1 : tall]) {
                const q = c.see(0, y, seat ? STAND : -STAND);
                assert(Math.abs(q[0]) < 0.97 && Math.abs(q[1]) < 1, `${n} cuts off ${y} of ${tall}: ${q}`);
              }
          }
      // crown to crown anywhere, any way round: both in it, and big
      for (let i = 0; i < 40; i++) {
        const w = i * 0.7,
          r = (i % 5) * 0.2,
          q = { x: Math.cos(i) * r, z: Math.sin(i) * r, nx: Math.cos(w), nz: Math.sin(w) },
          a = { x: q.x - q.nx * 0.12, z: q.z - q.nz * 0.12 },
          b = { x: q.x + q.nx * 0.12, z: q.z + q.nz * 0.12 };
        c.shot('lock', q, true);
        for (let k = 0; k < 190; k++) (c.update(1 / 60, a, b), inside());
        for (const o of c.where) {
          assert(o.x > 0.1 && o.x < 0.9 && o.y > 0.1 && o.y < 0.86, 'lock ' + JSON.stringify(o));
          small = Math.min(small, o.h);
        }
      }
      // launch, then the swoop: in the walls all the way, never closer to somebody than arm's length
      c.shot('launch', { seat: me === 1 ? 1 : 0, tall: 1.7 }, true);
      c.update(1 / 60, still, still);
      c.shot('battle');
      for (let i = 0; i < 120; i++) (c.update(1 / 60, still, still), inside());
      // you are on the left, they are on the right
      const L = c.see(0, 1, me === 1 ? STAND : -STAND),
        Rr = c.see(0, 1, me === 1 ? -STAND : STAND);
      assert(L[0] < -0.3 && Rr[0] > 0.3, 'sides ' + L + ' ' + Rr);
      for (let i = 0; i < 4000; i++) {
        const t = i / 60,
          p = (k, s) => ({ x: Math.cos(t * k + s) * (BOWL.r * 0.95) * Math.abs(Math.sin(t * 0.7 + s)), z: Math.sin(t * k + s) * (BOWL.r * 0.95) * Math.abs(Math.sin(t * 0.7 + s)) }), // prettier-ignore
          a = p(2.3, 0),
          b = p(-1.7, 1);
        c.update(1 / 60, a, b, { x: 0.03, y: 0.03, roll: 0, zoom: 0.05 });
        inside();
        for (const q of [a, b])
          for (const y of [0, 0.2]) {
            const [x, u] = c.see(q.x, bowlY(Math.hypot(q.x, q.z)) + y, q.z);
            worst = Math.max(worst, Math.abs(x), Math.abs(u));
            assert(Math.abs(x) < 0.85 && Math.abs(u) < 0.85, `lost a ripper at ${x.toFixed(2)} ${u.toFixed(2)}`);
          }
      }
    }
// whoever stays on a picture for minutes sees it come to rest
for (const name of ['launch', 'person', 'joy', 'all', 'end', 'finish', 'sudden', 'lock', 'hall']) {
  const c = new BattleCam({ place: { x: 0, y: 0.04, z: 0, yaw: 0 }, room: ROOMS[0], me: 0 }),
    q = { x: 0, z: 0 },
    all = [-STAND, STAND].map((z) => ({ x: 0, z, r: 0.5, lo: 0, hi: 2 }));
  c.shot(name, { seat: 0, tall: 1.7, x: 0.3, z: 0.3, nx: 0.6, nz: 0.8, all }, true);
  let was;
  for (let i = 0; i < 60 * 180; i++) {
    c.update(1 / 60, q, q);
    const d = ['x', 'y', 'z'].map((k) => c.at[k] - c.pos[k]),
      l = Math.hypot(...d),
      now = [...d.map((v) => v / l), ...['x', 'y', 'z'].map((k) => c.pos[k])];
    // from one picture to the next, seconds after it was meant to be over
    if (i > 60 * 20) for (const k in now) assert(Math.abs(now[k] - was[k]) < 1e-4, `${name} still moves after ${i / 60} s`);
    was = now;
  }
}
// beside the card: the winner, two friends and the creature, whole, in the part of the window that the paper leaves free. Every window, every room
for (const room of ROOMS)
  for (const me of [0, 1])
    for (const [aspect, w, h] of [
      [16 / 9, 0.587, 1],
      [21 / 9, 0.7, 1],
      [4 / 3, 0.484, 1],
      [844 / 390, 0.374, 1],
      [390 / 844, 1, 0.34],
    ])
      // prettier-ignore
      for (const tall of [0.85, 1.98])
        for (const group of [true, false]) {
          const c = new BattleCam({ place: { x: 1, y: 0.04, z: 0.2, yaw: 0 }, room, me, aspect }),
            still = { x: 0, z: 0 },
            cs = c.side,
            zs = me ? 1 : -1,
            z = zs * STAND,
            you = { x: 0, z, r: (0.6 * tall) / 1.7, lo: 0, hi: tall * 1.38 },
            all = group
              ? [you, { x: -cs * 0.85, z: z - zs * 0.62, r: 0.64, lo: 0, hi: 2.3 }, { x: cs * 0.45, z: z + zs * 0.9, r: 0.64, lo: 0, hi: 2.3 }, { x: cs * 0.56, z: z + zs * 0.16, r: 0.24, lo: 0, hi: 0.6 }] // prettier-ignore
              : [{ ...you, lo: tall * 0.6, hi: tall * 1.12 }];
          c.paper = { w, h };
          c.shot('end', { seat: me, tall, step: 0, all, group }, true);
          for (let i = 0; i < 300; i++) {
            c.update(1 / 60, still, still);
            for (const q of all)
              for (const y of [q.lo, q.hi]) {
                const [x, u] = c.see(q.x, y, q.z);
                assert(x > -1 && x < 2 * w - 1 && u < 1 && u > 1 - 2 * h, `beside the card, window ${aspect.toFixed(2)}: ${x.toFixed(2)} ${u.toFixed(2)}`); // prettier-ignore
              }
          }
          // and in the middle of it
          const m = c.see(0, tall * 0.8, z)[0];
          assert(Math.abs(m - (w - 1)) < 0.35 * w, `not in the middle: ${m} of ${w - 1}`);
          c.shot('battle', {}, true);
          c.update(1 / 60, still, still);
          assert(!c.shift.x && !c.shift.y, 'the picture slides back');
        }
// the two who played side by side beside the card, their friends behind them: whole, and never through a lens that pulls them out of shape
let widest = 0;
for (const room of ROOMS)
  for (const me of [0, 1])
    for (const [aspect, w, pals] of [[16 / 9, 0.587, true], [21 / 9, 0.7, true], [4 / 3, 0.484, false], [844 / 390, 0.374, false]]) {
      const c = new BattleCam({ place: { x: 0, y: 0.04, z: 0, yaw: 0 }, room, me, aspect }),
        q = c.lineup(me),
        still = { x: 0, z: 0 },
        one = (right, back, r, hi) => ({ x: q.x + q.rx * right - q.cx * back, z: q.z + q.rz * right - q.cz * back, r, lo: 0, hi }),
        all = [one(-0.46, 0, 0.6, 2.4), one(0.46, 0, 0.6, 2.4), one(0, -0.42, 0.28, 0.6)];
      if (pals) all.push(one(-0.98, 0.62, 0.6, 2.3), one(0.98, 0.62, 0.6, 2.3));
      c.paper = { w, h: 1 };
      c.shot('end', { seat: me, tall: 1.7, step: 0, all, group: true }, true);
      for (let i = 0; i < 120; i++) c.update(1 / 60, still, still);
      widest = Math.max(widest, c.fov);
      for (const p of all)
        for (const y of [p.lo, p.hi]) {
          const [x, u] = c.see(p.x, y, p.z);
          assert(x > -1 && x < 2 * w - 1 && Math.abs(u) < 1, `line-up, window ${aspect.toFixed(2)}: ${x.toFixed(2)} ${u.toFixed(2)}`);
        }
    }
assert(widest < 60, `line-up through too wide a lens: ${widest}`);
console.log('line-up lens', widest.toFixed(0));
console.log('furthest from the middle', worst.toFixed(2), 'smallest in a lock', small.toFixed(2));
