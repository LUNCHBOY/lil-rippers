// The shore ends at z = -23.9 except on the gangway. Railings follow the
// walking limits, even when someone jumps onto the top rail.
export const PIER = {
  y: -13.05,
  x: 10.8,
  width: 4.6,
  start: -22.3,
  land: -25.9,
  front: -30,
  back: -55,
  left: -31,
  right: 31,
};
export const WHEEL = { x: -18, z: -50, radius: 8.7, cab: 0.32, pivot: 2.36, n: 12 };
// Face west over Elliott Bay. South to north across the screen run Pier 57,
// the aquarium on 59 and 60 and the public fishing rail on Pier 62.
// The market sits inland and above them on the east end of Overlook Walk.
export const WALK = { x: 16.2, z: -40, y: 6.35, left: -6.4, right: 19.6, scope: 6.9 };
export const FISH = { x: 25.4, z: -54.3 };
export const STAIRS = Array.from({ length: 25 }, (_, i) => [
  WALK.x,
  WALK.z - 10.5 + (i + 0.5) * 0.42,
  PIER.y + ((i + 1) * WALK.y) / 25,
]);
export const GANG = Array.from({ length: 7 }, (_, i) => PIER.y - (6 - i) * 0.197);
// ---- who is on the city side and where. In the model below: x north, z inland, yaw 0 looks inland, y above the deck
export const TABLES = [
  [-28.6, -37.9],
  [-25.2, -38.7],
  [-21.8, -37.9],
  [-18.9, -38.4],
];
const UP = WALK.y,
  { PI } = Math;
/** id, tag, x, z, yaw, y */
export const CROWD = [
  ['clams', 'post', -28.2, -32.5, PI],
  ['donuts', 'post', -22.3, -32.5, PI],
  ['tickets', 'post', -24.9, -47.75, 0],
  ['tickets-line', 'queue', -24.9, -45.9, PI],
  ['clam-line', 'queue', -28.1, -35.1, 0],
  ['donut-line', 'queue', -22.6, -35.1, 0],
  ['jelly-1', 'look', -15.2, -40.7, 0.4],
  ['jelly-2', 'look', -10.9, -40.7, -0.35],
  ['pavilion', 'look', 0.55, -41.4, 0],
  ['tanks', 'look', 2.5, -47, PI],
  ['stage', 'post', 25.5, -33.1, PI, 0.45],
  ['stage-1', 'look', 24.3, -36.6, 0.3],
  ['stage-2', 'look', 26.9, -36.5, -0.35],
  ['octopus', 'look', 24.2, -50.7, -1.89],
  ['angler', 'look', 28.2, -54.05, PI],
  ['bikes', 'post', 10.7, -34, 0],
  ['mural', 'look', 8.7, -35.3, -PI / 2],
  ['compass', 'look', 12.6, -43.2, PI + 0.4],
  ['fish-post', 'post', 2, -31.75, PI, UP],
  ['fish-throw', 'post', 0.9, -35.3, 0.3, UP],
  ['flower-post', 'post', 7.44, -31.75, PI, UP],
  ['fruit-post', 'post', 12.88, -31.75, PI, UP],
  ['fish-look', 'look', 3.6, -36.1, -0.35, UP],
  ['flower-look', 'look', 7.6, -35.1, 0, UP],
  ['terrace', 'look', -1.9, -38.9, PI, UP],
];
/** id, tag, x, z, yaw, height of the seat, y */
export const CROWD_SEATS = [
  ...TABLES.flatMap(([x, z], i) => [-1, 1].map((s) => ['deck-' + i + (s < 0 ? 'a' : 'b'), 'deck-table', x + s * 0.78, z, (-s * PI) / 2, 0.45])),
  ['chess-a', 'chess', 15.54, -34, PI / 2, 0.45],
  ['chess-b', 'chess', 17.26, -34, -PI / 2, 0.45],
  ['log-a', 'log', 22.7, -38.4, 0.22, 0.49],
  ['log-b', 'log', 28.3, -38.3, -0.22, 0.49],
];
/** points of the paths, [x, z, y]. The first six are the way from the ferry to the public pier */
export const WAYS = [
  [-27, -53],
  [-27, -45],
  [-15, -45],
  [-1, -45],
  [10.8, -45],
  [9.4, -52.5],
  // the kitchens on wheels
  [-20.6, -41.6],
  [-20.35, -40.3],
  [-20.35, -35.8],
  [-23.5, -35.7],
  [-27.3, -35.7],
  // under the walk
  [9.8, -41.3],
  [10.6, -36],
  [14.6, -35.9],
  // the public pier and its stage
  [20.4, -45],
  [24.8, -43.2],
  [25.3, -36.7],
  [23.9, -48.6],
  [24.9, -53],
  // up to the market
  [16.2, -51.8],
  [16.2, -50.9],
  [16.2, -40.2, UP],
  [15.2, -38.2, UP],
  [6.2, -37, UP],
  [-0.4, -37, UP],
  [-12.9, -42.4],
];
export const WAY_LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
  [1, 6], [6, 2], [6, 7], [7, 8], [8, 9], [9, 10],
  [4, 11], [11, 12], [12, 13],
  [4, 14], [14, 15], [15, 16], [14, 17], [17, 18],
  [5, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24],
  [2, 25], [25, 3],
]; // prettier-ignore
export const INLETS = [
  [-11.8, -7, -49.2],
  [5.2, 8.4, -49.2],
];
// In the waterfront model +X is north, +Z is inland. Rotate the model to
// face the island. This one transform is also used by the wheel and routes.
export const CITY_Z = -160;
export const downtown = (x, z) => [-x, CITY_Z - z];
export const waterfront = (x, y, z) => [-x, y, CITY_Z - z];
const pad = 0.32;
export const pierEdge = (shore) => {
  const { left, right, front, back, x, width } = PIER,
    w = width / 2 - pad;
  const first = shore.findIndex(([u, z]) => u < 0 && z === -23.9);
  // The two pedestrian perimeters meet along the ferry crossing only.
  // The two short boarding gates remain closed to walkers (see onShore).
  const city = [
    [-26.9, back + pad],
    ...INLETS.flatMap(([a, b, z]) => [
      [a - pad, back + pad],
      [a - pad, z - 0.6],
      [a + 0.32, z + pad],
      [b - 0.32, z + pad],
      [b + pad, z - 0.6],
      [b + pad, back + pad],
    ]),
    [right - pad, back + pad],
    [right - pad, front - pad],
    [left + pad, front - pad],
    [left + pad, back + pad],
    [-27.1, back + pad],
  ];
  return [
    ...shore.slice(0, first + 1),
    [x - w, -23.9],
    [x - w, front + pad],
    [x - 0.1, front + pad],
    ...city.map(([a, b]) => downtown(a, b)),
    [x + 0.1, front + pad],
    [x + w, front + pad],
    [x + w, -23.9],
    ...shore.slice(first + 1),
  ];
};
export function onShore(p) {
  const island = PIER.front + pad,
    city = CITY_Z - PIER.back - pad;
  if (p.z < island && p.z > city) p.z = p.z > (island + city) / 2 ? island : city;
}
