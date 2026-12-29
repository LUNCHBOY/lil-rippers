// What one does and what happens in the caves: the swing over the cleft, and the camera, which comes closer in there.
import { THREE } from '../../../render.js';
import { caves } from './cavelight.js';
import { CLEFT, depth, floorAt, air } from './cave.js';
const { sin, cos, exp, abs, sign, atan2 } = Math;
/** sounds the kit has no kind for */
export const HEARD = { drip: { wait: [3, 8], play: (k) => k.sample('glass', 0.11, 1.75 + 0.5 * Math.random()) } };
/** the swing: a plank on two ropes. Its middle hangs over the middle of the cleft, a hand over the floor on both sides */
const S = { x: CLEFT.x - 0.45 * CLEFT.d[1], z: CLEFT.z + 0.45 * CLEFT.d[0], yaw: atan2(CLEFT.d[0], CLEFT.d[1]) };
{
  S.y = floorAt(S.x + CLEFT.d[0] * 2, S.z + CLEFT.d[1] * 2);
  let y = S.y + 1.5;
  while (y < 19 && air(S.x, y, S.z) < 0.05) y += 0.1;
  S.top = y;
  S.l = y - S.y - 0.5; // from where it hangs to the plank
}
export { S as SWING };
function swing(L, G) {
  const ropes = (out) => {
      for (const k of [-1, 1]) {
        out.rod([k * 0.27, 0, 0], [k * 0.24, S.l + 0.1, 0], 0.014, { m: 'prop', c: '#d9bf94', s: null, seg: 5 });
        out.ball([k * 0.27, -0.03, 0], 0.035, { m: 'prop', c: '#c9a878', s: null, seg: 6, rings: 4 });
      }
      out.box([0, 0, 0], [0.7, 0.045, 0.24], { m: 'prop', c: '#9a6b4c', s: null });
    },
    // the plank hangs at the angle a: ahead by l sin a, and higher by l (1 - cos a)
    lay = (s) => {
      const d = S.l * sin(s.a);
      s.x = S.x + sin(S.yaw) * d;
      s.z = S.z + cos(S.yaw) * d;
      s.y = S.y + 0.5 + S.l * (1 - cos(s.a));
      s.pitch = s.a;
    },
    far = 2.0 / S.l, // so far out one can step off
    end = (k) => {
      const d = 2.05, x = S.x + sin(S.yaw) * d * k, z = S.z + cos(S.yaw) * d * k; // prettier-ignore
      return [x, floorAt(x, z), z, S.yaw];
    };
  const ride = L.ride('cave-swing', {
    at: [S.x, S.y + 0.5, S.z],
    yaw: S.yaw,
    words: 'Swing across',
    leave: 'Hop off',
    draw: ropes,
    pose: 'boat',
    seats: [[0, -0.36, 0.1]],
    r: 2.6,
    on(s) {
      // it comes to you, and off you go to the other side
      const me = L.me(), k = sign((me.x - S.x) * sin(S.yaw) + (me.z - S.z) * cos(S.yaw)) || 1; // prettier-ignore
      s.from = k;
      s.a = k * far * 0.96;
      s.v = -k * 0.35;
      s.time = 0;
      lay(s);
    },
    step(s, a, dt) {
      s.time += dt;
      const push = -s.from * (s.time < 2.6 ? 0.5 : 0) + 0.8 * (a.mz || 0) * cos((a.look ?? S.yaw) - S.yaw);
      s.v += (-(9.8 / S.l) * sin(s.a) + push - 0.05 * s.v) * dt;
      s.a += s.v * dt;
      if (abs(s.a) > far * 1.18) (s.a = sign(s.a) * far * 1.18), (s.v = 0);
      lay(s);
      // over there, and it is about to come back: one stands
      if (s.a * -s.from > far * 0.9 && s.v * -s.from < 0.25) return false;
      return s.time < 14;
    },
    off: (s) => (abs(s.a) > far * 0.62 ? end(sign(s.a)) : s.time >= 14 ? end(-s.from) : null),
    idle(s, dt) {
      s.a ??= 0;
      s.v ??= 0;
      s.v += (-(9.8 / S.l) * sin(s.a) - 0.7 * s.v) * dt;
      s.a += s.v * dt;
      lay(s);
      s.yaw = S.yaw;
    },
  });
  if (ride.group) G.add(ride.group);
  return ride;
}
/** the lamp in the hand of the one who looks after the caves: it hangs, whatever the hand does. Drawn only when they are near */
function lamp(L, G) {
  const m = L.put((out) => {
      out.lathe([0, -0.4, 0], [[0.075, 0], [0.075, 0.03], [0.05, 0.05]], { m: 'prop', c: '#7c5650', s: null, seg: 8 }); // prettier-ignore
      out.lathe([0, -0.35, 0], [[0.05, 0], [0.056, 0.14], [0.05, 0.15]], { m: 'glow', c: '#ffd98a', s: null, seg: 8 }); // prettier-ignore
      out.lathe([0, -0.2, 0], [[0.085, 0], [0.03, 0.06], [0, 0.07]], { m: 'prop', c: '#7c5650', s: null, seg: 8 }); // prettier-ignore
      for (const k of [-1, 1]) out.rod([k * 0.07, -0.19, 0], [0, 0, 0], 0.006, { m: 'prop', c: '#6a4a48', s: null, seg: 4 });
    }),
    at = new THREE.Vector3();
  G.add(m);
  m.visible = false;
  L.each((dt, t) => {
    const p = L.app?.screen?.folk?.of?.('timp-hazel'), me = L.me(); // prettier-ignore
    m.visible = !!(p?.held?.palm && me && p.root?.visible && Math.hypot(p.s.x - me.x, p.s.z - me.z) < 26);
    if (!m.visible) return;
    p.held.palm(p.who?.hand === 'left' ? 'L' : 'R', at);
    m.position.copy(at);
    m.rotation.set(0.05 * sin(t * 1.7), p.s.yaw, 0.04 * sin(t * 2.1));
  });
}
export function under(L) {
  const C = caves(L);
  swing(L, C.group);
  lamp(L, C.group);
  // in there it hangs closer behind you, as in a house, and goes back to its own distance outside
  let house = false;
  L.each((dt) => {
    const v = L.app?.screen?.view, me = L.app?.screen?.me; // prettier-ignore
    if (!v || !me) return;
    const d = depth(me.x, me.y + 0.9, me.z)[0], on = d > (house ? -0.6 : 0.2); // prettier-ignore
    if (on !== house) (house = on), on && (v.near = v.near || 0.001);
    if (v.house !== on) v.house = on;
    if (!on && v.near > 0) (v.near *= exp(-2.6 * dt)), (v.low *= exp(-6 * dt)), v.near < 0.004 && (v.near = v.low = 0);
  });
  return C;
}
