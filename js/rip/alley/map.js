// The alley as a map document: a list of pieces for game/js/map/build.js. Pure, runs in node (tests/alley.test.mjs).
import { KIT } from '../../map/kit.js';
import { HOUSES, BOWL_AT, HIDDEN, before } from './plan.js';
import { C, SKY } from './look.js';
import { HOUSE } from './houses.js';
import { THINGS } from './things.js';
Object.assign(KIT, HOUSE, THINGS);
KIT['c.piece'] ||= {
  label: 'A piece',
  defaults: { size: [1, 1, 1] },
  options: {},
  build: (it, out) => it.draw(out, it),
}; // as in cities/kit/build.js
/** what everything is called, and what it sounds and feels like underfoot */
export const SURF = {
  ground: { label: 'the lane', mat: 'pave', call: false },
  misc: { label: 'something', mat: 'wood', call: false },
  house: { label: 'a house', mat: 'plaster', call: false },
  roof: { label: 'the roof', mat: 'tiles', call: false },
  deck: { label: 'the deck', mat: 'planks', call: false },
  door: { label: 'a door', mat: 'wood', call: false },
  wood: { label: 'wood', mat: 'wood', call: false },
  stone: { label: 'stone', mat: 'stone', call: false },
  metal: { label: 'metal', mat: 'metal', call: false },
  cloth: { label: 'cloth', mat: 'cloth', call: false },
  plant: { label: 'leaves', mat: 'cloth', call: false },
  palm: { label: 'the tree', mat: 'wood', call: false },
  paper: { label: 'a lantern', mat: 'cloth', call: false },
  wire: { label: 'a wire', mat: 'metal', call: false },
};
const house = (id, o) => ({ id, kind: 'jhouse', ...HOUSES[id], ...o }),
  at = (id, right, out, y) => Object.values(before(id, right, out, y)).slice(0, 3),
  fence = (id, x, z, w, rot = 90, h = 1.7) => ({ id, kind: 'jfence', at: [x, 0, z], rot, size: [w, h, 0.1] }),
  tree = (id, x, z, w, h, color, color2, seed, o) => ({ id, kind: 'tree', at: [x, 0, z], size: [w, h, w], color, color2, share: 0.22, seed, surf: 'palm', ...o }); // prettier-ignore
/** where strings and wires are tied */
const SHOP = at('shop', 2.62, 0.05, 5.0),
  POLES = { lane: [1.93, 0, 12.4], home: [-2.1, 0, 15.75], yard: [2.5, 0, -8.95], end: [6.12, 0, -18.68] },
  up = (p, y, dx = 0) => [p[0] + dx, y, p[2]];
