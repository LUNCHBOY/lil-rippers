// Boules on the square, the numbers only. Pure, runs in node: tests/city-marseille.test.mjs throws a few. boules.js draws it.
import { PITCH } from './plan.js';
import { PLAY } from './hidden.js';
const { sin, cos, PI, hypot, min, max, abs } = Math;
export const R = 0.085, // a ball, a little larger than life so that one sees it
  SMALL = 0.045;
const DRAG = 1.7, // metres a second lost every second on gravel
  NEAR = 1.6,
  FAR = 5.8;
export const FILL = 1.21, DOT = 0.25;
/** The ring marks first impact. Lob, drive and half-lob roll different distances on gravel. */
export const reach = (p) => NEAR + (FAR - NEAR) * p;
/** the pitch from above: x across, z along, both as in the place */
export class Field {
  constructor(rnd = Math.random) {
    const z = PLAY.z - 5 - rnd() * 1.1,
      // No straight-ahead free point. The jack always lands to one side of the centre line.
      side = 2 * rnd() - 1,
      x = PITCH.x + (side < 0 ? -1 : 1) * (0.75 + abs(side) * 0.25),
      a = PI + (rnd() - 0.5) * 2.28;
    this.small = { x, z, vx: 0, vz: 0, r: SMALL, m: 0.12 };
    /** Bachir's: one well placed, one a little long */
    this.his = [[0.49, a], [0.72, a + (a > PI ? -1.6 : 1.6)]].map(([d, t]) => ({ x: x + sin(t) * d, z: z + cos(t) * d, vx: 0, vz: 0, r: R, m: 1 })); // prettier-ignore
    this.rolls = rnd() < 0.5 ? [3, 9, 6] : [6, 3, 9];
    this.mine = [];
    this.fly = null;
    this.hits = 0;
  }
  get dots() {
    return this.rolls[this.mine.length];
  }
  /** p 0..1 how far, a: radians to the right */
  throw(p, a = 0) {
    const d = reach(p),
      long = 0.5 + d * 0.065,
      b = { x: PLAY.x, z: PLAY.z, vx: 0, vz: 0, r: R, m: 1 };
    this.fly = { b, t: 0, long, d, sx: sin(a), sz: -cos(a), v: Math.sqrt(2 * DRAG * this.dots * DOT), top: 1.8 - 0.12 * this.dots };
    return this.fly;
  }
  /** true while something moves */
  step(dt) {
    const f = this.fly;
    let moving = !!f;
    if (f) {
      f.t += dt;
      const k = min(1, f.t / f.long);
      f.b.x = PLAY.x + f.sx * f.d * k;
      f.b.z = PLAY.z + f.sz * f.d * k;
      f.y = 0.95 * (1 - k) + R * k + 4 * f.top * k * (1 - k);
      if (k === 1) {
        f.b.vx = f.sx * f.v;
        f.b.vz = f.sz * f.v;
        this.mine.push(f.b);
        this.fly = null;
        this.landed = true;
      }
    }
    const all = [this.small, ...this.his, ...this.mine];
    for (const b of all) {
      const v = hypot(b.vx, b.vz);
      if (!v) continue;
      moving = true;
      // Integrate the deceleration through the frame, including the part where the ball stops.
      // Euler integration used to add several cm to the roll at lower frame rates.
      const w = max(0, v - DRAG * dt) / v,
        move = min(dt, v / DRAG) * (1 + w) / 2;
      b.x += b.vx * move;
      b.z += b.vz * move;
      b.vx *= w;
      b.vz *= w;
      // the planks round the pitch
      const s = PITCH.w / 2 - 0.12 - b.r;
      if (abs(b.x - PITCH.x) > s) (b.x = PITCH.x + s * Math.sign(b.x - PITCH.x)), (b.vx *= -0.35);
      if (b.z < PITCH.z0 + 0.12 + b.r) (b.z = PITCH.z0 + 0.12 + b.r), (b.vz *= -0.35);
    }
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1e-6, o = a.r + b.r - d; // prettier-ignore
        if (o <= 0) continue;
        const nx = dx / d, nz = dz / d, M = a.m + b.m, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; // prettier-ignore
        (a.x -= (nx * o * b.m) / M),
          (a.z -= (nz * o * b.m) / M),
          (b.x += (nx * o * a.m) / M),
          (b.z += (nz * o * a.m) / M);
        if (v <= 0) continue;
        const q = (1.75 * v) / M;
        (a.vx -= q * b.m * nx), (a.vz -= q * b.m * nz), (b.vx += q * a.m * nx), (b.vz += q * a.m * nz);
        if (v > 0.25) this.hits++;
      }
    return moving;
  }
  away(b) {
    return hypot(b.x - this.small.x, b.z - this.small.z);
  }
  /** the direction to the small one */
  get to() {
    return Math.atan2(this.small.x - PLAY.x, PLAY.z - this.small.z);
  }
  /** A clear lane may score. A blocked one can still knock a rival out of the circle. */
  aim(p, a) {
    const roll = reach(p),
      d = roll + this.dots * DOT,
      x = sin(a),
      z = -cos(a),
      dx = PLAY.x + x * d - this.small.x,
      dz = PLAY.z + z * d - this.small.z,
      near = hypot(dx, dz) + 0.002 < this.radius;
    const blocks = (b) => {
      const u = b.x - PLAY.x,
        v = b.z - PLAY.z,
        k = min(d, max(roll, u * x + v * z));
      return hypot(u - x * k, v - z * k) <= b.r + R;
    };
    if (this.his.some(blocks)) return 'blue';
    if (this.mine.some(blocks)) return 'red';
    if (blocks(this.small)) return 'jack';
    return near ? 'clear' : 'outside';
  }
  /** A blue ball inside the original chalk line tightens the target. */
  get radius() {
    return min(0.34, ...this.his.map((b) => this.away(b)));
  }
  /** One point per half of the circle held. Compare centres as the boules have equal radii. */
  sides() {
    const best = this.radius;
    return new Set(this.mine.filter((b) => this.away(b) < best).map((b) => b.x < this.small.x ? -1 : 1));
  }
  points() {
    return this.sides().size;
  }
}
