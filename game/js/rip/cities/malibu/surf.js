// Pop the board over the floats. Crouch under low-flying pelicans.
// The board's arc, the nose tilt and the crouch used for collisions are
// the same ones drawn in wave.js. A down press cuts a jump short.
const { max, min, abs, sin, cos, hypot, PI } = Math,
  smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
export const SECS = 19,
  JUMP = 0.78,
  WIPEOUT = 2,
  RUSH = 9.2, // metres a second at which the water comes towards you
  FOAM = 0.5, // leading edge of the white water behind the rider
  AHEAD = 17, // where one first sees what comes
  /** at what height one just passes over what swims, and just under what flies */
  OVER = 0.62,
  UNDER = 0.35,
  BOARD = { l: 2.3, w: 0.2645 }, // how long, half as wide (beach.js, board)
  FLOAT = 0.352, // how large a float is, from its middle
  PAIR = 0.62, // two of them swim on one line: the second so much farther out, so that nobody slips past below
  BIRD = { ahead: 1.2, behind: 0.45, belly: 0.18 }; // a pelican from its middle: to the tip of its beak, to its tail, down
/** how high the wall is, u metres ahead of the white water */
export const high = (u) =>
  u < 0
    ? 2.35 - 0.9 * smooth(0, -7, u) - 1.2 * smooth(-7, -15, u)
    : 2.35 - 1.1 * smooth(5, 17, u) - 1.15 * smooth(16, 32, u);
/** a point of the wall: a 0 at its foot, PI / 2 straight up, more where the lip falls over. [along, up, off the crest towards the beach] */
export const wall = (u, a) => { const r = high(u); return [u, r * (1 - cos(a)), r * 1.15 * (1 - sin(a)) + (a > PI / 2 ? (a - PI / 2) * 0.7 * r : 0)]; }; // prettier-ignore
/** the board of somebody at height h: its middle, how it leans */
export const lies = (u, h) => {
  const a = 0.2 + h,
    [, y, z] = wall(u, a);
  return { y: y + 0.03, z: z + 0.02, roll: min(0.62, a * 0.6) };
};
/** the top of the head of somebody who is that tall, at height h. They crouch a little more the higher they are */
export const head = (u, h, tall) => { const b = lies(u, h); return { y: b.y + 0.03 + tall * (0.888 - 0.078 * h), z: b.z + 0.1 }; }; // prettier-ignore
/** half as wide as the board is t of its length from its middle, -1..1 */
const half = (t) => BOARD.w * max(0, 1 - abs(t) ** 2.6) ** 0.62;
/** where it is drawn, u metres ahead of the white water: a float lies where a board at OVER just does not touch it, a pelican flies where a head at UNDER
 *  just does not reach */
export function place(up, u, tall) {
  if (up) {
    const t = head(u, UNDER, tall);
    return { y: t.y + BIRD.belly, z: t.z };
  }
  const b = lies(u, OVER),
    e = [b.y - BOARD.w * sin(b.roll), b.z + BOARD.w * cos(b.roll)], // the edge of the board that looks to the beach
    r = high(u);
  // on the water beside it: a little farther out until the two are just apart
  let z = e[1],
    y = 0;
  for (let i = 0; i < 60; i++, z += 0.02) {
    const s = min(1, max(0, 1 - z / (1.15 * r)));
    y = r * (1 - Math.sqrt(1 - s * s)) + 0.12;
    if (hypot(y - e[0], z - e[1]) >= FLOAT) break;
  }
  return { y, z };
}
export class Surf {
  constructor(rnd = Math.random, tall = 1.7) {
    this.rnd = rnd;
    this.tall = tall;
    this.start();
  }
  start() {
    Object.assign(this, { t: 0, u: 4.2, h: 0.5, vh: 0, shake: 0, past: 0, hits: 0, fell: false, hit: false,
      air: 0, lift: 0, lastJump: -10, reason: '', streak: 0, complete: false });
    this.list = [];
    // First a jump, then a duck. The remaining sets come closer together.
    let t = 0.55;
    for (let i = 0; i < 13; i++) {
      const prev = this.list.at(-1);
      const high = i < 2 ? !!i : prev.high === this.list.at(-2).high ? !prev.high : this.rnd() < 0.5;
      this.list.push({ t, high, done: false });
      t += i < 2 ? 1.65 : 1.03 + this.rnd() * 0.29;
    }
  }
  where(q) { return AHEAD - (this.t - q.t) * RUSH; }
  get advice() {
    if (this.shake) return this.reason;
    return this.streak > 1 ? this.streak + ' clear in a row' : 'Jump floats · duck under birds';
  }
  get pitch() { return this.air ? 0.27 * (1 - 2 * this.air / JUMP) : 0; }
  /** do the two touch, as they are drawn just now */
  touch(q) {
    const u = this.where(q),
      d = u - this.u;
    if (q.high) return d < BIRD.ahead + 0.12 && d > -BIRD.behind - 0.12 && head(this.u, this.h, this.tall).y + this.lift > place(true, u, this.tall).y - BIRD.belly; // prettier-ignore
    if (abs(d) > BOARD.l / 2 + FLOAT) return false;
    const p = place(false, u, this.tall),
      far = [p.y - 0.1, p.z + PAIR], // as wave.js draws the second
      b = lies(this.u, this.h);
    for (let i = -8; i <= 8; i++) {
      const t = i / 8,
        x = (t * BOARD.l) / 2,
        w = half(t);
      for (const s of [-1, 0, 1]) {
        const X = x * cos(this.pitch) - d,
          Y = b.y + this.lift + x * sin(this.pitch) - s * w * sin(b.roll),
          Z = b.z + s * w * cos(b.roll);
        if (hypot(X, Y - p.y, Z - p.z) < FLOAT - 0.004 || hypot(X, Y - far[0], Z - far[1]) < FLOAT - 0.004) return true;
      }
    }
    return false;
  }
  step(dt, hands) {
    if (this.fell || this.complete) return;
    this.t += dt;
    this.shake = max(0, this.shake - dt);
    this.hit = false;
    const duck = hands.mz < -0.25;
    if (hands.hit && !this.air) {
      this.air = dt;
      this.lastJump = this.t;
    } else if (this.air) this.air += dt * (duck ? 1.8 : 1);
    if (this.air >= JUMP) this.air = 0;
    const f = this.air / JUMP;
    this.lift = 4.2 * f * (1 - f);
    const before = this.h;
    this.h = duck ? max(0.14, this.h - 3.7 * dt) : min(0.5, this.h + 3.7 * dt);
    this.vh = (this.h - before) / dt;
    for (const q of this.list) {
      const d = this.where(q) - this.u;
      if (q.done || d > 2) continue;
      if (this.touch(q)) {
        q.done = this.hit = true;
        this.hits++;
        this.streak = 0;
        this.shake = 0.86;
        this.reason = q.high ? 'Pelican · duck sooner' :
          this.t - this.lastJump < 1.05 && this.t - this.lastJump > 0.4 ? 'Jumped too early' : 'Float · jump sooner';
      } else if (d < -BOARD.l / 2 - FLOAT) {
        q.done = true;
        this.past++;
        this.streak++;
      }
    }
    this.fell = this.hits >= WIPEOUT;
    this.complete = this.past + this.hits === this.list.length;
  }
  get lean() { return this.shake ? 0.5 * sin(this.t * 24) : this.pitch * 1.7; }
}
