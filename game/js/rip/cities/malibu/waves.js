// The same moving surface for boards, surfers and the sea shader. Runs in node.
import { SHORE } from './ground.js';
const { sin, exp, max, min } = Math,
  fract = (v) => v - Math.floor(v),
  step = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  /** seconds from one breaker to the same one again, how far out they rise, where they end */
  ROLL = { t: 27, far: -40, near: -13.6 },
  /** about every fourth is a large one */
  big = (n) => (fract(n * 0.382 + 0.05) < 0.26 ? 1.6 : 1),
  // Breakers collapse before the wading line. Use the local crest position,
  // not just its age, because the bay bends considerably along the beach.
  shallows = (z) => step(-13.5, -18.25, z),
  /** a crest falls steeply towards the beach and lies long behind: how far a wave that is h high reaches to both sides */
  AHEAD = (h) => 0.45 + 0.32 * h,
  BEHIND = (h) => 1.5 + 0.95 * h,
  bend = (x) => 1.3 * sin(x * 0.085 + 0.6) + 0.9 * sin(x * 0.031 + 2),
  spare = [0, 0, 0, 0],
  /** breaker k at x and time t: [its crest, how high, how far on its way 0..1, how much of it has broken] */
  wave = (x, k, t, to = [], i = 0) => {
    const q = t / ROLL.t + k / 3,
      f = fract(q),
      n = Math.floor(q) + k * 7,
      side = 0.7 + 0.3 * sin(x * 0.055 + n * 2.4);
    to[i] = ROLL.far + (ROLL.near - ROLL.far) * f + bend(x) + 0.7 * sin(x * 0.21 + n * 1.7);
    to[i + 1] = shallows(to[i]) * 1.75 * big(n) * side * step(0, 0.34, f) * (1 - step(0.82, 1, f));
    to[i + 2] = f;
    to[i + 3] = step(0.58, 0.8, f + 0.2 * sin(x * 0.075 + n * 3.1));
    return to;
  };
export { AHEAD, shallows, step, fract, ROLL, big, bend, wave };
export function high(x, z, t) {
  let y = SHORE.sea;
  const lee = step(0, 13, x + 19 + 0.6 * max(0, -28 - z));
  for (let k = 0; k < 3; k++) {
    const [c, all] = wave(x, k, t, spare),
      h = all * lee,
      r = (z - c) / (z > c ? AHEAD(h) : BEHIND(h));
    y += h * exp(-r * r);
  }
  return y + 0.05 * sin(x * 0.3 + t * 0.7) * (1 - step(-30, -16, z));
}
