// The people out there. They sit on their boards behind the breakers and wait. When a good one comes, one of them turns round, paddles, stands up and
// rides along it, away from where it breaks. Sometimes they fall off. Then they paddle out again. All of it hangs on the breakers of sea.js: a rider is
// always just before a crest that is really there. Few shapes, no shadows, one draw for each of them and two more for the arms while they paddle.
import { HUE, tone, dice } from '../kit/draw.js';
import { board } from './beach.js';
import { spray } from './animals.js';
import { C } from './look.js';
const { sin, cos, PI, min, max, exp, abs, atan2, hypot, sign } = Math,
  smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  turn = (a) => atan2(sin(a), cos(a)),
  W = (c, o) => ({ m: 'wall', c, s: null, seg: 7, ...o });
/** suit, its second colour, skin, hair, long hair, the board, how tall */
const WHO = [
  { suit: '#2b3154', two: HUE.red, skin: '#d99a6c', hair: '#4a3030', cols: [C.butter, HUE.red, HUE.red], k: 1 },
  { suit: '#23545f', two: C.butter, skin: '#8f5a42', hair: '#2a2030', long: 1, cols: ['#fff6e4', C.teal, C.teal], k: 0.96 },
  { suit: '#5a2f4a', two: '#ffb9a0', skin: '#f0c8a4', hair: '#d9a45a', long: 1, cols: [HUE.coral, C.white, C.white], k: 0.94 },
  { suit: '#30343f', two: C.mint, skin: '#b9774f', hair: '#c9c2c8', cols: [C.mint, C.navy, C.navy], k: 1.02 },
  { suit: '#2f4a80', two: C.white, skin: '#e9b78f', hair: '#8a4a30', cols: ['#fff6e4', HUE.red, HUE.red], k: 0.82 },
  { suit: '#3a2f4e', two: '#7fd0e6', skin: '#6f4636', hair: '#201a2a', cols: ['#7fd0e6', C.white, C.white], k: 1 },
]; // prettier-ignore
/** where they wait: x, z. The first four are the ones who take waves in turn, one sees them from the steps */
const LINE = [[5.0, -28.4], [17.0, -28.0], [-1.0, -29.2], [20.5, -28.8], [11.0, -30.4], [25.5, -31.0]]; // prettier-ignore
/** one of them. The board lies along z, nose ahead, its deck at 0. pose: 'sit' 'lie' 'ride' */
function surfer(out, pose, w) {
  const { suit, two, skin, hair, k } = w,
    l = 2.35 * (0.6 + 0.4 * k),
    sit = pose === 'sit',
    dip = (v) => (sit ? 0.09 * (v / l) * 2 : 0); // whoever sits at the back lifts the nose
  board(out, l, (u, v, h) => [v, h - 0.035 + dip(u), u], w.cols, { w: 0.27, marks: [] });
  const P = (x, y, z) => [x * k, y * k, z * k],
    limb = (a, b, r, r2, c) => out.rod(P(...a), P(...b), r * k, W(c, { r2: r2 * k })),
    ball = (a, r, c, o) => out.ball(P(...a), r * k, W(c, { seg: 9, rings: 6, ...o })),
    /** at x, y, z, looking to a: 0 is ahead */
    head = (x, y, z, a, up = 0) => {
      const f = (s, h, d) => [x + cos(a) * s + sin(a) * d, y + h + up * d, z - sin(a) * s + cos(a) * d];
      ball([x, y, z], 0.115, skin), ball(f(0, 0.035, -0.028), 0.124, hair);
      if (w.long) ball(f(0, -0.07, -0.1), 0.08, hair), ball(f(0, -0.16, -0.12), 0.055, hair);
      for (const s of [-1, 1]) ball(f(s * 0.042, 0.0, 0.106), 0.014, '#2a2036', { seg: 5, rings: 4 });
    }; // prettier-ignore
  if (sit) {
    limb([0, 0.1, -0.22], [0, 0.42, -0.2], 0.125, 0.12, suit), limb([0, 0.42, -0.2], [0, 0.62, -0.16], 0.13, 0.1, two);
    limb([0, 0.62, -0.16], [0, 0.74, -0.14], 0.05, 0.045, skin), head(0, 0.86, -0.12, 0);
    for (const s of [-1, 1]) {
      limb([s * 0.07, 0.12, -0.2], [s * 0.27, 0.06, 0.16], 0.085, 0.065, suit), limb([s * 0.27, 0.06, 0.16], [s * 0.3, -0.32, 0.1], 0.06, 0.05, suit); // prettier-ignore
      limb([s * 0.14, 0.6, -0.16], [s * 0.24, 0.36, -0.06], 0.045, 0.04, two), limb([s * 0.24, 0.36, -0.06], [s * 0.2, 0.17, 0.14], 0.038, 0.032, skin), ball([s * 0.2, 0.16, 0.16], 0.042, skin); // prettier-ignore
    }
  } else if (pose === 'lie') {
    limb([0, 0.13, -0.3], [0, 0.16, 0.02], 0.115, 0.115, suit), limb([0, 0.16, 0.02], [0, 0.27, 0.3], 0.12, 0.1, two);
    limb([0, 0.28, 0.3], [0, 0.36, 0.4], 0.05, 0.045, skin), head(0, 0.44, 0.46, 0);
    for (const s of [-1, 1]) limb([s * 0.07, 0.12, -0.3], [s * 0.09, 0.09, -0.74], 0.075, 0.055, suit), limb([s * 0.09, 0.09, -0.74], [s * 0.07, 0.09, -1.08], 0.052, 0.035, suit), ball([s * 0.07, 0.08, -1.13], 0.045, skin); // prettier-ignore
  } else {
    // across the board, knees bent, one arm ahead to where they are going, the other behind
    const hip = [-0.12, 0.62, -0.03],
      neck = [0.1, 1.08, 0.05];
    for (const [z, kn, s] of [[0.42, 0.3, 1], [-0.42, -0.26, -1]]) {
      limb([hip[0], hip[1], hip[2] + s * 0.07], [0.2, 0.42, kn], 0.088, 0.066, suit), limb([0.2, 0.42, kn], [0.0, 0.08, z], 0.062, 0.045, suit); // prettier-ignore
      ball([0.05, 0.035, z], 0.052, skin), ball([-0.02, 0.035, z], 0.046, skin);
    }
    const mid = [0, 0.86, 0.01];
    limb(hip, mid, 0.125, 0.118, suit), limb(mid, neck, 0.125, 0.1, two), limb(neck, [0.13, 1.18, 0.08], 0.05, 0.045, skin); // prettier-ignore
    head(0.15, 1.29, 0.1, 0.35);
    limb([0.1, 1.03, 0.15], [0.16, 0.98, 0.42], 0.047, 0.04, two), limb([0.16, 0.98, 0.42], [0.2, 1.06, 0.68], 0.038, 0.032, skin), ball([0.2, 1.07, 0.71], 0.042, skin); // prettier-ignore
    limb([0.06, 1.03, -0.06], [-0.02, 1.02, -0.34], 0.047, 0.04, two), limb([-0.02, 1.02, -0.34], [0.02, 1.2, -0.56], 0.038, 0.032, skin), ball([0.02, 1.22, -0.58], 0.042, skin); // prettier-ignore
  }
}
/** one of them on dry land, the board under the left arm, without legs: those swing */
const HIP = 0.8;
function walker(out, w) {
  const { suit, two, skin, hair, k } = w,
    P = (x, y, z) => [x * k, y * k, z * k],
    limb = (a, b, r, r2, c) => out.rod(P(...a), P(...b), r * k, W(c, { r2: r2 * k })),
    ball = (a, r, c, o) => out.ball(P(...a), r * k, W(c, { seg: 9, rings: 6, ...o }));
  limb([0, 0.76, 0], [0, 1.02, 0.01], 0.125, 0.12, suit), limb([0, 1.02, 0.01], [0, 1.27, 0.0], 0.13, 0.11, two), limb([0, 1.27, 0], [0, 1.38, 0.01], 0.05, 0.045, skin); // prettier-ignore
  ball([0, 1.5, 0.03], 0.115, skin), ball([0, 1.535, 0.0], 0.124, hair);
  if (w.long) ball([0, 1.43, -0.08], 0.08, hair), ball([0, 1.34, -0.1], 0.055, hair);
  for (const s of [-1, 1]) ball([s * 0.042, 1.5, 0.138], 0.014, '#2a2036', { seg: 5, rings: 4 });
  limb([-0.15, 1.23, 0], [-0.21, 1.0, 0.03], 0.045, 0.04, two), limb([-0.21, 1.0, 0.03], [-0.2, 0.8, 0.13], 0.038, 0.032, skin), ball([-0.2, 0.78, 0.15], 0.042, skin); // prettier-ignore
  limb([0.15, 1.23, 0], [0.33, 1.02, 0], 0.045, 0.04, two), limb([0.33, 1.02, 0], [0.34, 0.8, 0.05], 0.038, 0.032, skin), ball([0.34, 0.78, 0.05], 0.042, skin); // prettier-ignore
  board(out, 2.2, (u, v, h) => [0.24 * k + h, 1.0 * k + v, 0.12 + u], w.cols, { w: 0.25, marks: [] });
}
const leg = (out, w) => {
  const { suit, skin, k } = w;
  out.rod([0, 0, 0], [0, -0.38 * k, 0.03 * k], 0.082 * k, W(suit, { r2: 0.06 * k }));
  out.rod([0, -0.38 * k, 0.03 * k], [0, -0.74 * k, 0], 0.056 * k, W(suit, { r2: 0.04 * k }));
  out.rod([0, -0.76 * k, -0.04 * k], [0, -0.77 * k, 0.12 * k], 0.04 * k, W(skin, { r2: 0.03 * k }));
};
/** two who carry their boards over the strand beyond the creek, to the water and back. Nobody gets nearer to them than the rope */
export function carriers(L, high) {
  const all = [[1, 23.6, 0], [3, 25.4, 21]].map(([i, x, ph]) => {
    const w = { ...WHO[i], k: 1 },
      m = L.put((out) => walker(out, w)),
      legs = [-1, 1].map((s) => {
        const l = L.put((out) => leg(out, w));
        m.add(l);
        l.position.set(s * 0.08, HIP, 0);
        return l;
      });
    m.traverse((o) => (o.castShadow = o.receiveShadow = false));
    return { m, legs, x, ph };
  }); // prettier-ignore
  const FAR = 9, NEAR = -11.4, V = 1.15, WALK = (FAR - NEAR) / V, STAY = 6; // prettier-ignore
  L.each((dt, now) => {
    for (const p of all) {
      const T = 2 * (WALK + STAY), t = (now + p.ph) % T, out = t < WALK + STAY, u = out ? t : t - WALK - STAY, on = u < WALK, k = min(1, u / WALK), z = out ? FAR + (NEAR - FAR) * k : NEAR + (FAR - NEAR) * k; // prettier-ignore
      const x = p.x + 0.7 * sin(z * 0.3), yaw = out ? PI : 0, a = on ? now * 5.6 + p.ph : 0; // prettier-ignore
      // they turn round while they stand there
      p.m.rotation.y = on ? yaw : yaw + PI * smooth(STAY - 1.6, STAY, u - WALK);
      p.m.position.set(x, high(x, z) + (on ? 0.025 * abs(sin(a)) : 0), z);
      p.legs.forEach((l, i) => (l.rotation.x = on ? 0.42 * sin(a + i * PI) : 0));
    }
  });
}
/** the arm of somebody who paddles, from the shoulder: ahead and down into the water */
const arm = (out, w) => {
  const k = w.k;
  out.rod([0, 0, 0], [0, -0.04 * k, 0.27 * k], 0.045 * k, W(w.two, { r2: 0.04 * k }));
  out.rod([0, -0.04 * k, 0.27 * k], [0, -0.16 * k, 0.5 * k], 0.038 * k, W(w.skin, { r2: 0.03 * k }));
  out.ball([0, -0.18 * k, 0.53 * k], 0.045 * k, W(w.skin, { seg: 7, rings: 5 }));
};
/** L the place, S its sea */
export function surfers(L, S) {
  const r = dice(191),
    later = [],
    plain = (o) => (o.traverse((m) => ((m.castShadow = false), (m.receiveShadow = false))), o),
    X0 = -9,
    X1 = 29, // no farther along the beach than this
    /** far out they are larger than life, one sees them from the car park, fifty metres away. Where people wade they are as large as those */
    big = (z) => 1.12 + 0.6 * smooth(-17, -28, z),
    END = -17.4, // and no nearer to the sand: people wade there
    all = WHO.map((w, i) => {
      const g = { arms: [] },
        make = (p) => plain((g[p] = L.put((out) => surfer(out, p, w)))).name = `surfer ${i} ${p}`; // the names are for tools/scenes
      make('sit');
      // they all sit when somebody arrives. The other poses are made after that, one now and then: all at once they held up the arrival
      later.push(() => (make('lie'), (g.lie.visible = false)), () => (make('ride'), (g.ride.visible = false)));
      later.push(() => {
        g.arms = [-1, 1].map((s) => {
          const a = plain(L.put((out) => arm(out, w)));
          (a.userData.s = s), (a.visible = false);
          return a;
        });
      });
      const [x, z] = LINE[i];
      return { g, w, i, at: [x, z], x, z, y: 0, yaw: PI, v: 0, is: 'wait', t: 0, k: 0, dir: 1, ph: r() * 9, hue: 0 };
    }),
    foam = L.put(spray),
    far = L.put((out) => { for (const [x, z, i, a] of [[0, 0, 1, 3.0], [5.5, 1.8, 3, 3.4], [9, -1, 0, 2.8], [16, 0.7, 5, 3.2]]) out.in(x, 0.06 * sin(i * 3), z, a, (q) => surfer(q, 'sit', WHO[i])); }, [38, 0, -30]); // prettier-ignore
  plain(foam), plain(far);
  foam.visible = false;
  let next = 3, // seconds until somebody may start
    turnOf = 0,
    off = false,
    wait = 1; // seconds until the next pose is made
  const crest = [],
    /** the breaker that will be good at this place when it gets there: its number, or -1 */
    good = (x, z, t) => {
      for (let k = 0; k < 3; k++) {
        const [c] = S.crest(x, k, t, crest);
        if (c < z - 2.8 || c > z - 1.4) continue;
        return S.crest(x, k, t + 5.5, crest)[1] > 0.8 ? k : -1;
      }
      return -1;
    },
    to = (p, s) => ((p.is = s), (p.t = 0)),
    /** paddle towards x, z. true: there */
    paddle = (p, x, z, v, dt) => {
      const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); // prettier-ignore
      p.v += (v * min(1, d / 1.5 + 0.15) - p.v) * (1 - exp(-1.6 * dt));
      p.yaw += turn(atan2(dx, dz) - p.yaw) * (1 - exp(-1.8 * dt));
      (p.x += sin(p.yaw) * p.v * dt), (p.z += cos(p.yaw) * p.v * dt);
      return d < 0.7;
    };
  L.each((dt, now) => {
    const t = now + 40; // the clock of the sea, see life.js
    dt = min(dt, 0.06);
    // somebody of ours rides a wave: everybody else waits farther out
    const still = S.still() < 0.95;
    if (still !== off) {
      off = still;
      for (const p of all) ([p.x, p.z] = [p.at[0], p.at[1] - (off ? 9 : 0)]), (p.yaw = PI), (p.v = 0), to(p, 'wait');
      next = 5;
    }
    if (later.length && (wait -= dt) < 0) (wait = 0.15), later.shift()();
    next -= dt;
    if (next < 0 && !off && !later.length) {
      // whoever is next, and if the wave is not good where they sit, the one after them
      for (let j = 0; j < 4; j++) {
        const p = all[(turnOf + j) % 4],
          k = p.is === 'wait' && p.t > 2 ? good(p.x, p.z, t) : -1;
        if (k < 0) continue;
        p.k = k;
        // away from where it breaks first, as long as there is room
        const a = S.crest(p.x + 7, k, t + 7, crest)[3], b = S.crest(p.x - 7, k, t + 7, crest)[3]; // prettier-ignore
        p.dir = p.x > 13 ? -1 : p.x < 3 ? 1 : a < b ? 1 : -1;
        p.falls = r() < 0.35 ? 4 + r() * 5 : 99;
        p.carve = r() * 6;
        to(p, 'catch');
        turnOf += j + 1;
        next = 5 + r() * 4;
        break;
      }
    }
    foam.visible = false;
    for (const p of all) {
      p.t += dt;
      const { g } = p;
      let show = 'lie',
        pitch = 0,
        roll = 0,
        sink = 0,
        stroke = 1;
      const [c, h, f] = S.crest(p.x, p.k, t, crest);
      if (p.is === 'wait') {
        show = 'sit';
        // they drift a little and look out to sea, now and then at each other
        p.x += (p.at[0] + 0.5 * sin(now * 0.11 + p.ph) - p.x) * 0.4 * dt;
        p.z += (p.at[1] - (off ? 9 : 0) + 0.4 * sin(now * 0.13 + p.ph * 2) - p.z) * 0.4 * dt;
        p.yaw += turn(PI + 0.5 * sin(now * 0.17 + p.ph) - p.yaw) * 0.8 * dt;
      } else if (p.is === 'catch') {
        // round to the beach and off, until the crest is under them
        p.yaw += turn(p.dir * 0.35 - p.yaw) * (1 - exp(-2.6 * dt));
        p.v += ((p.t < 2 ? 0.5 : 0.8) - p.v) * (1 - exp(-1.5 * dt)); // slower than the crest: it comes up from behind
        (p.x += sin(p.yaw) * p.v * dt), (p.z += cos(p.yaw) * p.v * dt);
        stroke = 1.7;
        // the arms go in one after the other
        const go = Math.floor((now * 4.4 * stroke + p.ph) / PI);
        if (go !== p.arm) (p.arm = go), L.play('arm', [p.x, 0, p.z], 26);
        if (c + 0.3 >= p.z && p.t > 1.2) (p.z = c + 0.3), h > 0.6 && to(p, 'ride');
        if (p.t > 9) to(p, 'out'); // it went by without them
      } else if (p.is === 'ride') {
        show = p.t < 0.35 ? 'lie' : 'ride';
        stroke = 0;
        const go = 2.9 * smooth(0, 1.6, p.t), s = sin(p.t * 1.25 + p.carve), end = p.x * p.dir > (p.dir > 0 ? X1 : -X0); // prettier-ignore
        p.x += p.dir * go * (1 + 0.22 * s) * dt;
        const z = S.crest(p.x, p.k, t, crest)[0] + 0.42 + 0.24 * s,
          vz = 1.16 + 0.24 * 1.25 * cos(p.t * 1.25 + p.carve) * 1.4;
        p.z += (z - p.z) * (1 - exp(-9 * dt));
        p.yaw += turn(atan2(p.dir * go + 0.01, vz) - p.yaw) * (1 - exp(-6 * dt));
        roll = -p.dir * (0.1 + 0.2 * cos(p.t * 1.25 + p.carve));
        pitch = 0.1;
        if (p.t > 0.35 && p.t < 0.75) sink = 0.28 * (1 - (p.t - 0.35) / 0.4);
        foam.visible = true;
        foam.position.set(p.x - sin(p.yaw) * 1.15, S.high(p.x, p.z, t) - 0.12, p.z - cos(p.yaw) * 1.15);
        foam.scale.set(0.42, 0.34 + 0.12 * sin(now * 19) + 0.12 * abs(s), 0.42);
        if (p.t > p.falls) to(p, 'fall'), L.play('fall', [p.x, 0, p.z], 40, 0.6);
        else if (p.z > END || f > 0.9 || h < 0.4 || end) to(p, 'down');
      } else if (p.is === 'fall') {
        // over the side with both arms up, and under. The board comes up first
        show = p.t < 0.8 ? 'ride' : 'lie';
        stroke = 0;
        const q = min(1, p.t / 0.8);
        if (p.t < 0.8) (roll = -p.dir * 1.9 * q * q), (sink = 0.85 * q * q), (p.x += p.dir * 1.4 * (1 - q) * dt);
        else sink = 0.4 * (1 - smooth(0.9, 1.7, p.t));
        foam.visible = p.t < 1.3;
        foam.position.set(p.x, S.high(p.x, p.z, t) - 0.1, p.z);
        foam.scale.set(1.2, 1.25 * sin(min(1, p.t / 1.3) * PI) + 0.01, 1.2);
        if (p.t > 2.2) (p.v = 0), to(p, 'out');
      } else if (p.is === 'down') {
        // back over the crest, and down on the board
        show = p.t < 0.7 ? 'ride' : 'lie';
        stroke = 0;
        sink = p.t < 0.7 ? 0.3 * (p.t / 0.7) : 0;
        p.yaw += turn(PI - p.dir * 0.4 - p.yaw) * (1 - exp(-2.4 * dt));
        p.z -= 0.5 * dt;
        if (p.t > 1.2) (p.v = 0.4), to(p, 'out');
      } else {
        // out again: first along the beach round those who ride, then out
        const side = abs(p.x - p.at[0]) > 5 && p.z > -25.5 ? [p.x + sign(p.at[0] - p.x) * 5, p.z - 3.2] : p.at;
        if (paddle(p, side[0], side[1], 1.75, dt) && side === p.at) to(p, 'wait');
      }
      p.y = S.high(p.x, p.z, t);
      if (show !== 'ride') pitch = max(-0.5, min(0.5, atan2(S.high(p.x, p.z, t) - S.high(p.x + sin(p.yaw) * 0.9, p.z + cos(p.yaw) * 0.9, t), 0.9))) * 0.8; // prettier-ignore
      if (!g[show]) show = 'sit';
      for (const s of ['sit', 'lie', 'ride']) if (g[s]) g[s].visible = s === show;
      const o = g[show], B = big(p.z); // prettier-ignore
      o.position.set(p.x, p.y + (show === 'ride' ? 0.16 : show === 'lie' ? 0.25 : 0.05) - sink, p.z);
      o.rotation.set(pitch, p.yaw, roll, 'YXZ');
      // whoever rides to the right of the picture and whoever rides to the left both show their chest to the beach
      o.scale.set(show === 'ride' ? -p.dir * B : B, B, B);
      for (const a of g.arms) {
        a.visible = show === 'lie';
        if (!a.visible) continue;
        const s = a.userData.s, q = stroke ? now * 4.4 * stroke + p.ph + (s > 0 ? PI : 0) : 0.6; // prettier-ignore
        a.scale.setScalar(B);
        a.position.set(s * 0.15 * p.w.k, 0.25 * p.w.k, 0.28 * p.w.k).multiplyScalar(B).applyQuaternion(o.quaternion).add(o.position);
        a.quaternion.copy(o.quaternion);
        a.rotateX(q);
      }
    }
    far.position.y = -0.05 + 0.1 * sin(now * 0.8);
  });
  return { all };
}
/** whoever of the folk surfs has their board under the arm while they walk: over the sand, up and down the steps. ids: { who: which of WHO's boards } */
export function carried(L, ids) {
  const all = Object.entries(ids).map(([id, i]) => {
    const g = L.put((out) => board(out, 2.2, (u, v, h) => [h, v, u], WHO[i].cols, { w: 0.25, marks: [] }));
    g.visible = false;
    return { id, g, k: 0 };
  });
  L.each((dt) => {
    const folk = L.app.screen?.folk;
    for (const o of all) {
      const p = folk?.of?.(o.id), s = p?.s, on = s && p.where?.walk && p.root?.visible; // prettier-ignore
      o.k += ((on ? 1 : 0) - o.k) * (1 - exp(-10 * dt));
      o.g.visible = !!s && !!p.root?.visible && o.k > 0.03;
      if (!o.g.visible) continue;
      const [a, b] = [sin(s.yaw), cos(s.yaw)], t = p.tall || 1.7, w = 0.2 * t * 0.6 + 0.06; // prettier-ignore
      // under the left arm, against the hip, the nose a little up
      o.g.position.set(s.x + b * w + a * 0.12, (s.y || 0) + t * 0.46, s.z - a * w + b * 0.12);
      o.g.rotation.set(-0.05, s.yaw, 0.1, 'YXZ');
      o.g.scale.setScalar(o.k);
    }
  });
}
