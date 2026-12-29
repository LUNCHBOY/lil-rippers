// What lies on the dark polished floor of the food court: the wall of windows with the mountain, the sky in the roof, the lights of the counters.
import { rect } from '../kit/draw.js';
import { FOODS as F } from './plan.js';
const { min, max } = Math,
  M = (F.z0 + F.z1) / 2;
export function polish(L) {
  const counters = (list) => [['#f0dcc0', 0.35, rect(F.x0, 3.3, F.x1, 6)], ...list.flatMap(([c, k, a, b]) => [[c, 0.9, rect(a + 0.3, 0.95, b - 0.3, 2.5)], [k, 0.7, rect(a + 0.1, 0, b - 0.1, 0.9)], [k, 0.8, rect(a, 2.55, b, 3.3)]])]; // prettier-ignore
  L.shine({
    y: 0.02,
    a: 0.5,
    floor: [F.x0 + 0.05, F.z0 + 0.05, F.x1 - 0.05, F.z1 - 0.05],
    box: { min: [F.x0, 0, F.z0], max: [F.x1, 7.4, F.z1] },
    north: counters([['#ffe0a0', '#1f7f78', 5.8, 10], ['#ffd8a0', '#d8483f', 10, 14.2], ['#e8f0d0', '#2f8f88', 14.2, 18.4], ['#ffd6a4', '#8f3f5a', 18.4, 22.6], ['#ffe4b8', '#2f5fb8', 23.4, 30.8]]), // prettier-ignore
    south: counters([['#ffe9e0', '#ff9fb4', 11.6, 15.6], ['#ffd090', '#c2402f', 15.6, 20], ['#f0ecc0', '#3f7a4a', 20, 24.2], ['#ffeef0', '#5f8fd0', 24.2, 28.4]]), // prettier-ignore
    east: [
      ['#ffeccd', 1, rect(F.z0, 0.5, F.z1, 7.4)],
      ['#cdbfe6', 1, [[-7.6, 1.6], [7.6, 1.6], [7.6, 3.2], [3, 3.9], [0.4, 4.3], [-3, 3.8], [-7.6, 3.0]].map(([z, y]) => [max(F.z0, min(F.z1, z + M)), y])],
      ['#ffe0c4', 1, [[-5, 1.8], [-1, 1.8], [0.4, 4.3], [-3, 3.8]].map(([z, y]) => [z + M, y])],
      ['#fbf4f6', 1, rect(F.z0, 0.5, F.z1, 1.7)],
      ...[-4.2, -2.3, -0.77, 0.77, 2.3, 4.2].map((z) => ['#8a86a8', 0.8, rect(M + z - 0.04, 0.5, M + z + 0.04, 7.4)]),
    ],
    west: [['#f0dcc0', 0.6, rect(F.z0, 0, F.z1, F.h)], ['#ffe2a0', 0.7, rect(-27.1, 0.9, -19.5, 2.5)]],
    top: [['#c8c0dc', 0.4, rect(F.x0, F.z0, F.x1, F.z1)], ...Array.from({ length: 8 }, (_, i) => ['#e2eef8', 1, rect(6.4 + i * 3.12, -29.4, 8.6 + i * 3.12, -17.2)]), ...[-24.9, -21.7].map((z) => ['#c8c0dc', 0.7, rect(F.x0, z - 0.25, F.x1, z + 0.25)])], // prettier-ignore
  }); // prettier-ignore
}
