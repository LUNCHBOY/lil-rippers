// A boarding car that follows the rim. Its feet use the same ride network
// messages as the ferries. The other cars stay plumb as the spokes turn.
import { PIER, WHEEL, downtown } from './pier-plan.js';
import { paint } from './pier.js';
const { PI, cos, sin, atan2, hypot, min, exp } = Math;
const [x, z] = downtown(WHEEL.x, WHEEL.z);
const W = { ...WHEEL, x, z };
const step = (2 * PI) / W.n,
  floor = PIER.y + W.cab,
  center = floor + W.radius;
const ivory = '#fff6de',
  teal = '#bddbe6',
  navy = '#2d3e62',
  hot = '#f8f8f9',
  gold = '#ffbf3d';
function wheel(o, side) {
  const pos = (a, z, r = W.radius) => [r * sin(a), -r * cos(a), z];
  const z = side * 1.28;
  for (let i = 0; i < W.n; i++) {
    const a = step * i,
      b = a + step;
    for (const r of [W.radius, W.radius - 0.55])
      for (const u of [a, a + step * 0.5]) {
        o.rod(pos(u, z, r), pos(u + step * 0.5, z, r), 0.093, paint(ivory, { seg: 6, open: 1 }));
      }
    o.rod([0, 0, z], pos(a, z), 0.087, paint(teal, { seg: 6, open: 1 }));
    o.rod(pos(a, z, W.radius - 0.54), pos(a + step * 0.5, z), 0.056, paint(gold, { seg: 5, open: 1 }));
    o.rod(pos(b, z, W.radius - 0.54), pos(a + step * 0.5, z), 0.056, paint(gold, { seg: 5, open: 1 }));
    o.rod(pos(a, z, W.radius - 0.54), pos(b, z, 1.3), 0.024, paint(ivory, { seg: 4, open: 1 }));
    o.ball(pos(a, z * 1.07), 0.156, { m: 'glow', c: gold, s: null, seg: 9, rings: 6 });
    if (side < 0) o.rod(pos(a, -z), pos(a, z), 0.064, paint(navy));
  }
  o.rod([0, 0, z], [0, 0, z * 1.22], 1.11, paint(teal, { seg: 16 }));
  o.rod([0, 0, z * 1.22], [0, 0, z * 1.32], 0.81, paint(gold, { seg: 16 }));
  o.rod([0, 0, z * 1.32], [0, 0, z * 1.36], 0.54, paint(hot, { seg: 16 }));
  if (side < 0) o.rod([0, 0, -1.34], [0, 0, 1.34], 0.22, paint(navy));
}
// two coats and no more: cars that look alike are drawn with one order
const COATS = ['#e4574c', '#3f97a6'];
/** a gondola: a round tub with a painted belt, six window posts, a domed roof in the same colour */
function car(o, i = 0) {
  const c = COATS[i % 2];
  o.lathe([0, 1.94, 0], [[0.8, -0.03], [0.97, 0], [0.96, 0.07, c], [0.84, 0.2, c], [0.56, 0.32, c], [0.22, 0.39, c], [0.1, 0.4, gold], [0.08, 0.5, gold], [0, 0.52, gold]], paint(ivory, { seg: 16 })); // prettier-ignore
  o.lathe(
    [0, 1.84, 0],
    [
      [0.885, 0],
      [0.885, 0.11],
    ],
    paint(navy, { seg: 16 }),
  );
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3;
    o.rod([sin(a) * 0.865, 0.9, cos(a) * 0.865], [sin(a) * 0.855, 1.92, cos(a) * 0.855], 0.035, paint(navy, { open: 1, seg: 5 })); // prettier-ignore
  }
  o.lathe([0, 0, 0], [[0, -0.24], [0.42, -0.22], [0.72, -0.12], [0.88, 0.06], [0.91, 0.16], [0.93, 0.16, c], [0.93, 0.34, c], [0.91, 0.34], [0.91, 0.5], [0.94, 0.52, gold], [0.94, 0.57, gold], [0.82, 0.57, gold], [0.81, 0.5], [0.81, 0], [0, 0]], paint(hot, { seg: 16 })); // prettier-ignore
  o.lathe([0, 0.86, 0], [[0.91, 0], [0.92, 0.04], [0.91, 0.075], [0.84, 0.075], [0.84, 0]], paint(ivory, { seg: 16 })); // prettier-ignore
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * PI) / 4;
    o.rod([sin(a) * 0.87, 0.55, cos(a) * 0.87], [sin(a) * 0.87, 0.88, cos(a) * 0.87], 0.026, paint(navy, { seg: 5, open: 1 })); // prettier-ignore
  }
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) {
      o.rod([k * 0.67, 0.4, side * 0.62], [k * 0.64, 1.95, side * 0.88], 0.047, paint(navy, { seg: 6 }));
      o.rod([k * 0.64, 1.95, side * 0.88], [0, W.pivot, side * 1.13], 0.047, paint(navy, { seg: 6 }));
    }
    o.rod([0.55 * side, 0.5, 0.66], [0.55 * side, 1.9, 0.66], 0.035, paint(gold));
  }
}
export function skyWheel(L) {
  const halves = [-1, 1].map((side) => {
    const ring = L.put((o) => wheel(o, side), [W.x, center + W.pivot, W.z]);
    const legs = L.put(
      (o) => {
        for (const s of [-1, 1]) {
          o.rod([s * 4.2, 0.43, 2.12], [0, W.cab + W.radius + W.pivot, 1.44], 0.25, paint(teal, { r2: 0.17, seg: 12 }));
          // a collar at the foot, two belts higher up
          const on = (t) => [s * 4.2 * (1 - t), 0.43 + (W.cab + W.radius + W.pivot - 0.43) * t, 2.12 - 0.68 * t];
          for (const [a, b, r, c] of [[0.008, 0.03, 0.34, navy], [0.03, 0.045, 0.3, gold], [0.22, 0.25, 0.262, gold], [0.25, 0.33, 0.255, ivory]]) o.rod(on(a), on(b), r, paint(c, { seg: 12 })); // prettier-ignore
        }
      },
      [W.x, PIER.y, W.z],
    );
    if (side < 0) legs.rotation.y = PI; // the same pair, turned round
    return { side, ring, legs };
  });
  const cars = Array.from({ length: W.n }, (_, i) => L.put((o) => car(o, i), [W.x, floor, W.z]));
  let angle = 0;
  const bell = () => L.play('bell', [W.x, floor + 1, W.z], 19, 0.9);
  const ride = L.ride('seattle.wheel', {
    at: [W.x, floor, W.z],
    yaw: 0,
    r: 2.02,
    solid: 0.83,
    far: 0.85,
    words: 'Ride the Seattle Great Wheel',
    leave: 'Return to the pier',
    pose: 'basket',
    with: { rope: [-0.55, 1.63, 0.53], rim: [0.39, 0.91, 0.59] },
    on(s) {
      s.elapsed = 0;
      angle = 0;
      bell();
      const v = L.secrets.screen.view;
      v.yaw = 0;
      v.pitch = -0.16;
    },
    step(s, h, dt) {
      s.elapsed += dt * (h.sprint ? 1.65 : 1);
      const t = min(s.elapsed / 20, 1);
      // Slow down at the platform and at the top, accelerate through the sides.
      const a = t * 2 * PI - 0.27 * sin(t * 4 * PI);
      s.x = W.x + sin(a) * W.radius;
      s.y = center - cos(a) * W.radius;
      return t < 1;
    },
    off: () => [W.x, PIER.y, W.z - 1.72, PI],
    done(s) {
      angle = 0;
      s.x = W.x;
      s.y = floor;
      ride.moved();
      bell();
    },
  });
  L.each((dt) => {
    if (ride.on || ride.by) angle = atan2(ride.s.x - W.x, center - ride.s.y);
    else {
      const p = L.me();
      if (p && hypot(p.x - W.x, p.z - W.z) < 13) {
        angle += (Math.round(angle / step) * step - angle) * (1 - exp(-5 * dt));
      } else angle = (angle + dt * 0.157) % (2 * PI);
    }
    // Cut away the near support while riding. Looking across the other side
    // of the car reveals it again.
    for (const { ring, legs, side } of halves) {
      ring.rotation.z = angle;
      ring.visible = legs.visible = !ride.on || side * (L.eye.z - W.z) < 0.64;
    }
    for (let i = 0; i < cars.length; i++) {
      const a = angle + step * i;
      cars[i].position.set(W.x + sin(a) * W.radius, center - cos(a) * W.radius, W.z);
    }
  });
}