/** where the bell of the hall, the wind chimes and the cats are: alley.js hangs them there */
export const HUNG = {
  bell: at('hall', 2.62, 0.62, 2.32),
  top: at('shop', 0, -0.75, 5.55),
  chimes: [[9.85, 5.15, 4.65], [10.6, 5.15, 4.65], [11.4, 5.15, 4.65]],
  capsule: at('shop', 1.8, 0.62, 0.2),
  cats: [
    { at: [2.28, 1.97, -3.35], yaw: 1.35, col: ['#f0924a', C.cream, '#c8452f'], collar: C.indigo },
    { at: [1.35, 0, -6.75], yaw: -0.6, col: ['#fff1d6', '#fffaf0', '#f0a04e'], loaf: 1 },
  ],
}; // prettier-ignore
const items = [
  { id: 'ground', kind: 'jground', surf: 'ground' },
  house('home', { wall: C.white, wood: C.wood2, tile: C.warm, front: 'home', upper: 'homeUp', lowH: 2.85, up: 0.5, pent: { y: 2.6, out: 0.9, rise: 0.55 }, roof: { rise: 1.2 } }),
  house('sweets', { sides: { L: ['frame', { win: [[-0.75, 3.35, 0.95, 0.72]] }], R: ['cedar', { mend: [0.5, 1.95, 0.42] }] }, wall: '#e9bf86', recess: 0.9, up: 0.6, front: 'sweets', upper: 'sweetsUp', pent: { y: 2.65, out: 0.85, rise: 0.55 }, roof: { rise: 1.1 } }),
  house('bikes', { sides: { L: ['cedar', { win: [[-1.1, 1.55, 1.1, 0.72]] }], R: ['cedar', {}], B: ['tin', {}] }, wall: '#cf9a78', recess: 1.2, front: 'bikes', tile: C.tin, roof: { kind: 'shed', rise: 0.5, over: 0.6, ends: 0.06, tin: 1, pitch: 0.6 } }),
  house('shop', { sides: { L: ['frame', { wood: '#e9d6ad', y: 1.2, win: [[-0.9, 1.6, 1.1, 0.8]] }], B: ['cedar', { wood: '#e9d6ad', b: '#245e5b', xs: [0.9], win: [[-1.1, 1.75, 1.3, 0.85]] }] }, wall: C.green, lowH: 3, roof: { rise: 0.9, over: 0.05, ends: 0.05 }, front: 'shop' }),
  house('cakes', { sides: { R: ['cedar', { sign: [['fishpic', 0.1, 1.82, 1.3, C.wood]] }] }, wall: '#d79c6e', recess: 1.2, front: 'cakes', roof: { rise: 0.7, over: 0.7, ends: 0.06 } }),
  house('house', { sides: { L: ['frame', { win: [[-0.85, 3.7, 0.85, 0.65]] }], R: ['frame', { win: [[0.85, 3.7, 0.85, 0.65]] }] }, wall: C.plaster, up: 1.55, front: 'house', upper: 'houseUp', pent: { y: 2.7, out: 1.15, rise: 0.5 }, roof: { rise: 1.1 } }),
  house('noodles', { sides: { L: ['cedar', {}], R: ['cedar', { win: [[0.25, 1.5, 1.3, 0.7]] }] }, side: '#c98a63', wall: '#a5644e', recess: 1.3, front: 'noodles', roof: { kind: 'shed', rise: 0.6, over: 0.75 } }),
  house('deck', { sides: { R: ['cedar', { win: [[-0.3, 1.45, 1.5, 0.75]] }] }, wall: '#d3a57c', front: 'deck', roof: { kind: 'none' } }),
  house('kura', { sides: { L: ['tiles', { win: [[0, 3.1, 0.8, 0.75]] }], R: ['tiles', { win: [[0, 3.1, 0.8, 0.75]] }] }, wall: C.white, front: 'kura', roof: { kind: 'front', rise: 1.3 } }),
  house('hall', { sides: { L: ['cedar', { xs: [-1, 1], win: [[-2, 1.7, 1.15, 0.85], [2, 1.7, 1.15, 0.85]], mend: [0.1, 2.35, 0.5] }], R: ['cedar', { xs: [-1, 1], win: [[-2, 1.7, 1.15, 0.85]] }] }, wall: '#c98a63', front: 'hall', lowH: 3.9, roof: { kind: 'front', rise: 1.9, over: 0.8 } }),
  house('lattice', { sides: { L: ['cedar', { win: [[-0.5, 1.6, 0.9, 0.75]] }], R: ['frame', {}], B: ['frame', { xs: [0], win: [[1.2, 3.45, 1, 0.7]] }] }, wall: C.plaster, up: 0.6, front: 'lattice', upper: 'latticeUp', pent: { y: 2.7, out: 0.8, rise: 0.5 }, roof: { rise: 1.1 } }),
  house('store', { sides: { R: ['cedar', {}], B: ['tin', {}] }, wall: '#8f5247', front: 'store', roof: { kind: 'shed', rise: 0.6 } }),
  house('shutter', { sides: { L: ['cedar', { win: [[0.4, 1.6, 0.9, 0.75]] }] }, wall: '#e9bf86', recess: 1.45, up: 0.5, front: 'lanterns', upper: 'shutterUp', pent: { y: 2.6, out: 1.25, rise: 0.45 }, roof: { rise: 1.1 } }),
  house('sento', { sides: { L: ['cedar', { xs: [0] }], R: ['cedar', { xs: [0], win: [[1.4, 1.6, 1.1, 0.8]] }] }, wall: C.white, front: 'sento', roof: { kind: 'front', rise: 1.8, over: 0.9 } }),
  { id: 'steps', kind: 'jsteps', at: [11.6, 0, 1.72], rot: 90, size: [0.95, 2.9, 2.95] },
  { id: 'deck floor', kind: 'jdeck', at: [9.5, 2.9, 2.2], rot: 180, size: [5.8, 0, 4.2], rail: [[-2.9, -0.1], [1.25, 2.9]] },
  { id: 'yard wall', kind: 'jwall', at: [2.28, 0, -3.4], rot: 90, size: [10.4, 1.75, 0.24], surf: 'house' },
  { id: 'lantern crate', kind: 'jcrate', at: [5.46, 0, -13.85], size: [0.9, 1.12, 1.2], c: '#bc6344', mark: 'top' },
  { id: 'gap crate 1', kind: 'jcrate', at: [-3.4, 0, 9.98], size: [0.8, 0.75, 0.8] },
  { id: 'gap crate 2', kind: 'jcrate', at: [-4.5, 0, 9.98], size: [1.3, 1.35, 0.85], c: '#a8604a' },
  { id: 'cakes crate', kind: 'jcrate', at: [2.75, 0, 16.0], rot: 8, size: [0.85, 0.8, 0.8], mark: 'fish' },
  { id: 'news', kind: 'jnews', at: [2.76, 0, -4.7], rot: 90 },
  { id: 'bowl', kind: 'jbowl', at: [BOWL_AT.x, 0, BOWL_AT.z] },
  { id: 'great top', kind: 'jtopbody', at: HUNG.top },
  { id: 'post', kind: 'jpost', at: [1.84, 0, 7.55], rot: -90 },
  { id: 'pole lane', kind: 'jpole', at: POLES.lane, rot: -90, can: 1 },
  { id: 'pole home', kind: 'jpole', at: POLES.home, rot: 90 },
  { id: 'pole yard', kind: 'jpole', at: POLES.yard, rot: 45, can: 1 },
  { id: 'pole end', kind: 'jpole', at: POLES.end, rot: -90 },
  { id: 'wires', kind: 'jwires', at: [0, 0, 0], cell: 'far', list: [
    [up(POLES.home, 7.25), up(POLES.lane, 7.25), 0.25], [up(POLES.home, 6.7), up(POLES.lane, 6.7), 0.3],
    [up(POLES.lane, 7.25), up(POLES.yard, 7.25), 0.9], [up(POLES.lane, 6.7), up(POLES.yard, 6.7), 1.0],
    [up(POLES.yard, 7.25), up(POLES.end, 7.25), 0.45], [up(POLES.yard, 6.7), up(POLES.end, 6.7), 0.5],
    [up(POLES.home, 7.25), [-9, 7, 25], 0.4], [up(POLES.end, 7.25), [14, 7.4, -27], 0.5],
    [up(POLES.lane, 6.7), [-2.75, 4.6, 12], 0.25], [up(POLES.yard, 6.7), [8.5, 5.7, -10], 0.3],
  ] },
  { id: 'strings', kind: 'jstrings', at: [0, 0, 0], list: [
    [SHOP, [8.6, 5.3, -8.1], 0.32, 8], [SHOP, [11.75, 5.75, -3.3], 0.4, 8], [up(POLES.yard, 5.15), [11.75, 5.75, -3.3], 0.38, 8],
    [at('shop', -2.62, 0.05, 5.0), up(POLES.lane, 5.0), 0.3, 4],
  ] },
  tree('tree', 11.1, -3.6, 4.7, 8.8, '#7d9440', '#d0a040', 5),
  { id: 'trunk', kind: 'jtrunk', of: [11.1, -3.6, 4.7, 8.8, 5], foot: 0.5 }, { id: 'trunk plum', kind: 'jtrunk', of: [-6.5, -4.55, 4.7, 5.7, 36] },
  { id: 'trunk persimmon', kind: 'jtrunk', of: [-14.1, 9, 3.15, 4.2, 32] }, { id: 'trunk maple', kind: 'jtrunk', of: [-0.75, -3.75, 3.4, 4.4, 9] },
  { id: 'tree bench', kind: 'jring', at: [11.1, 0, -3.6], size: [0.95, 0.42, 0.95] },
  { id: 'garden', kind: 'jgarden', at: [0, 0, 0] },
  { id: 'dye yard', kind: 'jclothyard', at: [0, 0, 0] },
  { id: 'indigo crate', kind: 'jcrate', at: [-13.5, 0, -7.1], size: [1.7, 0.92, 1.2], c: C.green2, mark: 'drop' },
  { id: 'madder crate', kind: 'jcrate', at: [-13.5, 0, -5.8], size: [2.0, 1.8, 1.4], c: '#b55349', mark: 'drop' },
  { id: 'dyers line', kind: 'jstrings', at: [0, 0, 0], list: [
    [[-1.85, 3.3, -8.15], [-7.9, 4.35, -10.75], 0.34, 5],
    [[-7.9, 4.35, -10.75], [-15.8, 4.5, -10.8], 0.32, 6],
    [[-15.9, 4.55, 8.7], [-7, 3.25, 8.7], 0.55, 7],
  ] },
  tree('plum', -6.5, -4.55, 4.7, 5.7, '#c25477', '#ffb6b4', 36),
  tree('persimmon', -14.1, 9, 3.15, 4.2, '#76a056', '#c4b34e', 32),
  // where a roof ends and nobody goes on: bamboo rails along the back edges, out of sight from the lane
  { id: 'rails', kind: 'jrails', at: [0, 0, 0], list: [
    [[-6.78, 4.95, 10.8], [-6.78, 4.95, 19.7]], [[8.1, 5.52, 12.7], [8.1, 5.52, 20.3]], // where a roof or a tree meets the neighbour's roof
    [[-2.4, 4.78, 24.5], [3.0, 4.78, 24.5]], // home
    [[6.62, 4.52, 7.75], [6.62, 4.52, 12.55]], // the house over the fish cakes
    [[8.0, 3.46, 6.93], [6.5, 3.46, 7.98]], // noodles
    [[12.26, 2.9, 6.36], [7.6, 2.9, 6.36]], // the deck, behind the washing
    [[-2.25, 4.52, -10.85], [-2.25, 4.52, -15.95]], [[-2.25, 3.44, -16.05], [-2.25, 3.44, -18.8]], // lattice house, shed
    [[-0.8, 3.92, -21.8], [-0.8, 3.92, -27.35], [3.7, 5.8, -27.35], [8.2, 3.92, -27.35], [8.2, 3.92, -21.8]], // bath house
    [[-1.42, 1.5, -18.78], [-1.42, 1.5, -20.75]], // its firewood
    [[14.6, 4.9, -6.7], [16.85, 4.9, -6.7], [16.85, 6.3, -3.3], [16.85, 4.9, 0.1], [12.35, 4.9, 0.1]], // storehouse
  ] },
  fence('dyers north', -9.1, -11.35, 14.6, 0, 2.35),
  fence('dyers west', -16.5, 0, 22.85, 90, 2.35),
  fence('dyers south', -11.66, 11.4, 9.74, 0, 2.35),
  { id: 'shrine', kind: 'jshrine', at: HIDDEN['alley.shrine'].at, rot: 90 },
  { id: 'high lantern', kind: 'jhigh', at: [4.5, 6.1, 9.05] },
  tree('maple', -0.75, -3.75, 3.4, 4.4, '#d9683a', '#f0a24a', 9),
  { id: 'chimney', kind: 'jchimney', at: [7.2, 0, -27.5], size: [1.7, 14.5, 1.7] },
  fence('fence home west', -2.35, 17.85, 4.3), fence('fence home east', 3.4, 17.75, 4.5),
  fence('fence garden', 2.28, -10.6, 0.85, 90, 1.9), fence('fence garden back', -1.85, -4.9, 6.5, 90, 1.9),
  fence('fence yard 1', 12.55, 1.05, 2.3, 90, 2), fence('fence yard 2', 12.55, -7.65, 2.36, 90, 2), fence('fence end west', -0.7, -19.6, 1.9, 90, 2), fence('fence end east', 8.05, -19.48, 2.0, 90, 2),
  // behind the houses, higher than anybody jumps
  fence('fence back 1', -6.8, 22.6, 5.4, 90, 3.45), fence('fence back 2', 7.9, 22.9, 4.8, 90, 3.45), fence('fence back 3', 7.0, 12.5, 1.8, 0, 3.45),
  fence('fence back 4', 8.98, -21.67, 2.0, 0, 3.45), fence('fence back 5', 14.75, -8.0, 3.0, 90, 3.45),
  { id: 'firewood', kind: 'jlogs', at: [-1.09, 0, -19.76], rot: 90, size: [2.1, 1.5, 0.62] },
  tree('shrub', 13.3, 1.05, 1.5, 3.7, '#6f8a45', '#a9a04a', 21, { style: 'bush' }),
  { id: 'bits', kind: 'jbits', at: [0, 0, 0], list: [
    ['plant', -2.0, 19.55, 1.3, 'bamboo', 0], ['plant', 3.05, 19.2, 1.5, 'bamboo', 0], ['plant', 2.95, 18.5, 1.1, 'geranium', 0], ['plant', 3.05, 17.95, 1.0, 'fern', 0],
    ['plant', -2.05, 18.6, 1.0, 'tin', 0], ['plant', -2.05, 17.2, 1.1, 'fern', 0],
    ['bottles', -2.75, 10.55, 0.3], ['plant', -2.4, 9.75, 0.9, 'fern', 0],
    ['plant', 6.25, 3.75, 1.5, 'bamboo', 0], ['plant', 6.3, 2.75, 1.0, 'geranium', 0],
    ['plant', 12.2, -0.15, 1.2, 'fern', 0], ['plant', 12.15, -7.2, 1.4, 'bamboo', 0], ['plant', 11.95, -8.35, 1.1, 'tin', 0],
    ['bike', 5.72, -11.6, 1.5708, C.mint, 0.05], ['plant', 5.78, -9.5, 1.0, 'geranium', 0], ['plant', 5.8, -10.0, 0.9, 'tin', 0], ['plant', 5.73, -12.7, 1.1, 'fern', 0], ['plant', 5.78, -14.57, 1.0, 'tin', 0],
    ['plant', 2.62, 0.95, 1.1, 'fern', 0], ['plant', 2.6, 0.45, 0.9, 'tin', 0], ['plant', 2.62, -7.2, 1.0, 'geranium', 0], ['plant', 2.6, -7.7, 1.2, 'fern', 0],
    ['plant', 7.6, -19.4, 1.3, 'bamboo', 0],
  ] },
  // what the eye meets over the roofs. A 1 at the end: one gets to its wall, so it is solid, and stands right behind our fence
  { id: 'far', kind: 'jfar', at: [0, 0, 0], cell: 'far', list: [
    [-11.6, 15.9, 8, 9.6, 5, 2, 90, '#e2b98a', C.tile, 1, 1], [-20.6, 8.4, 8, 7, 5.6, 2.1, 90, '#efd3ab', C.tile2, 2, 1, 'slate'], [-20.4, -6.6, 7.5, 7, 5, 2, 90, '#cf9a78', C.warm, 1, 1, 'bars'],
    [-12.56, -15.9, 8, 8, 5.6, 2.2, 90, '#efd3ab', C.tile, 2, 1], [-5.7, -15.4, 7, 5.6, 4.6, 1.8, 90, '#d9a67c', C.tile2, 1, 1],
    [11.4, 16.5, 8, 7, 5.6, 2.1, 90, '#efd3ab', C.tile, 2, 1], [17.5, 7.5, 9, 7.5, 5.4, 2.2, 90, '#d9a67c', C.tile2, 1], [21.1, -4, 9, 7.5, 6, 2.3, 90, '#efd3ab', C.warm, 2],
    [18.5, -15.6, 12.2, 7.5, 5.4, 2.1, 90, '#e2b98a', C.tile, 1, 1], [14.5, -25.4, 9, 7.5, 5.6, 2.2, 0, '#d9a67c', C.tile2, 2, 1],
    [-4, 28.85, 9, 7, 5.6, 2.2, 0, '#e2b98a', C.tile2, 2, 1], [4.8, 28.85, 8.5, 7, 5.2, 2, 0, '#efd3ab', C.warm, 1, 1], [16, 27, 9, 7, 5, 2, 0, '#cf9a78', C.tile, 1], [-15, 27, 9, 7, 5, 2, 0, '#efd3ab', C.tile, 1],
    [-2.5, -33, 9, 7, 6, 2.2, 0, '#e2b98a', C.warm, 2], [16, -35, 9, 7, 6.4, 2.2, 0, '#efd3ab', C.tile, 1], [-20.8, 0.72, 7.24, 8, 6, 2.4, 90, '#d9a67c', C.tile, 1, 1, 'balcony'], [-20.95, -14, 10, 8, 6, 2.4, 90, '#e2b98a', C.tile2, 1, 0, 'slate'], [-23, 18.5, 10, 8, 6, 2.4, 90, '#e2b98a', C.warm, 1],
    [29, 3, 10, 8, 6.4, 2.4, 90, '#e2b98a', C.tile, 1], [28, -19, 10, 8, 6.4, 2.4, 90, '#d9a67c', C.warm, 1], [27, 17, 10, 8, 6, 2.4, 90, '#efd3ab', C.tile2, 1],
  ] },
  tree('tree 2', -4.6, 18.3, 3.7, 6.4, '#6f8a45', '#a9a04a', 3, { far: 1 }), tree('tree 3', 5.55, 18.5, 3.7, 6.0, '#7d9440', '#c9a040', 7, { far: 1 }),
  tree('tree 4', 17.6, -8.9, 6, 9, '#6f8a45', '#a9a04a', 11, { far: 1 }), tree('tree 5', -4.9, -22.2, 4.4, 7.5, '#6f8a45', '#a9a04a', 13, { far: 1 }), tree('tree 6', 3.4, -31.6, 6, 8, '#6f8a45', '#c9a040', 15, { far: 1 }),
  { id: 'town', kind: 'jtown', at: [3, 0, -2], cell: 'far' },
  { id: 'hills', kind: 'jhills', at: [3, 0, 0], cell: 'far' },
  { id: 'holds', kind: 'jholds', at: [0, 0, 0], list: [[-4.4, 9.575, 3.15, 0.9, 0], [2.78, 15.475, 2.94, 0.6, 0]] },
]; // prettier-ignore
export const DOC = {
  id: 'alley',
  surf: SURF,
  light: SKY,
  shade: [
    [-17, -1, -28],
    [16, 9, 23],
  ],
  items,
};
