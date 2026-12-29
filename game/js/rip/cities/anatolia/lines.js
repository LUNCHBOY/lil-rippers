// Ways through the cave hotels that never stop. How to read them: kit/line.js. tests/city-anatolia.test.mjs runs every one of them.
import { Y, RIDGE, ROPES } from './plan.js';
const [[r0, r1], [r2, r3]] = ROPES;
export const DYE = {
  from: [12.4, 4, Y.d],
  by: [],
  go: [
    [17, 4.8, Y.d], [27.5, 4.8, Y.d], [28.2, 8.5, Y.d], [35.4, 8.5, RIDGE[1]],
    [40, 7.4, RIDGE[1]], [47.2, 6.9, RIDGE[1]], [47.2, 4.5, RIDGE[1]],
    [47.2, -2.7, RIDGE[2]], [47.2, -8.5, RIDGE[2]], [40.5, -8.5, RIDGE[3]], [37.5, -8.5, RIDGE[3]],
  ],
};
export const SCRAMBLE = {
  from: DYE.from,
  by: [],
  go: [
    ...DYE.go.slice(0, 2), [29.9, 2.7, Y.d, 'jump'],
    [31, 0.2, 2.25], [31.9, 0.28, 2.25, 'jump'],
    [33, -1.9, RIDGE[1], 'jump'], [33, -4.3, 4.65, 'jump'], [33, -6.7, RIDGE[2], 'jump'],
    [33.38, -9.1, 7.05, 'jump'], [37.5, -8.5, RIDGE[3]],
  ],
};
export const LINES = {
  'up the carpet ledges': SCRAMBLE,
  'up to the drying line': DYE,
  // the one nobody forgets: over the tops of the rocks, along a rope to a balloon that hangs in the air, and down the other rope to the arrival
  'the rope to the balloon': {
    from: [-10.95, 3.4, Y.b],
    by: [],
    go: [
      [-10.95, 8.5, Y.c],
      [-11.7, 11.5, Y.c],
      [-12.5, 9.7, 5.6],
      [-13.1, 7.3, 7.3],
      [-14.7, 8.0, Y.r],
      [-16.3, 7.4, Y.r],
      [-16.4, 5.85, Y.r, 'jump'],
      [-16.2, 1.2, Y.r],
      [-14.8, 0.0, Y.r],
      [-14.15, -1.7, Y.r],
      [-14.2, -3.2, Y.r],
      [r0[0], r0[2], Y.r],
      [(r0[0] + r1[0]) / 2, (r0[2] + r1[2]) / 2, null],
      [r1[0], r1[2], r1[1]],
      [r2[0], r2[2], r2[1]],
      [(r2[0] + r3[0]) / 2, (r2[2] + r3[2]) / 2, null],
      [r3[0] - 0.5, r3[2] - 0.2, null],
      [10.9, -5.4, Y.d],
      [12.2, -1.6, Y.d],
    ],
  },
  // from roof to roof with all the pigeons in the air
  'over the pigeons': {
    from: [13.0, 1.0, Y.d],
    by: [],
    go: [
      [11.4, -2.6, Y.d],
      [9.7, -6.1, Y.d, 'jump'],
      [7.2, -10.5, 1.3],
      [6.1, -11.4, 1.3, 'hop'],
      [3.0, -12.8, 1.55],
      [2.2, -12.95, 1.55, 'hop'],
      [-0.8, -13.05, 1.8],
      [-1.6, -12.8, 1.8, 'hop'],
      [-4.4, -11.4, 2.05],
      [-5.15, -10.8, 2.05, 'jump'],
      [-8.3, -6.2, Y.b],
      [-11.9, -5.9, Y.b],
      [-12.5, -2.0, Y.b],
      [-11.2, 0.4, Y.b],
      [-8.1, -0.2, Y.b, 'jump'],
      [-4.4, -0.6, 0],
      [-3.4, 3.0, 0],
    ],
  },
  // the one that takes practice: up between the arches, over the gap, along the doors and down past the lamp room
  'over the arches': {
    from: [13.2, 5.4, Y.d],
    by: ['MANTLE'],
    go: [
      [13.9, 11.3, Y.d, 'jump'],
      [13.9, 13.7, 3.85],
      [10.1, 13.7, 3.85, 'jump'],
      [4.4, 13.2, Y.c],
      [0.8, 10.6, Y.c],
      [-3.0, 9.9, Y.c],
      [-4.1, 7.5, Y.c, 'jump'],
      [-4.1, 4.0, 0],
      [-3.4, 0.6, 0],
    ],
  },
};
// The garden can be reached by the stairs or by cutting through the gap in the wall.
const TERRACE = [[-4.6, 10.3, Y.c], [3.6, 10.0, Y.c], [6.0, 9.8, null], [10.9, 9.2, Y.d], [11.4, 4.5, Y.d], [9.2, 3.1, null], [6.0, 3.0, 0], [4.35, -2.6, 0]],
  VINES = [[-5.8, -9.3, Y.g], [-9.6, -11.8, Y.g], [-14.25, -12.85, Y.g]];
export const CUT = { by: [], go: [...TERRACE, [2.25, -6.35, null], [0.15, -8.77, null], ...VINES] };
/** how one gets to what is hidden higher up, and the run down to the garden. For roam/secrets/check.js */
const ROPE = LINES['the rope to the balloon'],
  at = (a, r) => [-16.55 + Math.sin((a * Math.PI) / 180) * r, -2.6 + Math.cos((a * Math.PI) / 180) * r];
export const SECRETS = {
  'anatolia.peak': {
    way: { from: [-10.95, Y.b, 3.4], go: [...ROPE.go.slice(0, 10), [...at(100, 2.9), Y.r], [...at(122, 2.9), Y.r, 'jump'], [...at(150, 2.8), 8.8], [...at(140, 2.8), 8.8, 'jump'], [...at(118, 2.5), 10.1], [...at(107, 2.5), 10.1, 'jump'], [...at(86, 2.2), 11.2], [...at(77, 2.2), 11.2, 'jump'], [...at(54, 1.9), 12.15, 'jump'], [-16.5, -2.6, 13]] },
  },
  'anatolia.tulip': { way: { from: [-10.95, Y.b, 3.4], go: ROPE.go.slice(0, 14) } },
  'anatolia.run': {
    line: { by: [], go: [...TERRACE, [6.1, -5.6, 0], [6.1, -7.4, null], [4.6, -7.65, null], [0.15, -8.77, Y.g], ...VINES] },
  },
}; // prettier-ignore
