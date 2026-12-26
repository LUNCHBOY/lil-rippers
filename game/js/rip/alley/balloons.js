// Water balloons: a tub in which they float slowly round, a hook of paper string, and the string gets soft while it is wet.
// Stick or mouse: where the hook is. Hold: down into the water. Let go: up again, with whatever hangs on it. Three strings, three balloons.
import { HIDDEN } from './plan.js';
import { C } from './look.js';
import { THREE } from '../../render.js';
const { tub: T, at: A } = HIDDEN['alley.yoyo'],
  { sin, cos, hypot, min, max, exp, PI, sqrt } = Math,
  N = 7,
  WANT = 3, // balloons
  STRINGS = 3,
  LEVEL = 0.255, // the water, over the ground
  RING = 0.205, // how far from the middle they float
  SPEED = 0.42, // radians a second
  CATCH = 0.1, // metres between hook and balloon, seen from above: whatever one sees it touch hangs on it
  LOOP = 0.13, // so far over the middle of a balloon its loop still is. The hook has to be lower than that
  UP = 0.2, // of the way down: the hand is up again. Whoever only taps never gets there, and the string gives way
  WET = 0.5, // of a string's life, for a second under water
  LOAD = 0.45, // the same with a balloon on it, in the air
  JERK = 0.55, // and for every metre it is swung about
  COL = [C.red, '#4d5ae0', C.butter, C.pink, C.mint, '#ff8f3e', '#8f6fd8'];
