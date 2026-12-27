// A round trip from the hotel. The pilot follows the wind, the passenger controls the burner.
import { G } from './plan.js';
import { airship } from './balloon.js';

const [x, y, z] = G.balloon.at,
  yaw = (-2 * Math.PI) / 3;
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const landing = [x - 1.25, y, z + 0.6, yaw];
export function flight(L, fire) {
  let view;
  const ride = L.ride('valley-flight', {
    at: G.balloon.at,
    yaw,
    pose: 'basket',
    draw: airship,
    r: 1.9,
    solid: 0.78,
    words: 'Fly over the valley · Jump to heat',
    leave: 'Step out',
    far: 1.65,
    seats: [[0, 0.02, 0.12]],
    with: { rim: [0.28, 0.93, 0.42], rope: [-0.25, 1.6, 0.04] },
    on(s) {
      Object.assign(s, { time: 0, heat: 0, climb: 0, flare: 1.8, held: false });
      view = ride.kit.screen.view;
      view.yaw = yaw;
      view.pitch = -0.17;
      fire();
    },
    step(s, a, dt) {
      const t = (s.time += dt),
        drift = smooth((t - 2.3) / 16),
        u = Math.sin(Math.PI * drift),
        air = smooth(t / 5.4) * smooth((21 - t) / 5.4);
      if (a.jump && !s.held && s.flare < 0.7 && t < 17) {
        s.flare = 1.8;
        fire();
      }
      s.held = a.jump;
      s.flare = Math.max(0, s.flare - dt);
      s.with.pull = Math.min(1, s.flare * 2);
      // The bag holds heat for a while after each pull. Bleed it off on final approach.
      const target = s.flare && t < 17 ? 6.5 : 0;
      s.climb += ((target - s.heat) * 1.18 - 1.95 * s.climb) * dt;
      s.heat += s.climb * dt;
      s.x = x + u * (6 + 5 * Math.cos(Math.PI * drift));
      s.z = z - 17 * u * u;
      s.y = y + air * (9.5 + s.heat + 0.22 * Math.sin(2 * t));
      s.yaw = yaw + u * 1.33;
      s.roll = air * 0.032 * Math.sin(t * 1.6);
      s.pitch = air * 0.014 * Math.cos(t * 2.2);
      return t < 21;
    },
    off: (s) => (s.time < 0.55 || s.time >= 20.5 ? landing : null),
    done(s) {
      s.with.pull = 0;
      ride.to(x, y, z, yaw);
      view.pitch = -0.02;
    },
  });
  return ride;
}
