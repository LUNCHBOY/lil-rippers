// A sky crane over the valley. Pick any lane, lead the moving hoop, then
// steer the hook all the way down. Letting go reels in a missed cast.
export const SECS = 11, WON = 5, TOP = 11.4, FLOOR = 2.4, WIDE = 8, REACH = 0.61, DROP = 10;
export const GLASSES = [
  // start x, ring height, lateral speed
  [-3.3, 8.1, 2.2], [6.7, 5.3, -3.15], [-7.2, 2.5, 3.6], [8, 8.1, -3.45], [-8, 5.3, 4.1],
];
const { abs, max, min } = Math;
export class Flight {
  constructor(random = Math.random) {
    this.t = this.x = this.vx = this.score = 0;
    this.y = TOP;
    this.drop = this.reel = false;
    this.cargo = null;
    const dir = random() < 0.5 ? 1 : -1;
    this.trays = GLASSES.map(([x, y, v], i) => ({
      x: x * dir, y, vx: v * dir * (0.94 + random() * 0.12), active: i < 3, got: false,
    }));
  }
  get over() { return this.score === WON || this.t >= SECS; }
  step(dt, hands) {
    if (this.over) return;
    this.t += dt;
    this.vx = hands.mx * 8.9;
    this.x = max(-WIDE, min(WIDE, this.x + this.vx * dt + (hands.dx || 0) * 11));
    for (const q of this.trays) {
      if (!q.active) continue;
      q.x += q.vx * dt;
      if (abs(q.x) > WIDE) {
        q.x = Math.sign(q.x) * (2 * WIDE - abs(q.x));
        q.vx *= -1;
      }
    }
    if (this.reel) {
      if (hands.hit) this.drop = true;
      if (!hands.held) this.drop = false;
      this.y = min(TOP, this.y + dt * 18);
      if (this.y >= TOP) this.reel = false, this.cargo = null;
      return;
    }
    if (hands.hit) this.drop = true;
    if (!this.drop) return;
    const y0 = this.y;
    this.y = max(FLOOR, this.y - dt * DROP);
    for (const q of this.trays) {
      if (!q.active || q.y > y0 + 0.38 || q.y < this.y - 0.38 || abs(q.x - this.x) > REACH) continue;
      q.got = true;
      q.active = this.drop = false;
      this.score++;
      this.cargo = q;
      this.reel = true;
      const next = this.trays.find((other) => other.y === q.y && !other.got);
      if (next) next.active = true;
      return 'got';
    }
    if ((!hands.held && !hands.hit) || this.y === FLOOR) {
      this.reel = true;
      this.drop = false;
      return this.y === FLOOR ? 'miss' : 'back';
    }
  }
}
