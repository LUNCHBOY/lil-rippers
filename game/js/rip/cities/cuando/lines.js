// Ways through the river camp that never stop: how to read them stands in cities/kit/line.js. tests/city-cuando.test.mjs runs them.
export const LINES = {
  // up the boards of the old tree, along the bough over the water, and down where the bank is soft
  'into the tree and out again': {
    from: [5.3, -9.0, 0],
    by: ['MANTLE', 'MANTLE', 'AIR'],
    go: [[4.55, -10.1, null, 'jump'], [3.95, -11.05, 2.35], [4.3, -11.2, 2.35], [3.4, -10.95, 2.35, 'jump'], [1.95, -12.2, 4.25], [1.9, -11.6, 4.7], [1.2, -11.3, 4.95], [0.6, -10.8, 5.2, 'jump'], [1.6, -7.6, null], [3.0, -5.2, 0]], // prettier-ignore
  },
  // from bank to bank on foot, where the elephants cross
  'over the ford': { from: [2.4, -17.6, 0], by: [], go: [[-3.0, -16.9, null], [-8.0, -16.7, null], [-14.0, -16.7, null], [-20.0, -16.4, null], [-25.0, -15.4, null], [-28.4, -14.0, 0]] }, // prettier-ignore
};
