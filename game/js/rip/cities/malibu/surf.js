// Surfing, without a picture: runs in node. The camera looks out to sea the whole time, so every push means the same from the first stroke to the
// last wave: up is out to sea and up the face, down is the beach and down the face, left and right are left and right.
//
//   launch(s, t)                    lie down on the board at the waterline
//   rideWave(s, hands, dt, t)       one step. false: back on the sand
//     s.phase   'paddle'  you pull yourself out, and white water pushes back   'turn'  round to the beach and up on your feet   'ride'
//     s.up      standing     s.ready  a wave is there: push down or jump to take it     s.stars  the next ones [{ x, u, air, dir }]
//     s.level   where on the face: 0 the lip, 1.3 the foot of it
import { wave, high, AHEAD } from './waves.js';
import { sandAt } from './ground.js';
const { abs, atan2, sin, cos, PI, exp, max, min, hypot, sign } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const ease = (v, to, k, dt) => to + (v - to) * exp(-k * dt);
const turned = (a) => atan2(sin(a), cos(a));
export const GOAL = 5;
export const DOCKS = [5.45, 10.33, 13.4].map((x, i) => [x, -0.04, -12.54, PI + (i === 1 ? -1.05 : 0.94)]);
export const ashore = ([x]) => [x, sandAt(x, -10.75), -10.75, PI];
/** from here on out a wave can be caught, and between these two x the ride goes on */
export const LINE = -23.5;
const ROOM = [-7.2, 22.6],
  STROKE = 3.3, // metres a second, lying down
  CRUISE = 3.3, // and standing
  UP = 0.9, // seconds to turn round and stand up
  BREAK = 0.885, // so far on its way a wave has nothing left to give
  JUMP = 0.8,
  GAP = 5.2, // metres from star to star
  // low, high, low, over the lip: nobody has to think about it, the line itself is a good ride
  PLAN = [1.16, 0.2, 1.16, 'air', 0.2, 1.16, 0.2, 'air'];
const crest = [];

export function launch(s) {
  Object.assign(s, { phase: 'paddle', up: false, ready: false, k: -1, out: false, kept: false, elapsed: 0, px: 0, pz: 0, hits: 0, tricks: 0, rides: 0, level: 0.7, dir: 1, rush: 0, boost: 0, air: 0, lift: 0, land: 0, spinning: 0, cut: 0, held: true, stars: [], n: 0, straight: s.yaw, nod: 0 }); // prettier-ignore
}

/** the wave that can be had right here: its number, or -1. s.due: metres until one arrives */
function swell(s, t) {
  let best = -1;
  s.due = 99;
  for (let k = 0; k < 3; k++) {
    const [c, h, f] = wave(s.x, k, t, crest),
      gap = s.z - c;
    if (gap > -1.4 && gap < s.due && f < 0.55) s.due = gap;
    if (h > 0.6 && f > 0.16 && f < 0.55 && gap > -1.4 && gap < 3.2) best = k;
  }
  return best;
}

// Support the hull at both ends. A straight deck spans the trough, picks up
// the slope of the face and clears the crest even with a little bank.
function float(s, t, dt) {
  const n = sin(s.yaw),
    c = cos(s.yaw),
    sample = (d) => high(s.x + n * d, s.z + c * d, t),
    bow = sample(0.92),
    stern = sample(-0.92),
    mid = sample(0),
    slope = clamp(atan2(bow - stern, 1.84), -0.42, 0.42),
    kick = s.air > 0 ? 0.37 * ((s.air / JUMP) * 2 - 1) : 0;
  s.pitch = ease(s.pitch, slope + (s.up ? 0.055 : 0.03) + kick, 13, dt);
  const tilt = sin(s.pitch);
  s.y = max(mid, bow - 0.92 * tilt, stern + 0.92 * tilt, sandAt(s.x, s.z)) + 0.056 + s.lift;
}

