// Mateo's hopscotch, the rules only. Pure: runs in node (tests/city-mexico.test.mjs).
// Six rows lie one behind the other, then the half round at the end. Hold, and a chalk foot slides away from you; let go, and you hop to where
// it is. As soon as it touches the coloured row it counts. Never into the row with the stone. There, back again, and there once more with two stones.
//
//   const h = new Hop();   h.press(true | false);   h.step(dt) -> null | 'hop' | 'land' | 'home' | 'miss' | 'over'
//   h.at     where you stand, in rows: -1 before the first, 6 the half round. In the air it runs from row to row      h.up  0..1 of a hop
//   h.foot   where the chalk foot is, or null      h.next   the row you want      h.good   let go now and you are in it
//   BOX, SOLE, middle, half   how large the coloured row and the foot are: the picture is drawn with them, and the rule goes by them
export const LAST = 6,
  TRIPS = [[1, [2]], [-1, [4, 1]], [1, [0, 3]]], // prettier-ignore
  AIR = 0.38, // seconds a hop takes
  FIRST = 0.2, // rows from you: there the foot begins
  REACH = 3.1, // rows. Then the foot comes back
  TAP = 0.1; // seconds. Shorter is no hop yet
export const ROW = 0.46, // metres. stands.js draws it so
  SOLE = 0.12, // metres from the middle of the foot to its toes
  BOX = 0.42; // metres, the colour in a row
/** the coloured row n as it is drawn, in rows: its middle, and from there to its edge. Both ends are lower */
export const middle = (n) => (n === LAST ? LAST + 0.09 / ROW : n),
  half = (n) => (n === LAST || n < 0 ? 0.17 : BOX / 2) / ROW;
const { abs, min, round } = Math;
export class Hop {
  constructor() {
    this.trip = 0;
    this.at = -1;
    this.right = 0; // how many hops went well
    this.miss = 0;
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
    return TRIPS[min(this.trip, TRIPS.length - 1)][1];
  }
  /** the row a good hop ends in */
  get next() {
    let r = round(this.at) + this.way;
    while (this.stones.includes(r)) r += this.way;
    return r;
  }
  get speed() {
    return 1.9 + this.trip * 0.45;
  }
  get good() {
    return this.foot !== null && abs(this.foot - middle(this.next)) < half(this.next) + SOLE / ROW;
  }
  press(on) {
    if (this.over || this.fly || this.rest > 0) return false;
    if (on) return (this.foot ??= this.at + this.way * FIRST), true;
    if (this.foot === null) return false;
    if (this.held < TAP) return (this.foot = null), (this.held = 0), false;
    const to = this.foot,
      ok = this.good;
    this.fly = { from: this.at, to: ok ? this.next : to, t: 0, ok };
    this.foot = null;
    this.held = 0;
    return true;
  }
  get up() {
    return this.fly ? min(1, this.fly.t / AIR) : 0;
  }
  step(dt) {
    if (this.over) return null;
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
        // on a line, or on the stone: from the beginning of this trip
        this.miss++;
        this.rest = 0.7;
        this.back = { at: this.way > 0 ? -1 : LAST };
        return 'miss';
      }
      this.right++;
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
