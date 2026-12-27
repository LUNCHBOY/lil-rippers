// The mountain's secrets. Locations are in hidden.js.
import { dice } from '../../../map/shape.js';
import { Slalom } from './descent.js';
import { KINDS } from './nature.js';
import { HIDDEN } from './hidden.js';
const { sin, cos, PI } = Math;
/** a clump one stops for: larger than its neighbours, in a ring of small stones */
const clump = (out, i) => {
  const kind = ['bluebell', 'columbine', 'paintbrush', 'lupine', 'sunflower'][i],
    q = dice(77 + i * 31);
  for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.045 * k; KINDS[kind](out, cos(a) * r, 0, sin(a) * r, 0.5 + 0.13 * q() - r * 0.3, q, 2.1); } // prettier-ignore
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; out.lathe([cos(a) * 0.42, -0.02, sin(a) * 0.42], [[0.075, 0], [0.07, 0.05], [0, 0.075]], { m: 'prop', c: ['#e6d3b6', '#b9a08e', '#c99b78'][k % 3], s: null, seg: 5, flat: 1, turn: k }); } // prettier-ignore
};
export function hidden(L) {
  L.climb('timp.summit', HIDDEN['timp.summit']);
  L.secrets.list.push(new Slalom(L.secrets, HIDDEN['timp.slide']));
  L.gather('timp.meadow', { ...HIDDEN['timp.meadow'], draw: clump });
  L.find('timp.tent', { ...HIDDEN['timp.tent'], words: 'Look into the tent', act: () => L.play('leaves', HIDDEN['timp.tent'].at, 9, 0.8) });
  L.find('timp.hut', { ...HIDDEN['timp.hut'], words: 'Look inside', act: () => L.play('cups', HIDDEN['timp.hut'].at, 9, 0.7) });
}
