// Where the six secrets are: numbers alone, so that a test can walk there (roam/secrets/check.js). What they do: secrets.js.
import { ground } from './beds.js';
import { START, LIMIT } from './slalom.js';
import { AT, before } from './plan.js';
const { atan2 } = Math,
  spot = (x, z) => [x, ground(x, z), z],
  S = AT.shelter.at,
  door = before('lost', 0, 1.35),
  hut = before('hut', 0, 0.2),
  F = AT.fire.at;
/** where one crouches with the stick, and the way to the fire from there */
export const SIT = [31.52, 0, 8.86],
  YAW = atan2(F[0] - SIT[0], F[2] - SIT[2]);
export const HIDDEN = {
  'timp.summit': { at: [S[0], S[1] + 0.14, S[2]], r: 0.95 },
  'timp.slide': { from: START, secs: LIMIT },
  'timp.camp': { at: [SIT[0], 0.5, SIT[2]], r: 1.25 },
  /** bluebell by the creek, columbine on the first ledge, paintbrush in the meadow, lupine over the great letter, a sunflower on the ridge */
  'timp.meadow': { at: [spot(33.9, -3.3), spot(15.8, -19.0), spot(8.0, 0.6), spot(-7.7, -50.9), spot(-27.2, -7.2)], r: 1.1 },
  'timp.tent': { at: [door.x, door.y + 0.4, door.z], r: 1.3 },
  'timp.hut': { at: [hut.x, hut.y + 0.9, hut.z], r: 1.5 },
};
/** Cook the two faces independently. A tap left or right leaves that face over
 * the flame. The fire flares during each roast, so watch both heat gauges. */
export const ROAST = { want: 5, bag: 7, secs: 1.52, slow: 0.65, fast: 1.7, touch: 0.18, gold: 0.93, brown: 1.16, burnt: 1.42 };
export class Roast {
  constructor(random = Math.random, replay = false) {
    Object.assign(this, { random, replay, n: 0, left: ROAST.bag, wait: 0, over: false });
    this.fresh();
  }
  fresh() {
    this.sides = [0, 0];
    this.face = 0;
    this.base = 0.9 + 0.48 * this.random();
    this.phase = 2 * Math.PI * this.random();
    this.left--;
  }
  get heat() {
    return this.base + 0.28 * Math.sin(this.phase);
  }
  get k() {
    return Math.max(...this.sides);
  }
  get is() {
    if (this.k >= ROAST.burnt) return 'burnt';
    if (this.k >= ROAST.brown) return 'brown';
    return Math.min(...this.sides) >= ROAST.gold ? 'golden' : 'white';
  }
  step(dt, held, mx = 0) {
    if (this.over) return '';
    if (this.wait > 0) {
      if ((this.wait -= dt) <= 0) {
        if ((this.n >= ROAST.want && !this.replay) || !this.left || this.n + this.left < ROAST.want) this.over = true;
        else this.fresh();
      }
      return '';
    }
    if (Math.abs(mx) > 0.4) this.face = mx > 0 ? 1 : 0;
    this.phase += dt * 3;
    if (held) this.sides[this.face] += dt * this.heat / ROAST.secs;
    else if (this.k < ROAST.touch) this.sides.fill(0);
    if (held ? this.k < ROAST.burnt : this.k < ROAST.touch) return '';
    this.wait = 0.84;
    if (this.is === 'golden') this.n++;
    return this.is;
  }
}
