// Parque México's radio tower. Local +z faces the outer walk. The small
// fountain runs along the existing flower bed rather than into the street.
import { flat, rect, disc, floorOn } from '../kit/draw.js';
import { sign } from './signs.js';
import { G } from './plan.js';

const { PI, cos, sin } = Math;
const stone = '#ecc39a',
  bone = '#ffebcc',
  relief = '#bf765b',
  iron = '#253951',
  brass = '#efad46',
  blue = '#265a86';
const wall = (c) => ({ m: 'wall', c, s: null });
const dialY = 3.32,
  dialZ = 0.499;
const sides = [0, PI / 2, PI, -PI / 2];

function basin(out) {
  out.box([0, 0.142, 0], [2.08, 0.284, 1.06], wall(relief));
  out.hardBox([0, 0.17, 0], [2.12, 0.34, 1.12], { s: 'stone' });
  floorOn(out, rect(-1, -0.5, 1, 0.5), '#36969d', 0.303);
  for (const s of [-1, 1]) {
    out.box([0, 0.318, s * 0.499], [2.16, 0.092, 0.115], wall(bone));
    out.box([s * 1.023, 0.318, 0], [0.115, 0.092, 0.88], wall(bone));
    out.in(0, 0, 0, s < 0 ? PI : 0, (q) => {
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.18;
        flat(q, rect(x - 0.085, 0.089, x + 0.085, 0.259), 0.535, blue);
        flat(
          q,
          [
            [x - 0.073, 0.175],
            [x, 0.102],
            [x + 0.073, 0.175],
            [x, 0.248],
          ],
          0.54,
          i % 2 ? bone : brass,
        );
      }
    });
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.22;
      floorOn(out, disc(s * 0.76, z, 0.152, 12, 0.04), '#85dfcf', 0.309);
      floorOn(out, disc(s * 0.76, z, 0.119, 12, 0.029), '#36969d', 0.313);
    }
  }
}

export function radioTower(out) {
  basin(out);
  const step = (w, y, h, c) => out.box([0, y + h / 2, 0], [w, h, w], wall(c));
  step(0.89, 0.29, 0.245, stone);
  step(0.965, 0.525, 0.08, bone);
  step(0.734, 0.605, 2.12, stone);
  step(0.872, 2.645, 0.115, relief);
  step(1.055, 2.76, 0.09, bone);
  step(0.964, 2.85, 0.965, stone);
  step(1.1, 3.815, 0.09, bone);
  step(0.947, 3.905, 0.09, relief);
  step(0.75, 3.995, 0.095, bone);
  out.hardBox([0, 1.47, 0], [0.85, 2.64, 0.85], { s: 'stone' });
  out.hardBox([0, 3.43, 0], [1, 1.29, 1], { s: 'stone' });
  for (const a of sides)
    out.in(0, 0, 0, a, (q) => {
      // Tall inset radio grilles and the cast ribs at the four corners.
      for (const s of [-1, 1]) {
        q.box([s * 0.309, 1.61, 0.397], [0.098, 2.035, 0.084], wall(bone));
        q.box([s * 0.233, 1.735, 0.38], [0.038, 1.792, 0.048], wall(relief));
      }
      flat(q, rect(-0.184, 0.85, 0.184, 2.468), 0.371, iron);
      for (let i = -2; i <= 2; i++) {
        const h = 1.4 - Math.abs(i) * 0.107;
        q.box([i * 0.066, 2.413 - h / 2, 0.39], [0.027, h, 0.032], wall(brass));
      }
      if (a === 0 || a === PI) {
        q.box([0, 1.158, 0.456], [1.245, 0.448, 0.097], wall(blue));
        sign(q, 'parqueMexico', 0, 1.158, 0.511, 1.2);
      }
      // Paint the rim and dial together to keep them aligned from oblique angles.
      sign(q, 'reloj', 0, dialY, dialZ, 0.9);
      q.rod([0, dialY, dialZ], [0, dialY, dialZ + 0.07], 0.039, wall(brass));
      q.rod([0.212, 4.065, 0.212], [0.212, 4.49, 0.212], 0.027, wall(iron));
      q.rod([0, 4.6, 0], [0.23, 4.48, 0.23], 0.032, wall(iron));
    });
  out.lathe(
    [0, 4.12, 0],
    [
      [0.185, 0],
      [0.193, 0.038],
      [0.131, 0.084],
      [0.107, 0.247],
      [0, 0.302],
    ],
    wall('#be843a'),
  );
  out.rod([0, 4.4, 0], [0, 4.76, 0], 0.021, wall(iron));
  out.ball([0, 4.74, 0], 0.057, wall(brass));
}

// All four faces start at 10:10 and keep time with the simulation.
export function windClock(L) {
  const [x, , z] = G.reloj.at,
    hands = [];
  for (const a of sides)
    for (const hour of [true, false]) {
      const yaw = (G.reloj.rot * PI) / 180 + a,
        d = dialZ + (hour ? 0.021 : 0.038);
      const length = hour ? 0.205 : 0.301;
      const hand = L.put(
        (q) => q.box([0, length / 2 - 0.023, 0], [hour ? 0.043 : 0.026, length + 0.049, 0.012], wall(iron)),
        [x + sin(yaw) * d, dialY, z + cos(yaw) * d],
        yaw,
      );
      hands.push([hand, hour ? 720 : 60]);
    }
  L.each((_, t) => {
    const minutes = 610 + t / 60;
    for (const [hand, period] of hands) hand.rotation.z = (-minutes * 2 * PI) / period;
  });
}
