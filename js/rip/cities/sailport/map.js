import { piece } from '../kit/build.js';
import { spot, paths } from '../kit/plan.js';
import { stadium } from './hall.js';
import { harbour, quay } from './harbour.js';
import { festival } from './festival.js';
import { FAMILY, FAMILY_SEATS, FAMILY_STANDS } from './family.js';

import { RIPLORD } from './people.js';
import { INDOOR } from './plan.js';

const HALL = [28, 60, 92, 124, 156, 188, 220, 252, 284, 332];

export const CITY = {
  id: 'sailport',
  arena: 'round',
  indoor: INDOOR,
  sky: {
    // a warm night. The moon stands behind the bridge, and what the sun would have to do the lanterns do (lamps)
    sun: [-122, 40],
    bands: [
      [-4, '#8a4080'],
      [5, '#643488'],
      [16, '#3d2b7c'],
      [34, '#262466'],
      [60, '#191b4e'],
      [90, '#12143e'],
    ],
    disc: '#fff6da',
    glow: '#7a68b8',
    halo: 20,
    round: true,
    stars: 420,
    clouds: { n: 5, low: 6, high: 18, size: 0.8, seed: 3, clear: 30, lit: '#9a68b4', mid: '#74499c', shade: '#4b3684', deep: '#322b6c' },
    lit: '#cdbcff',
    shade: '#d8ccf4',
    hazeNear: '#2a2450',
    hazeFar: '#4a3468',
    hazeSun: '#6b3f6d',
    haze: 0.9,
    lamps: 0.07,
    lampTint: '#ffd9b8',
    open: 0.012,
    depth: 0.78,
    hue: 0.8,
    rich: 0.3,
  },
  /** paper in all colours comes down over the red carpet */
  falls: [{ at: [0, 9, 25], size: [16, 9, 16], n: 80, c: ['#ff4f9a', '#ffd64a', '#3fe0b4', '#38b8ff', '#fff6db'] }],
  bowl: { x: 0, y: 0.025, z: 0, yaw: 0 },
  box: { min: [-24, -1, -24], max: [24, 15, 36] },
  room: { min: [-8, 0, -8], max: [8, 8, 8] },
  spawn: { x: 0, y: 0, z: 31, yaw: Math.PI },
  edge: [
    [23.45, 35.45],
    [-23.45, 35.45],
    [-23.45, -23.45],
    [23.45, -23.45],
  ],
  doors: { leave: { x: 0, y: 0, z: 35, yaw: Math.PI, r: 1.9, name: 'World map', go: ['tour', {}] } },
  folk: { riplord: RIPLORD, bowl: true, spot: 'main', ...FAMILY },
  seats: FAMILY_SEATS,
  stands: [
    ...FAMILY_STANDS,
    spot('champion', 'champion', -2.8, 21, 0.55),
    ...[-1, 1].flatMap((s) => [
      spot('flag' + s, 'idle', s * 5.5, 23, -s * 1.2),
      spot('sea' + s, 'look', s * 20, 24, s * 1.5),
      spot('gate' + s, 'idle', s * 4, 19, Math.PI),
      spot('walk' + s, 'idle', s * 10, 26, 0),
    ]),
  ],
  paths: paths(
    [
      [-20, 24],
      [-10, 24],
      [-5, 24],
      [-4, 19],
      [4, 19],
      [5, 24],
      [10, 24],
      [20, 24],
      // in through the gate, and a way round behind everybody at the bowl
      [-1.3, 13],
      [1.3, 13],
      ...HALL.map((a) => [Math.sin((a * Math.PI) / 180) * 5.3, Math.cos((a * Math.PI) / 180) * 5.3]),
      // to the stalls
      [-16.6, 14],
      [16.6, 14],
      [-16.4, 32],
      [16.4, 32],
      [-18.4, 9],
      [18.4, 9],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [2, 5],
      [2, 3],
      [4, 5],
      [3, 8],
      [4, 9],
      [8, 9],
      ...HALL.slice(1).map((_, i) => [10 + i, 11 + i]),
      [9, 10],
      [8, 9 + HALL.length],
      ...[0, 1].flatMap((s) => {
        const at = 10 + HALL.length;
        return [[s ? 7 : 0, at + s], [s ? 7 : 0, at + 2 + s], [at + s, at + 4 + s]]; // prettier-ignore
      }),
    ],
  ),
  items: [piece('harbour', [0, 0, 0], 0, harbour, { cell: 'far' }), piece('quay', [0, 0, 0], 0, quay), ...stadium, ...festival],
};
