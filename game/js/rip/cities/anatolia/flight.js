// Up and away: a flight over the valley with one handle. Hold it and the burner lifts you, let go and you sink. Nobody can steer a balloon, but
// every height has its own wind: low down it goes to the left, high up to the right, in between the air is still. Small balloons bring glasses of
// tea across the valley. Whoever is at their height and in their way when they come by has a glass. Pure, runs in node: Flight. flight() draws it.
export const SECS = 34,
  WON = 4,
  STEADY = 0.55, // enough time to lift a tray across the gap
  // so far off, in metres, a tray can be and one still gets at it: beside the basket, over its rim with the arms up, under it bending down. Two
  // baskets that touch are always near enough
  SIDE = 1.9,
  UP = 2,
  DOWN = 1.6,
  SPEED = 3.2, // metres a second they come towards you
  LOW = 0.4,
  HIGH = 11,
  WIDE = 7.5,
  START = 4.2;
/** when they are beside you, and where: [second, metres to the right, height] */
export const GLASSES = [
  [5.5, 0, 6.4],
  [12, -3.9, 5.2],
  [19, 2.3, 6.1],
  [25.5, 5.5, 4.7],
  [33, -1.2, 6],
];
const { min, max, exp, hypot, abs } = Math,
  clamp = (v, a, b) => min(b, max(a, v));
/** a tray so far to the right and so much higher than your rim: up to 1 one gets at it */
export const far = (x, y) => hypot(x / SIDE, y / (y > 0 ? UP : DOWN));
/** the wind at a height, metres a second to the right */
export const wind = (y) => 2.65 * (clamp((y - 7) / 1.8, 0, 1) - clamp((4 - y) / 1.8, 0, 1));
export class Flight {
  constructor(target = GLASSES.length, mirror = false, random = Math.random) {
    this.target = target;
    // The return leg uses the slower downward wind first. Tuck the trays a
    // little closer together so all five are reachable in either direction.
    this.route = GLASSES.map(([t, x, y]) => [t, (mirror ? -0.85 : 1) * x + (random() - 0.5) * 0.85, y + (random() - 0.5) * 1.1]);
    this.steady = 0;
    this.t = this.x = this.vx = this.vy = 0;
    this.y = START;
    this.i = 0;
    this.got = this.route.map(() => null); // null: still coming, true, false
    this.score = 0;
  }
  get over() {
    return this.score >= this.target || this.i >= this.route.length || this.score + this.route.length - this.i < WON;
  }
  get aligned() {
    if (this.over) return false;
    const [, x, y] = this.route[this.i];
    return far(x - this.x, y - this.y) < 1;
  }
  // Show the current wind and the stability of the tray, leaving the pilot
  // to judge how early to coast to a stop.
  get advice() {
    if (this.over) return '';
    if (this.steady >= STEADY) return 'Steady · keep it green';
    if (this.aligned) return 'In the ring · slow down';
    return this.y < 4 ? 'Low wind · drifting left' : this.y > 7 ? 'High wind · drifting right' : 'Still air · aim for the ring';
  }
  /** 'got', 'miss' or '' */
  step(dt, held) {
    this.t += dt;
    this.vy += ((held ? 3 : -2.45) - this.vy) * (1 - exp(-1.8 * dt));
    this.y += this.vy * dt;
    if (this.y < LOW) ((this.y = LOW), (this.vy = max(0, this.vy)));
    if (this.y > HIGH) ((this.y = HIGH), (this.vy = min(0, this.vy)));
    this.vx += (wind(this.y) - this.vx) * (1 - exp(-1.6 * dt));
    this.x = clamp(this.x + this.vx * dt, -WIDE, WIDE);
    if (this.over) return '';
    const d = (this.route[this.i][0] - this.t) * SPEED;
    this.steady = this.aligned && abs(this.vy) < 1.45 && abs(this.vx) < 1.35 ? this.steady + dt : 0;
    if (d > 0.6) return '';
    const on = this.steady >= STEADY;
    if (!on && d > -0.6) return '';
    this.got[this.i++] = on;
    this.steady = 0;
    if (on) this.score++;
    return on ? 'got' : 'miss';
  }
}