function paddle(s, h, tap, dt, t) {
  const pull = min(1, hypot(h.mx, h.mz)),
    k = s.z < LINE ? swell(s, t) : ((s.due = 99), -1);
  let vx = h.mx * STROKE,
    vz = -h.mz * STROKE;
  s.ready = k >= 0;
  // out there pushing down means: the next one is mine. The board waits for it
  if (s.z < LINE && s.due < 9 && vz > 0) vz = min(vz, 0.1);
  s.px = ease(s.px, vx, 2.6, dt);
  s.pz = ease(s.pz, vz, 2.6, dt);
  // white water shoves, never harder than one can paddle
  let shove = 0;
  for (let j = 0; j < 3; j++) {
    const [c, all, , broken] = wave(s.x, j, t, crest),
      r = (s.z - c) / 1.25;
    shove = max(shove, broken * min(1.6, all * 1.2) * exp(-r * r));
  }
  s.shove = shove;
  s.x = clamp(s.x + s.px * dt, ROOM[0], ROOM[1]);
  s.z = clamp(s.z + (s.pz + shove) * dt, -35.5, -12.4);
  if (s.z < -15.5) s.out = true;
  const was = s.yaw;
  if (pull > 0.15) s.yaw += turned(atan2(h.mx, -h.mz) - s.yaw) * (1 - exp(-3.4 * dt));
  const rate = (s.yaw - was) / dt;
  s.roll = ease(s.roll, clamp(-0.09 * rate, -0.2, 0.2) + 0.03 * sin(t * 1.9), 6, dt);
  s.with.power = s.due < 9 && h.mz < -0.2 ? 0.25 : pull;
  s.with.lean = clamp(rate * 0.4, -1, 1);
  if (k >= 0 && (tap || h.mz < -0.3 || (cos(s.yaw) > 0.3 && s.z - wave(s.x, k, t, crest)[0] < 0.7))) {
    const c = wave(s.x, k, t, crest)[0],
      room = s.x < (ROOM[0] + ROOM[1]) / 2 ? 1 : -1;
    Object.assign(s, { phase: 'turn', k, elapsed: 0, off: s.z - c, hits: 0, tricks: 0, stars: [], n: 0, ready: false, dir: abs(h.mx) > 0.3 ? sign(h.mx) : room }); // prettier-ignore
  }
  // Back in the shallows and pushing for the beach: that was it. A push left over from the wave does not count.
  if (h.mz > -0.2) s.kept = false;
  return !(s.out && !s.kept && s.z > -13.2 && h.mz < -0.3);
}

function turn(s, h, dt, t) {
  if (abs(h.mx) > 0.3) s.dir = sign(h.mx);
  const u = min(1, s.elapsed / UP),
    go = u * u * (3 - 2 * u);
  s.px = ease(s.px, 0.9 * s.dir * go, 4, dt);
  s.x = clamp(s.x + s.px * dt, ROOM[0], ROOM[1]);
  const [c, all] = wave(s.x, s.k, t, crest);
  s.level = 0.75;
  s.z = c + s.off + (s.level * AHEAD(all) - s.off) * go;
  // round over the side they want to go to, so that nobody ends up the other way
  const to = s.dir * 0.5,
    d = turned(to - s.yaw);
  s.yaw += d * (1 - exp(-(3 + 5 * go) * dt));
  s.roll = ease(s.roll, 0, 6, dt);
  s.up = u > 0.5;
  s.with.power = 1.4;
  s.with.low = 1;
  s.with.lean = 0;
  if (u >= 1) (s.phase = 'ride'), (s.vx = s.dir * 1.4), (s.elapsed = 0), line(s);
}

/** the line of stars always goes on ahead of you, and turns back where the bay ends */
function line(s) {
  while (s.stars.length < 2) {
    const last = s.stars.at(-1);
    let dir = last ? last.dir : s.dir,
      from = last ? last.x : s.x - s.dir * 1.2,
      x = from + dir * GAP;
    if (x < ROOM[0] + 1.6 || x > ROOM[1] - 1.6) x = from + (dir = -dir) * GAP;
    const u = PLAN[s.n++ % PLAN.length];
    s.stars.push({ x, dir, air: u === 'air', u: u === 'air' ? 0.35 : u });
  }
}

