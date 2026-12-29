// Ways over the beach that never stop. How to read them: kit/line.js. tests/city-malibu.test.mjs runs every one of them.
const ledge = [[-21.1, 9.6, 0], [-21.1, 3.0, 3.2], [-20.2, -2.0, 3.2], [-19.6, -5.5, 3.2], [-17.9, -8.6, null]],
  leap = [-17.0, -8.6, null, 'jump'],
  tower = [[-11.6, -7.8, 4.2], [-9.6, -8.4, 4.4]],
  beach = [[-6.6, -6.2, null], [0.6, -4.6, 0], [4.4, -5.4, 0]],
  slide = [[6.6, -6.6, 0, 'slide'], [9.6, -6.4, 0]],
  cove = [[11.7, -7.8, null], [11.6, -12.1, null], [8.4, -13.2, null], [3.1, -13.0, null], [-10.8, -13.1, null], [-14.6, -11.2, null], [-19.8, -11.3, null]];
export const LINES = {
  'East Point, over and under': {
    from: [19.9, -4.8, 0],
    by: [],
    go: [
      [24, -4.8, 1], [31, -4.8, 1], [37.5, -4.8, 3.7], [42, -4.8, 4.6],
      [45.8, -4.6, null], [46, -1.85, 2.55], [45.5, 0.75, 1.5], [46, 3.3, 0.62],
      [45.5, 5.6, 0], [42, 5.6, 0], [42, 0, 0], [42, -7, 0], [42, -9.2, 0],
    ],
  },
  // the one everybody wants to do: up the trail, along the ledge, over the arch with the sea on both sides, and across to the roof of Tower 11
  'over the arch to Tower 11': {
    from: [-21.1, 11.4, 0],
    by: ['ROLL', 'SLIDE'],
    go: [...ledge, leap, ...tower, ...beach, ...slide, [11.6, -3.4, 0], [13.6, -0.2, 0]],
  },
  // Both detours in one run, without the long leap or a slide.
  'via the shelves and around the net': {
    from: [-21.1, 11.4, 0],
    by: ['MANTLE', 'ROLL'],
    go: [
      ...ledge, [-17, -8.6, null], [-14.9, -7.3, 2.78, 'jump'], ...tower, ...beach,
      [5.4, -5.8, 0], [7.6, -3.6, 0], [9, -3.7, 0], [10.4, -6.6, 0], ...cove,
    ],
  },
  // from the car park to the bowl without touching the sand: the van, the hut, the sails of the shade
  'the roofs at noon': {
    from: [10.8, 22.0, 1.75],
    by: ['MANTLE', 'ROLL'],
    go: [
      [8.2, 22.4, 1.75, 'jump'],
      [6.8, 22.5, null],
      [3.6, 22.3, 3.75],
      [2.4, 21.6, 3.75, 'jump'],
      [1.5, 18.4, null],
      [1.5, 16.4, 2.8, 'jump'],
      [1.0, 13.4, 2.8],
      [-3.2, 12.2, 2.8, 'jump'],
      [-5.6, 9.6, 0],
      [-4.6, 1.2, 0],
    ],
  },
  // the one that takes practice: over the whale up onto the boat shed, along its roof, far down into the sand and under the net
  'over the whale': {
    from: [13.4, 12.2, 0],
    by: ['MANTLE', 'MANTLE', 'ROLL', 'SLIDE'],
    go: [
      [14.3, 9.2, 0],
      [14.7, 7.6, 0, 'jump'],
      [15.2, 1.4, null],
      [13.2, -3.0, null],
      [11.4, -6.0, 0, 'slide'],
      [6.0, -7.0, 0],
      [0.6, -5.2, 0],
      [-6.6, -4.3, 0],
      [-10.6, -3.6, 0],
    ],
  },
  'the short rocks to Tower 11': {
    from: [-15, -3.6, 0],
    by: ['MANTLE'],
    go: [[-15, -4, 0, 'jump'], [-14.9, -5.7, 1.2, 'jump'], [-14.9, -7.3, 2.78, 'jump.15'], ...tower],
  },
};
/** the ways to what is hidden, for hidden.js. The test and tools/scenes/malibu-secrets.mjs go them */
export const SECRETS = {
  'malibu.tower': { way: { from: [-21.1, 0, 11.4], go: [...ledge, leap, tower[0], [-9.9, -8.5, 4.35]] } },
  'malibu.run': {
    line: {
      by: ['ROLL', 'SLIDE'],
      go: [...ledge, leap, ...tower, ...beach, ...slide, ...cove],
    },
  },
}; // prettier-ignore
