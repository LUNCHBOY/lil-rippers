// The board rides the same moving crests drawn by sea.js. One line of stars
// takes a couple of cutbacks and two jumps. Choose another board to change direction.
import { wave, high, step } from './waves.js';
import { sandAt } from './ground.js';
const { abs, atan2, sin, cos, PI, exp, max, min } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const ease = (v, to, k, dt) => to + (v - to) * exp(-k * dt);
const turn = (v, to, k, dt) => v + atan2(sin(to - v), cos(to - v)) * (1 - exp(-k * dt));
const OUT = 2.95,
  BREAK = 0.885,
  JUMP = 0.76;
const DOTS = [3.55, 7.95, 3.35, -1.25, -5.85];
export const GOAL = DOTS.length;
export const DOCKS = [5.45, 10.33, 13.4].map((x, i) => [x, -0.04, -12.54, PI + (i === 1 ? -1.05 : 0.94)]);
export const ashore = ([x]) => [x, sandAt(x, -10.75), -10.75, PI];
const crest = [];

// Select an incoming set with at least six seconds left when the board gets there.
// Track its advancing edge, so a higher crest or a cutback really lifts the deck.
export function launch(s, t, relaunch = false) {
  let k = 0;
  while (k < 2) {
    const f = wave(s.x, k, t + OUT, crest)[2];
    if (f >= 0.27 && f < 0.27 + 1 / 3) break;
    k++;
  }
  Object.assign(s, {
    phase: 'launch',
    elapsed: 0,
    k,
    relaunch,
    fromX: s.x,
    fromZ: s.z,
    fromYaw: s.yaw,
    air: 0,
    lift: 0,
    held: false,
    hits: 0,
    tricks: 0,
    spinning: 0,
    boost: 0,
    land: 0,
    steer: 0,
    trim: 0,
    origin: s.x,
    dir: 1,
  });
}

export const needsAir = (s) => s.hits === 2 || s.hits === 4;
export const target = (s) => (s.hits < GOAL ? s.origin + s.dir * DOTS[s.hits] : s.x);

// Support the hull at both ends. A straight deck spans the trough, picks up
// the slope of the face and clears the crest even with a little bank.
function float(s, t, dt) {
  const n = sin(s.yaw),
    c = cos(s.yaw),
    sample = (d) => high(s.x + n * d, s.z + c * d, t),
    bow = sample(0.92),
    stern = sample(-0.92),
    mid = sample(0);
  const slope = clamp(atan2(bow - stern, 1.84), -0.37, 0.37),
    kick = s.air > 0 ? 0.37 * ((s.air / JUMP) * 2 - 1) : 0;
  s.pitch = ease(s.pitch, slope + 0.055 + kick, 13, dt);
  const tilt = sin(s.pitch);
  s.y = max(mid, bow - 0.92 * tilt, stern + 0.92 * tilt, sandAt(s.x, s.z)) + 0.056 + s.lift;
}