function ride(s, h, tap, dt, t) {
  const push = abs(h.mx) > 0.15,
    wall = s.x > ROOM[1] - 0.6 ? -1 : s.x < ROOM[0] + 0.6 ? 1 : 0;
  if (push) s.dir = sign(h.mx);
  if (wall) s.dir = wall;
  // up and down the face. Hands off: the middle of it, and nothing can go wrong there
  const was = s.level;
  s.level = ease(s.level, clamp(0.68 - 0.64 * h.mz, 0.04, 1.3), s.air ? 1.5 : 4.4, dt);
  const fall = (s.level - was) / dt;
  // dropping gives speed, and it lasts for a while
  s.rush = ease(s.rush, clamp(fall * 0.8, -0.5, 1.7), fall > 0.3 ? 5 : 0.9, dt);
  const fast = CRUISE + s.rush + (s.boost > 0 ? 0.7 : 0),
    to = s.dir * fast * (push && !wall ? 0.75 + 0.25 * abs(h.mx) : 0.82);
  s.vx = ease(s.vx, to, s.air ? 1.4 : 3.8, dt);
  s.x = clamp(s.x + s.vx * dt, ROOM[0] - 0.6, ROOM[1] + 0.6);
  const [c, all, f] = wave(s.x, s.k, t, crest);
  s.z = c + s.level * AHEAD(all);
  // the nose goes where the board goes: round by the beach in a turn, up to the lip and down again
  const ahead = max(1.15 + 1.5 * fall, -0.5 * abs(s.vx)),
    d = turned(atan2(s.vx, ahead) - s.yaw) * (1 - exp(-10 * dt)),
    rate = d / dt;
  s.yaw += d;
  // the deck lies on the slope and leans into the turn
  const side = (q) => high(s.x + cos(s.yaw) * q, s.z - sin(s.yaw) * q, t),
    bank = atan2(side(0.4) - side(-0.4), 0.8);
  s.roll = ease(s.roll, clamp(0.45 * bank - 0.11 * rate, -0.5, 0.5), 9, dt);
  if (abs(rate) > 2.4 && !s.cut && !s.air) s.cut = 0.42;
  if (tap && !s.air && !s.land) {
    s.air = JUMP;
    // off the lip it goes all the way round
    s.tall = s.level < 0.45 ? 1.5 : 1.15;
    s.spinning = s.level < 0.45 ? s.dir : 0;
  }
  line(s);
  const q = s.stars[0];
  if (abs(q.x - s.x) < 1.15 && (q.air ? s.lift > 0.3 : abs(s.level - q.u) < 0.44 && s.lift < 0.9)) {
    s.hits++;
    s.boost = 0.6;
    s.stars.shift();
  } else if ((s.x - q.x) * q.dir > 1.3) s.stars.shift();
  else if (q.dir !== s.dir && (s.x - q.x) * q.dir < -GAP - 1.5) s.stars = [];
  line(s);
  s.with.lean = clamp(rate * 0.22, -1, 1);
  s.with.trim = h.mz * 0.5;
  s.with.low = clamp(0.3 + 0.16 * abs(rate) + (s.land || s.air ? 0.5 : 0), 0.06, 1);
  // the wave has run out, or a long pause has moved the sea on
  if (!s.air && (f >= BREAK || f < 0.14)) {
    Object.assign(s, { phase: 'paddle', up: false, k: -1, px: s.vx * 0.5, pz: 0.7, stars: [], elapsed: 0, kept: true });
    s.rides++;
  }
}

export function rideWave(s, h, dt, t) {
  const tap = h.jump && !s.held,
    [x, z] = [s.x, s.z];
  s.held = h.jump;
  if (s.spinning) s.yaw = s.straight;
  s.elapsed += dt;
  for (const k of ['boost', 'land', 'cut']) s[k] = max(0, s[k] - dt);
  let on = true;
  if (s.phase === 'paddle') on = paddle(s, h, tap, dt, t);
  else if (s.phase === 'turn') turn(s, h, dt, t);
  else ride(s, h, tap, dt, t);
  if (s.air > 0) {
    s.air = max(0, s.air - dt);
    const u = s.air / JUMP;
    s.lift = 4 * s.tall * u * (1 - u);
    if (!s.air) {
      s.land = 0.24;
      if (s.spinning) s.tricks++;
      s.spinning = 0;
    }
  }
  // Keep the way it goes separate from a full turn in the air.
  s.straight = s.yaw;
  if (s.spinning) {
    const u = 1 - s.air / JUMP;
    s.yaw += s.spinning * 2 * PI * u * u * (3 - 2 * u);
  }
  if (s.phase !== 'ride') s.vx = (s.x - x) / dt;
  s.vz = (s.z - z) / dt;
  float(s, t, dt);
  return on;
}
