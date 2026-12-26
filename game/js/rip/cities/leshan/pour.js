// The long pour in numbers: how far the pot is tipped, where the tea lands, how full the cup is. Pure, runs in node; what one sees of it: tea.js
const { min, max, abs, sin } = Math;
export const SECS = 28,
  WON = 4,
  FROM = 0.3, // tipped so far, and it runs
  WIDE = 0.106, // half the drawn mouth (.102) plus half the stream
  FULL = 2.5,
  SPILL = 1.25; // seconds beside it, then it is wiped up and the next one comes
/** where the cups stand, along the table, and how far they are pushed to and fro */
export const CUPS = [
  [0.02, 0.08, 1.6],
  [-0.13, 0.12, 1.85],
  [0.1, 0.16, 1.65],
  [-0.075, 0.18, 1.95],
  [0.035, 0.215, 1.75],
];
export class Pour {
  constructor(target = CUPS.length, rnd = Math.random) {
    this.target = target;
    this.phases = CUPS.map(() => rnd() * Math.PI * 2);
    this.v = 0; // how far it is tipped, 0..1
    this.w = 0;
    this.i = 0;
    this.t = 0;
    this.fill = 0;
    this.lost = 0;
    this.full = 0;
    this.wait = 0.5; // a new cup is put down
    this.runs = this.hit = false;
    this.done = [];
  }
  get over() {
    const spilled = this.done.length - this.full;
    return this.full >= this.target || spilled > CUPS.length - WON || this.i >= CUPS.length;
  }
  /** where the tea lands, from the middle of the table */
  get lands() {
    return -0.52 + (1.06 * (this.v - FROM)) / (1 - FROM);
  }
  get cup() {
    const i = min(this.i, CUPS.length - 1),
      [x, to, pace] = CUPS[i];
    return x + to * sin(this.phases[i] + this.t * pace);
  }
  /** what: 'full', 'lost' or '' */
  step(dt, held) {
    this.w += ((held ? 1.5 : -1.7) - this.w * 2.4) * dt;
    this.v += this.w * dt;
    if (this.v < 0) (this.v = 0), (this.w = max(0, this.w));
    if (this.v > 1) (this.v = 1), (this.w = min(0, this.w));
    this.runs = this.v > FROM;
    this.hit = false;
    if (this.over) return '';
    if ((this.wait -= dt) > 0) return '';
    this.t += dt;
    if (!this.runs) return '';
    this.hit = abs(this.lands - this.cup) < WIDE;
    if (this.hit) this.fill += dt / FULL;
    else this.lost += dt;
    if (this.fill < 1 && this.lost < SPILL) return '';
    const what = this.fill >= 1 ? 'full' : 'lost';
    if (what === 'full') this.full++;
    this.done.push(this.fill >= 1);
    this.i++;
    this.t = this.fill = this.lost = 0;
    this.wait = 0.75;
    return what;
  }
}
