// The long pour in numbers: how far the pot is tipped, where the tea lands, how full the cup is. Pure, runs in node; what one sees of it: tea.js
const { min, max, abs, sin } = Math;
export const SECS = 50,
  WON = 3, // so many full cups, and it is yours
  FROM = 0.3, // tipped so far, and it runs
  WIDE = 0.12, // half the mouth of a cup as it is drawn (.102) and the stream, metres: what one sees is what counts
  FULL = 2.1, // seconds of tea in one cup
  SPILL = 2.4; // seconds beside it, then it is wiped up and the next one comes
/** where the cups stand, along the table, and how far they are pushed to and fro */
export const CUPS = [
  [0.02, 0],
  [-0.2, 0],
  [0.22, 0],
  [-0.05, 0.13],
  [0.1, 0.17],
];
export class Pour {
  constructor() {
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
    return this.i >= CUPS.length;
  }
  /** where the tea lands, from the middle of the table */
  get lands() {
    return -0.52 + (1.06 * (this.v - FROM)) / (1 - FROM);
  }
  get cup() {
    const [x, to] = CUPS[min(this.i, CUPS.length - 1)];
    return x + to * sin(this.t * 0.9);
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
