// Mateo's hopscotch, the rules only. Pure: runs in node (tests/city-mexico.test.mjs).
// Six rows lie one behind the other, then the half round at the end. Hold, and a chalk foot slides away from you; let go, and you hop to where
// it is. Keep the whole sole in yellow and land its centre on the green stripe for a precision point.
//
//   const h = new Hop();   h.press(true | false);   h.step(dt) -> null | 'hop' | 'land' | 'home' | 'miss' | 'over'
//   h.at     where you stand, in rows: -1 before the first, 6 the half round. In the air it runs from row to row      h.up  0..1 of a hop
//   h.foot   where the chalk foot is, or null      h.next   the row you want      h.good   let go now and you are in it
//   BOX, SOLE, middle, half   how large the coloured row and the foot are: the picture is drawn with them, and the rule goes by them
export const LAST = 6,
  MISSES = 3,
  TARGET = 10,
  CENTER = 0.125,
  SECS = 26,
  TRIPS = [[1, [2]], [-1, [4, 1]], [1, [0, 3]]], // prettier-ignore
  AIR = 0.38, // seconds a hop takes
  FIRST = 0.2, // rows from you: there the foot begins
  REACH = 3.1, // rows. Then the foot comes back
  TAP = 0.1; // seconds. Shorter is no hop yet
export const ROW = 0.46, // metres. stands.js draws it so
  SOLE = 0.095, // metres from the middle of the foot to its toes
  BOX = 0.42; // metres, the colour in a row
/** the coloured row n as it is drawn, in rows: its middle, and from there to its edge. Both ends are lower */
export const middle = (n) => (n === LAST ? LAST + 0.09 / ROW : n),
  half = (n) => (n === LAST || n < 0 ? 0.17 : BOX / 2) / ROW;
const { abs, min, round } = Math;
export class Hop {
  constructor(random) {
    // A fresh toss for each crossing. Always leave safe chalk between two stones.
    this.layout = random
      ? [[1 + Math.floor(random() * 4)], [3 + Math.floor(random() * 3), Math.floor(random() * 2)], [Math.floor(random() * 2), 3 + Math.floor(random() * 3)]]
      : TRIPS.map(([, stones]) => stones);
    // The pace changes between hops, never in the middle of one. A miss keeps the same pace for practice.
    this.paces = Array.from({ length: 16 }, (_, i) => [1.62, 2.1, 2.68][random ? Math.floor(random() * 3) : (i + 1) % 3]);
    this.trip = 0;
    this.at = -1;
    this.right = 0; // how many hops went well
    this.centered = 0;
    this.miss = 0;
    this.lost = false;
    this.foot = null;
    this.held = 0;
    this.fly = null;
    this.rest = 0;
    this.over = false;
  }
  get way() {
    return TRIPS[min(this.trip, TRIPS.length - 1)][0];
  }
  get stones() {
    return this.layout[min(this.trip, this.layout.length - 1)];
  }
  get score() {
    return this.right + this.centered;
  }
  /** the row a good hop ends in */
  get next() {
    let r = round(this.at) + this.way;
    while (this.stones.includes(r)) r += this.way;
    return r;
  }
  get speed() {
    return this.paces[this.right] + this.trip * 0.22;
  }
  get good() {
    return this.foot !== null && abs(this.foot - middle(this.next)) < half(this.next) - SOLE / ROW;
  }
  get won() {
    return this.over && this.centered >= TARGET;
  }
  press(on) {
    if (this.over || this.lost || this.fly || this.rest > 0) return false;
    if (on) return (this.foot ??= this.at + this.way * FIRST), true;
    if (this.foot === null) return false;
    if (this.held < TAP) return (this.foot = null), (this.held = 0), false;
    const to = this.foot,
      ok = this.good;
    const off = (to - middle(this.next)) * this.way;
    this.fly = { from: this.at, to: ok ? this.next : to, t: 0, ok, off };
    this.foot = null;
    this.held = 0;
    return true;
  }
  get up() {
    return this.fly ? min(1, this.fly.t / AIR) : 0;
  }
  step(dt) {
    if (this.over || this.lost) return null;
    if (this.rest > 0) {
      if ((this.rest -= dt) <= 0 && this.back) (this.at = this.back.at), (this.back = null);
      return null;
    }
    const f = this.fly;
    if (f) {
      const first = !f.t;
      f.t += dt;
      this.at = f.from + (f.to - f.from) * this.up;
      if (f.t < AIR) return first ? 'hop' : null;
      this.fly = null;
      if (!f.ok) {
        // Return to the last safe square. It cannot earn a second point.
        this.miss++;
        this.lost = this.miss === MISSES;
        this.rest = 0.7;
        this.back = { at: f.from };
        this.result = f.off < 0 ? 'Too short' : 'Too far';
        return 'miss';
      }
      this.right++;
      const center = abs(f.off) <= CENTER;
      this.result = center ? 'Centered!' : f.off < 0 ? 'A little short' : 'A little long';
      if (center) this.centered++;
      if (this.centered + this.paces.length - this.right < TARGET) {
        this.lost = true;
        return 'miss';
      }
      const end = this.way > 0 ? LAST : -1;
      if (this.at !== end) return 'land';
      this.trip++;
      this.rest = 0.55;
      return this.trip === TRIPS.length ? ((this.over = true), 'over') : 'home';
    }
    if (this.foot !== null) {
      // away from you, and when it is as far as anybody hops, back again
      this.held += dt;
      const L = REACH - FIRST,
        k = (this.held * this.speed) % (2 * L);
      this.foot = this.at + this.way * (FIRST + (k < L ? k : 2 * L - k));
    }
    return null;
  }
}
