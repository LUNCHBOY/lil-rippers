// The old snow is a winding half-pipe. Distance along the chute and lean across it are independent:
// pushing ahead trades steering time for speed. The same cross-sections place the flags and judge a pass.
import { ground, clamp, smooth } from './beds.js';
const { abs, min, max, sin, cos, atan2, exp, hypot } = Math;
export const START = [-25.3, 31, 17.5, Math.PI / 2],
  FINISH = 39,
  LIMIT = 9,
  NEED = 7;

// Metres along, x, z. Follow the steep field, swing left by the lake, then launch off the lip in the gully.
const BANKS = [[0, START[0], START[2]], [9, -16.3, 17.4], [20, -5.3, 16.85], [23.2, -2.15, 16.25], [25.3, -0.65, 14.8], [29, 2.5, 13.0], [32, 5.0, 11.51], [39, 11.0, 8.1]]; // prettier-ignore
function at(d, k) {
  let i = 1;
  while (i < BANKS.length - 1 && BANKS[i][0] < d) i++;
  const a = BANKS[i - 1], b = BANKS[i], p = BANKS[i - 2] || a, n = BANKS[i + 1] || b;
  const l = b[0] - a[0], t = clamp((d - a[0]) / l, 0, 1);
  return a[k] + (b[k] - a[k]) * smooth(t)
    + l * t * (1 - t) * ((1 - t) * (b[k] - p[k]) / (b[0] - p[0]) - t * (n[k] - a[k]) / (n[0] - a[0]));
}
function width(d) {
  return 2.16 - 1.04 * smooth((d - 20) / 5);
}
export function point(d, side, p = {}) {
  const yaw = atan2(at(d + 0.3, 1) - at(d - 0.3, 1), at(d + 0.3, 2) - at(d - 0.3, 2));
  p.x = at(d, 1) - cos(yaw) * width(d) * side;
  p.z = at(d, 2) + sin(yaw) * width(d) * side;
  p.y = ground(p.x, p.z);
  p.yaw = yaw;
  return p;
}
export const FLAGS = [
  [3.25, 0.51, 0.36],
  [8.05, -0.56, 0.31],
  [14.1, 0.61, 0.29],
  [18.45, -0.59, 0.29],
  [22.2, -0.04, 0.28],
  [26.8, 0.6, 0.37],
  [31.3, -0.14, 0.4],
  [38.1, -0.56, 0.39],
].map(([d, side, half]) => ({ d, side, half, radius: half * width(d), ...point(d, side) }));

export class Slide {
  constructor(random) {
    // Keep the opening and the jump in place. The middle bends change on each run.
    this.flags = random ? FLAGS.map((g, i) => {
      const side = i === 0 || i === 7 ? g.side : g.side + (random() - 0.5) * (i === 4 ? 0.86 : 0.25);
      return { ...g, side, ...point(g.d, side) };
    }) : FLAGS;
    this.d = this.side = this.turn = this.t = this.i = this.made = this.air = this.vy = 0;
    this.speed = 1.5;
    this.p = point(0, 0);
    this.ahead = {};
    this.p.pitch = this.p.roll = 0;
  }
  get done() {
    return this.t >= LIMIT || this.d >= FINISH || this.i - this.made > FLAGS.length - NEED;
  }
  get won() {
    return this.d >= FINISH && this.made >= NEED && this.t <= LIMIT;
  }
  step(dt, mx, mz) {
    while (dt > 1e-9 && !this.done) {
      const slice = min(dt, 1 / 60, LIMIT - this.t);
      this.move(slice, mx, mz);
      dt -= slice;
    }
  }
  move(dt, mx, mz) {
    const { p, d, side } = this,
      { x, y, z } = p,
      ahead = point(d + 0.9, side, this.ahead),
      grade = clamp((y - this.air - ahead.y) / 0.9, -0.3, 1.6);
    // Gravity builds speed on the steeps. Leaning takes a moment, especially in the air.
    this.speed += (3.7 + 1.35 * grade + mz * 2.45 - this.speed) * (1 - exp(-2.8 * dt));
    // Tucking makes it harder to carve. Lift the accelerator before a tight switchback.
    this.turn += (mx * (2.35 - 1.48 * max(0, mz)) - this.turn) * (1 - exp(-(this.air > 0 ? 3.4 : 6) * dt));
    this.side = clamp(side + this.turn * dt, -1, 1);
    if (abs(this.side) === 1) this.turn = 0;
    this.d = min(FINISH, d + dt * this.speed / hypot(1, grade));
    this.t += dt;
    point(this.d, this.side, p);
    // The small cliff just below the flags launches even a slow rider. Gravity brings them back to the actual slope.
    if (d < 31.65 && this.d >= 31.65) this.vy = 1.1;
    if (this.vy || this.air) {
      this.vy -= 15 * dt;
      this.air = max(0, y + this.vy * dt - p.y);
      p.y += this.air;
      if (!this.air) this.vy = 0;
    }
    p.vx = (p.x - x) / dt;
    p.vz = (p.z - z) / dt;
    p.pitch += ((this.air ? -0.15 : -Math.atan(grade) * 0.72) - p.pitch) * (1 - exp(-12 * dt));
    p.roll = 0.045 * this.turn;
    p.yaw -= 0.12 * this.turn;
    const gate = this.flags[this.i];
    if (gate && this.d >= gate.d) {
      // Intersect the gate plane, so a last-second turn counts the same at 30 and 120 Hz.
      const cross = side + (this.side - side) * (gate.d - d) / (this.d - d);
      this.i++;
      if (abs(cross - gate.side) <= gate.half) this.made++;
      else this.speed *= 0.36;
    }
  }
}
