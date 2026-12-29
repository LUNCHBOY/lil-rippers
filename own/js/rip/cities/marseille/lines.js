// Ways through the old port that never stop. How to read them: kit/line.js. tests/city-marseille.test.mjs runs every one of them with three bodies.
import { UP, FORT } from './plan.js';
export const LINES = {
  // from the bowl over the small boats along the north quay to the old ship
  'boat to boat': {
    from: [6.0, -5.4, 0],
    by: [],
    go: [[5.2, -6.4, 0, 'jump'], [2.9, -6.6, 0.09, 'jump'], [0.2, -6.6, 0.09, 'jump'], [-2.6, -6.6, 0.09, 'jump'], [-4.7, -7.2, 0.09, 'hop'], [-6.6, -10.4, 0], [-16.5, -11.2, 0], [-19.6, -10.2, 0], [-19.6, -7.6, 0.95]],
  },
  // up one stair, over the square and the bridge to the terrace of the fort, and down along its wall
  'over the bridge': {
    from: [0.5, -13.6, 0],
    by: [],
    go: [[0.5, -20.9, UP], [-3.2, -22.8, UP], [-13.4, -22.8, UP], [-23.6, -22.9, UP], [-28.4, -22.9, FORT], [-32, -14.0, FORT], [-34.6, -13.2, FORT]],
  },
}; // prettier-ignore
/** on foot, without a jump: [from [x, z, y], [[x, z, y], ..]] */
export const WAYS = {
  'up the west stair to the square': [
    [0.5, -13.6],
    [
      [0.5, -20.9, UP],
      [-3.2, -23.4, UP],
      [-3.2, -30.4, UP],
    ],
  ],
  'down the east stair': [
    [8.9, -22, UP],
    [
      [14.7, -22.4, UP],
      [14.7, -20.9, UP],
      [14.7, -14],
    ],
  ],
  'up the wall of the fort': [
    [-25.4, -10.2],
    [
      [-28, -10.2, 0.8],
      [-33.5, -10.2, FORT],
      [-33.2, -13, FORT],
    ],
  ],
  'out on the jetty': [
    [7, 7.3],
    [
      [4.6, 7.3],
      [-5, 7.3, -0.06],
    ],
  ],
  'to the boats that are mended': [
    [-24.6, -12.4],
    [
      [-26.1, -18, 0],
      [-26.2, -28.2, 0],
    ],
  ],
  'round the head of the harbour to the ferry': [
    [8.4, 14.9],
    [
      [1, 14.9],
      [-8.5, 14.6],
    ],
  ],
};
/** how one gets to what is hidden: roam/secrets/check.js */
export const SECRETS = {
  'marseille.mast': {
    way: {
      from: [-19.6, 0, -10.2],
      go: [[-19.6, -7.4, 0.95], [-19.3, -5.85, 0.95], [-18.7, -5.85, 0.95, 'jump'], [-17.2, -5.85, 2.72, 'jump'], [-17.0, -6.7, 4.45], [-17.9, -6.7, 4.45, 'jump'], [-19.0, -6.4, 6.35]],
    },
  },
  'marseille.run': {
    line: {
      by: [],
      go: [
        [-0.6, 13.4, 0, 'jump'], [-0.6, 9.4, 0.09, 'jump'], [-1.4, 7.3, null], [-3.2, 7.3, -0.06], [-3.9, 6.9, null, 'hop'],
        [-4.7, 5.0, 0.09], [-4.6, 3.9, 0.09, 'jump'], [-2.0, 3.9, 0.09, 'jump'], [0.4, 3.6, 0.09], [0.45, 2.4, 0.09, 'jump'],
        [1.3, -1.7, null], [2.3, -3.4, -0.2, 'hop'], [3.6, -5.6, 0.09, 'jump'], [0.6, -6.6, 0.09, 'jump'],
        [-2.3, -7.0, 0.09, 'jump'], [-4.6, -8.0, 0.09, 'jump'], [-7, -12, 0],
      ],
    },
  },
  'marseille.nets': { ways: { 0: { from: [0.9, 0, -10.6], go: [[0.9, -9.4, 0, 'jump'], [0.7, -4.8, 0.09, 'jump'], [-0.4, -1.2, -0.2]] } } },
}; // prettier-ignore
