// The six bars of the gallery xylophone. Each is an ordinary exhibit.
import { tone } from '../kit/draw.js';
import { U } from './plan.js';
import { W, mot } from './clay.js';
const BARS = 6;
export const PLACE = { x: 5.6, y: U + 0.14, z: -27.6 },
  COL = ['#e8443f', '#ff9a3c', '#ffd34f', '#3fae7a', '#3f8fd8', '#9a62c8'],
  WHO = ['cat', 'goose', 'top', 'owl', 'fish', 'horse'],
  STEP = 0.33,
  NOTE = [1, 1.125, 1.25, 1.5, 1.667, 2];
/** seen from where one stands the first bar is on the left, that is +x */
const barX = (i) => PLACE.x + ((BARS - 1) / 2 - i) * STEP;
/** the bars: each its colour and its animal, every one a thing of its own, so that it can jump */
export function bars(L) {
  const { y: Y, z: Z } = PLACE, DARK = '#4a2a38', mine = (g) => (L.zones.things('music', g), g); // prettier-ignore
  return COL.map((c, i) => {
      const g = mine(L.put((o) => {
        const l = 0.42 - i * 0.022, w = 0.14;
        o.span([-w, 0, -l], [w, 0.045, l], W(tone(c, -0.15), { cap: c }));
        // two pale lines and the animal, upright for whoever plays
        const top = (P, col, y) => o.poly(P.map(([u, v]) => [-u, y, v]), { m: 'mark', c: col, s: null, two: 1 });
        for (const v of [-l + 0.05, l - 0.07]) top([[-w + 0.02, v], [w - 0.02, v], [w - 0.02, v + 0.02], [-w + 0.02, v + 0.02]], tone(c, 0.45), 0.047); // prettier-ignore
        const flatOut = { poly: (P, q) => o.poly(P.map(([u, v, z]) => [-u, 0.047 + z, v]), { ...q, two: 1 }) };
        mot(flatOut, WHO[i], 0, 0, 0.24, 0, ['#fff1d6', tone(c, 0.35), DARK]);
      }, [barX(i), Y + 0.69, Z])); // prettier-ignore
      return { g, a: 0, v: 0 };
    });
}
/** six sounds, one for every bar */
export const barSounds = (sample = 'knock', gain = 0.42) => Object.fromEntries(NOTE.map((n, i) => ['bar' + i, { play: (k) => (k.sample(sample, gain, 0.95 * n), k.sample('bell', 0.05, 0.9 * n)) }])); // prettier-ignore
