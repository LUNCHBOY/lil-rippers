// What the animals want. Each has a mind of its own and a distance it keeps: it looks up when you come, waits, goes aside, and forgets you again. Nobody is
// chased, nobody chases. The shapes are in beasts.js; here every animal writes twenty numbers a picture.
//
//   const H = wild({ ring, play, boats })    H.mesh   H.tick(dt, me, riding)   H.solid(list)    H.stops: circles a boat bumps into
//   H.all: every animal, { kind, x, y, z, yaw, k, show }
import { herd } from './beasts.js';
import { WATER, landAt, deepAt, reedAt } from './ground.js';
import { dice } from '../kit/draw.js';
import { HIDE, STONE, CROC } from './plan.js';
import { EAGLE } from './places.js';
const { sin, cos, atan2, hypot, max, min, abs, exp, PI, random, sqrt } = Math,
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  soft = (v) => ((v = max(0, min(1, v))), v * v * (3 - 2 * v)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)),
  some = (a, b) => a + (b - a) * random();
/** how each kind goes: leg length, widest swing of a leg, how fast it turns, how thick it is */
const GAIT = {
  elephant: { leg: 1.45, swing: 0.34, turn: 0.75, r: 1.0 },
  hippo: { leg: 0.7, swing: 0.4, turn: 1.0, r: 0.95 },
  lechwe: { leg: 0.78, swing: 0.62, turn: 3.2, r: 0.35 },
  zebra: { leg: 0.94, swing: 0.55, turn: 2.2, r: 0.5 },
  giraffe: { leg: 2.1, swing: 0.36, turn: 0.8, r: 0.6 },
  croc: { leg: 0.2, swing: 0.1, turn: 1.1, r: 0.55 },
  egret: { leg: 0.4, swing: 0.5, turn: 4, r: 0.12 },
  goat: { leg: 0.78, swing: 0.5, turn: 3, r: 0.4 },
};
GAIT.ram = GAIT.lechwe;
GAIT.kid = GAIT.goat;
/** Elephants walk through the tall grass and swim the upstream channel. */
const WAY = [[-98, -40], [-78, -27], [-64.5, -20.0], [-58.4, -17.3], [-19.5, -16.6], [-5.0, -16.9], [-0.6, -18.2], [3.2, -21.8], [6.5, -31], [22, -48]]; // prettier-ignore
const LONG = [0];
for (let i = 1; i < WAY.length; i++)
  LONG.push(LONG[i - 1] + hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]));
