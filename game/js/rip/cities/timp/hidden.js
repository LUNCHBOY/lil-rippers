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
// Three skewers, two sides each. The first marshmallow is a solo turn.
// Once it is served, the other skewers arrive in a staggered rhythm.
// There is no power meter. Time over the fire is the only heat source.
export const ROAST = { want: 5, bag: 7, gold: 0.96, brown: 1.48, burnt: 1.48 };
export class Roast {
  constructor(random = Math.random) {
    this.random = random;
    this.n = this.done = this.started = this.t = this.cursor = 0;
    this.slots = [null, null, null];
    this.playing = this.over = false;
    this.load(0);
  }
  load(i) {
    const first = !this.started;
    this.slots[i] = {
      id: this.started++, face: 0, heat: 0, turn: 1, result: '',
      rate: first ? 0.65 : 0.61 + this.random() * 0.34,
    };
  }
  act(i) {
    if (this.over) return;
    if (!this.playing) {
      this.playing = true;
      return 'start';
    }
    const s = this.slots[i];
    if (!s || s.result) return;
    this.cursor = i;
    if (s.heat < ROAST.gold) return this.finish(s, 'raw');
    if (s.face) return this.finish(s, 'served');
    s.face = 1;
    s.turn = s.heat = 0;
    return 'flip';
  }
  finish(s, result) {
    s.result = result;
    s.turn = 0;
    this.done++;
    if (result === 'served') this.n++;
    this.over = this.done === ROAST.bag || this.n + ROAST.bag - this.done < ROAST.want;
    return result;
  }
  step(dt, event) {
    if (!this.playing || this.over) return;
    this.t += dt;
    for (const [i, s] of this.slots.entries()) {
      if (!s) continue;
      s.turn += dt;
      if (s.result) {
        if (s.turn > 0.38) this.slots[i] = null;
      } else {
        s.heat += dt * s.rate;
        if (s.heat >= ROAST.burnt) {
          const result = this.finish(s, 'burnt');
          event?.(result, i);
          if (this.over) break;
        }
      }
    }
    if (this.done && this.started < ROAST.bag && (this.next ??= this.t + 0.42) <= this.t) {
      const i = this.slots.indexOf(null);
      if (i >= 0) {
        this.load(i);
        this.next = this.t + (this.started < 4 ? 1.1 : 0.78);
      }
    }
  }
}
