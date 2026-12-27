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
