// Locations for the mountain secrets and their route tests.
import { ground } from './beds.js';
import { START, LIMIT } from './slalom.js';
import { AT, before } from './plan.js';
const spot = (x, z) => [x, ground(x, z), z],
  S = AT.shelter.at,
  door = before('lost', 0, 1.35),
  hut = before('hut', 0, 0.2);
export const HIDDEN = {
  'timp.summit': { at: [S[0], S[1] + 0.14, S[2]], r: 0.95 },
  'timp.slide': { from: START, secs: LIMIT },
  /** bluebell by the creek, columbine on the first ledge, paintbrush in the meadow, lupine over the great letter, a sunflower on the ridge */
  'timp.meadow': { at: [spot(33.9, -3.3), spot(15.8, -19.0), spot(8.0, 0.6), spot(-7.7, -50.9), spot(-27.2, -7.2)], r: 1.1 },
  'timp.tent': { at: [door.x, door.y + 0.4, door.z], r: 1.3 },
  'timp.hut': { at: [hut.x, hut.y + 0.9, hut.z], r: 1.5 },
};
