import { city } from '../kit/place.js';
import { onesided } from '../kit/onesided.js';
import { real, SOUNDS, steady } from '../kit/sound.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { wildlife } from './animals.js';
import { swans } from './lake.js';
import { train } from './buildings.js';
import { secrets } from './secrets.js';
import { north } from './north-life.js';
import { people } from '../malibu/still.js';
function life(L) {
  L.hear(
    [
      { kind: 'garden', at: [0, 2, 11], to: [0, 2, -66], r: 53 },
      { kind: 'tops', at: [0, 0.5, 0] },
      { kind: 'leaves', at: [9, 2, 13] },
      { kind: 'water', at: [-14, 0.12, -4], r: 9 },
      { kind: 'water', at: [16, 0.12, 12], r: 8 },
      { kind: 'chirp', at: [6, 4, -5] },
      { kind: 'water', at: [-16, 0.8, -41], r: 9 },
      { kind: 'water', at: [22, 0.6, -43], r: 9 },
      { kind: 'water', at: [0, 1, -64.5], r: 8 },
      { kind: 'cups', at: [15, 1, -60], r: 13 },
      { kind: 'chirp', at: [-15, 3, -58] },
      { kind: 'leaves', at: [0, 4, -70] },
    ],
    {
      garden: steady('cincinnati/garden', -32),
      whistle: real('cincinnati/whistle', -24, SOUNDS.bell),
      surfacing: real('cincinnati/surfacing', -20, SOUNDS.splash),
    },
  );
  L.flock({
    at: [-0.6, -7.5],
    n: 6,
    r: 1.65,
    perch: [
      [-6, 2, -12.5],
      [8, 3, -5],
    ],
  });
  L.flock({
    at: [12.2, -58.8],
    n: 7,
    r: 1.5,
    perch: [
      [21, 4.3, -58],
      [21, 4.3, -62.5],
      [15.2, 1.6, -48.7],
    ],
  });
  L.sky({ n: 5, r: 16, y: 12, at: [0, 0] });
  L.sky({ n: 6, r: 21, y: 15, at: [0, -46] });
  secrets(L, wildlife(L));
  swans(L);
  north(L);
  const engine = L.put(train, [-20, 4.36, 10.85]);
  // two on the benches of every waggon, looking ahead
  people(L, [1, 2, 3].flatMap((i) => [-0.85, 0.35].map((a, k) => [a - i * 3.18, 0.86, 0.12 - k * 0.24, Math.PI / 2, 'sit', 0.94, i + k * 2])), engine); // prettier-ignore
  let x = -16;
  L.each((dt) => {
    x += dt * 4.1;
    if (x > 57) x -= 94;
    if (engine.position.x < -4 && x >= -4) L.play('whistle', [0, 4, 10.85], 23, 0.94);
    engine.position.x = x;
  });
}
const build = city(CITY, { signs: SIGNS, life, colours: ['#eb4938', '#178866'] });
export default async (R, app) => {
  const place = await build(R, app);
  onesided(place.group, CITY.sky.sun);
  return place;
};
