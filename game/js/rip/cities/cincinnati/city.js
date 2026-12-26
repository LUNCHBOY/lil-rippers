import { city } from '../kit/place.js';
import { real, SOUNDS, steady } from '../kit/sound.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { wildlife } from './animals.js';
import { swans } from './lake.js';
import { train } from './buildings.js';
import { secrets } from './secrets.js';
function life(L) {
  L.hear(
    [
      { kind: 'garden', at: [0, 2, 11], to: [0, 2, -11], r: 53 },
      { kind: 'tops', at: [0, 0.5, 0] },
      { kind: 'leaves', at: [9, 2, 13] },
      { kind: 'water', at: [-14, 0.12, -4], r: 9 },
      { kind: 'water', at: [16, 0.12, 12], r: 8 },
      { kind: 'chirp', at: [6, 4, -5] },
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
  L.sky({ n: 5, r: 16, y: 12, at: [0, 0] });
  secrets(L, wildlife(L));
  swans(L);
  const engine = L.put(train, [-20, 4.36, 10.85]);
  let x = -16;
  L.each((dt) => {
    x += dt * 4.1;
    if (x > 57) x -= 94;
    if (engine.position.x < -4 && x >= -4) L.play('whistle', [0, 4, 10.85], 23, 0.94);
    engine.position.x = x;
  });
}
export default city(CITY, { signs: SIGNS, life, colours: ['#eb4938', '#178866'] });
