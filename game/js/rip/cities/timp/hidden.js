// Where the six secrets are: numbers alone, so that a test can walk there (roam/secrets/check.js). What they do: secrets.js.
import { H, ground } from './beds.js';
import { AT, before } from './plan.js';
const { PI, atan2 } = Math,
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
  'timp.slide': {
    from: [-25.3, H[9], 17.5, PI / 2],
    secs: 18,
    gates: [[...spot(-19.6, 17.5), 2.3, PI / 2], [...spot(-13.2, 17.3), 2.3, PI / 2], [...spot(-6.8, 16.9), 2.4, PI / 2], [...spot(0.4, 14.2), 2.1, 2.05], [...spot(9.4, 9.0), 2.3, 2.1], [22.8, -0.5, -6.2, 2.7, 1.7]], // prettier-ignore
  },
  'timp.camp': { at: [SIT[0], 0.5, SIT[2]], r: 1.25 },
  /** bluebell by the creek, columbine on the first ledge, paintbrush in the meadow, lupine over the great letter, a sunflower on the ridge */
  'timp.meadow': { at: [spot(33.9, -3.3), spot(15.8, -19.0), spot(8.0, 0.6), spot(-7.7, -50.9), spot(-27.2, -7.2)], r: 1.1 },
  'timp.tent': { at: [door.x, door.y + 0.4, door.z], r: 1.3 },
  'timp.hut': { at: [hut.x, hut.y + 0.9, hut.z], r: 1.5 },
};
/** The marshmallows without a page. Hold: into the heat. Let go: out of it, and as it looks then, so it counts: golden is golden. Each fire is a new one,
 *  up to 3.6 times as hot as the last, and only the colour says how far it is: whoever counts seconds, holds on or taps gets no five golden ones.
 *  random(): 0..1 */
export const ROAST = { want: 5, bag: 7, secs: 2.6, slow: 0.5, fast: 1.8, touch: 0.25, gold: 0.93, brown: 1.335, burnt: 1.7 };
export class Roast {
  constructor(random = Math.random) {
    Object.assign(this, { random, n: 0, left: ROAST.bag, wait: 0, over: false });
    this.fresh();
  }
  fresh() {
    this.k = 0; // how far it is
    this.heat = ROAST.slow * (ROAST.fast / ROAST.slow) ** this.random();
    this.left--;
  }
  /** what one sees: white golden brown burnt */
  get is() {
    const k = this.k;
    return k < ROAST.gold ? 'white' : k < ROAST.brown ? 'golden' : k < ROAST.burnt ? 'brown' : 'burnt';
  }
  /** held: is it in the heat. Says what has become of one when it is out: '' or this.is */
  step(dt, held) {
    if (this.over) return '';
    if (this.wait > 0) {
      if ((this.wait -= dt) <= 0) this.n >= ROAST.want || !this.left ? (this.over = true) : this.fresh();
      return '';
    }
    if (held) this.k += (dt * this.heat) / ROAST.secs;
    else if (this.k < ROAST.touch) this.k = Math.max(0, this.k - 1.5 * dt); // it has hardly been in
    if (held ? this.k < ROAST.burnt : this.k < ROAST.touch) return '';
    this.wait = 1;
    if (this.is === 'golden') this.n++;
    return this.is;
  }
}
