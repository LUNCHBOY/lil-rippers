// The whole family is here for the World Championship: everybody of the cast but you. Plain data in the form of folk/town.js, runs in node.
// Most of them stand round the bowl, two at a time play in it, and now and then somebody goes out for noodles or a look at the water.
import { spot } from '../kit/plan.js';
const { sin, cos, PI } = Math,
  /** round the bowl, r metres from its middle, a degrees from the way in. They look at it */
  round = (id, tag, a, r, o) => spot(id, tag, sin((a * PI) / 180) * r, cos((a * PI) / 180) * r, (a * PI) / 180 + PI, o);

/** open towards the gate (you come from there) and towards the two side doors */
const RING = [42, 66, 114, 137, 160, 200, 223, 246, 294, 318];
export const FAMILY_STANDS = [
  spot('bowl-a', 'bowl', -2, 0, PI / 2),
  spot('bowl-b', 'bowl', 2, 0, -PI / 2),
  ...RING.map((a, i) => round('ring-' + i, 'watch', a, i % 2 ? 4.1 : 3.7)),
  ...[52, 126, 234, 308].map((a, i) => round('hall-' + i, 'floor', a, 6.6)),
  ...[-1, 1].flatMap((s) => [
    spot('stall-a' + s, 'queue', s * 17.2, 16.4, (s * PI) / 2),
    spot('stall-b' + s, 'queue', s * 17.2, 31.4, (s * PI) / 2),
    spot('stall-c' + s, 'queue', s * 18.7, 7.6, (s * PI) / 2),
  ]),
];
/** beside the bowl on the left and on the right: for whoever minds the baby, and for whoever has to sit down */
export const HALL_BENCHES = [118, 242].map((a) => round('hall-bench', 'bench', a, 8.35));
export const FAMILY_SEATS = [
  ...HALL_BENCHES.flatMap((b, i) => [-1, 1].map((s) => ({ ...b, id: `hall-bench-${i}${s}`, tag: 'hall-bench', h: 0.43, x: b.x + cos(b.yaw) * 0.42 * s, z: b.z - sin(b.yaw) * 0.42 * s }))), // prettier-ignore
  ...[-1, 1].flatMap((s) => [spot('sea-bench-a' + s, 'bench', s * 16, 20.75, 0, { h: 0.43 }), spot('sea-bench-b' + s, 'bench', s * 16, 28.75, 0, { h: 0.43 })]), // prettier-ignore
];

const ROUNDS = {
  p01: [['watch', 'watch', 70], ['hall-bench', 'draw', 60], ['floor', 'practise', 40]],
  p02: [['watch', 'cheer', 60, { run: 1 }], ['floor', 'groove', 40], ['queue', 'eat', 34]],
  p03: [['watch', 'watch', 80], ['floor', 'practise', 60], ['look', 'peer', 30]],
  p04: [['watch', 'cheer', 60], ['queue', 'eat', 50], ['bench', 'eatsit', 44]],
  p05: [['watch', 'cheer', 60], ['floor', 'stretch', 36], ['watch', 'watch', 50]],
  p06: [['watch', 'coach', 70], ['floor', 'coach', 40], ['queue', 'eat', 34]],
  p07: [['watch', 'cheer', 70, { run: 1 }], ['queue', 'peer', 22, { run: 1 }], ['floor', 'groove', 34]],
  p08: [['hall-bench', 'sit', 80], ['watch', 'watch', 60], ['bench', 'doze', 60]],
  p09: [['hall-bench', 'sit', 90], ['watch', 'watch', 60], ['look', 'peer', 30]],
  p10: [['watch', 'cheer', 60], ['hall-bench', 'sit', 70]],
  p11: [['watch', 'watch', 60], ['floor', 'hide', 32], ['queue', 'peer', 26]],
  p12: [['watch', 'watch', 70], ['bench', 'nod', 64], ['floor', 'groove', 40]],
  p13: [['floor', 'trick', 48], ['watch', 'cheer', 60], ['idle', 'trick', 40]],
  p15: [['watch', 'cheer', 80, { run: 1 }], ['floor', 'practise', 40], ['queue', 'eat', 30]],
  p16: [['watch', 'cheer', 80], ['floor', 'groove', 40], ['queue', 'peer', 26]],
}; // prettier-ignore
export const FAMILY = {
  cast: true,
  rounds: ROUNDS,
  // those who play in the bowl while everybody waits for the next match
  duelists: ['p15', 'p16', 'p02', 'p05', 'p01', 'p07', 'p13', 'p04', 'p12', 'p03', 'p11'],
  chats: [
    ['p15', 'p16', 'floor', 34],
    ['p06', 'p05', 'floor', 32],
    ['p12', 'p13', 'idle', 34],
    ['p02', 'p04', 'queue', 30],
  ],
  minders: ['p10', 'p09', 'p06'],
  mindAt: 'hall-bench-0-1',
  pace: { any: [1.15, 2.1], p02: [1.3, 2.6], p05: [1.45, 2.9], p07: [0.95, 2.1], p08: [0.95, 1.8], p09: [0.85, 1.3], p10: [0.95, 1.6], p15: [1.3, 2.6] }, // prettier-ignore
  every: 2,
};
