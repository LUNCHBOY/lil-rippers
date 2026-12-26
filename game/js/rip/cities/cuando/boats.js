// Boats one steers oneself. Heavy, quiet, a little unsteady: a stroke pushes, then it glides; standing still it turns on the spot, in motion it swings wide;
// it runs up on sand and mud and stays there. Several of them, so that friends come along. The numbers are all in FEEL.
//
//   afloat(L, W, H)   makes them. W: river.js, H: herd.js. Gives { list, near(x, z) }
import { hull, dugout, paddle } from './yard.js';
import { WATER, landAt, reedAt, shoreE, shoreW } from './ground.js';
import { JETTY } from './plan.js';
import { C } from './look.js';
const { sin, cos, max, min, abs, hypot, PI, exp, sign } = Math,
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
export const FEEL = {
  push: 2.15, // metres a second, every second, while the paddle pulls
  rest: 0.55, // and the share of it between two strokes
  back: 0.8, // paddling backwards
  drag: 0.34, // how the water holds it: slow, and more the faster it goes
  drag2: 0.17,
  side: 2.6, // it does not like to go sideways
  turn: 0.91, // steady turn rate, radians per second
  spin: 11, // how quickly the paddle catches when changing direction
  draft: 0.1, // how deep it lies in the water
  sand: 2.4, // how sand holds it
  rock: 11, // how quickly it rocks back
  calm: 1.15, // and how soon it lies still
};
const POINTS = [2.1, 1.4, 0.6, -0.6, -1.4, -2.1]; // along the keel, where it feels for the ground
/** a boat may not be there: papyrus, the landing stage, high ground. Gives where, or null; third: it is the head of the landing stage, how far beside its middle, -1..1 */
function stuck(x, z, yaw, half) {
  const s = sin(yaw),
    c = cos(yaw);
  for (const t of POINTS)
    for (const u of abs(t) > 1.8 ? [0] : [-0.4, 0.4]) {
      const a = x + s * t * half + c * u,
        b = z + c * t * half - s * u;
      if (reedAt(a, b) || landAt(a, b) > WATER + (abs(t) > 1.3 ? 0.13 : 0.03)) return [a, b];
      if (a > JETTY.x1 - 0.1 && b > JETTY.z - JETTY.w / 2 - 0.1 && b < JETTY.z + JETTY.w / 2 + 0.1)
        return [a, b, a < JETTY.x1 + 0.3 ? (b - JETTY.z) / (JETTY.w / 2 + 0.1) : 0];
    }
  return null;
}
/** where one may get off beside it: the landing stage, then sand and shallow water, the nearest to the bow first */
export function ashore(s, free) {
  const n = sin(s.yaw),
    c = cos(s.yaw),
    at = (u, t) => [s.x + n * t + c * u, s.z + c * t - n * u];
  for (const [u, t] of [
    [0, 2.9],
    [1, 0.8],
    [-1, 0.8],
    [1, -0.6],
    [-1, -0.6],
    [0.7, 2.2],
    [-0.7, 2.2],
    [1.7, 0.4],
    [-1.7, 0.4],
    [0, -2.9],
    [0, 3.6],
  ]) {
    // prettier-ignore
    const [x, z] = at(u, t),
      jetty = x > JETTY.x1 + 0.25 && x < JETTY.x0 && abs(z - JETTY.z) < JETTY.w / 2 - 0.25,
      y = jetty ? JETTY.y : landAt(x, z);
    // Sandbars in midstream aren't landings. Never strand a rider on one.
    if (reedAt(x, z) || (!jetty && (y < WATER - 0.2 || min(shoreE(z) - x, x - shoreW(z)) > 1.9))) continue;
    if (!free || free(x, y, z)) return [x, y + 0.02, z, s.yaw];
  }
  return null;
}
/** one boat, one step. s: where it is, h: the hands, pull: 0..1 the paddle is in the water, stops: rounds it may not go through */
export function swim(s, h, dt, pull, stops, half = 1) {
  const n = sin(s.yaw),
    c = cos(s.yaw);
  let v = s.vx * n + s.vz * c, // ahead
    u = s.vx * c - s.vz * n; // to its left
  const mz = h.mz,
    mx = h.mx,
    work = pull * (1 - FEEL.rest) + FEEL.rest,
    hard = (h.sprint ? 1.25 : 1) * (s.boost > 0 ? 2.8 : 1);
  s.boost = max(0, (s.boost || 0) - dt);
  v += (mz > 0 ? mz * FEEL.push * hard : mz * FEEL.back) * work * dt;
  // turning costs a little of the way one has
  // A steering stroke braces the paddle right away, even between forward
  // strokes. Letting go arrests the turn without killing forward glide.
  const rudder = -mx * FEEL.turn * (mz < -0.1 ? -0.72 : 1) * (0.8 + 0.16 * min(2.5, abs(v)));
  s.spin = damp(s.spin || 0, rudder, FEEL.spin, dt);
  v -= (FEEL.drag * v + FEEL.drag2 * v * abs(v) + 0.12 * abs(s.spin) * v) * dt;
  u *= exp(-FEEL.side * dt);
  // the ground under it: sand holds, and lifts the end that is on it
  let lift = 0,
    tip = 0,
    hold = 0;
  for (const t of POINTS) {
    const g = landAt(s.x + n * t * half, s.z + c * t * half) - (WATER - FEEL.draft);
    if (g > 0) (hold = max(hold, min(1, g / 0.12))), (lift = max(lift, g)), (tip += sign(t) * g * 0.5); // prettier-ignore
  }
  const grip = exp(-FEEL.sand * hold * (abs(mz) > 0.1 ? 0.45 : 1) * dt);
  v *= grip;
  s.spin *= exp(-hold * 1.5 * dt);
  // The current bends the line towards the sandbars, strongest mid-channel.
  // Slack water at the landings lets a boat stay wherever it's been left.
  const stream = min(1, max(0, (min(s.x - shoreW(s.z), shoreE(s.z) - s.x) - 6) / 9)),
    drift = hold > 0.2 || abs(v) + abs(mz) < 0.02 ? 0 : stream * 0.84;
  s.vx = v * n + u * c;
  s.vz = v * c - u * n + drift * dt;
  let hit = 0;
  const was = stuck(s.x, s.z, s.yaw, half),
    yaw = s.yaw + s.spin * dt;
  const at = stuck(s.x, s.z, yaw, half);
  if (!at || was) s.yaw = yaw;
  else {
    // an end sits on something: push off from it with the paddle, then it turns
    const dx = s.x - at[0],
      dz = s.z - at[1],
      l = hypot(dx, dz) || 1,
      k = (0.25 + 0.75 * abs(mx)) * dt;
    if (!stuck(s.x + (dx / l) * k, s.z + (dz / l) * k, s.yaw, half))
      ((s.x += (dx / l) * k), (s.z += (dz / l) * k), (s.spin *= 0.9));
    else s.spin *= -0.25;
  }
  const x = s.x + s.vx * dt,
    z = s.z + s.vz * dt,
    bad = stuck(x, z, s.yaw, half);
  if (!bad) ((s.x = x), (s.z = z));
  else {
    // slide along what is in the way, lose most of the speed, drift off it
    hit = min(1, hypot(s.vx, s.vz) / 1.2);
    if (!stuck(x, s.z, s.yaw, half)) ((s.x = x), (s.vz *= -0.15), (s.vx *= 0.9));
    else if (!stuck(s.x, z, s.yaw, half)) ((s.z = z), (s.vx *= -0.15), (s.vz *= 0.9));
    else ((s.vx *= -0.2), (s.vz *= -0.2));
    // the round posts at the head of the landing stage: right in the middle one lies there and gets off, nearer the edge the bow glances off and goes by
    const by = bad[2] && abs(bad[2]) > 0.25 ? sign(bad[2]) : 0,
      dx = by ? -0.3 : s.x - bad[0],
      dz = by ? by * (1 + abs(mz)) : s.z - bad[1],
      l = by ? 1 : hypot(dx, dz) || 1,
      a = s.x + (dx / l) * 0.35 * dt,
      b = s.z + (dz / l) * 0.35 * dt;
    if (was || !stuck(a, b, s.yaw, half)) ((s.x = a), (s.z = b));
    // the end that touches gives way: so one always comes free again
    s.spin +=
      sign((bad[0] - s.x) * c - (bad[1] - s.z) * n) *
      -sign((bad[0] - s.x) * n + (bad[1] - s.z) * c) *
      0.5 *
      dt *
      min(1, abs(mz) + 0.3);
  }
  // others in the water: soft, both ends
  for (const q of stops)
    for (const t of [1.5, 0, -1.5]) {
      if (q.own === s) continue;
      const a = s.x + sin(s.yaw) * t * half,
        b = s.z + cos(s.yaw) * t * half,
        dx = a - q.x,
        dz = b - q.z,
        l = hypot(dx, dz) || 1,
        w = q.r + 0.5 - l;
      if (w > 0 && !stuck(s.x + (dx / l) * w * 0.3, s.z + (dz / l) * w * 0.3, s.yaw, half)) {
        s.x += (dx / l) * w * 0.3;
        s.z += (dz / l) * w * 0.3;
        const k = min(0, (s.vx * dx + s.vz * dz) / l);
        ((s.vx -= (dx / l) * k * 1.2), (s.vz -= (dz / l) * k * 1.2));
        hit = max(hit, min(1, -k));
      }
    }
  // wedged between two things: whoever keeps paddling comes free, slowly, towards the middle of the river
  const slow = hypot(s.x - s.ox, s.z - s.oz) < 0.12 * dt && abs(s.spin) < 0.12;
  s.jam = abs(mz) + abs(mx) > 0.2 && slow ? (s.jam || 0) + dt : max(0, (s.jam || 0) - dt * 2);
  if (s.jam > 1.2) {
    const m = (shoreE(s.z) + shoreW(s.z)) / 2 - s.x;
    s.x += sign(m) * 0.5 * dt;
    s.jam = 1.6;
    if (landAt(s.x, s.z) < WATER - 0.3) s.jam = 0;
  }
  s.ox = s.x;
  s.oz = s.z;
  s.v = s.vx * sin(s.yaw) + s.vz * cos(s.yaw);
  if (hit > 0.35) s.boost = 0;
  rock(s, dt, { lift, tip, hold, hit, mz, mx, pull });
  return hit;
}
/** how it lies in the water: springs for both ways it can lean, and slow waves */
export function rock(s, dt, o = {}) {
  s.t = (s.t || 0) + dt;
  const d = min(dt, 0.034),
    { lift = 0, tip = 0, hold = 0, hit = 0, mz = 0, mx = 0, pull = 0 } = o,
    wave = 1 - 0.85 * hold,
    // it leans out of a turn, and to the side where the paddle is
    wr =
      wave * (0.016 * sin(s.t * 1.15 + s.x) + 0.009 * sin(s.t * 2.3)) +
      (s.spin || 0) * min(2.5, abs(s.v || 0)) * -0.05 +
      pull * (s.with?.side || 1) * 0.045 * (abs(mz) + abs(mx) > 0.1 ? 1 : 0),
    wp = tip * 0.55 + wave * 0.008 * sin(s.t * 0.9 + s.z) + mz * pull * 0.02;
  s.rv =
    (s.rv || 0) +
    (-FEEL.rock * ((s.roll || 0) - wr) - FEEL.calm * 2 * (s.rv || 0)) * d +
    hit * 0.5 * (s.t % 0.2 < 0.1 ? 1 : -1) * d * 6;
  s.roll = max(-0.2, min(0.2, (s.roll || 0) + s.rv * d));
  s.pv = (s.pv || 0) + (-FEEL.rock * 1.6 * ((s.pitch || 0) - wp) - FEEL.calm * 3 * (s.pv || 0)) * d;
  s.pitch = max(-0.12, min(0.16, (s.pitch || 0) + s.pv * d));
  s.y = damp(s.y, WATER + lift * 0.45 + wave * 0.012 * sin(s.t * 1.5 + s.x * 0.7), 8, dt);
}
const Q = -PI / 2;
/** id, name on the bow, colours, where it waits in Namibia and in Angola. The first is the one at the landing stage */
const FLEET = [
  { id: 'slowly', c: C.teal, c2: C.sun, e: [-4.5, -0.16, Q], w: [-56.5, 0.6, -Q] },
  { id: 'lumela', c: C.cream, c2: C.teal, dot: C.red, e: [-3.6, 3.16, Q], w: [-56.6, -1.4, -Q] },
  { id: 'patience', dug: 1, e: [-4.0, -6.3, PI / 2 - 0.12], w: [-56.7, 2.6, -Q] },
  { id: 'bomdia', c: C.red, c2: C.cream, c3: C.sun, e: [-2.0, 5.0, PI / 2 + 0.1], w: [-56.7, -3.4, -Q] },
  { id: 'devagar', dug: 1, c2: C.red, e: [-3.7, -7.5, PI / 2 + 0.1], w: [-56.5, 4.5, -Q], there: 1 },
]; // prettier-ignore
export const SEATS = [[0, 0.02, -1.28], [0, 0.02, 0.02], [0, 0.02, 1.12]]; // prettier-ignore
/** they lie on what they touch: the height and lean a boat has there */
export function settle(x, z, yaw) {
  const s = { x, z, y: WATER, yaw, vx: 0, vz: 0, spin: 0, roll: 0, pitch: 0 };
  for (let i = 0; i < 90; i++) swim(s, { mx: 0, mz: 0 }, 1 / 60, 0, []);
  return s;
}
export function afloat(L, W, H) {
  const list = [],
    rounds = [],
    near = [],
    still = { mx: 0, mz: 0 };
  FLEET.forEach((f, i) => {
    const half = f.dug ? 0.87 : 1,
      wake = W.wake(i),
      own = [1.2, 0, -1.2].map(() => ({ x: 0, y: WATER, z: 0, r: 0.42, own: null })),
      home = (f.there ? [f.w, f.e] : [f.e, f.w]).map(
        ([x, z, yaw]) => ((x = settle(x, z, yaw)), [x.x, x.y, x.z, x.yaw]),
      );
    let pull = 0,
      beat = 0,
      last = { x: home[0][0], z: home[0][2] };
    const water = () => ((near.length = 0), near.push(...H.stops, ...rounds), near);
    const ride = L.ride('cuando.' + f.id, {
      at: home[0].slice(0, 3),
      yaw: home[0][3],
      docks: home,
      // The waiting fleet stays put when the player changes banks.
      localDock: true,
      words: f.there ? 'Paddle to Namibia' : 'Paddle to Angola',
      leave: 'Step ashore',
      draw: (out) => ((f.dug ? dugout : hull)(out, { c: f.c, c2: f.c2, c3: f.c3, dot: f.dot, name: f.id, seats: [-0.4, 0.7] }), paddle(out, [0.2, 0.09, 1.3], [0.28, 0.07, -0.75], C.plank3, 0.9)), // prettier-ignore
      pose: 'paddle',
      with: { power: 0, side: 1, water: -0.1 },
      seats: SEATS,
      far: 1.7,
      // Reach the bow, including from the shallow landing just beyond it.
      r: 3.7,
      solid: [[0, 1.3, 0.42], [0, 0, 0.5], [0, -1.3, 0.42]], // prettier-ignore
      off: (s) => ashore(s, (x, y, z) => !rounds.some((q) => q.own !== s && hypot(q.x - x, q.z - z) < 0.8)),
      on(s) {
        s.vx = s.vz = s.spin = s.boost = 0;
        // Push off facing open water. In particular, reboarding after a crossing
        // should never send the first stroke straight back onto the beach.
        const west = s.x < (shoreE(s.z) + shoreW(s.z)) / 2;
        if (!ride.seat) {
          if (sin(s.yaw) * (west ? 1 : -1) < 0) s.yaw += PI;
          ride.turned = L.secrets.screen.view.yaw = s.yaw;
          L.secrets.screen.view.pitch = -0.18;
          L.secrets.screen.view.snap();
        }
        pull = 0;
        s.rv = 0.5;
        L.play('board', [s.x, WATER, s.z], 9);
        const d = ride.doing;
        if (d)
          d.on = (what, v) => {
            if (what === 'in') (pull = 1), v && W.ring(v.x, v.z, 0.55, 1.5), L.play('stroke', [s.x, WATER, s.z], 9, 0.8); // prettier-ignore
            if (what === 'out') ((pull = 0), v && W.ring(v.x, v.z, 0.35, 1.2));
          };
      },
      step(s, h, dt) {
        const busy = abs(h.mz) + abs(h.mx) > 0.08;
        // a stroke on the left turns to the right. Straight ahead the side changes now and then
        beat += busy ? dt : 0;
        s.with.side = abs(h.mx) > 0.25 ? (h.mx > 0 ? 1 : -1) * (h.mz < -0.1 ? -1 : 1) : beat % 9 < 4.5 ? 1 : -1;
        s.with.power = damp(s.with.power || 0, busy ? min(1, 0.45 + abs(h.mz) * 0.55) : 0, 6, dt);
        const hit = swim(s, h, dt, busy ? pull : 0, water(), half);
        if (hit > 0.35 && !(s.bump > 0))
          ((s.bump = 0.7), L.play('bump', [s.x, WATER, s.z], 10, hit), W.ring(s.x, s.z, 1.6, 1.8));
        s.bump = max(0, (s.bump || 0) - dt);
      },
      idle(s, dt) {
        if (hypot(s.vx, s.vz) > 0.01 || abs(s.spin || 0) > 0.01) swim(s, still, dt, 0, water(), half);
        else rock(s, dt, ground(s, half));
        H.walkers(L.app?.screen);
      },
      done(s) {
        s.with.power = 0;
        L.play('board', [s.x, WATER, s.z], 9);
      },
    });
    const b = { f, ride, own, half };
    list.push(b);
    own.forEach((q) => ((q.own = ride.s), rounds.push(q)));
    // rounds for the others, the wake for whoever steers: you, or a friend
    L.each((dt) => {
      const { s } = ride,
        v = dt > 0 ? hypot(s.x - last.x, s.z - last.z) / dt : 0;
      if (!ride.on) ride.touch.words = ride.by ? 'Ride along' : s.x < -29 ? 'Paddle to Namibia' : 'Paddle to Angola';
      [1.3, 0, -1.3].forEach((t, k) => ((own[k].x = s.x + sin(s.yaw) * t), (own[k].z = s.z + cos(s.yaw) * t)));
      last.x = s.x;
      last.z = s.z;
      if (v < 9 && (v > 0.25 || b.v > 0.25)) {
        wake.put(s.x - sin(s.yaw) * 1.9 * half, s.z - cos(s.yaw) * 1.9 * half, s.yaw, (b.v = damp(b.v || 0, v, 4, dt)));
        L.hold('lap', [s.x, WATER, s.z], 9, min(1, v / 2.5));
        if ((b.far = (b.far || 0) + v * dt) > 1.5) ((b.far = 0), L.play('lap', [s.x, WATER, s.z], 8, min(1, v / 2.5)));
      }
    });
  });
  return { list, first: list[0].ride };
}
/** what the ground does to a boat that lies still */
function ground(s, half) {
  let lift = 0,
    tip = 0,
    hold = 0;
  for (const t of POINTS) {
    const g = landAt(s.x + sin(s.yaw) * t * half, s.z + cos(s.yaw) * t * half) - (WATER - FEEL.draft);
    if (g > 0) (hold = max(hold, min(1, g / 0.12))), (lift = max(lift, g)), (tip += sign(t) * g * 0.5); // prettier-ignore
  }
  G0.lift = lift;
  G0.tip = tip;
  G0.hold = hold;
  return G0;
}
const G0 = { lift: 0, tip: 0, hold: 0 };
