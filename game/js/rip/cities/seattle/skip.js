// Steer a skipping stone over Puget Sound. Distance along the course doubles as the flight clock.
// Each tap touches the water under the stone, then starts a fresh arc. Gravity catches up after 6.5 m.
const { hypot, max, min } = Math;
export const NEED = 7, SKIPS = 10, SPEED = 4.75, FLIGHT = 6.5;
export class Run {
  constructor(random = Math.random) {
    const side = random() < 0.5 ? -1 : 1;
    this.rings = [];
    let d = 0;
    for (const [i, lane] of [0, 1, 0.4, -1, -0.33, 1, 0.34, -1].entries()) {
      d += i === 0 ? 4.75 : 4.15 + random() * 0.94;
      const x = lane * side * (1.65 + random() * 0.48);
      this.rings.push({ x, d, r: i < 2 ? 1.32 : 1.02, value: 1 });
      // The central crossings offer a wider detour to a smaller double ripple.
      if ([2, 4, 6].includes(i)) this.rings.push({ x: -Math.sign(x) * 2.23, d, r: 0.72, value: 2 });
    }
    this.x = this.d = this.score = this.arc = 0;
    this.started = false;
    this.left = SKIPS;
  }
  get height() {
    const u = this.arc / FLIGHT;
    return this.started ? 4 * 0.95 * u * (1 - u) : 0.36;
  }
  get over() {
    return !this.left || this.d > this.rings.at(-1).d + 1.03 || !!this.rings.at(-1).hit;
  }
  step(dt, mx, tap, dx = 0) {
    if (this.over) return;
    this.x = min(3.4, max(-3.4, this.x + 5.8 * mx * dt + dx * 5));
    if (!this.started) {
      if (tap) this.started = true;
      return;
    }
    this.d += dt * SPEED;
    this.arc += dt * SPEED;
    if (!tap && this.arc < FLIGHT) return;
    this.arc = 0;
    this.left--;
    const ring = this.rings.find(r => !r.hit && hypot(this.x - r.x, this.d - r.d) <= r.r);
    if (!ring) return 0;
    ring.hit = true;
    this.score += ring.value;
    return ring.value;
  }
}
