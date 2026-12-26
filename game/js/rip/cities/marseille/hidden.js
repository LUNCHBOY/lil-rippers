// The numbers of what is hidden here, without a page: life.js gives them to L.find and so on, tests/city-marseille.test.mjs climbs and runs them.
import { UP, FORT, SHIP, JETTY, RAFT, PONTOON, PITCH, G } from './plan.js';
const { PI } = Math,
  D = JETTY.y,
  B = 0.09; // where the feet are in a small boat
export const MAST = { at: [SHIP.x + 0.9, 6.35, SHIP.z], r: 0.9 };
/** from the south quay over boats, jetty and raft to the town hall. [x, y, z, how near, yaw] */
export const RUN = {
  from: [-0.6, 0, 15.2, PI],
  secs: 11.5,
  high: 1.25,
  goal: 'Leap across the harbour',
  tips: [
    'Jump onto the middle boat', 'Turn left on the wooden jetty', 'Hop right to the boat with green trim',
    'Cross two boats to the right', 'Jump to the raft by the green net', 'Use the yellow edge to jump right',
    'Turn left across the boats', 'Jump to shore past the last boat',
  ],
  gates: [
    [-0.6, B, 10.5, 1.3, PI],
    [-3.2, D, 7.3, 1.4, -PI / 2],
    [-4.9, B, 4.4, 1.2, PI],
    [0.5, B, 4.1, 1.2, PI / 2],
    [RAFT.x + 0.65, RAFT.y, RAFT.z, 1.35, PI],
    [3.7, B, -6.55, 1.3, PI],
    [-1.9, B, -6.6, 1.3, -PI / 2],
    [-7.0, 0, -12.2, 1.6, PI],
  ],
};
/** five floats that came loose: on the raft, at the end of both jetties, where boats are mended, and one a gull has carried up to the fort */
export const FLOATS = [
  [RAFT.x - 0.9, RAFT.y, RAFT.z + 0.5, 0.4],
  [JETTY.x0 + 1.5, D, JETTY.z0 + 0.4, 1.2],
  [(PONTOON.x0 + PONTOON.x1) / 2, PONTOON.y, PONTOON.z0 + 0.7, 2.2],
  [-26.2, 0, -28.4, 0.9],
  [-34.6, FORT, -13.2, 2.6],
];
export const SARDINE = { at: [-13.2, UP + 0.9, -31.8], r: 1.5 };
export const BELL = { at: G.at('long', -1.05, 0.45, 1.75), r: 1.35 };
/** the pitch: where one stands, and how far the small one lies */
export const PLAY = {
  x: PITCH.x + 0.1,
  y: UP,
  z: PITCH.z1 - 1.5,
  at: [PITCH.x + 0.1, UP + 0.4, PITCH.z1 - 1.5],
  r: 1.3,
};
export const HIDDEN = { 'marseille.mast': MAST, 'marseille.run': RUN, 'marseille.nets': { at: FLOATS }, 'marseille.sardine': SARDINE, 'marseille.bell': BELL, 'marseille.boules': { at: PLAY.at, r: PLAY.r } }; // prettier-ignore
