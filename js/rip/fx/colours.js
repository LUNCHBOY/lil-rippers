// Whose is it? Every effect answers with a colour. Two seats never get the same one, whatever they painted.
//   seatColours(seats, given) -> [{ main, pale, deep, second }, ×2]     hex. The stage may use main for names and bars, so all agree
import { P, lift } from '../../throwfx/ink.js';
import { hex } from '../../util.js';
const to = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); // prettier-ignore
export const mix = (a, b, k) => {
  const p = hex(a),
    q = hex(b);
  return to(...p.map((v, i) => v + (q[i] - v) * k));
};
const hue = (h) => {
    const [r, g, b] = hex(h),
      hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      d = hi - lo;
    if (d < 34) return -1;
    const q = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return q * 60;
  },
  far = (a, b) => {
    const p = hue(a),
      q = hue(b);
    if (p < 0 || q < 0) return p === q ? 0 : 90;
    const d = Math.abs(p - q);
    return Math.min(d, 360 - d);
  };
/** can nobody take the one for the other? */
export const apart = (a, b) => far(a, b) > 48;
const set = (main, second) => ({
  main,
  pale: mix(main, P.white, 0.55),
  deep: mix(main, P.ink, 0.5),
  second,
});
const SPARE = [P.vermilion, P.cobalt, P.pink, P.jade, P.butter];
/** given: two colours somebody chose already (the stage's, so that names, rings and effects agree) */
export function seatColours(seats = [], given) {
  const out = [];
  for (let i = 0; i < 2; i++) {
    const p = seats[i]?.ripper?.paint || {},
      own = [p.a, p.b, p.c].filter((h) => /^#[0-9a-f]{6}$/i.test(h || '') && hue(h) >= 0).map(lift),
      list = [...own, ...(i ? [...SPARE].reverse() : SPARE)],
      main = given?.[i] || list.find((h) => !i || far(h, out[0].main) > 42) || SPARE[i];
    out.push(set(main, own.find((h) => h !== main) || P.butter));
  }
  return out;
}
