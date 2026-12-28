import { envelope, basket } from '../anatolia/balloon.js';
import { ink, gold, white, red, teal, paint } from './hall.js';

const dock = [16, 0, -18],
  heading = Math.atan2(-dock[0], -dock[2]);
function balloon(o) {
  basket(o, 1.65, 1.4, 0.92);
  envelope(o, 3.5, 8.1, (i, k) => (k === 2 || k === 7 ? gold : [red, '#ffe2b8', teal, '#ffe2b8'][i % 4]), 16, 'glow'); // lit from inside
  for (const x of [-0.76, 0.76])
    for (const z of [-0.61, 0.61]) {
      o.rod([x, 0.87, z], [x * 0.52, 3.27, z * 0.52], 0.026, paint(ink));
      o.ball([x, 0.8, z], 0.085, paint(gold));
    }
  o.box([0, 2.64, 0], [0.53, 0.34, 0.53], paint(ink));
  o.box([0, 2.94, 0], [0.3, 0.45, 0.3], paint(gold));
}
function smooth(t) {
  const a = Math.max(0, Math.min(1, t));
  return a * a * (3 - 2 * a);
}
// A lap of the island. Let the player look around freely throughout the flight.
export function flight(L) {
  const view = () => L.app.screen.view;
  let t, pitch;
  const ride = L.ride('sailport.balloon', {
    at: dock,
    yaw: heading,
    draw: balloon,
    pose: 'basket',
    solid: 0.88,
    r: 2.2,
    words: 'Harbour flight',
    leave: 'Land',
    far: 1.6,
    on() {
      t = pitch = 0;
      view().yaw = heading;
      L.play('bell', dock);
    },
    step(s, h, dt) {
      t += dt;
      const up = smooth(Math.min(t, 31 - t) / 5),
        a = heading + Math.PI * 2 * smooth((t - 3) / 25),
        radius = Math.hypot(dock[0], dock[2]) + up * 7;
      s.yaw = a;
      s.x = -Math.sin(a) * radius;
      s.z = -Math.cos(a) * radius;
      s.y = up * (19 + Math.cos(t * 1.35) * 0.38);
      s.roll = up * 0.02 * Math.sin(t * 1.2);
      const tilt = -up * 0.43;
      view().spin(0, tilt - pitch);
      pitch = tilt;
      return t < 31;
    },
    off: () => [14.3, 0, -17, heading],
    done() {
      view().spin(0, -pitch);
      view().yaw = heading;
      ride.to(...dock, heading);
    },
  });
}
