// What everybody in the alley likes to do. Plain data, runs in node.
//
//   ROUNDS[id]    [[where, what, seconds, { run }], ..]   where: the id or the tag of a seat or a stand of the place. what: one of acts.js
//   CHATS         [a, b, where, seconds]                  who talks to whom, and where they like to stand
//   PACE[id]      [walking, running] metres a second
export const BABY = 'p14';
/** who looks after the baby: the first of them who is not being played */
export const MINDERS = ['p10', 'p09', 'p06'];
/** who battles at the public bowl. The better ones come a little less often */
export const DUELISTS = ['n6', 'n7', 'n8'];
export const KIDS = ['n7', 'n8'];
export const ROUNDS = {
  // Mckane: draws, sees the angle in everything
  p01: [['bench', 'draw', 60], ['shop-window', 'peer', 26], ['watch', 'watch', 40], ['board', 'read', 22], ['hall-left', 'practise', 44]], // prettier-ignore
  // Joice: cannot stand still
  p02: [['hall-right', 'practise', 42], ['watch', 'cheer', 36, { run: 1 }], ['shop-capsules', 'peer', 20], ['home-front', 'groove', 26], ['queue', 'eat', 30]], // prettier-ignore
  // Zoya: alone, exact, calm
  p03: [
    ['garden', 'practise', 70],
    ['lean', 'lean', 60],
    ['watch', 'watch', 34],
    ['deck-bench', 'sit', 50],
  ],
  // Asher: hungry
  p04: [['queue', 'eat', 46], ['tree', 'eatsit', 52], ['watch', 'cheer', 34], ['sweets-look', 'peer', 22], ['house-door', 'stretch', 24]], // prettier-ignore
  // Tristan: always about to set off
  p05: [['corner', 'stretch', 34], ['lattice-door', 'practise', 36], ['lean', 'lean', 30], ['watch', 'cheer', 30, { run: 1 }], ['sento-door', 'stretch', 28, { run: 1 }]], // prettier-ignore
  // Tom: everybody's coach
  p06: [
    ['watch', 'watch', 48],
    ['queue', 'eat', 34],
    ['hall-left', 'coach', 40],
    ['tree', 'sit', 44],
  ],
  // Peri: there is a cat
  p07: [['stairs-foot', 'cat', 15, { run: 1 }], ['hall-right', 'cat', 13, { run: 1 }], ['watch', 'cheer', 26, { run: 1 }], ['hall-left', 'cat', 14, { run: 1 }]], // prettier-ignore
  // Dax: slow afternoons
  p08: [
    ['lean', 'lean', 62],
    ['bench', 'doze', 80],
    ['watch', 'watch', 34],
    ['shop-capsules', 'peer', 20],
  ],
  // Lou: has earned it
  p09: [
    ['tree', 'doze', 85],
    ['bench', 'sit', 55],
    ['watch', 'watch', 40],
    ['sweets-look', 'peer', 20],
  ],
  // Lorelie, when there is no baby to look after
  p10: [
    ['tree', 'sit', 50],
    ['house-door', 'idle', 24],
    ['watch', 'cheer', 34],
    ['sweets-look', 'peer', 24],
  ],
  // Mar: is behind you
  p11: [['corner', 'hide', 32], ['shop-window', 'peer', 26], ['kura-lean', 'hide', 32], ['watch', 'watch', 30], ['tree', 'sit', 40]], // prettier-ignore
  // Kieran: one long song
  p12: [
    ['bench', 'nod', 64],
    ['lean', 'nodlean', 46],
    ['watch', 'watch', 34],
    ['deck-rail', 'idle', 30],
  ],
  // Suja: a small trick for whoever looks
  p13: [['hall-left', 'trick', 48], ['lean', 'lean', 34], ['sweets-look', 'trick', 36], ['watch', 'cheer', 32], ['board', 'read', 20]], // prettier-ignore
  p14: [['tree', 'babble', 60]],
  // Avi: knows the quickest way round every corner
  p15: [['corner', 'lean', 34], ['hall-left', 'practise', 42], ['watch', 'cheer', 32, { run: 1 }], ['queue', 'eat', 30], ['board', 'read', 20]], // prettier-ignore
  // Bella: has a wave and a word for everybody
  p16: [['bench', 'sit', 46], ['watch', 'cheer', 36], ['shop-window', 'peer', 26], ['hall-right', 'practise', 38], ['sweets-look', 'peer', 22]], // prettier-ignore
  p17: [['sweets-look', 'peer', 24], ['watch', 'cheer', 34], ['hall-right', 'practise', 40], ['bench', 'sit', 42]], // prettier-ignore
  p18: [['watch', 'watch', 46], ['lean', 'lean', 40], ['queue', 'eat', 34], ['board', 'read', 26]], // prettier-ignore
  // Luke: a beat in his head wherever he stands
  luke: [['lean', 'nodlean', 50], ['bench', 'nod', 46], ['queue', 'eat', 34], ['watch', 'cheer', 34]], // prettier-ignore
  p19: [['board', 'read', 28], ['watch', 'cheer', 36], ['tree', 'sit', 40], ['queue', 'eat', 32]], // prettier-ignore
  p20: [['lean', 'lean', 46], ['hall-left', 'practise', 40], ['shop-window', 'peer', 24], ['tree', 'eatsit', 40]], // prettier-ignore
  // Sam: first in every line
  p21: [['queue', 'eat', 34, { run: 1 }], ['shop-capsules', 'peer', 24, { run: 1 }], ['watch', 'cheer', 30, { run: 1 }], ['hall-left', 'practise', 38]], // prettier-ignore
  p22: [['tree', 'sit', 50], ['shop-window', 'peer', 28], ['watch', 'watch', 34], ['sweets-look', 'peer', 24]], // prettier-ignore
  p23: [['lean', 'lean', 48], ['watch', 'watch', 40], ['hall-left', 'coach', 36], ['bench', 'sit', 44]], // prettier-ignore
  p24: [['bench', 'sit', 48], ['sweets-look', 'peer', 26], ['watch', 'cheer', 36], ['deck-rail', 'idle', 30]], // prettier-ignore
  p25: [['corner', 'stretch', 32], ['hall-right', 'practise', 42], ['watch', 'cheer', 32], ['queue', 'eat', 32]], // prettier-ignore
  p26: [['shop-window', 'peer', 28], ['hall-right', 'practise', 36], ['deck-rail', 'idle', 30], ['watch', 'cheer', 34], ['bench', 'sit', 38]], // prettier-ignore
  // Lucien: an apple first, then everything at a run
  lucien: [['queue', 'eat', 30, { run: 1 }], ['shop-capsules', 'peer', 26, { run: 1 }], ['watch', 'cheer', 34, { run: 1 }], ['sweets-look', 'peer', 22]], // prettier-ignore
  // Shen: the board from top to bottom, and then a good place to look on from
  shen: [['board', 'read', 40], ['bench', 'sit', 54], ['watch', 'watch', 44], ['deck-rail', 'idle', 30]], // prettier-ignore
  yiming: [['sweets-look', 'peer', 30], ['bench', 'sit', 46], ['watch', 'cheer', 36], ['tree', 'eatsit', 38]], // prettier-ignore
  alex: [['deck-rail', 'idle', 30], ['watch', 'cheer', 38], ['shop-window', 'peer', 26], ['queue', 'eat', 34], ['lean', 'lean', 36]], // prettier-ignore
  jason: [['watch', 'cheer', 38], ['sweets-look', 'peer', 26], ['hall-right', 'practise', 36], ['bench', 'sit', 42]], // prettier-ignore
  // ---- the neighbours
  n1: [
    ['sweets-keeper', 'keep', 70],
    ['sweets-bench-2', 'sit', 80],
    ['sweets-look', 'tidy', 34],
  ],
  n2: [['sweets-bench', 'cane', 220]],
  n3: [['cakes-cook', 'fry', 300]],
  n4: [
    ['sweeper', 'sweep', 130],
    ['sento-bench-1', 'sit', 40],
    ['lattice-door', 'sweep', 50],
  ],
  n5: [['plants', 'water', 38], ['house-door', 'water', 38], ['home-front', 'water', 36], ['corner', 'water', 34], ['kura-lean', 'water', 30]], // prettier-ignore
  n6: [
    ['bikes-keeper', 'mend', 170],
    ['shop-capsules', 'idle', 18],
  ],
  n7: [
    ['stairs-foot', 'cat', 15, { run: 1 }],
    ['hall-right', 'cat', 13, { run: 1 }],
    ['watch-3', 'cheer', 120],
    ['sweets-look', 'peer', 24, { run: 1 }],
  ],
  n8: [
    ['watch-2', 'cheer', 120],
    ['sweets-look', 'peer', 24, { run: 1 }],
  ],
  any: [
    ['idle', 'idle', 40],
    ['look', 'peer', 30],
    ['watch', 'watch', 40],
  ],
};
export const CHATS = [
  ['n4', 'n5', 'lattice-door', 34],
  ['n1', 'n6', 'corner', 32],
  ['n4', 'n6', 'sento-door', 44],
  ['n7', 'n8', 'hall-right', 34],
  ['n1', 'n5', 'home-front', 36],
];
/** the ways up, joined to the paths of the alley. from: a point of its PATHS. by: where it goes from there, on foot, step after step */
export const CLIMBS = [
  { from: 12, by: [[10.6, 0, 0.6], [11.6, 0, 0.95], [11.75, 0, 1.72], [8.8, 2.9, 1.72], [8.95, 2.9, 2.75], [9.6, 2.9, 3.9]] }, // the stairs to the deck
]; // prettier-ignore
/** where the cat sits at each of its places: so far round from where people face there, beside the ways that lead to it */
export const CATS = { 'stairs-foot': -1.6, 'hall-left': -1.7, 'hall-right': 0.55 };
export const PACE = {
  any: [1.15, 2.1],
  p02: [1.3, 2.6],
  p03: [1.05, 2],
  p05: [1.45, 2.9],
  p07: [0.95, 2.1],
  lucien: [0.95, 2.1],
  shen: [0.9, 1.5],
  p08: [0.95, 1.8],
  p09: [0.85, 1.3],
  p10: [0.95, 1.6],
  p11: [1.05, 2.2],
  p15: [1.3, 2.6],
  p21: [1.35, 2.7],
  p25: [1.25, 2.4],
  n1: [0.6, 0.9],
  n2: [0.55, 0.8],
  n4: [0.95, 1.6],
  n7: [1.05, 2.3],
  n8: [1.1, 2.5],
};
