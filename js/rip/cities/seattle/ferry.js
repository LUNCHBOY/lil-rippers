// Two compressed landings on the Seattle–Bainbridge route. A double-ended ferry
// can sail back without turning, so the waterfront stays on the same bearing.
import { SEA } from './ground.js';
import { PIER } from './pier-plan.js';

const { PI, sin, cos, min } = Math;
const waterline = SEA + 3.16,
  half = 8.42;
const ports = [
  { name: 'Seattle', x: 10.8, z: -30, dir: -1 },
  { name: 'Bainbridge Island', x: 27, z: -105, dir: 1 },
];
const docks = ports.map(({ x, z, dir }) => [x, waterline, z + dir * (half + 0.15), dir < 0 ? PI : 0]);
const paint = (c, extra) => ({ m: 'wall', s: null, c, ...extra });
const white = '#fff7e2',
  green = '#187260',
  hull = '#174553',
  glass = '#456b89',
  orange = '#f45c30';
function vessel(o) {
  // Car deck, passenger deck and the insulated green stripe along both sides.
  const box = (x, y, z, w, h, d, c) => o.box([x, y, z], [w, h, d], paint(c));
  box(0, -2.85, 0, 5.6, 1, 16, hull);
  box(0, -2.14, 0, 5.82, 0.75, 16.33, white);
  box(0, -1.89, 0, 5.86, 0.22, 16.38, green);
  box(0, -1.68, 0, 5.64, 0.14, 16.53, glass);
  box(0, -0.22, 0, 5.74, 0.33, 15.82, white);
  box(0, -0.042, 0, 5.64, 0.084, 15.75, '#9eada7');
  for (const s of [-1, 1]) {
    // Symmetric ramps, guard rails, lifesavers and two pilot houses.
    box(0, -1.71, s * 8.29, 3.66, 0.17, 0.26, hull);
    box(0, -1.59, s * 8.32, 3.66, 0.08, 0.14, '#fabc43');
    for (let i = -5; i <= 5; i++) {
      box(i * 0.54, 0.472, s * 7.76, 0.045, 0.944, 0.05, white);
      box(2.74 * s, 0.46, i * 1.53, 0.05, 0.92, 0.052, white);
    }
    for (const h of [0.26, 0.56, 0.91]) {
      box(0, h, s * 7.76, 5.53, 0.046, 0.055, h === 0.91 ? green : white);
      box(s * 2.74, h, 0, 0.062, 0.046, 15.5, h === 0.91 ? green : white);
    }
    for (let i = -4; i <= 4; i++) {
      box(s * 2.65, -0.96, i * 1.76, 0.18, 1.31, 0.17, white);
      box(s * 2.17, -1.14, i * 1.76, 0.72, 0.83, 1.44, [glass, '#ae4e46', '#e4aa43', '#738c7f'][(i + 4) % 4]);
    }
    box(s * 2.87, -0.55, 0, 0.065, 0.32, 15.25, green);
    box(0, 1.29, s * 1.39, 3.26, 2.58, 1.7, white);
    box(0, 2.51, s * 1.39, 3.62, 0.23, 1.94, green);
    for (let i = -2; i <= 2; i++) box(i * 0.606, 1.83, s * 2.25, 0.55, 0.75, 0.032, glass);
    for (const j of [-1, 1]) {
      box(j * 1.636, 1.85, s * 1.39, 0.054, 0.74, 1.16, glass);
      box(j * 0.91, -1.12, s * 6.23, 1.24, 0.98, 1.87, j > 0 ? '#dd8037' : glass);
      box(j * 0.91, -0.93, s * 6.23, 1.26, 0.31, 1.89, hull);
      const p = (i) => [j * 2.14 + 0.29 * sin((i * PI) / 8), 0.53 + 0.29 * cos((i * PI) / 8), s * 7.84];
      for (let i = 0; i < 16; i++) o.rod(p(i), p(i + 1), 0.081, paint(i % 4 ? orange : white, { seg: 6, open: 1 }));
    }
    box(s * 1.12, 2.89, 0, 0.49, 1.56, 0.88, white);
    box(s * 1.12, 3.62, 0, 0.52, 0.41, 0.91, green);
    o.rod([0, 2.53, 1.46 * s], [0, 4.02, 1.46 * s], 0.043, paint(white));
    box(0, 3.75, 1.46 * s, 1.34, 0.073, 0.08, white);
  }
}
function foam(o) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = side * (2.78 + i * 0.125),
        z = 6.98 - i * 1.46;
      o.poly(
        [
          [x, 0, z],
          [x + 0.82 * side, 0, z - 2.26],
          [x + 0.44 * side, 0, z - 3.77],
          [x - 0.16 * side, 0.12, z - 1.54],
        ],
        { m: 'glow', s: null, two: 1, c: i % 3 ? '#99d9dd' : '#f6ffe9' },
      );
    }
  }
}
export function ferryRide(L) {
  let from = 0;
  const wake = L.put(foam);
  wake.visible = false;
  wake.traverse((m) => (m.castShadow = false));
  const ride = L.ride('seattle.ferry', {
    at: docks[0].slice(0, 3),
    yaw: PI,
    docks,
    draw: vessel,
    // Boarding uses the two dock edges. The center of the boat is offshore.
    r: 0.15,
    pose: 'basket',
    seats: [[0, 0.01, 7.22]],
    with: { rim: [0.35, 0.93, 0.48], rope: [-0.38, 0.94, 0.47] },
    leave: 'Skip to arrival',
    on(s) {
      s.elapsed = 0;
      const view = L.secrets.screen.view;
      view.yaw = s.yaw;
      view.pitch = -0.09;
      L.play('horn', [s.x, s.y, s.z], 42, 0.82);
    },
    step(s, a, dt) {
      s.elapsed += dt * (a.sprint ? 1.7 : 1);
      const t = min(1, s.elapsed / 12),
        u = t * t * (3 - 2 * t),
        speed = 4 * t * (1 - t);
      // Straight at the slips. Follow a gentle bend across the shipping channel.
      const v = u * u * (3 - 2 * u),
        [x, y, z, yaw] = docks[from],
        dest = docks[1 - from];
      s.x = x + (dest[0] - x) * v;
      s.z = z + (dest[2] - z) * u;
      s.y = y + speed * 0.074 * sin(17 * t);
      s.yaw = yaw + Math.atan(((dest[0] - x) / (dest[2] - z)) * 6 * u * (1 - u));
      s.roll = speed * 0.012 * sin(14 * t);
      wake.visible = speed > 0.18;
      wake.position.set(s.x, SEA + 0.074 + 0.014 * sin(t * 41), s.z);
      wake.rotation.y = s.yaw;
      return t < 1;
    },
    off() {
      const { x, z, dir } = ports[1 - from];
      // Step clear of the boarding sign. Face the trail or the wheel.
      return [x, PIER.y, z - dir * (dir < 0 ? 3.72 : 5.42), dir < 0 ? 0 : -2.32];
    },
    done() {
      wake.visible = false;
      ride.to(...docks[1 - from]);
      const { view } = L.secrets.screen;
      view.yaw = from ? 0 : -2.32;
      view.pitch = -0.115;
      view.snap();
    },
  });
  ports.forEach(({ x, z, dir, name }, i) => {
    L.touch('ferry-' + i, 'Ferry to ' + name, [x, PIER.y + 0.8, z - dir * 0.44], 2.38, () => {
      if (ride.on || ride.by || !L.secrets.screen) return;
      from = i;
      ride.to(...docks[i]);
      ride.board();
    });
  });
}
