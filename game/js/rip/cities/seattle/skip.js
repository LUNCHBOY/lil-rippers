// Each stone sits crooked in the hand. The wrist steers its roll independently of the throwing stroke.
const { min, max, abs, sin, round } = Math;
export const NEED = 8,
  STONES = 5,
  TARGET = 3,
  MOST = 10,
  TAP = 0.12,
  TIPS = 0.72;
export function cadence(random = Math.random) {
  const sign = random() < 0.5 ? -1 : 1,
    start = Math.floor(random() * STONES),
    stones = Array.from({ length: STONES }, (_, i) => ({
      back: 1.34 + ((i * 3 + start) % STONES) * 0.15 + random() * 0.07,
      lean: sign * (i % 2 ? -1 : 1) * (0.39 + random() * 0.2),
      phase: random() * Math.PI * 2,
      pace: 2.6 + random() * 1.3,
    }));
  return (i) => stones[i];
}
export const steer = (roll, dx, dt) => min(TIPS, max(-TIPS, roll - dx * dt * 1.23));
export const tilt = (t, stone, roll = 0) =>
  max(-TIPS, min(TIPS, stone.lean + 0.14 * sin(t * stone.pace + stone.phase) + roll));
// Power climbs, then drops at the same speed. The dot reverses at the end of the rail.
export const pull = (t, stone) => 1 - abs(((t / stone.back) % 2) - 1);
export const skips = (t, stone, roll) => {
  const power = pull(t, stone), angle = abs(tilt(t, stone, roll));
  return max(1, round(1 + (MOST - 1) * power ** 4.5 * max(0, 1 - angle * 1.65)));
};