// Forward leans into the face and gives speed. Pull back to check a turn.
// Left and right stay relative to the shore-facing camera through a cutback.
export function rideWave(s, h, dt, t, dock) {
  const tap = h.jump && !s.held;
  s.held = h.jump;
  const oldX = s.x,
    oldZ = s.z;
  if (s.spinning) s.yaw = s.straight;
  s.elapsed += dt;
  s.boost = max(0, s.boost - dt);
  s.land = max(0, s.land - dt);
  s.trim = ease(s.trim, h.mz, 7, dt);
  if (s.phase === 'launch') {
    const u = s.elapsed / OUT,
      x = clamp(dock[0] + h.mx * 3.7, 1, 14.5);
    s.x = ease(s.x, s.fromX + (x - s.fromX) * step(0, 0.7, u), 4, dt);
    const c = wave(s.x, s.k, t, crest)[0];
    const go = step(0, 1, u);
    s.z = s.fromZ + go * (c + 0.12 - s.fromZ);
    s.steer = h.mx * (1 - step(0.38, 0.7, u));
    s.look = PI * (1 - step(0.46, 1, u)) * (s.relaunch ? step(0, 0.4, u) : 1);
    s.yaw = s.look - 0.45 * s.steer + (s.fromYaw - (s.relaunch ? 0 : PI)) * (1 - step(0, 0.3, u));
    s.roll = 0.27 * sin(s.look) - 0.14 * s.steer;
    if (u >= 1) {
      s.phase = 'ride';
      s.elapsed = 0;
      s.origin = s.x;
      s.dir = s.x < 7.9 ? 1 : -1;
      s.vx = 0;
    }
  } else if (s.phase === 'ride') {
    const strength = 5.65 + 1.55 * s.trim + (s.boost > 0 ? 0.85 : 0);
    s.steer = ease(s.steer, h.mx, s.air > 0 ? 5 : 11, dt);
    s.vx = ease(s.vx, -s.steer * strength, 8, dt);
    s.x = clamp(s.x + s.vx * dt, -7.85, 23.5);
    const [z, , f] = wave(s.x, s.k, t, crest);
    if (f >= BREAK || f < 0.25) {
      // Also land safely if a long pause advanced the sea to another set.
      s.phase = 'glide';
      s.elapsed = 0;
      s.fromX = s.x;
      s.fromZ = s.z;
    } else {
      s.z = z + 0.14 + 0.14 * s.trim + 0.07 * sin(3 * s.elapsed);
      s.yaw = turn(s.yaw, atan2(s.vx, 1.25), 7, dt);
      s.look = 0.34 * atan2(s.vx, 2.1);
      s.roll = ease(s.roll, -0.27 * s.steer + 0.065 * sin(t * 4), 9, dt);
      if (tap && !s.air && !s.land) {
        s.air = JUMP;
        // After clearing the course a hard turn off the lip becomes a 360.
        s.spinning = s.hits === GOAL && abs(h.mx) > 0.45 ? -Math.sign(h.mx) : 0;
      }
      if (s.hits < GOAL && abs(target(s) - s.x) < 1.02 && (!needsAir(s) || s.lift > 0.26)) {
        s.hits++;
        s.boost = 0.64;
      }
    }
  } else {
    // Whitewater brings you and the board back to the launch. Jump once more
    // here to take the next wave without having to leave your board.
    const u = s.elapsed / 2.3,
      go = step(0, 1, u);
    s.x = s.fromX + (dock[0] - s.fromX) * go;
    s.z = s.fromZ + (dock[2] - s.fromZ) * go;
    s.look = 0;
    s.yaw = turn(s.yaw, atan2((s.x - oldX) / dt, 1.4), 6, dt);
    s.roll = ease(s.roll, 0, 5, dt);
    s.steer = 0;
    if (u >= 1) return false;
    if (tap && s.elapsed > 0.4 && !s.air) {
      launch(s, t, true);
      s.held = true;
    }
  }
  if (s.air > 0) {
    s.air = max(0, s.air - dt);
    const u = s.air / JUMP;
    s.lift = 4.6 * u * (1 - u);
    if (!s.air) {
      s.land = 0.22;
      if (s.spinning) s.tricks++;
      s.spinning = 0;
    }
  }
  // Keep the normal steering angle separate from a full turn in the air.
  s.straight = s.yaw;
  if (s.spinning) s.yaw += s.spinning * 2 * PI * step(1, 0, s.air / JUMP);
  s.vx = (s.x - oldX) / dt;
  s.vz = (s.z - oldZ) / dt;
  s.with.lean = s.steer;
  s.with.trim = s.trim;
  s.with.low = clamp(
    0.24 + 0.6 * abs(s.steer) + 0.3 * s.trim + (s.land > 0 || s.air > 0 || s.phase === 'launch' ? 0.55 : 0),
    0.06,
    1,
  );
  float(s, t, dt);
}
