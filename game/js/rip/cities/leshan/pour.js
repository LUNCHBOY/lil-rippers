// The teahouse turntable. The spout aims at the plane of the four cup rims.
// Movement and flow use the same frame as the landing mark. Releasing always shuts off the stream.
const { sin, cos, hypot, min, max, PI } = Math;
export const SECS = 16,
  WON = 4,
  K = 1.4,
  WIDE = K * 0.066,
  SPILL = 1.85,
  FULL = 1.45,
  RADIUS = 0.225;
export class Pour {
  constructor(random = Math.random) {
    this.x = 0;
    this.z = 0;
    this.angle = -PI / 2;
    this.spin = random() > 0.5 ? 1 : -1;
    this.full = this.lost = this.t = 0;
    this.runs = false;
    this.cups = Array.from({ length: WON }, (_, i) => ({ i, fill: 0, lip: 0 }));
    this.position();
  }
  position() {
    this.cups.forEach((c) => {
      const a = this.angle + c.i * PI / 2;
      c.x = cos(a) * RADIUS;
      c.z = sin(a) * RADIUS;
    });
  }
  get over() {
    return this.full === WON || this.lost >= SPILL || this.t >= SECS;
  }
  // The first pour starts a gentle rotation. As the cups fill, the remaining ones sweep by faster.
  step(dt, held, x = 0, z = 0, dx = 0, dz = 0) {
    if (this.over) return;
    this.x = max(-0.35, min(0.35, this.x + 0.62 * x * dt + 0.55 * dx));
    this.z = max(-0.35, min(0.35, this.z + 0.62 * z * dt + 0.55 * dz));
    this.runs = held;
    if (!held && !this.t) return;
    this.t += dt;
    this.angle += this.spin * (0.56 + 0.23 * this.full) * dt;
    this.position();
    this.hit = held && this.cups.find(c => hypot(c.x - this.x, c.z - this.z) <= WIDE);
    if (!held) return;
    const c = this.hit;
    if (c && c.fill < 1) {
      c.fill = min(1, c.fill + dt / FULL);
      if (c.fill === 1) {
        this.full++;
        c.lip = 0.2; // a moment to lift off the brim
        return 'full';
      }
    } else if (c && c.lip > 0) c.lip -= dt;
    else {
      this.lost += dt;
      return 'spill';
    }
  }
}
