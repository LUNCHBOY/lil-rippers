// Where the hidden things of the mall are. Numbers only: secrets.js hangs them up, lines.js and the test go there.
import { BROOK, WEST } from './plan.js';
const { PI } = Math;
export const HAT = [-3.1, 5.5, -4.6];
export const MITTEN = [BROOK[0] - 14.95, 0.07, WEST - 4.75];
export const SCARVES = [2, 3, 4, 6, 7]; // which benches
export const RUN = {
  from: [-59.4, 0, WEST, PI / 2],
  secs: 21.5,
  goal: 'Race to the east store',
  tips: [
    'Cross the stream on the low bridge',
    'Keep left down the hall',
    'Cut right past the benches',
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
    [-53.9, 0, WEST, 1.35], [-45.2, 0, WEST - 1.95, 1.42], [-36.2, 0, WEST + 1.95, 1.42], [-28.6, 0, -2.6, 1.5],
    [-21.2, 0, -1.85, 1.4], [-13.66, 3.42, 0, 1.05], [-7.0, 0, 0, 1.5],
    [-2.7, 0, 3.1, 1.4], [2.7, 0, 3.1, 1.4], [7, 0, 0, 1.5], [15.4, 0, -1.65, 1.4], [22.4, 0, 0, 1.6],
  ],
}; // prettier-ignore
