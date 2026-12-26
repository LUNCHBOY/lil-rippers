// Knock blue out of the chalk. The cursor is where a free roll stops.
// Aiming farther through a ball gives it a harder hit, with no change in calibration between shots.
import { PITCH } from './plan.js';
const { hypot, min, max, abs, sign, sqrt } = Math;
export const R = 0.126, SMALL = 0.085, RADIUS = 1.05, SHOTS = 4, BLUES = 3,
  BASE = 2.22, DRAG = 6.4;
const ball = (x, z, r = R) => ({ x, z, r, vx: 0, vz: 0, m: r === SMALL ? 0.45 : 1 });
export class Field {
  constructor(random = Math.random) {
    const side = random() < 0.5 ? -1 : 1;
    this.small = ball(0, 0, SMALL);
    this.his = [-1, 1].map(s => ball(s * (0.59 + 0.17 * random()), 0.2 + 0.22 * random()));
    this.his.push(ball(side * (0.31 + 0.12 * random()), -0.48 - random() * 0.15));
    this.mine = [];
    this.all = [this.small, ...this.his];
    this.hits = 0;
    this.x = 0;
    this.z = 0.85;
    this.moving = false;
  }
  get out() {
    return hypot(this.small.x, this.small.z) > RADIUS;
  }
  get over() {
    return !this.moving && (this.mine.length === SHOTS || this.out || this.points() === BLUES);
  }
  points() {
    return this.his.filter(b => hypot(b.x, b.z) > RADIUS).length;
  }
  aim(x, z, dt, dx = 0, dz = 0) {
    this.x = max(-1.94, min(1.94, this.x + x * dt * 1.78 + dx * 2.35));
    this.z = max(-2, min(1.65, this.z + z * dt * 1.78 + dz * 2.35));
  }
  throw() {
    if (this.mine.length === SHOTS || this.over) return;
    const b = ball(0, BASE), k = sqrt(2 * DRAG / hypot(this.x, this.z - BASE));
    b.vx = this.x * k;
    b.vz = (this.z - BASE) * k;
    this.mine.push(b);
    this.all.push(b);
    this.moving = true;
    return b;
  }
  step(dt) {
    // Subdivide so even the fastest throw can only travel a fraction of a ball per collision check.
    const steps = Math.ceil(dt * 240);
    for (let i = 0; i < steps && this.moving; i++) this.advance(dt / steps);
    return this.moving;
  }
  advance(dt) {
    const all = this.all;
    this.moving = false;
    for (const b of all) {
      const v = hypot(b.vx, b.vz);
      if (!v) continue;
      const w = max(0, v - DRAG * dt) / v, move = min(dt, v / DRAG) * (1 + w) / 2;
      b.x += b.vx * move;
      b.z += b.vz * move;
      b.vx *= w;
      b.vz *= w;
      this.moving ||= w > 0;
      const side = PITCH.w / 2 - 0.12 - b.r;
      if (abs(b.x) > side) (b.x = side * sign(b.x)), (b.vx *= -0.4);
      if (abs(b.z) > 2.55) (b.z = 2.55 * sign(b.z)), (b.vz *= -0.4);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z,
        d = hypot(dx, dz) || 1e-6, overlap = a.r + b.r - d;
      if (overlap <= 0) continue;
      const nx = dx / d, nz = dz / d, mass = a.m + b.m, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      a.x -= nx * overlap * b.m / mass;
      a.z -= nz * overlap * b.m / mass;
      b.x += nx * overlap * a.m / mass;
      b.z += nz * overlap * a.m / mass;
      if (v <= 0) continue;
      const q = (1.84 * v) / mass;
      a.vx -= q * b.m * nx;
      a.vz -= q * b.m * nz;
      b.vx += q * a.m * nx;
      b.vz += q * a.m * nz;
      if (v > 0.3) this.hits++, (this.contact = a);
    }
  }
}
