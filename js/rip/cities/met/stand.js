// Step A: what will stand in the rooms, as plain blocks of the right size. Each of these goes when its wing is built.
import { tone } from '../kit/draw.js';
import { C } from './look.js';
import { U, STAIR } from './plan.js';
const { PI, cos, sin } = Math,
  /** a block on the ground: middle x z, foot y, size */
  B = (out, x, y, z, w, h, d, c, o) => out.box([x, y + h / 2, z], [w, h, d], { m: 'wall', c, cap: tone(c, 0.25), s: 'stone', skip: 'y', ...o }); // prettier-ignore
export const THINGS = {
};
/** what one sees outside: the avenue in the south, the park in the east. Flat, in a few steps */
export function avenue(out) {
  out.span([-130, -0.6, 22.5], [115, -0.04, 60], { m: 'ground', c: '#c9b3b0', s: null, skip: 'xXzZy' });
  out.span([-7, -0.6, 14], [60, -0.04, 22.5], { m: 'ground', c: '#d8c6bb', s: null, skip: 'xXzZy' });
  out.span([-70, -0.035, 33], [60, -0.03, 45], { m: 'ground', c: '#77688a', s: null, skip: 'xXzZy' });
  // a farther row, so that no gap between two houses looks out of the world
  out.span([-90, 0, 59], [80, 11, 60], { m: 'glow', c: '#c9a0a8', s: null, skip: 'xXZy' });
  // rows of windows, a few of them lit
  for (let i = 0; i < 9; i++) for (let u = 0; u < 5; u++) for (let v = 0; v * 2.3 < 12 + ((i * 7) % 5) * 2.4; v++) { const x = -64.7 + i * 14 + u * 2.4, y = 1.6 + v * 2.3; out.poly([[x + 1.2, y, 51.9], [x, y, 51.9], [x, y + 1.4, 51.9], [x + 1.2, y + 1.4, 51.9]], { m: 'glow', c: (i * 3 + u * 5 + v * 7) % 6 ? ['#a8708a', '#b98a86', '#8a6488', '#a06a68'][i % 4] : '#ffe6b0', s: null }); } // prettier-ignore
  for (let i = 0; i < 9; i++) out.span([-66 + i * 14, 0, 52], [-53 + i * 14, 15 + ((i * 7) % 5) * 2.4, 58], { m: 'glow', c: ['#d99a78', '#e8c39a', '#b9849a', '#c98a6a'][i % 4], s: null, skip: 'Zy' }); // prettier-ignore
}
export function park(out) {
  out.span([45, -0.6, -300], [500, -0.06, 300], { m: 'ground', c: '#8fbf6a', s: null, skip: 'xXzZy' });
  for (let i = 0; i < 26; i++) { const a = -1.25 + (i / 25) * 2.5, R = 30 + ((i * 11) % 5) * 5, x = 38 + cos(a) * R, z = sin(a) * R * 1.3; out.rod([x, -0.05, z], [x, 3.4, z], 0.38, { m: 'wall', c: '#7a5a58', s: null, seg: 7, open: 1 }), out.leaves([x, 5.4, z], 3.2, { c: ['#4f9a62', '#6fae5c', '#3f8262'][i % 3], flat: 0.9, s: null, seed: i }); } // prettier-ignore
}
export { PI, STAIR };
