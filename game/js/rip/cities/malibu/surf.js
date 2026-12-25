// How one rides the wave, in numbers and without a page. You are somewhere between the white water behind you and the shoulder ahead, and somewhere
// between the foot of the wall and its crest. In the middle the wave carries you best. Low down and high up it runs away from under you and the white water
// comes nearer. What swims lies low, what flies comes high, and both reach over the middle: up or down, and it is past.
const { max, min, abs, exp, sin } = Math;
export const SECS = 22, // as long as the wave lasts
  RUSH = 5.6, // metres a second at which the water comes towards you
  AHEAD = 17; // where one first sees what comes
export class Surf {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.start();
  }
  start() {
    Object.assign(this, { t: 0, u: 3.2, h: 0.45, vh: 0, s: 0.4, shake: 0, past: 0, fell: false, hit: false });
    this.list = [];
    let high = this.rnd() < 0.5;
    for (let t = 1.2; t < SECS - 3.6; t += 2.5 + this.rnd() * 0.5) {
      this.list.push({ t, high, done: false });
      // never the same three times, and one never knows
      high = this.rnd() < 0.72 ? !high : high;
    }
  }
  /** where something that comes is now, metres ahead of the white water */
  where(q) {
    return AHEAD - (this.t - q.t) * RUSH;
  }
  /** up: -1..1 */
  step(dt, up) {
    if (this.fell) return;
    this.t += dt;
    this.shake = max(0, this.shake - dt);
    this.hit = false;
    this.vh += (up * 1.35 - this.vh) * (1 - exp(-7 * dt));
    this.h += this.vh * dt;
    if (this.h < 0.04 || this.h > 0.96) ((this.h = max(0.04, min(0.96, this.h))), (this.vh = 0));
    const mid = 1 - max(0, abs(this.h - 0.48) - 0.22) / 0.26, // 1 in the middle, 0 at both edges
      go = -1.15 + 1.75 * max(0, mid) - 1.2 * max(0, this.u - 6.5) / 2.5; // prettier-ignore
    this.s += (go - this.s) * (1 - exp(-1.9 * dt));
    this.u = min(9.5, this.u + this.s * dt);
    for (const q of this.list) {
      const d = this.where(q) - this.u;
      if (q.done || d > 0.45) continue;
      q.done = true;
      if (q.high ? this.h > 0.44 : this.h < 0.52) ((this.s = -4.4), (this.shake = 0.8), (this.hit = true));
      else this.past++;
    }
    if (this.u < 0.25) this.fell = true;
  }
  get lean() {
    return max(-1, min(1, this.vh * 0.8 + (this.shake ? 0.5 * sin(this.t * 24) * this.shake : 0)));
  }
}
