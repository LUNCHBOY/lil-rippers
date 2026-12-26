// What nobody walks up to: the plain behind Angola with its palms and thorn trees, the bush behind the camp, the dark line of forest on the horizon.
import { tone, dice } from '../kit/draw.js';
import { C } from './look.js';
import { palm, thornTree } from './wild.js';
const { sin, cos, PI, max, abs } = Math,
  G = (c) => ({ m: 'glow', c, s: null, two: 1 });
/** forest as a line: ragged, lower in the west where the plain is open. From far to near */
export function horizon(out) {
  for (const [R, h, c, s] of [
    [420, 11, '#c9ab9e', 1],
    [270, 8.5, '#a88a86', 4],
    [170, 6.6, '#84706e', 7],
  ]) {
    // prettier-ignore
    const n = 150,
      y = (a) => {
        const west = max(0, cos(a - PI)) ** 1.4,
          k = 0.62 + 0.2 * sin(a * 9 + s) + 0.12 * sin(a * 23 + s * 2) + 0.14 * abs(sin(a * 47 + s * 3));
        return h * k * (1 - west * (R < 200 ? 1.15 : R < 300 ? 0.62 : 0.25));
      };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 1) / n) * 2 * PI,
        q = (t, v) => [-12 + cos(t) * R, v, sin(t) * R];
      if (y(a) < 0.15 && y(b) < 0.15) continue;
      out.poly([q(a, -2), q(b, -2), q(b, max(-1, y(b))), q(a, max(-1, y(a)))], G(c));
    }
  }
}
/** palms and thorn trees on the plain, in twos and threes; the bush behind the camp */
export function trees(out) {
  const r = dice(19);
  for (const [x, z, h] of [[-56, -19, 7.5], [-59, -16, 6.2], [-68, 12, 8.4], [-71, 15, 6.6], [-52, 21, 6.4], [-83, -34, 8.8], [-87, -31, 7.2], [-96, 4, 8.2], [-100, 8, 6.8], [-93, 9, 9], [-120, -52, 8], [-128, 40, 9], [-124, 43, 7]]) palm(out, x - 32, z, h, x + z, { far: 1, k: 1.5 }); // prettier-ignore
  for (const [x, z, h, w] of [[-64, -6, 5.6, 9], [-77, 28, 6.4, 10], [-104, -18, 7, 12], [-90, -60, 7, 12], [-58, 40, 6, 9], [-140, 10, 8, 14], [-73, -44, 6, 10]]) thornTree(out, x - 32, z, h, w, abs(x * 3 + z), { far: 1, n: 3 }); // prettier-ignore
  // the camp's side: closer, taller, darker
  for (const [x, z, h, w] of [[33, -14, 7, 8], [37, -3, 8, 9], [32.5, 7, 6.5, 7.5], [36, 16, 7.6, 9], [30, 27, 7, 8], [17, 29, 7.4, 9], [5, 30, 6.6, 8], [26, -27, 7.6, 9], [14, -28, 8, 9], [44, 6, 9, 11], [43, -18, 9, 11], [40, 27, 9, 11]]) thornTree(out, x, z, h, w, x * 2 + abs(z), { far: 1, n: 4 }); // prettier-ignore
  for (let i = 0; i < 34; i++) {
    const a = -1.25 + (i / 33) * 2.75,
      s = r.in(2.6, 4.6);
    let R = 31 + r() * 9;
    // none grows through the fence
    while (2 + cos(a) * R < 28.4 + s / 2 && abs(sin(a) * R * 0.92) < 22.6 + s / 2) R += 0.5;
    const x = 2 + cos(a) * R,
      z = sin(a) * R * 0.92;
    out.plant({ kind: 'bush', at: [x, -0.3, z], size: [s, r.in(1.8, 3.4), s], color: r.of([C.leaf3, C.thorn, '#66703f', '#8a8048']), color2: '#b09a52', share: 0.3, seed: 200 + i, dab: 0.6, far: 1 }); // prettier-ignore
  }
  // and on Angola's side low scrub, far enough apart to see the herds
  for (let i = 0; i < 16; i++) {
    const x = -80 - r() * 60,
      z = r.in(-60, 60),
      s = r.in(1.6, 3.2);
    out.plant({ kind: 'bush', at: [x, -0.3, z], size: [s, s * 0.55, s], color: r.of([C.thorn, '#8a8048', C.leaf3]), color2: '#c0a860', share: 0.3, seed: 260 + i, dab: 0.6, far: 1 }); // prettier-ignore
  }
  // Nobody gets to them, and no camera: nothing here is solid. Before, two thirds of all that was solid in this place were these leaves, and each of them
  // was looked at three times on the way in
  out.col.length = out.more.length = 0;
}
export { tone };
