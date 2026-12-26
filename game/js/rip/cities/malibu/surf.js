// How one rides the wave, in numbers and without a page. You are somewhere between the white water behind you and the shoulder ahead, and somewhere
// between the foot of the wall and its crest. In the middle the wave carries you best. Low down and high up it runs away from under you and the white water
// comes nearer. What swims lies low, what flies comes high, and both reach over the middle: up or down, and it is past.
//
// What one sees is what counts: where the board lies, how high a head reaches, where a float swims and a pelican flies is worked out here, once. wave.js
// draws from it and touch() compares the same numbers, for as long as the two are beside each other. tests/city-malibu.test.mjs goes through every height,
// tools/scenes/malibu-wave-seen.mjs measures the drawn corners against it.
const { max, min, abs, exp, sin, cos, hypot, PI } = Math,
  smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
export const SECS = 22, // as long as the wave lasts
  WAVES = 2, // one recovery after a wipeout, then back to the beach
  WIPEOUT = 2, // a second collision knocks the rider off, even with a big lead
  RUSH = 9.2, // metres a second at which the water comes towards you
  FOAM = 0.5, // as far the white water reaches: when it is at your feet, the ride is over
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
    Object.assign(this, { t: 0, u: 3.45, h: 0.45, vh: 0, s: 0.4, shake: 0, past: 0, hits: 0, fell: false, hit: false });
    this.list = [];
    let high = this.rnd() < 0.5;
    for (let t = 1.05; t < SECS - 2; t += 1.12 + this.rnd() * 0.62) {
      this.list.push({ t, high, done: false });
      // Vary the rhythm and order without ever offering three easy repeats.
      const before = this.list.at(-2);
      high = before?.high === high ? !high : this.rnd() < 0.5;
    }
  }
  /** where something that comes is now, metres ahead of the white water */
  where(q) {
    return AHEAD - (this.t - q.t) * RUSH;
  }
  /** Only warn about the closest obstacle that has actually appeared. */
  get advice() {
    if (this.shake > 0) return 'Hit ' + this.hits + ' / ' + WIPEOUT + ' · return to the middle';
    for (const q of this.list) {
      if (q.done) continue;
      if (this.t > q.t + 0.15 && this.where(q) - this.u < 6.7)
        return q.high ? 'Pelican ahead' : 'Floats ahead';
      break;
    }
    if (this.u < FOAM + 2) return 'Escape the foam · ride mid-wave';
    return this.h < 0.26 ? 'Climb back to the middle' : this.h > 0.7 ? 'Drop back to the middle' : 'The middle builds speed';
  }
  /** nose up, radians */
  get pitch() {
    return max(-0.35, min(0.35, this.vh * 0.32));
  }
  /** do the two touch, as they are drawn just now */
  touch(q) {
    const u = this.where(q),
      d = u - this.u;
    if (q.high) return d < BIRD.ahead + 0.12 && d > -BIRD.behind - 0.12 && head(this.u, this.h, this.tall).y > place(true, u, this.tall).y - BIRD.belly; // prettier-ignore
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
          Y = b.y + x * sin(this.pitch) - s * w * sin(b.roll),
          Z = b.z + s * w * cos(b.roll);
        if (hypot(X, Y - p.y, Z - p.z) < FLOAT - 0.004 || hypot(X, Y - far[0], Z - far[1]) < FLOAT - 0.004) return true;
      }
    }
    return false;
  }
  /** up: -1..1. One bump is nothing, but every further one throws you farther back: whoever stays at one height and never looks is caught */
  step(dt, up) {
    if (this.fell) return;
    this.t += dt;
    this.shake = max(0, this.shake - dt);
    this.hit = false;
    this.vh += (up * 0.9 - this.vh) * (1 - exp(-11 * dt));
    this.h += this.vh * dt;
    if (this.h < 0.04 || this.h > 0.96) ((this.h = max(0.04, min(0.96, this.h))), (this.vh = 0));
    const mid = 1 - max(0, abs(this.h - 0.48) - 0.13) / 0.35, // 1 in the middle, 0 at both edges
      go = -1.15 + 1.75 * max(0, mid) - 1.2 * max(0, this.u - 6.5) / 2.5; // prettier-ignore
    this.s += (go - this.s) * (1 - exp(-1.9 * dt));
    this.u = min(9.5, this.u + this.s * dt);
    for (const q of this.list) {
      const d = this.where(q) - this.u;
      if (q.done || d > 2) continue;
      if (this.touch(q)) ((q.done = true), (this.s = -2.4 - 2 * ++this.hits), (this.shake = 0.8), (this.hit = true));
      else if (d < -BOARD.l / 2 - FLOAT) ((q.done = true), this.past++);
    }
    if (this.u < FOAM || this.hits >= WIPEOUT) this.fell = true;
  }
  get lean() {
    return max(-1, min(1, this.vh * 0.8 + (this.shake ? 0.5 * sin(this.t * 24) * this.shake : 0)));
  }
}
