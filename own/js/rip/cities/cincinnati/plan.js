import { spot, paths } from '../kit/plan.js';
import { STANDS as NORTH, ways } from './north-plan.js';
const { PI } = Math;
export const BOWL = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const SPAWN = { x: 0.3, y: 0, z: 14.3, yaw: PI };
export const STAND = { x: -9.3, y: 0, z: 9, yaw: -PI / 2 };
export const HIDE = { x: 8.85, y: 1.08, z: 12.65, r: 1.65, words: 'Look under the tail' };
export const DOORS = {
  leave: { x: 0, y: 0, z: 16.65, yaw: PI, r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { x: -10, y: 0, z: 9, yaw: PI / 2, r: 1.2, name: 'Stand', go: ['tour', { stand: 'cincinnati' }] },
};
export const HERO = { x: 7.7, y: 0, z: -8, yaw: -1 };
export const LORD = { x: -4, y: 0, z: -12.5, yaw: 0.35 };
export const STANDS = [
  spot('bowl-a', 'bowl', -2, 0, PI / 2),
  spot('bowl-b', 'bowl', 2, 0, -PI / 2),
  spot('hero', 'hero', 0, -2.45),
  spot('riplord', 'riplord', 0, 2.45, PI),
  spot('watch-1', 'watch', -2.4, 1.6, 2.2),
  spot('watch-2', 'watch', 2.4, 1.6, -2.2),
  spot('watch-3', 'watch', -2.2, -1.65, 0.92),
  spot('watch-4', 'watch', 2.2, -1.65, -0.92),
  spot('tickets', 'gate', -3.5, 13, 0.9),
  spot('cove', 'look', -11.9, -3, -1.6),
  spot('leaves', 'look', 8.2, -1, 1.3),
  spot('trunk', 'look', 3, -12, 3.0),
  spot('tracks', 'look', 6.9, 8.5, -1.85),
  spot('lunch', 'look', -7.2, 7.4, -1.5),
  spot('garden', 'riplord-at', LORD.x, LORD.z, LORD.yaw),
  spot('tower', 'hero-at', HERO.x, HERO.z, HERO.yaw),
  spot('seller', 'keeper', -10, 10.54, 1.55),
  spot('pond', 'look', -11.8, -6.3, -1.35),
  spot('sign', 'look', 5.9, 12, 1.5),
  spot('steps', 'look', 7, 2.8, 1.9),
  spot('shade', 'look', -6, -7.8, 2.6),
  spot('bells', 'look', -2.4, -11.65, 3.05),
  spot('east', 'look', 7.8, -10.9, 1.7),
  ...NORTH,
];
const more = ways(16);
export const PATHS = paths(
  [
    [0, 14],
    [0, 8],
    [0, 4],
    [-4, 0],
    [0, -4],
    [4, 0],
    [-7.5, 9],
    [7.5, 9],
    [-8, 0],
    [7, 0],
    [-8, -8],
    [7, -8],
    [0, -11],
    [-11, -4],
    [7, 4],
    [-7, 4],
    ...more.points,
  ],
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 2],
    [1, 6],
    [1, 7],
    [3, 8],
    [5, 9],
    [8, 10],
    [9, 11],
    [10, 12],
    [11, 12],
    [4, 12],
    [8, 13],
    [13, 10],
    [9, 14],
    [14, 7],
    [15, 6],
    [15, 8],
    [14, 2],
    [15, 2],
    ...more.links,
  ],
);
