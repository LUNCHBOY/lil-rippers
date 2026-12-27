// Who lives up here: white goats with short black horns, and a marmot that whistles before one sees it. Each in parts, so that they can move.
import { lump, whole, patch, soft } from '../kit/pets.js';
const { PI } = Math,
  WOOL = '#fff4e2',
  SHADE = '#e6d6cc',
  DARK = '#33283f';
const eye = (out, H, s, e = 1.18, k = 1) => {
  patch(out, H, s * 1.02, e, 0.23 * k, 0.24 * k, '#2b2140', 0.002);
  patch(out, H, s * 1.02 - 0.07, e - 0.09, 0.08 * k, 0.09 * k, '#ffffff', 0.004);
};
/** the goat without its head: wool down to the knees, a hump over the shoulders. Its feet at 0, about 0.95 high there */
export function goatBody(out) {
  whole(out, lump([0, 0.64, -0.06], [0.2, 0.235, 0.42], 0.92), WOOL, 16, 10);
  whole(out, lump([0, 0.76, 0.2], [0.165, 0.2, 0.22], 0.95), WOOL, 14, 9);
  whole(out, lump([0, 0.6, 0.31], [0.13, 0.22, 0.14], 0.95), WOOL, 12, 8); // the bib
  for (const s of [-1, 1])
    for (const [z, k] of [[0.24, 1], [-0.33, 1.12]]) {
      soft(out, [[s * 0.11, 0.6, z], [s * 0.125, 0.42, z + 0.01], [s * 0.12, 0.26, z]], [0.1 * k, 0.075 * k], SHADE, 8, 6);
      soft(out, [[s * 0.12, 0.3, z], [s * 0.118, 0.14, z - 0.005], [s * 0.12, 0.05, z + 0.01]], [0.036, 0.032], WOOL, 7, 5);
      out.lathe([s * 0.12, 0, z + 0.012], [[0.048, 0], [0.04, 0.06], [0, 0.065]], { m: 'prop', c: DARK, s: null, seg: 8 });
    } // prettier-ignore
  // tufts of wool along the belly
  for (let i = 0; i < 7; i++) { const z = -0.38 + i * 0.12, s = i % 2 ? 1 : -1; soft(out, [[s * 0.13, 0.5, z], [s * 0.14, 0.39 - (i % 3) * 0.02, z + 0.02]], [0.06, 0.012], i % 3 ? SHADE : WOOL, 6, 4); } // prettier-ignore
}
/** its head, from where the neck begins */
export function goatHead(out) {
  soft(out, [[0, -0.06, -0.04], [0, 0.08, 0.05], [0, 0.2, 0.12]], [0.125, 0.085], WOOL, 10, 7); // prettier-ignore
  const H = lump([0, 0.24, 0.19], [0.08, 0.088, 0.125], 0.95),
    M = lump([0, 0.2, 0.3], [0.052, 0.05, 0.075], 0.9);
  whole(out, H, WOOL, 14, 10);
  whole(out, M, '#fffaf0', 12, 8);
  patch(out, M, 0, 1.3, 0.55, 0.32, '#5a4458', 0.002);
  for (const s of [-1, 1]) {
    eye(out, H, s);
    soft(out, [[s * 0.07, 0.29, 0.13], [s * 0.15, 0.31, 0.1], [s * 0.19, 0.28, 0.1]], [0.026, 0.01], '#f3cfc4', 6, 5); // prettier-ignore
    soft(out, [[s * 0.035, 0.31, 0.17], [s * 0.042, 0.4, 0.14], [s * 0.05, 0.48, 0.06]], [0.02, 0.005], DARK, 7, 7); // prettier-ignore
  }
  soft(out, [[0, 0.15, 0.29], [0, 0.07, 0.28], [0, 0.0, 0.25]], [0.032, 0.006], SHADE, 7, 6); // prettier-ignore
  // a small content mouth
  soft(out, Array.from({ length: 6 }, (_, i) => { const t = -0.6 + i * 0.24; return M(t, 1.98 - (t / 0.6) ** 2 * 0.2, 0.002); }), [0.0035, 0.0035], '#5a4458', 5, 8); // prettier-ignore
}
export const goatTail = (out) => soft(out, [[0, 0, 0], [0, 0.04, -0.06], [0, 0.0, -0.11]], [0.04, 0.012], WOOL, 7, 5); // prettier-ignore
export const GOAT = { head: [0, 0.78, 0.32], tail: [0, 0.76, -0.45] };
const FUR = '#c98a4a', GREY = '#a9907f', PALE = '#ffe2b0'; // prettier-ignore
/** the marmot, sitting up: a pear with short arms */
export function marmotBody(out) {
  const S = lump([0, 0.17, 0], [0.135, 0.175, 0.125], 0.95);
  whole(out, S, FUR, 16, 12);
  patch(out, S, 0, 1.55, 0.85, 0.85, PALE, 0.003);
  patch(out, S, PI, 0.85, 0.9, 0.5, GREY, 0.003);
  for (const s of [-1, 1]) {
    soft(out, [[s * 0.1, 0.25, 0.05], [s * 0.1, 0.18, 0.11], [s * 0.05, 0.17, 0.145]], [0.032, 0.022], FUR, 7, 6); // prettier-ignore
    whole(out, lump([s * 0.075, 0.022, 0.09], [0.04, 0.022, 0.065], 0.95), '#7a4c3a', 10, 6);
  }
  soft(out, [[0, 0.06, -0.1], [0, 0.03, -0.2], [0, 0.06, -0.3]], [0.05, 0.03], '#a8683a', 8, 7); // prettier-ignore
}
export function marmotHead(out) {
  const H = lump([0, 0.07, 0.015], [0.1, 0.085, 0.105], 0.95),
    M = lump([0, 0.045, 0.1], [0.055, 0.042, 0.05], 0.95);
  whole(out, H, FUR, 16, 11);
  patch(out, H, 0, 0.5, 0.6, 0.35, GREY, 0.003);
  whole(out, M, PALE, 12, 8);
  patch(out, M, 0, 0.95, 0.5, 0.36, '#4a2f38', 0.003);
  for (const s of [-1, 1]) {
    eye(out, H, s * 0.72, 1.24, 1.12);
    patch(out, H, s * 1.35, 1.72, 0.26, 0.2, '#f0a07a', 0.002);
    whole(out, lump([s * 0.078, 0.135, -0.02], [0.024, 0.027, 0.014], 0.95), '#a8683a', 8, 6);
  }
  out.box([0, -0.006, 0.137], [0.026, 0.026, 0.008], { m: 'prop', c: '#fffaf0', s: null }); // two teeth
}
