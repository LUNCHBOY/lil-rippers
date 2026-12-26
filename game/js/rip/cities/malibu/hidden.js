// The numbers of what is hidden on the beach, without a page: secrets.js gives them to L.find and so on, tests/city-malibu.test.mjs climbs and runs them.
import { sandAt } from './ground.js';
const { PI, max } = Math,
  wet = (x, z) => max(-0.1, sandAt(x, z)); // where something lies: on the sand, or in the shallow water
/** the roof of Tower 11, as the line over the arch ends on it */
export const ROOF = { at: [-6.9, 4.36, -8.6], r: 1.1 };
/** Up the headland, over the arch, through the court and back under the arch. */
export const RUN = {
  from: [-18.1, 0, 11.4, PI],
  secs: 14.5,
  slideAt: 6,
  goal: 'Race from the trail to the cove',
  tips: [
    'Run up the cliff steps', 'Follow the ledge to the arch', 'Turn right on top of the arch',
    'Jump to the roof or use the rocks', 'Drop to the sand past the tower',
    'Aim for the volleyball court', 'Slide under or skirt the net',
    'Turn left to the water', 'Double back along the shore',
    'Stay on the wet sand', 'Run under the arch into the cove',
  ],
  gates: [
    [-18.1, 3.2, 2.6, 1.45, PI],
    [-16.9, 3.2, -4.6, 1.35, PI - 0.3],
    [-14.6, 3.5, -8.55, 1.3, PI / 2],
    [-7.2, 4.36, -8.45, 1.55, PI / 2 - 0.4],
    [0.6, 0, -4.6, 1.45, PI / 2],
    [5, 0, -5.8, 1.3, PI / 2 + 0.3],
    [10.4, 0, -6.8, 1.4, PI / 2 + 0.5],
    [11.6, wet(11.6, -12.1), -12.1, 1.5, -PI + 0.6],
    [3.1, wet(3.1, -13), -13, 1.35, -PI / 2],
    [-7.8, wet(-7.8, -13.1), -13.1, 1.35, -PI / 2],
    [-16.8, sandAt(-16.8, -11.3), -11.3, 1.3, -PI / 2],
  ],
};
/** Five pieces, from the eastern lookout to the pools below the western cliff. */
export const GLASS = [
  [2.6, wet(2.6, -11.5), -11.5, 0.4],
  [-9.4, wet(-9.4, -13.9), -13.9, 1.9],
  [42, 4.6, -4.8, 0.9],
  [-16.8, 0.43, -13.6, 2.6],
  [-8.1, 0, -6.4, 1.2],
];
export const SHELL = { at: [42, sandAt(42, -10.5) + 0.12, -10.5], r: 1.2 };
/** the hollow in the foot of the headland. It opens to the east */
export const CAVE = { x: -20.75, z: -11.85, at: [-20.55, 0.5, -11.85], r: 1.35 };
export const BOARD = { x: 7.35, z: -9.9, yaw: 0.3, at: [7.7, 0.6, -10.2], r: 1.25 };
export const HIDDEN = { 'malibu.tower': ROOF, 'malibu.run': RUN, 'malibu.wave': { at: BOARD.at, r: BOARD.r }, 'malibu.scales': { at: GLASS, r: 0.8 }, 'malibu.shell': SHELL, 'malibu.cave': { at: CAVE.at, r: CAVE.r } }; // prettier-ignore
