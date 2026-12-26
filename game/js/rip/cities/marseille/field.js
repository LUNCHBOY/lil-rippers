// Boules on the square, the numbers only. Pure, runs in node: tests/city-marseille.test.mjs throws a few. boules.js draws it.
import { PITCH } from './plan.js';
import { PLAY } from './hidden.js';
const { sin, cos, PI, hypot, min, max, abs } = Math;
export const R = 0.085, // a ball, a little larger than life so that one sees it
  SMALL = 0.045;
const DRAG = 1.7, // metres a second lost every second on gravel
  NEAR = 1.6, // the shortest throw, metres
  FAR = 8.0;
export const FILL = 2.6; // seconds until the ring is at the far end
/** where the ring is, and where a ball stops that nothing is in the way of. Metres from the feet */
export const reach = (p) => NEAR + (FAR - NEAR) * p;
const air = (d) => 0.5 + d * 0.065, // seconds a ball flies that comes down after d metres
  speed = (d) => (d / air(d)) * 0.3, // what is left of it on the ground
  lands = (stop) => {
    let d = stop;
    for (let i = 0; i < 12; i++) d = stop - speed(d) ** 2 / (2 * DRAG);
    return d;
  };
/** the pitch from above: x across, z along, both as in the place */
export class Field {
  constructor(rnd = Math.random) {
    const z = PLAY.z - 5 - rnd() * 1.1,
      x = PITCH.x + (rnd() - 0.5) * 1.9,
      a = rnd() * 2 * PI;
    this.small = { x, z, vx: 0, vz: 0, r: SMALL, m: 0.12 };
    /** Bachir's: one well placed, one a little long */
    this.his = [[0.46, a], [0.85, a + 2.2]].map(([d, t]) => ({ x: x + sin(t) * d, z: z + cos(t) * d, vx: 0, vz: 0, r: R, m: 1 })); // prettier-ignore
    this.mine = [];
    this.fly = null;
    this.hits = 0;
  }
  /** p 0..1 how far, a: radians to the right */
  throw(p, a = 0) {
    const d = lands(reach(p)),
      long = air(d),
      b = { x: PLAY.x, z: PLAY.z, vx: 0, vz: 0, r: R, m: 1 };
    this.fly = { b, t: 0, long, d, sx: sin(a), sz: -cos(a), v: speed(d), top: 0.55 + d * 0.13 };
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
      const w = max(0, v - DRAG * dt) / v;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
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
  /** how many of yours lie nearer than his best: in the chalk circle, or on it. What touches the line counts */
  points() {
    const best = min(...this.his.map((b) => this.away(b)));
    return this.mine.filter((b) => this.away(b) - b.r < best).length;
  }
}
