// Mateo's chalk trails. Each flower can only be picked once, so the way back to the flag
// has to be planned. There is no timer. A backstep replaces whatever the last hop picked.
export const COLS = 4, ROWS = 5, CELL = 0.76, AIR = 0.22;
export const PLANS = [
  [[10, 11, 12], 16], [[9, 15, 19], 18], [[14, 16, 17], 18], [[12, 15, 19], 16],
  [[9, 13, 17], 16], [[16, 17, 19], 18], [[9, 18, 19], 16], [[14, 15, 19], 18],
];
export const col = (i) => i % COLS, row = (i) => Math.floor(i / COLS);
const dir = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 0.34 ? 0 :
  Math.abs(z) >= Math.abs(x) ? Math.sign(z) * COLS : Math.sign(x);

export class Hop {
  constructor(plan = 0, mirror = false) {
    const [blocked, end] = PLANS[plan], tile = (k) => mirror ? k + COLS - 1 - 2 * col(k) : k;
    this.pools = blocked.map(tile);
    this.end = tile(end);
    this.path = [tile(2)];
    this.flowers = COLS * ROWS - this.pools.length - 2;
    this.undos = 0;
    this.fly = null;
    this.pending = this.direction = this.repeat = 0;
  }
  get at() { return this.path.at(-1); }
  get collected() { return Math.min(this.path.length - 1, this.flowers); }
  get won() { return this.at === this.end && !this.fly; }
  get score() { return Math.max(1, this.flowers * 10 - this.undos * 3); }
  open(k) {
    return k >= 0 && k < COLS * ROWS && Math.abs(col(k) - col(this.at)) + Math.abs(row(k) - row(this.at)) === 1 &&
      !this.pools.includes(k) && !this.path.includes(k) && (k !== this.end || this.collected === this.flowers);
  }
  get stuck() {
    return !this.won && !this.fly && ![-COLS, -1, 1, COLS].some((d) => this.open(this.at + d));
  }
  // A tap takes effect immediately. During a hop keep the latest tap for landing.
  step(dt, x, z, undo = false) {
    if (this.won) return;
    const d = undo ? 'undo' : dir(x, z);
    this.repeat -= dt;
    if (d && (d !== this.direction || this.repeat <= 0)) {
      this.pending = d;
      this.repeat = d === this.direction ? 0.29 : 0.39;
    }
    this.direction = d;
    let event;
    if (!this.fly && this.pending) {
      const back = this.pending === 'undo', from = this.at, to = back ? this.path.at(-2) : from + this.pending;
      this.pending = 0;
      if (back ? to !== undefined : this.open(to)) {
        this.fly = { from, to, back, t: 0 };
        event = 'hop';
      } else if (to === this.end) return 'locked';
      else return 'edge';
    }
    if (!this.fly) return event;
    const f = this.fly;
    f.t = Math.min(1, f.t + dt / AIR);
    if (f.t < 1) return event;
    this.fly = null;
    if (f.back) {
      this.path.pop();
      this.undos++;
      return 'undo';
    }
    this.path.push(f.to);
    return this.won ? 'finish' : 'pick';
  }
}
