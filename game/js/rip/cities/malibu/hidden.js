// The numbers of what is hidden on the beach, without a page: secrets.js gives them to L.find and so on, tests/city-malibu.test.mjs climbs and runs them.
import { sandAt } from './ground.js';
const { PI, max } = Math,
  wet = (x, z) => max(-0.1, sandAt(x, z)); // where something lies: on the sand, or in the shallow water
/** the roof of Tower 11, as the line over the arch ends on it */
export const ROOF = { at: [-6.9, 4.36, -8.6], r: 1.1 };
/** out through the arch, along the edge of the water, back over the sand and in again. [x, y, z, how near, yaw] */
export const RUN = {
  from: [-15.6, sandAt(-15.6, -11.3), -11.3, PI / 2],
  secs: 12,
  gates: [
    [-11.9, wet(-11.9, -11.6), -11.6, 1.4, PI / 2],
    [-6.4, wet(-6.4, -13.4), -13.4, 1.4, PI / 2],
    [0.8, wet(0.8, -13.0), -13.0, 1.4, PI / 2],
    [6.0, wet(6, -12.4), -12.4, 1.4, PI / 2],
    [8.3, sandAt(8.3, -8.4), -8.4, 1.4, PI + 0.4],
    [2.6, sandAt(2.6, -6.6), -6.6, 1.4, -PI / 2],
    [-3.6, sandAt(-3.6, -5.6), -5.6, 1.4, -PI / 2],
    [-10.2, sandAt(-10.2, -8.0), -8.0, 1.4, -PI / 2 - 0.7],
    [-15.6, sandAt(-15.6, -11.3), -11.3, 1.4, -PI / 2],
  ],
};
/** five pieces: in the shallows, beside the old boat, on the rock of the pools, under the tower */
export const GLASS = [
  [2.6, wet(2.6, -11.5), -11.5, 0.4],
  [-9.4, wet(-9.4, -13.9), -13.9, 1.9],
  [-17.5, sandAt(-17.5, -8.95), -8.95, 0.9],
  [-16.8, 0.43, -13.6, 2.6],
  [-8.1, 0, -6.4, 1.2],
];
export const SHELL = { at: [10.6, sandAt(10.6, -10.5) + 0.12, -10.5], r: 1.2 };
/** the hollow in the foot of the headland. It opens to the east */
export const CAVE = { x: -20.75, z: -11.85, at: [-20.55, 0.5, -11.85], r: 1.35 };
export const BOARD = { x: 7.35, z: -9.9, yaw: 0.3, at: [7.7, 0.6, -10.2], r: 1.25 };
export const HIDDEN = { 'malibu.tower': ROOF, 'malibu.run': RUN, 'malibu.wave': { at: BOARD.at, r: BOARD.r }, 'malibu.scales': { at: GLASS, r: 0.8 }, 'malibu.shell': SHELL, 'malibu.cave': { at: CAVE.at, r: CAVE.r } }; // prettier-ignore