/** one balloon with its stripes and the loop of rubber that stands up from it. Its middle is at 0 */
export function balloon(out, i) {
  const c = COL[i % COL.length],
    w = (k) => ({ m: 'wall', c: k, s: null, seg: 16 }),
    r = 0.068,
    R = Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10) * PI;
      return [r * sin(a) * (k === 9 ? 1.05 : 1), -r * cos(a), k === 4 || k === 6 ? C.cream : k === 5 ? C.navy : c];
    });
  out.lathe([0, 0, 0], R, w(c));
  out.lathe(
    [0, r - 0.006, 0],
    [
      [0.012, 0],
      [0.007, 0.012],
      [0.014, 0.02],
      [0, 0.02],
    ],
    w(c),
  );
  // the loop, thick enough to be seen from where you squat
  const p = (a) => [0.026 * sin(a), r + 0.04 - 0.028 * cos(a), 0];
  for (let k = 0; k < 10; k++) out.rod(p((k / 10) * 2 * PI), p(((k + 1) / 10) * 2 * PI), 0.0045, w(C.cream));
}
const spin = (m, i, t) => {
  const a = (i / N) * 2 * PI + t * SPEED,
    r = RING + 0.06 * sin(i * 2.4 + t * 0.35);
  m.position.set(T[0] + cos(a) * r, LEVEL + 0.012 + 0.006 * sin(t * 2 + i), T[2] + sin(a) * r);
  m.rotation.set(0.12 * sin(t * 1.3 + i), i * 1.7 - t * 0.3, 0.12 * cos(t * 1.1 + i));
};
/** the balloons as they lie there when nobody plays */
export function tub(L) {
  const all = Array.from({ length: N }, (_, i) => L.thing(balloon, i, T));
  all.forEach((m, i) => spin(m, i, 0));
  let t = 0;
  const o = {
    all,
    busy: false,
    step(dt) {
      if (o.busy) return;
      t += dt;
      for (let i = 0; i < N; i++) spin(all[i], i, t);
    },
  };
  L.list.push(o);
  return o;
}
export const balloons = (o) =>
  function start(api) {
    const { me, screen, root } = api,
      { all } = o,
      yaw = HIDDEN['alley.yoyo'].yaw,
      state = all.map(() => 0), // 0 floats, 1 on the hook, 2 yours, 3 falls back
      spot = [0, 0.36],
      tip = new THREE.Vector3(),
      was = new THREE.Vector3(),
      paper = strip(),
      ahead = [sin(yaw), cos(yaw)],
      left = [cos(yaw), -sin(yaw)],
      cam = [T[0] + 1.02, 1.5, T[2] - 1.0],
      look = [T[0] + 0.02, 0.52, T[2] + 0.2],
      // what is right and ahead in the picture, on the ground
      l = hypot(look[0] - cam[0], look[2] - cam[2]),
      f = [(look[0] - cam[0]) / l, (look[2] - cam[2]) / l],
      r = [-f[1], f[0]];
    let low = 0,
      soak = 0,
      strings = STRINGS,
      gone = 0, // until the next string is in the hand
      load = -1,
      lift = 0,
      late = false, // the clock has run out
      have = 0,
      t = 0;
    o.busy = true;
    root.add(paper);
    screen.body.put(A[0], me.y, A[2], yaw);
    api.camera(cam, look, 40, 0.55);
    api.say('Hold to dip');
    // what hangs on the hook then is still yours if the string holds
    api.time(45, () => (late = true));
    api.score(0);
    // for tools/scenes/alley-secrets.mjs, which plays it with the keys: the balloon nearest to the hook, how far to the right of it and ahead
    o.near = () => {
      let m = null,
        d = 9;
      for (let i = 0; i < N; i++) {
        const { x, z } = all[i].position,
          q = state[i] ? 9 : hypot(x - tip.x, z - tip.z);
        if (q < d) (d = q), (m = [(x - tip.x) * r[0] + (z - tip.z) * r[1], (x - tip.x) * f[0] + (z - tip.z) * f[1]]);
      }
      return { load, soak, near: d, to: m };
    };
    const doing = api.pose('hook', { with: { spot, low: 0, tub: LEVEL } }),
      drop = (torn) => {
        if (load >= 0) state[load] = 3;
        load = -1;
        lift = 0;
        if (!torn) return;
        gone = 0.8;
        soak = 0;
        strings--;
        api.play('drip', T);
        api.sound('late');
        if (!strings) api.done(have >= WANT, have);
      };
    return {
      step(dt) {
        t += dt;
        const { hands } = api,
          play = !api.over && gone <= 0 && (!late || load >= 0),
          // stick or keys push it, the mouse and a thumb carry it
          mx = hands.mx * 0.34 * dt + hands.dx * 0.16,
          mz = hands.mz * 0.34 * dt - hands.dy * 0.16;
        if (gone > 0) gone -= dt;
        if (play) {
          const x = r[0] * mx + f[0] * mz,
            z = r[1] * mx + f[1] * mz;
          spot[0] = max(-0.27, min(0.27, spot[0] + x * left[0] + z * left[1]));
          spot[1] = max(0.24, min(0.42, spot[1] + x * ahead[0] + z * ahead[1]));
        }
        low += ((play && hands.held ? 1 : 0) - low) * (1 - exp(-11 * dt));
        if (doing?.with) (doing.with.spot = spot), (doing.with.low = low), (doing.with.tub = LEVEL);
        if (!doing?.at?.('tip', tip)) tip.set(A[0] + left[0] * spot[0] + ahead[0] * spot[1], LEVEL + 0.17 - 0.2 * low, A[2] + left[1] * spot[0] + ahead[1] * spot[1]); // prettier-ignore
        const v = t > 0.1 ? min(1.5, hypot(tip.x - was.x, tip.z - was.z) / max(dt, 1e-3)) : 0;
        // ---- the string
        if (play) soak += dt * (tip.y < LEVEL ? WET : 0) + (load >= 0 ? dt * (tip.y < LEVEL ? 0 : LOAD) + v * dt * JERK : 0);
        paper.visible = gone <= 0 && strings > 0;
        paper.position.copy(tip);
        paper.rotation.set(0, 0.4, sin(t * (9 - 4 * soak)) * 0.22 * soak ** 2);
        paper.scale.set(1 + soak * 0.5, 1 + soak * 0.12, 1);
        paper.material.color.lerpColors(DRY, SOFT, sqrt(min(1, soak)));
        if (play && soak >= 1) drop(true);
        // ---- the balloons
        if (play && load < 0 && low > 0.15 && soak < 1 && !late) {
          // the nearest one that the hook has touched on its way since the last picture
          let d = CATCH;
          for (let i = 0; i < N; i++) {
            if (state[i]) continue;
            const q = touches(all[i].position, t > 0.1 ? was : tip, tip);
            if (q < d) (d = q), (load = i);
          }
          if (load >= 0) {
            state[load] = 1;
            lift = 0;
            api.play('drip', T);
            screen.parts?.hands?.rumble(0.15, 0.2, 60);
          }
        }
        was.copy(tip);
        for (let i = 0; i < N; i++) {
          const m = all[i];
          if (state[i] === 0) spin(m, i, t);
          else if (state[i] === 1) {
            // it hangs under the hook, and is yours when it has hung there a moment
            lift = low < UP ? lift + dt : 0;
            const k = 1 - exp(-14 * dt);
            m.position.x += (tip.x - m.position.x) * k;
            m.position.z += (tip.z - m.position.z) * k;
            m.position.y = max(LEVEL - 0.02, tip.y - 0.1 + 0.03 * min(1, lift * 3));
            m.rotation.z = sin(t * 7) * 0.2 * min(1, v * 2);
            if (lift > 0.75) {
              state[i] = 2;
              m.userData.n = have++;
              m.userData.t = 0;
              load = -1;
              api.score(have);
              api.sound('piece', { n: min(5, have) });
              if (have >= WANT && !api.won) api.won = true;
              if (have >= 5) api.done(true, have);
            }
          } else if (state[i] === 2) {
            // to the others beside the tub
            const u = (m.userData.t = min(1, m.userData.t + dt * 1.8)),
              n = m.userData.n,
              to = [T[0] + 0.5, 0.07, T[2] + 0.12 + n * 0.15],
              k = u * u * (3 - 2 * u);
            if (!m.userData.from) m.userData.from = m.position.toArray();
            const q = m.userData.from;
            m.position.set(q[0] + (to[0] - q[0]) * k, q[1] + (to[1] - q[1]) * k + 0.22 * sin(u * PI), q[2] + (to[2] - q[2]) * k); // prettier-ignore
          } else {
            // splash: back into the water, and round again
            m.position.y -= dt * 1.2;
            if (m.position.y < LEVEL) state[i] = 0;
          }
        }
        if (late && load < 0 && !api.over) api.done(have >= WANT, have);
        if (t > 4) api.say(null);
      },
      end() {
        o.busy = false;
        for (const m of all) delete m.userData.from;
        paper.material.dispose();
      },
    };
  };
/** how near the hook came to the middle of a balloon, from a to b, as seen from above. 9: it was over its loop all the time */
function touches(m, a, b) {
  if (min(a.y, b.y) > m.y + LOOP) return 9;
  const x = b.x - a.x,
    z = b.z - a.z,
    k = max(0, min(1, ((m.x - a.x) * x + (m.z - a.z) * z) / (x * x + z * z || 1)));
  return hypot(a.x + x * k - m.x, a.z + z * k - m.z);
}
const DRY = new THREE.Color('#fff6e2'),
  SOFT = new THREE.Color('#c4746a');
/** the string you hold, over the one in the hand: it darkens and sags as it gets soft */
function strip() {
  const g = new THREE.BoxGeometry(0.017, 0.185, 0.009).translate(0, 0.105, 0),
    m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: DRY }));
  m.name = 'paper string';
  return m;
}
