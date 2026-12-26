// The shore ends at z = -23.9 except on the gangway. Railings follow the
// walking limits, even when someone jumps onto the top rail.
export const PIER = {
  y: -13.05,
  x: 10.8,
  width: 4.6,
  start: -22.3,
  land: -25.9,
  front: -40,
  back: -55,
  left: -31,
  right: 31,
};
export const WHEEL = { x: -18, z: -50, radius: 8.7, cab: 0.32, pivot: 2.36, n: 12 };
export const LIGHT = { x: 24, z: -48, y: 8.45 };
export const FISH = { x: 4.5, z: -54.3 };
export const STEPS = Array.from({ length: 26 }, (_, i) => {
  const a = -1.22 + i * ((Math.PI * 2) / 24);
  return [LIGHT.x + Math.sin(a) * 2.53, LIGHT.z + Math.cos(a) * 2.53, PIER.y + ((i + 1) * LIGHT.y) / 27, a];
});
export const GANG = Array.from({ length: 7 }, (_, i) => PIER.y - (6 - i) * 0.197);
export const pierEdge = (shore) => {
  const { left, right, front, back, x, width } = PIER,
    pad = 0.28,
    w = width / 2 - pad,
    west = shore.findIndex(([u, z]) => u < 0 && z === -23.9);
  return [
    ...shore.slice(0, west + 1),
    [x - w, -23.9],
    [x - w, front + 1.1],
    [x - w - 1.1, front - pad],
    [left + pad, front - pad],
    [left + pad, back + pad],
    [right - pad, back + pad],
    [right - pad, front - pad],
    [x + w + 1.1, front - pad],
    [x + w, front + 1.1],
    [x + w, -23.9],
    ...shore.slice(west + 1),
  ];
};