const END = LONG[LONG.length - 1];
/** the point s metres along it, side metres to its left */
function along(s, side, o) {
  s = max(0, min(END, s));
  let i = 1;
  while (i < LONG.length - 1 && LONG[i] < s) i++;
  const t = (s - LONG[i - 1]) / (LONG[i] - LONG[i - 1]),
    [a, b] = WAY[i - 1],
    [c, d] = WAY[i],
    l = LONG[i] - LONG[i - 1];
  o.x = a + (c - a) * t + ((d - b) / l) * side;
  o.z = b + (d - b) * t - ((c - a) / l) * side;
  return o;
}
/** where they drink, side by side, looking down the river */
// the oldest knows the camp and drinks where the boats lie, her calf behind her
const DRINK = [[-8.8, -4.6], [-17.4, -14.1], [-10.2, -14.3], [-14.6, -14.4], [-10.6, -6.4]]; // prettier-ignore
const POOLS = [
  [-17.4, -0.4],
  [-9.6, 7.0],
  [-18.4, -4.6],
]; // where the hippos stay for a while: the deep places. prettier-ignore
export function wild({ ring, play }) {
  const r = dice(23),
    A = [],
    add = (kind, x, z, o = {}) => {
      const a = { kind, g: GAIT[kind] || GAIT.egret, i: A.length, x, z, y: landAt(x, z), hx: x, hz: z, yaw: r() * 6.3, k: 1, v: 0, ph: r() * 6, sw: 0, np: 0, ny: 0, a: 0, b: 0.3, ear: 0, tail: 0, jaw: 0, pitch: 0, roll: 0, lie: 0, t: r.in(1, 6), age: r() * 60, act: 'calm', wary: 0, tx: x, tz: z, show: 1, ...o }; // prettier-ignore
      A.push(a);
      return a;
    };
  // ---- who lives here
  const E = [[1.12, 0, 0], [1.0, 4.4, 0.5], [0.94, 8.6, -0.6], [0.7, 6.4, 1.6], [0.5, 2.6, 1.7]].map(([k, lag, side], i) => add('elephant', 0, 0, { k, lag, side, spot: DRINK[i], calf: k < 0.6 })), // prettier-ignore
    P = Array.from({ length: 6 }, (_, i) => add('hippo', 0, 0, { k: [1.04, 0.96, 1, 0.92, 0.97, 0.6][i], off: [cos(i * 2.4) * (0.6 + 1.05 * sqrt(i)), sin(i * 2.4) * (0.6 + 1.05 * sqrt(i))], up: 0, t: 1 + i * 0.7, down: 1 })), // prettier-ignore
    S = add('hippo', STONE[0], STONE[2], { k: 1.02, yaw: 0.55, act: 'asleep' }),
    LA = [[-20.2, -18.4], [-18.2, -19.0], [-16.2, -18.3], [-22.0, -18.9], [-7.2, -18.6], [-14.4, -18.9]].map(([x, z], i) => add(i % 3 ? 'lechwe' : 'ram', x, z, { zone: 'ford', k: 0.95 + r() * 0.12 })), // prettier-ignore
    LB = Array.from({ length: 7 }, (_, i) => add(i % 3 ? 'lechwe' : 'ram', -76 - r() * 7, -12 + r() * 9, { zone: 'plain', k: 0.95 + r() * 0.12 })),
    Z = Array.from({ length: 6 }, (_, i) => add('zebra', -77.5 - r() * 9, 1 + i * 2.1 + r(), { zone: 'plain', k: i === 5 ? 0.68 : 0.98 + r() * 0.08 })),
    GI = [add('giraffe', -89, -9.5, { zone: 'far' }), add('giraffe', -94, -4, { zone: 'far', k: 0.9 }), add('giraffe', 30.4, 1.6, { zone: 'fence', yaw: -PI / 2 })], // prettier-ignore
    CR = add('croc', ...CROC, { yaw: 1.0, act: 'sun' }),
    GO = [add('goat', -66.2, -0.4, { zone: 'yard', k: 0.68 }), add('kid', -65.2, 1.1, { zone: 'yard', k: 0.44 }), add('goat', -59.3, 5.4, { zone: 'boat', k: 0.62, y: 0.38, yaw: 1.5 })]; // prettier-ignore
  // birds: where each may stand. on: rides on somebody
  const PERCH = [[-9.4, -14.9], [-6.2, -15.6], [-22.8, -14.6], [-23.6, -10.4], [-3.0, -10.6], [-13.2, 5.6], [-2.4, 8.6], [-22.9, 2.4], [-23.5, 9.9], [-16.2, 4.3], [-18, -13.9], [-1.8, -13.4]], // prettier-ignore
    B = Array.from({ length: 8 }, (_, i) => add('egret', ...PERCH[i], { at: i, k: 0.95 + r() * 0.2, act: 'stand' }));
  B[0].on = S;
  B[1].on = E[1];
  const SNAG = EAGLE,
    G = add('eagle', SNAG.x, SNAG.z, { act: 'sit', t: 14, k: 1.15, yaw: 0.7 });
  G.y = SNAG.y;
  const H = herd(A.map((a) => a.kind)),
    stops = [],
    q = { x: 0, z: 0 };
  // ---- what every one of them can do
  /** go towards x, z at that speed. Gives how far it still is */
  const go = (a, x, z, speed, dt, o = {}) => {
    const dx = x - a.x,
      dz = z - a.z,
      d = hypot(dx, dz),
      w = wrap(atan2(dx, dz) - a.yaw),
      want = d < 0.12 ? 0 : speed * min(1, d / (0.5 * a.k + speed * 0.4)) * max(0.12, cos(w) ** 3 || 0);
    if (d > 0.12) a.yaw += max(-1, min(1, w * 2.5)) * a.g.turn * (1 + speed * 0.25) * dt;
    a.v = damp(a.v, abs(w) > 1.4 ? min(want, speed * 0.25) : want, o.quick || 2.2, dt);
    return d;
  };
  const turn = (a, yaw, dt, k = 1) => {
    const w = wrap(yaw - a.yaw);
    a.yaw += max(-1, min(1, w * 2)) * a.g.turn * k * dt;
    a.v = damp(a.v, abs(w) > 0.3 ? 0.14 * a.k : 0, 3, dt);
    return abs(w);
  };
  const still = (a, dt) => (a.v = damp(a.v, 0, 4, dt));
  /** the head turns to a point, as far as it goes */
  const look = (a, x, z, dt, k = 3) => (a.ny = damp(a.ny, max(-1.1, min(1.1, wrap(atan2(x - a.x, z - a.z) - a.yaw))), k, dt)); // prettier-ignore
  const step = (a, dt, float, moveDt = dt) => {
    a.x += sin(a.yaw) * a.v * moveDt;
    a.z += cos(a.yaw) * a.v * moveDt;
    const leg = a.g.leg * a.k,
      s = min(a.g.swing, 0.07 + (a.v / leg) * 0.34);
    a.sw = damp(a.sw, a.v > 0.03 ? s : 0, 6, dt);
    a.ph += ((a.v * PI) / (2 * leg * max(0.09, a.sw))) * moveDt;
    if (!float) {
      // over uneven ground with all four
      const l = 0.5 * a.k * (a.kind === 'elephant' ? 1.8 : 0.9),
        f = landAt(a.x + sin(a.yaw) * l, a.z + cos(a.yaw) * l),
        b = landAt(a.x - sin(a.yaw) * l, a.z - cos(a.yaw) * l);
      a.gy = (f + b) / 2;
      a.y = damp(a.y, a.gy, 12, dt);
      a.pitch = damp(a.pitch, atan2(f - b, 2 * l) * 0.7, 6, dt);
      // whoever wades leaves rings
      if (deepAt(a.x, a.z) > 0.04 && a.v > 0.2 && (a.wet = (a.wet || 0) + a.v * dt) > 0.55 * a.k + 0.25) (a.wet = 0), ring(a.x + some(-0.2, 0.2), a.z + some(-0.2, 0.2), (a.kind === 'elephant' ? 1.5 : 0.7) * a.k * some(0.8, 1.2), 1.7); // prettier-ignore
    }
  };
  // ---- elephants: one of them leads, the others keep their place behind her
  // they stand there drinking when one arrives, and stay a good while
  const T = { act: 'drink', s: 90, dir: 1, t: -60, wait: 0, moan: 12 };
  for (const a of E) ((a.x = a.spot[0]), (a.z = a.spot[1]), (a.y = landAt(a.x, a.z)), (a.yaw = 0.2));
  const elephants = (dt, me) => {
    const lead = E[0];
    T.t += dt;
    let near = 99,
      ahead = false;
    for (const a of E) {
      const d = me ? hypot(me.x - a.x, me.z - a.z) : 99;
      a.d = d;
      if (d < near) ((near = d), (ahead = cos(atan2(me.x - a.x, me.z - a.z) - a.yaw) > 0.25));
    }
    const shy = near < 5.2 && (ahead || near < 3.4);
    T.wait = shy ? T.wait + dt : max(0, T.wait - dt * 2);
    // where the first of them is on the way
    const mid = 89.5,
      on = T.act === 'come' || T.act === 'leave';
    if (on && !shy) T.s += 1.05 * dt * T.dir;
    if (T.act === 'come' && (T.s - mid) * T.dir > 0) ((T.act = 'drink'), (T.t = 0));
    if (T.act === 'drink' && T.t > 62) ((T.act = 'leave'), (T.t = 0));
    if (T.act === 'leave' && (T.s < -8 || T.s > END + 8)) ((T.act = 'away'), (T.t = 0));
    if (T.act === 'away' && T.t > 24)
      ((T.act = 'come'), (T.t = 0), (T.dir = T.s > END / 2 ? -1 : 1), (T.s = T.dir > 0 ? 0 : END));
    if ((T.moan -= dt) < 0) ((T.moan = some(16, 34)), play('rumble', [lead.x, 1.5, lead.z], 34));
    for (const a of E) {
      let want = 0;
      if (T.act === 'drink') {
        const [x, z] = a.spot,
          d = hypot(x - a.x, z - a.z);
        if (d > 0.7) go(a, x, z, 1.0 + a.calf * 0.4, dt);
        else (turn(a, a.calf ? 0.5 * sin(a.age * 0.2) : 0.12 * sin(a.i * 2), dt), (want = 1));
      } else {
        along(T.s - a.lag * T.dir, a.side, q);
        const far = hypot(q.x - a.x, q.z - a.z);
        // out there nobody sees them: they are where they should be at once
        if (far > 14 && (abs(a.x + 28) > 58 || T.act === 'away')) ((a.x = q.x), (a.z = q.z), (a.y = landAt(a.x, a.z)));
        if (shy && a.d < 6.5) still(a, dt);
        else go(a, q.x, q.z, min(1.7, 0.95 + far * 0.25) * (a.calf ? 1.2 : 1), dt);
      }
      // too near: a step back, politely
      if (a.d < 2.9 && me)
        ((a.x -= ((me.x - a.x) / a.d) * 0.5 * dt), (a.z -= ((me.z - a.z) / a.d) * 0.5 * dt), (a.v = max(a.v, 0.3)));
      const curious = me && a.d < 9.5;
      if (curious) look(a, me.x, me.z, dt, 1.8);
      else a.ny = damp(a.ny, 0.35 * sin(a.age * 0.21 + a.i), 1, dt);
      a.ear = damp(a.ear, curious ? 0.85 + 0.12 * sin(a.age * 2.2) : 0.24 + 0.3 * max(0, sin(a.age * 0.9 + a.i * 2)) ** 2 * (1 + sin(a.age * 3.1)), 4, dt); // prettier-ignore
      // the trunk: drinks, tests the air, throws water over the back, or just hangs and swings
      const c = (a.age + a.i * 7.3) % 21;
      let x0 = 0.1 + 0.06 * sin(a.ph) + 0.05 * sin(a.age * 0.8),
        k = 0.35 + 0.18 * sin(a.age * 0.6 + a.i),
        np = 0.03 * sin(a.age * 0.5);
      if (want && !(curious && a.d < 6)) {
        if (c < 9)
          (x0 = 0.24 + 0.05 * sin(a.age * 1.1)), (k = 0.25), (np = 0.2); // prettier-ignore
        else if (c < 13)
          ((x0 = 0.75), (k = -4.1), (np = -0.06)); // into the mouth
        else if (c < 14.5) ((x0 = 0.3), (k = 0.1), (np = 0.18));
        else if (c < 17.6 && !a.calf) ((x0 = 1.75), (k = 2.7), (np = -0.32)); // over the back
        a.dip = c < 9 || (c > 13 && c < 14.5);
        if (a.dip && (a.dr = (a.dr || 0) - dt) < 0)
          ((a.dr = 1.3), ring(a.x + sin(a.yaw) * 2.45 * a.k, a.z + cos(a.yaw) * 2.45 * a.k, 0.6, 1.6));
        a.spray = c > 15.3 && c < 17.2 && !a.calf;
      } else a.spray = false;
      if (curious && a.d < 7.5)
        ((x0 = 0.95 + 0.1 * sin(a.age * 1.7)), (k = 1.5 + 0.35 * sin(a.age * 2.3)), (np = -0.12));
      a.a = damp(a.a, x0, 2.6, dt);
      a.b = damp(a.b, k, 2.6, dt);
      a.np = damp(a.np, np, 2, dt);
      a.tail = 0.3 * sin(a.age * 1.3 + a.i) * (0.4 + 0.6 * abs(sin(a.age * 0.37)));
      step(a, dt);
    }
  };
  // ---- hippos: under, up, a snort, a look round, a yawn
  const pool = { i: 0, t: 40, x: POOLS[0][0], z: POOLS[0][1], yawn: 8 };
  for (const a of P) ((a.x = pool.x + a.off[0]), (a.z = pool.z + a.off[1]));
  const kid = P[5];
  ((kid.x = HIDE.x + 0.1), (kid.z = HIDE.z + 0.3), (kid.yaw = 1.1));
  /** the small one under the landing stage: two ears. When it has been found, it comes up and shows how wide it can yawn */
  const small = (a, dt, me) => {
    a.glad = max(0, (a.glad || 0) - dt);
    const g = a.glad > 0;
    still(a, dt);
    a.up = damp(a.up, g ? 1.25 : 0.52 + 0.1 * sin(a.age * 0.5), g ? 4 : 1.5, dt);
    a.y = WATER - 1.62 * a.k + a.up * 0.5 * a.k + 0.012 * sin(a.age * 1.6);
    a.ear = 0.5 * max(0, sin(a.age * (g ? 22 : 11))) * (g || sin(a.age * 0.9) > 0.35 ? 1 : 0);
    if (me && hypot(me.x - a.x, me.z - a.z) < 9) look(a, me.x, me.z, dt, 2);
    const o = soft(min(6.4 - a.glad, a.glad - 3.2) / 0.7) * (g ? 1 : 0);
    a.jaw = 1.0 * max(0, o);
    a.np = -0.5 * max(0, o) - 0.03;
    step(a, dt, 1);
  };
  const hippos = (dt, me, riding) => {
    small(kid, dt, me);
    pool.t -= dt;
    const close = me ? hypot(me.x - pool.x, me.z - pool.z) : 99;
    if (pool.t < 0 || (close < 3.2 && riding)) {
      // to another deep place, away from where you are
      let best = pool.i,
        far = -1;
      POOLS.forEach(([x, z], i) => {
        const d = (me ? hypot(x - me.x, z - me.z) : 5) + (i === pool.i ? -9 : random() * 6);
        if (d > far) ((far = d), (best = i));
      });
      pool.i = best;
      [pool.x, pool.z] = POOLS[best];
      pool.t = some(45, 80);
      for (const a of P) ((a.down = 1), (a.t = some(2.5, 6)));
    }
    pool.yawn -= dt;
    for (const a of P) {
      if (a === kid) continue;
      const d = me ? hypot(me.x - a.x, me.z - a.z) : 99;
      a.t -= dt;
      if (!a.down && d < 3.6)
        ((a.down = 1), (a.t = some(4, 7)), ring(a.x, a.z, 1.6, 2.2), play('dive', [a.x, WATER, a.z], 14));
      if (a.t < 0 && d > 4.2) {
        a.down = a.down ? 0 : 1;
        a.t = a.down ? some(3, 8) : some(9, 24);
        ring(a.x + sin(a.yaw) * 1.2, a.z + cos(a.yaw) * 1.2, a.down ? 1.1 : 1.5, 2.2);
        if (!a.down) ((a.puff = 0.7), play('snort', [a.x, WATER, a.z], 22, 0.9));
      }
      // under water it walks, over water it hardly moves
      const tx = pool.x + a.off[0] * 1.35 + 0.4 * sin(a.age * 0.11 + a.i),
        tz = pool.z + a.off[1] * 1.35 + 0.4 * cos(a.age * 0.13 + a.i);
      let ax = tx,
        az = tz;
      if (d < 4 && me) ((ax = a.x + ((a.x - me.x) / d) * 3), (az = a.z + ((a.z - me.z) / d) * 3)); // aside. prettier-ignore
      if (landAt(ax, az) > WATER - 0.45 || reedAt(ax, az)) ((ax = tx), (az = tz));
      const far = hypot(ax - a.x, az - a.z);
      if (far > 0.8 || (a.down && far > 0.4)) go(a, ax, az, a.down ? 1.5 : 0.35, dt);
      else still(a, dt);
      a.up = damp(a.up, a.down ? 0 : 1, a.down ? 2.2 : 2.6, dt);
      a.y = WATER - 1.62 * a.k + a.up * (0.5 * a.k) + 0.012 * sin(a.age * 1.3);
      a.pitch = 0.06 * a.up;
      if (me && d < 11 && !a.down) look(a, me.x, me.z, dt, 2);
      else a.ny = damp(a.ny, 0.4 * sin(a.age * 0.23 + a.i * 2), 1, dt);
      // ears always move, twice quickly after coming up
      a.ear =
        0.5 * max(0, sin(a.age * (a.puff > 0 ? 24 : 7.3) + a.i)) * (a.puff > 0 || sin(a.age * 0.7 + a.i) > 0.6 ? 1 : 0);
      a.puff = max(0, (a.puff || 0) - dt);
      if (pool.yawn < 0 && !a.down && a.up > 0.95 && d > 5 && a.k > 0.8)
        ((pool.yawn = some(9, 18)), (a.yawn = 3.4), play('yawn', [a.x, WATER, a.z], 24, 0.8));
      a.yawn = max(0, (a.yawn || 0) - dt);
      const o = soft(min(3.4 - a.yawn, a.yawn) / 0.8) * (a.yawn > 0 ? 1 : 0);
      a.jaw = 1.05 * o;
      a.np = -0.62 * o - 0.05 + 0.03 * sin(a.age * 0.9);
      step(a, dt, 1);
    }
    // the one that sleeps on the bank, until a boat comes very near
    const a = S,
      d = me ? hypot(me.x - a.x, me.z - a.z) : 99;
    a.t -= dt;
    if (a.act === 'asleep') {
      still(a, dt);
      a.y = damp(a.y, landAt(a.hx, a.hz) - 0.36, 3, dt);
      a.np = damp(a.np, d < 9 ? 0.05 : 0.3, 2, dt);
      if (d < 9 && me) look(a, me.x, me.z, dt, 1.5);
      else a.ny = damp(a.ny, 0, 1, dt);
      a.ear2 = max(0, (a.ear2 || 0) - dt);
      a.ear = d < 9 || a.ear2 > 0 || sin(a.age * 0.8) > 0.8 ? 0.5 * max(0, sin(a.age * (a.ear2 > 0 ? 26 : 16))) : 0;
      a.lie = damp(a.lie, 0.6, 2, dt);
      if (d < 3.9) (a.act = 'go'), (a.t = 5), play('snort', [a.x, 0.3, a.z], 20); // prettier-ignore
    } else if (a.act === 'go') {
      a.lie = damp(a.lie, 0, 3, dt);
      a.y = damp(a.y, landAt(a.x, a.z), 3, dt);
      const f = go(a, -18.2, 1.4, 1.5, dt);
      if (deepAt(a.x, a.z) > 0.5 || f < 0.6 || a.t < -6)
        ((a.act = 'swim'), (a.t = 26), ring(a.x, a.z, 2.2, 2.4), play('dive', [a.x, WATER, a.z], 18));
    } else if (a.act === 'swim') {
      still(a, dt);
      a.y = damp(a.y, WATER - 1.12 * a.k, 1.5, dt);
      a.np = damp(a.np, -0.04, 2, dt);
      a.ear = sin(a.age * 0.8) > 0.6 ? 0.5 * max(0, sin(a.age * 16)) : 0;
      if (a.t < 0 && (d > 11 || !me)) a.act = 'back';
    } else {
      const f = go(a, a.hx, a.hz, 0.9, dt);
      a.y = damp(a.y, max(landAt(a.x, a.z), WATER - 1.12 * a.k), 3, dt);
      if (d < 4) ((a.act = 'go'), (a.t = 5));
      if (f < 0.35) a.act = 'asleep';
    }
    step(a, dt, 1);
    if (a.act !== 'asleep' && a.act !== 'swim' && a.v > 0.3 && (a.wet = (a.wet || 0) + a.v * dt) > 0.7)
      ((a.wet = 0), ring(a.x, a.z, 1.2, 1.8));
  };
  // ---- those that graze: in loose company, one of them always looks round
  const ZONE = {
    ford: () => { const e = random() < 0.62; return e ? [some(-22, -14), some(-19.3, -17.6)] : [some(-10, -5.2), some(-19.2, -17.8)]; }, // prettier-ignore
    plain: (a) => (a.kind === 'zebra' ? [some(-89, -77), some(0, 14)] : [some(-85, -75.5), some(-13, -2)]),
    far: () => [some(-98, -84), some(-14, 3)],
    fence: () => [30.4, some(-0.6, 5)],
    yard: () => [some(-68.4, -65.2), some(-1.8, 2.2)],
    boat: (a) => [a.hx, a.hz],
  };
  const graze = (a, dt, me, moveDt = dt) => {
    const d = me ? hypot(me.x - a.x, me.z - a.z) : 99,
      tame = a.zone === 'yard' || a.zone === 'boat',
      big = a.kind === 'giraffe',
      shy = tame ? 0 : big ? 4 : a.kind === 'zebra' ? 7 : 6.4;
    a.t -= dt;
    // elephants have right of way
    let push = 0;
    if (a.zone === 'ford') for (const e of E) if (hypot(e.x - a.x, e.z - a.z) < 3.4) push = 1;
    if ((d < shy || push) && a.act !== 'run') {
      let best = null,
        far = -1;
      for (let i = 0; i < 7; i++) {
        const [x, z] = ZONE[a.zone](a),
          f =
            (me ? min(16, hypot(x - me.x, z - me.z)) : 8) + (push ? min(...E.map((e) => hypot(e.x - x, e.z - z))) : 0);
        if (f > far) ((far = f), (best = [x, z]));
      }
      [a.tx, a.tz] = best;
      a.act = 'run';
      a.t = some(3, 5);
      a.fast = push && d > shy ? 1.6 : a.kind === 'zebra' ? 5 : 5.6;
      if (d < shy) play('leap', [a.x, 0.2, a.z], 18, 0.8);
    }
    if (a.act === 'run') {
      const f = go(a, a.tx, a.tz, a.fast, dt, { quick: 5 });
      a.np = damp(a.np, 0.1, 5, dt);
      a.ny = damp(a.ny, 0, 5, dt);
      if (f < 1 || a.t < 0) ((a.act = 'watch'), (a.t = some(3, 6)));
    } else if (a.act === 'watch') {
      still(a, dt);
      a.np = damp(a.np, -0.12, 4, dt);
      if (me) look(a, me.x, me.z, dt, 4);
      if (a.t < 0) ((a.act = 'calm'), (a.t = some(1, 4)));
    } else if (a.act === 'walk') {
      const f = go(a, a.tx, a.tz, a.k * (big ? 1.1 : 0.75), dt);
      a.np = damp(a.np, big ? 0.05 : 0.7, 2, dt);
      a.ny = damp(a.ny, 0, 2, dt);
      if (f < 0.4 || a.t < 0) ((a.act = 'calm'), (a.t = some(5, 14)));
    } else {
      still(a, dt);
      const up = d < (tame ? 3.4 : shy * 1.9) || sin(a.age * 0.31 + a.i * 1.7) > 0.45;
      // a giraffe eats high up, chews, and now and then looks over the fence
      const down = big
        ? a.zone === 'fence'
          ? d < 9
            ? 0.5
            : 0.12 + 0.12 * sin(a.age * 0.3)
          : -0.08 + 0.18 * sin(a.age * 0.24 + a.i)
        : a.kind === 'zebra'
          ? 1.95
          : 2.05;
      a.np = damp(a.np, big ? down : up ? -0.05 : down + 0.07 * sin(a.age * 3), up ? 4 : 2.2, dt);
      if (me && d < (big ? 13 : 12) && up) look(a, me.x, me.z, dt, 3);
      else a.ny = damp(a.ny, up ? 0.7 * sin(a.age * 0.5 + a.i) : 0.12 * sin(a.age * 0.9), 2, dt);
      if (a.zone === 'fence') turn(a, -PI / 2 + 0.25 * sin(a.age * 0.05), dt);
      if (a.t < 0 && a.zone !== 'boat') ([a.tx, a.tz] = ZONE[a.zone](a)), hypot(a.tx - a.x, a.tz - a.z) > 5 && ((a.tx = a.x + (a.tx - a.x) * 0.5), (a.tz = a.z + (a.tz - a.z) * 0.5)), (a.act = 'walk'), (a.t = 9); // prettier-ignore
    }
    a.ear = 0.45 * max(0, sin(a.age * 9 + a.i)) * (sin(a.age * 0.9 + a.i * 3) > 0.7 ? 1 : 0);
    a.tail = 0.55 * sin(a.age * 5 + a.i) * (sin(a.age * 0.6 + a.i) > 0.2 ? 1 : 0.15);
    const y = a.y;
    if (a.zone === 'boat') return void ((a.y = y), (a.sw = 0));
    step(a, dt, false, moveDt);
    // bounds: over the ground when it runs
    a.hop = a.act === 'run' && a.kind !== 'giraffe' ? 0.2 * a.k * min(1, a.v / 4) * abs(sin(a.ph)) : 0;
  };
  // ---- the crocodile: a log, until you look again
  const croc = (dt, me) => {
    const a = CR,
      d = me ? hypot(me.x - a.x, me.z - a.z) : 99;
    a.t -= dt;
    if (a.act === 'sun') {
      still(a, dt);
      a.y = damp(a.y, landAt(a.x, a.z) + 0.02, 5, dt);
      a.jaw = 0;
      if (d < 6.6) (a.act = 'slide'), (a.t = 3.4), play('slide', [a.x, 0, a.z], 18); // prettier-ignore
    } else if (a.act === 'slide') {
      go(a, -17.6, -7.6, 2.0, dt, { quick: 5 });
      a.y = damp(a.y, max(landAt(a.x, a.z), WATER - 0.27), 8, dt);
      if (!a.in && deepAt(a.x, a.z) > 0.12) ((a.in = 1), ring(a.x, a.z, 1.8, 2.2), play('dive', [a.x, WATER, a.z], 18));
      if (a.t < 0) ((a.act = 'float'), (a.t = 24));
    } else if (a.act === 'float') {
      const u = a.age * 0.09;
      go(a, -17.8 + 1.8 * cos(u), -8.4 + 1.5 * sin(u), 0.32, dt);
      a.y = damp(a.y, WATER - (d < 3 ? 0.6 : 0.26), 2, dt);
      if (a.t < 0 && d > 10) a.act = 'home';
    } else {
      const f = go(a, a.hx, a.hz, 0.5, dt);
      a.y = damp(a.y, max(landAt(a.x, a.z) + 0.02, WATER - 0.26), 5, dt);
      a.in = 0;
      if (f < 0.4) a.act = 'sun';
      if (d < 5) ((a.act = 'slide'), (a.t = 2));
    }
    a.x += sin(a.yaw) * a.v * dt;
    a.z += cos(a.yaw) * a.v * dt;
    a.sw = damp(a.sw, 0.03 + a.v * 0.2, 3, dt);
    a.ph += (1.2 + a.v * 4) * dt;
  };
  // ---- egrets stand, peck, ride on others; they fly up when you come and settle somewhere else
  const birds = (dt, me) => {
    for (const a of B) {
      const d = me ? hypot(me.x - a.x, me.z - a.z) : 99;
      a.t -= dt;
      if (a.act === 'fly') {
        a.u = min(1, a.u + dt / a.long);
        const s = soft(a.u),
          h = a.on;
        const tx = h ? h.x : a.tx, tz = h ? h.z : a.tz, ty = h ? h.y + seat(h) : a.ty; // prettier-ignore
        const nx = a.fx + (tx - a.fx) * s + sin(a.u * PI) * 1.4 * sin(a.i),
          nz = a.fz + (tz - a.fz) * s + sin(a.u * PI) * 1.4 * cos(a.i);
        if (hypot(nx - a.x, nz - a.z) > 1e-3) a.yaw += wrap(atan2(nx - a.x, nz - a.z) - a.yaw) * min(1, dt * 7);
        a.x = nx;
        a.z = nz;
        a.y = a.fy + (ty - a.fy) * s + sin(a.u * PI) * (1.2 + a.long * 0.35);
        a.open = min(1, a.u * 9, (1 - a.u) * 9);
        a.beat = 0.75 * sin(a.age * 11) * min(1, 0.45 + 2 * abs(a.u - 0.7)) + 0.12;
        a.lie = 0.9 * a.open;
        a.np = -0.15;
        if (a.u >= 1) ((a.act = 'stand'), (a.t = some(8, 26)), (a.open = a.beat = a.lie = 0));
        continue;
      }
      if (a.on) {
        const h = a.on;
        a.x = h.x - sin(h.yaw) * 0.25 * h.k;
        a.z = h.z - cos(h.yaw) * 0.25 * h.k;
        a.y = h.y + seat(h);
        a.yaw += wrap(h.yaw + 0.9 * sin(a.age * 0.1) - a.yaw) * min(1, dt);
      } else a.y = max(landAt(a.x, a.z), WATER - 0.2);
      const off = a.on && (a.on.act === 'go' || a.on.act === 'swim' || (a.on.kind === 'elephant' && T.act === 'away'));
      if (d < 2.7 || off || a.t < 0) {
        // where to: the nearest free place that is not beside you, or a back
        let to = -1,
          best = 1e9;
        PERCH.forEach(([x, z], i) => {
          if (B.some((b) => b !== a && !b.on && b.at === i) || i === a.at || (me && hypot(me.x - x, me.z - z) < 6))
            return;
          const f = hypot(x - a.x, z - a.z) * some(0.6, 1.6);
          if (f < best) ((best = f), (to = i));
        });
        const h = random() < 0.3 && S.act === 'asleep' && !B.some((b) => b.on === S) && d > 6 ? S : null;
        if (to < 0 && !h) continue;
        a.on = h;
        a.at = h ? -1 : to;
        if (!h) (([a.tx, a.tz] = PERCH[to]), (a.ty = max(landAt(a.tx, a.tz), WATER - 0.2)));
        ((a.fx = a.x), (a.fy = a.y), (a.fz = a.z), (a.u = 0), (a.act = 'fly'));
        a.long = 1 + hypot((h ? h.x : a.tx) - a.x, (h ? h.z : a.tz) - a.z) / 5.2;
        if (d < 5) play('wings', [a.x, a.y, a.z], 12, 0.8);
        continue;
      }
      // looks, stalks, strikes
      const c = (a.age * 0.32 + a.i) % 3;
      a.np = damp(a.np, c < 0.12 ? 1.9 : c < 1 ? 0.5 : 0.02, c < 0.12 ? 14 : 3, dt);
      a.ny = damp(
        a.ny,
        me && d < 7 ? max(-1.2, min(1.2, wrap(atan2(me.x - a.x, me.z - a.z) - a.yaw))) : 0.7 * sin(a.age * 0.4 + a.i),
        3,
        dt,
      );
      a.sw = 0;
    }
    // the fish eagle: sits, throws back its head and calls, goes once round over the water, takes something out of it, and is back
    const a = G;
    a.t -= dt;
    if (a.act === 'sit') {
      ((a.x = SNAG.x), (a.y = SNAG.y), (a.z = SNAG.z));
      a.open = a.beat = a.lie = 0;
      a.cry = max(0, (a.cry || 0) - dt);
      if ((a.say = (a.say ?? 9) - dt) < 0) ((a.say = some(17, 34)), (a.cry = 2.2), play('eagle', [a.x, a.y, a.z], 60));
      a.np = damp(a.np, a.cry > 0 ? -1.05 : 0.1 * sin(a.age), 7, dt);
      a.ny = damp(a.ny, a.cry > 0 ? 0 : 0.9 * sin(a.age * 0.45), 3, dt);
      a.yaw = 0.7 + 0.4 * sin(a.age * 0.05);
      if (a.t < 0) ((a.act = 'round'), (a.u = 0), play('wings', [a.x, a.y, a.z], 20));
    } else {
      a.u = min(1, a.u + dt / 15);
      const g = a.u * 2 * PI,
        rr = 6.8,
        cx = SNAG.x - rr * 0.0,
        cz = SNAG.z + rr;
      const nx = cx + sin(g) * rr * 1.15,
        nz = cz - cos(g) * rr,
        w = exp(-(((a.u - 0.62) / 0.055) ** 2)),
        ny = SNAG.y + 3.4 * sin(a.u * PI) ** 0.8 * (1 - w) + (WATER + 0.12 - SNAG.y) * w;
      a.yaw += wrap(atan2(nx - a.x, nz - a.z) - a.yaw) * min(1, dt * 6);
      a.pitch = damp(a.pitch, max(-0.7, min(0.6, atan2(ny - a.y, 5.5 * dt) * 0.5)), 5, dt);
      a.roll = damp(a.roll, 0.35 * (1 - w), 2, dt);
      ((a.x = nx), (a.y = ny), (a.z = nz));
      a.open = min(1, a.u * 25, (1 - a.u) * 25);
      a.beat = (a.u < 0.12 || a.u > 0.66 ? 0.62 : 0.06) * sin(a.age * 8.5) + 0.16;
      a.lie = 0.9 * a.open;
      a.np = 0.12;
      if (a.u > 0.62 && !a.hit) ((a.hit = 1), ring(a.x, a.z, 1.5, 2), play('dive', [a.x, WATER, a.z], 24));
      if (a.u >= 1) ((a.act = 'sit'), (a.t = some(32, 60)), (a.hit = 0), (a.pitch = a.roll = 0));
    }
  };
  const seat = (h) => (h.kind === 'elephant' ? 2.36 : 1.5) * h.k - 0.02;
  // ---- everybody, every picture
  const near = [],
    FAR2 = 35 * 35;
  let done = false,
    frame = 0,
    eyeX = 0,
    eyeZ = 0,
    hasEye = false;
  H.mesh.userData.all = A;
  const H2 = {
    mesh: H.mesh,
    all: A,
    stops,
    elephants: E,
    hippos: P,
    kid,
    sleeper: S,
    croc: CR,
    eagle: G,
    goats: GO,
    way: T,
    tick(dt, me, riding) {
      done = false;
      frame++;
      dt = min(dt, 0.05);
      for (const a of A) a.age += dt;
      elephants(dt, me);
      hippos(dt, me, riding);
      const refX = me ? me.x : hasEye ? eyeX : 0,
        refZ = me ? me.z : hasEye ? eyeZ : 0,
        hasRef = !!me || hasEye;
      for (const l of [LA, LB, Z, GI, GO])
        for (const a of l) {
          const far = hasRef && (a.x - refX) ** 2 + (a.z - refZ) ** 2 > FAR2;
          if (far) {
            a.acc = (a.acc || 0) + dt;
            if (((frame + a.i) & 3) !== 0) {
              if (a.v > 0.001 && a.zone !== 'boat') {
                a.x += sin(a.yaw) * a.v * dt;
                a.z += cos(a.yaw) * a.v * dt;
                a.ph += ((a.v * PI) / (2 * a.g.leg * a.k * max(0.09, a.sw))) * dt;
                if (a.act === 'run' && a.kind !== 'giraffe')
                  a.hop = 0.2 * a.k * min(1, a.v / 4) * abs(sin(a.ph));
              }
              continue;
            }
            graze(a, a.acc, me, dt);
            a.acc = 0;
          } else {
            const stepDt = (a.acc || 0) + dt;
            a.acc = 0;
            graze(a, stepDt, me, dt);
          }
        }
      // they do not stand in one another (distant herds throttled to every 4th frame)
      for (const l of [LA, LB, Z, GO]) {
        const a0 = l[0],
          far = hasRef && a0 && (a0.x - refX) ** 2 + (a0.z - refZ) ** 2 > FAR2;
        if (far && (frame & 3) !== 0) continue;
        const sdt = far ? dt * 4 : dt;
        for (let i = 0; i < l.length; i++)
          for (let j = i + 1; j < l.length; j++) {
            const a = l[i], b = l[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1, w = (a.g.r + b.g.r) * 1.5 * a.k - d; // prettier-ignore
            if (w > 0) { const f = (min(w, 0.4) / d) * 1.4 * sdt; (a.x -= dx * f), (a.z -= dz * f), (b.x += dx * f), (b.z += dz * f); } // prettier-ignore
          }
      }
      croc(dt, me);
      birds(dt, me);
      stops.length = near.length = 0;
      const R = H.rows;
      for (let i = 0; i < A.length; i++) {
        const a = A[i],
          o = i * 20;
        R[o] = a.x;
        R[o + 1] = a.y + (a.hop || 0);
        R[o + 2] = a.z;
        R[o + 3] = a.yaw;
        R[o + 4] = a.k * a.show;
        R[o + 5] = a.pitch;
        R[o + 6] = a.roll;
        R[o + 7] = a.lie;
        R[o + 8] = a.ph;
        R[o + 9] = a.sw;
        R[o + 10] = a.np;
        R[o + 11] = a.ny;
        const bird = a.kind === 'egret' || a.kind === 'eagle';
        R[o + 12] = bird ? a.beat || 0 : a.a;
        R[o + 13] = bird ? a.open || 0 : a.b;
        R[o + 14] = a.ear;
        R[o + 15] = a.tail;
        R[o + 19] = a.jaw;
        if (bird || a.zone === 'boat') continue;
        // two rounds for the long ones
        const under = a.kind === 'hippo' && a.y < WATER - 1.4 * a.k,
          rr = a.g.r * a.k,
          two = a.kind === 'elephant' || a.kind === 'hippo' || a.kind === 'croc';
        a.r1 ||= { x: 0, y: 0, z: 0, r: rr };
        a.r2 ||= { x: 0, y: 0, z: 0, r: rr * 0.85 };
        const f = two ? 0.85 * a.k : 0,
          gy = a.gy !== undefined && hasRef && (a.x - refX) ** 2 + (a.z - refZ) ** 2 > FAR2 ? a.gy : (a.gy = landAt(a.x, a.z));
        ((a.r1.x = a.x + sin(a.yaw) * f * 1.2),
          (a.r1.z = a.z + cos(a.yaw) * f * 1.2),
          (a.r1.y = max(a.y, gy)));
        ((a.r2.x = a.x - sin(a.yaw) * f), (a.r2.z = a.z - cos(a.yaw) * f), (a.r2.y = a.r1.y));
        if (under || a.act === 'swim' || a.act === 'float') continue;
        near.push(a.r1);
        two && near.push(a.r2);
        if (a.kind === 'elephant' || a === S) stops.push(a.r1, a.r2);
      }
      H.tex.needsUpdate = true;
    },
    /** the rounds one cannot walk through, for whoever walks */
    solid(list) {
      for (const s of near) list.push(s);
    },
    /** the same, once a picture, put where the feet of the player ask */
    walkers(screen) {
      const l = screen?.folk?.solid || screen?.parts?.solid;
      if (l && !done) ((done = true), H2.solid(l));
    },
    look(x, z, k) {
      eyeX = x;
      eyeZ = z;
      hasEye = true;
      return H.look(x, z, k);
    },
    drop: H.drop,
    tris: H.tris,
  };
  return H2;
}
