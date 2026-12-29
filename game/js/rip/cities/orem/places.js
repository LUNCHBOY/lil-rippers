// Where the hidden things of the mall are. Numbers only: secrets.js hangs them up, lines.js and the test go there.
import { BROOK, WEST } from './plan.js';
const { PI } = Math;
export const HAT = [-4.5, 5.5, -6];
export const MITTEN = [BROOK[0] - 14.95, 0.07, WEST - 6.1];
export const SCARVES = [2, 3, 4, 5, 6]; // which benches
export const RUN = {
  from: [-63.6, 0, WEST, PI / 2],
  secs: 22.5,
  goal: 'Race to the east store',
  tips: [
    'Cross the stream on the low bridge',
    'Keep left of the cart',
    'Swing right past the geode',
    'Take the turn into the main hall',
    'Watch for the stacked presents',
    'Jump up the gifts or climb the red wall',
    'Vault the rail toward the court',
    'Curve around the bowl',
    'Stay on the outside edge',
    'Cut back into the main hall',
    'Veer right through the next flags',
    'Sprint to the east store',
  ],
  gates: [
    [-58.1, 0, WEST, 1.35], [-49.4, 0, WEST - 1.95, 1.42], [-40.4, 0, WEST + 1.95, 1.42], [-31.4, 0, -4, 1.5],
    [-22.6, 0, -2.4, 1.4], [-15.06, 3.42, 0, 1.05], [-8.4, 0, 0, 1.5],
    [-3.4, 0, 3.8, 1.4], [3.4, 0, 3.8, 1.4], [8.4, 0, 0, 1.5], [16.8, 0, -1.65, 1.4], [23.8, 0, 0, 1.6],
  ],
}; // prettier-ignore
