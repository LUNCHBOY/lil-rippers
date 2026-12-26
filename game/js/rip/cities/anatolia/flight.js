// Up and away: a flight over the valley with one handle. Hold it and the burner lifts you, let go and you sink. Nobody can steer a balloon, but
// every height has its own wind: low down it goes to the left, high up to the right, in between the air is still. Small balloons bring glasses of
// tea across the valley. Whoever is at their height and in their way when they come by has a glass. Pure, runs in node: Flight. flight() draws it.
export const SECS = 44,
  WON = 3, // so many glasses, and it is yours
  // so far off, in metres, a tray can be and one still gets at it: beside the basket, over its rim with the arms up, under it bending down. Two
  // baskets that touch are always near enough
  SIDE = 1.9,
  UP = 2,
  DOWN = 1.6,
  SPEED = 2.4, // metres a second they come towards you
  LOW = 0.4,
  HIGH = 11,
  WIDE = 7.5,
  START = 4.2;
/** when they are beside you, and where: [second, metres to the right, height] */
export const GLASSES = [
  [6.5, 0, 6.2],
  [14.5, -3.6, 5.2],
  [23, 2.4, 6.4],
  [31.5, 5.2, 4.8],
  [40.5, -1.4, 6.0],
];
const { min, max, exp, hypot } = Math,
  clamp = (v, a, b) => min(b, max(a, v));
/** a tray so far to the right and so much higher than your rim: up to 1 one gets at it */
export const far = (x, y) => hypot(x / SIDE, y / (y > 0 ? UP : DOWN));
/** the wind at a height, metres a second to the right */
export const wind = (y) => 2.2 * (clamp((y - 7) / 1.8, 0, 1) - clamp((4 - y) / 1.8, 0, 1));
export class Flight {
  constructor() {
    this.t = this.x = this.vx = this.vy = 0;
    this.y = START;
    this.i = 0;
    this.got = GLASSES.map(() => null); // null: still coming, true, false
  }
  get score() {
    return this.got.filter((g) => g).length;
  }
  get over() {
    return this.i >= GLASSES.length;
  }
  /** 'got', 'miss' or '' */
  step(dt, held) {
    this.t += dt;
    this.vy += ((held ? 2.5 : -1.9) - this.vy) * (1 - exp(-1.5 * dt));
    this.y += this.vy * dt;
    if (this.y < LOW) ((this.y = LOW), (this.vy = max(0, this.vy)));
    if (this.y > HIGH) ((this.y = HIGH), (this.vy = min(0, this.vy)));
    this.vx += (wind(this.y) - this.vx) * (1 - exp(-1.6 * dt));
    this.x = clamp(this.x + this.vx * dt, -WIDE, WIDE);
    if (this.over) return '';
    const [t, x, y] = GLASSES[this.i],
      d = (t - this.t) * SPEED;
    if (d > 0.6) return '';
    const on = far(x - this.x, y - this.y) < 1;
    if (!on && d > -0.6) return '';
    this.got[this.i++] = on;
    return on ? 'got' : 'miss';
  }
}
