// A stone that skips, the numbers only. Pure: tests/city-seattle.test.mjs throws a few. While one holds, the arm goes back and stays there, and the stone in
// the hand tips from side to side. How far it runs over the water is how far the arm was back and how flat the stone lay, as one sees both.
const { min, max, abs, cos, round } = Math;
export const NEED = 7, // so many skips, and it is yours
  STONES = 5,
  MOST = 10,
  TAP = 0.12, // seconds. Shorter is no throw
  BACK = 0.9, // seconds until the arm is as far back as it goes
  TIPS = 0.62; // radians to each side
const PACE = 2.6;
/** t: seconds since one holds. How the stone lies: 0 flat */
export const tilt = (t) => cos(max(0, t) * PACE) * TIPS;
/** how far the arm is back, 0..1 */
export const pull = (t) => { const k = min(1, max(0, t) / BACK); return k * k * (3 - 2 * k); }; // prettier-ignore
/** how often it touches the water before it sinks */
export const skips = (t) => max(1, min(MOST, round(1 + pull(t) * (0.35 + 0.65 * (1 - abs(tilt(t)) / TIPS)) * 9.4)));
