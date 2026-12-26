// Where the hidden things of the mall are. Numbers only: secrets.js hangs them up, lines.js and the test go there.
import { BROOK, WEST } from './plan.js';
const { PI } = Math;
export const HAT = [-3.1, 5.5, -4.6];
export const MITTEN = [BROOK[0] - 14.95, 0.07, WEST - 4.75];
export const SCARVES = [2, 4, 6, 9, 11]; // which benches
export const RUN = {
  from: [-51.6, 0, WEST, PI / 2],
  secs: 16, // 10.5 without a mistake
  gates: [
    [-45.2, 0, WEST - 1.95, 1.7], [-36.2, 0, WEST + 1.95, 1.7], [-28.6, 0, -2.6, 1.9], [-20.6, 0, -1.9, 1.7], [-11.6, 0, 0, 1.7],
    [0.2, 0, 4.4, 1.9], [10.5, 0, 0, 1.7], [15.4, 0, 1.95, 1.7], [22.4, 0, 0, 1.9],
  ],
}; // prettier-ignore
