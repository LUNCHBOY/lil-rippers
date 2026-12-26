// The quickest line through the chute is the blue ice. Soft snow scrubs speed smoothly.
// The race and the visible ice sheet use the same curved cross-sections.
import { ground, clamp, smooth } from './beds.js';
const { abs, min, max, sin, cos, atan2, exp, hypot } = Math;
export const START = [-25.3, 31, 17.5, Math.PI / 2],
  FINISH = 39,
  LIMIT = 9.55; // the red sled's run, from the starting poles to the line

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
// A long teaching bend, a switchback, then a fork with two routes through the dip.
const ICE = [[0, 0], [2, 0], [5.5, 0.59], [10.2, -0.59], [14.6, 0.48],
  [19.7, -0.67], [23.3, 0.16], [26.7, 0.65], [31.3, -0.53], [35.3, -0.12], [39, 0.51]];
export function lane(d) {
  for (let i = 1; i < ICE.length; i++) {
    const [b, v] = ICE[i], [a, u] = ICE[i - 1];
    if (d <= b) return u + (v - u) * smooth((d - a) / (b - a));
  }
  return ICE.at(-1)[1];
}
export const half = (d) => d < 7 ? 0.44 - d * 0.019 : d < 24 ? 0.31 : 0.36;
export const fork = (d) => d >= 14.6 && d <= 23.3 ? 0.48 - 0.32 * smooth((d - 14.6) / 8.7) : null;
export function ice(d, side) {
  const alt = fork(d);
  const edge = min(abs(side - lane(d)) - half(d), alt === null ? Infinity : abs(side - alt) - 0.18);
  // The softer edge of the track still carries some speed.
  return 1 - smooth((edge + 0.09) / 0.18);
}
// The opponent has its own fixed run. No rubber banding when the player pulls ahead.
export const foxAt = (t) => {
  const k = min(1, t / LIMIT);
  return FINISH * k * (0.89 + 0.11 * k);
};
export class Slide {
  constructor() {
    this.d = this.side = this.turn = this.t = this.air = this.vy = this.fox = 0;
    this.speed = 1.5;
    this.grip = 1;
    this.p = point(0, 0);
    this.ahead = {};
    this.p.pitch = this.p.roll = 0;
  }
  get done() {
    return this.t >= LIMIT || this.d >= FINISH;
  }
  get won() {
    return this.d >= FINISH;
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
    // A cut starts and stops on the input frame. The sled carries its forward
    // momentum through a turn, over the jump and a little way into deep powder.
    this.turn = mx * (this.air ? 1.36 : 2.12);
    this.side = clamp(side + this.turn * dt, -1, 1);
    this.grip = ice(d, this.side);
    const drag = 0.55 * abs(mx);
    const pace = 1.82 + this.grip * 2.74 + 0.72 * grade + mz * (0.32 + 0.92 * this.grip) - drag;
    if (!this.air) this.speed += (pace - this.speed) * (1 - exp(-(this.grip < 0.5 ? 4.8 : 3.6) * dt));
    if (abs(this.side) === 1) this.turn = 0;
    this.d = min(FINISH, d + dt * this.speed / hypot(1, grade));
    this.t += dt;
    this.fox = foxAt(this.t);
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
  }
}
