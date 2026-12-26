// The instruments that sound when one touches them. No wrong notes: every hand plays a small tune. Sounds are the ones the game has;
// better ones are asked for in docs/notes/met-sound.md under the same names.
import { tone } from '../kit/draw.js';
import { U } from './plan.js';
import { W } from './clay.js';
import { gong } from './music.js';
import { barSounds, rest } from './tune.js';
const { sin, random, floor, PI } = Math,
  FIVE = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25], // five notes that always fit each other
  TUNES = [[0, 2, 3, 5], [3, 2, 4, 5], [5, 4, 3, 0], [0, 3, 1, 4], [2, 3, 5, 6]]; // prettier-ignore
/** notes of one sound after each other: gain, how deep, how fast */
const tune = (name, gain, deep, step, L) => (k) => (L || TUNES[floor(random() * TUNES.length)]).forEach((n, i) => k.sample(name, gain, deep * FIVE[n % 7] * (n > 6 ? 2 : 1), i * step)); // prettier-ignore
export const SOUND = {
  gong: { play: (k) => (k.sample('bell', 0.42, 0.3), k.sample('steel', 0.1, 0.4), k.sample('bell', 0.2, 0.45, 0.04)) },
  smallgongs: { play: tune('shopbell', 0.2, 0.6, 0.17) },
  ...barSounds(),
  drums: { play: (k) => [0, 0.2, 0.3, 0.5, 0.6].forEach((t, i) => k.sample('thud', i % 2 ? 0.26 : 0.42, i % 2 ? 1.25 : 0.72, t)) },
  harp: { play: tune('beads', 0.24, 0.8, 0.075, [0, 1, 2, 3, 4, 5, 6]) },
  pipes: { play: tune('bell', 0.16, 0.9, 0.13) },
  whistle: { play: (k) => [4, 5, 4].forEach((n, i) => k.sample('bell', 0.12, 1.5 * FIVE[n], i * 0.11)) },
  whirl: { play: (k) => k.sample('spin', 0.3, 0.8) },
  lamps: { play: (k) => [0, 1, 2, 4].forEach((n, i) => k.sample('pop', 0.2, FIVE[n], i * 0.06)) },
  keys: { play: tune('glass', 0.16, 0.8, 0.12, null) },
};
export function instruments(L) {
  L.hear([], SOUND);
  // the plate of the gong swings in its frame
  const plate = L.put((o) => { gong(o, 0, -1.0, 0.72); for (const s of [-1, 1]) o.rod([s * 0.42, -0.42, 0], [s * 0.42, 0, 0], 0.012, W('#fff1d6', { seg: 4 })); }, [-11.9, U + 0.14 + 2.2, -34.4], PI / 2), // prettier-ignore
    s = { a: 0, v: 0 };
  L.zones.things('music', plate);
  plate.rotation.order = 'YXZ';
  // notes that fly up from what was touched
  const N = Array.from({ length: 14 }, (_, i) => {
    const c = ['#ffd98a', '#ff7a59', '#8fe0c0', '#fff1d6'][i % 4],
      g = L.put((o) => { o.prism(Array.from({ length: 10 }, (_, k) => [sin((k / 10) * 2 * PI) * 0.055, Math.cos((k / 10) * 2 * PI) * 0.042]), -0.008, 0.008, W(c)); o.span([0.04, 0, -0.008], [0.055, 0.21, 0.008], W(c)); if (i % 3 === 0) o.prism([[0.055, 0.21], [0.055, 0.15], [0.13, 0.09], [0.12, 0.14]], -0.008, 0.008, W(tone(c, -0.1))); }, [0, -9, 0]); // prettier-ignore
    L.zones.things('music', g);
    g.scale.setScalar(0.001);
    return { g, t: 9, x: 0, y: 0, z: 0, p: i };
  });
  let next = 0;
  const fly = (L.notes = ([x, y, z], n = 5) => {
    for (let i = 0; i < n; i++) {
      const q = N[(next = (next + 1) % N.length)];
      (q.t = -i * 0.12), (q.x = x + (random() - 0.5) * 0.7), (q.y = y), (q.z = z + (random() - 0.5) * 0.5);
    }
  });
  /** id, words, where the hand goes, how near, sound, where the notes come from */
  const can = (id, words, at, r, sound, from = at, also) => L.touch(id, words, at, r, () => (sound && L.play(sound, at, 18, 1), fly(from), also?.())); // prettier-ignore
  const y = U + 0.14;
  can('gong', 'Strike the gong', [-11.2, y + 1.1, -34.4], 1.5, 'gong', [-11.6, y + 1.9, -34.4], () => (s.v += 2.6));
  can('gongs', 'Play the small gongs', [-11.1, y + 0.6, -36.0], 1.2, 'smallgongs', [-11.3, y + 0.9, -36]);
  can('drums', 'Beat the drums', [11.2, y + 0.9, -34.8], 1.7, 'drums', [11.4, y + 1.6, -34.8]);
  can('harp', 'Stroke the harp', [7.7, y + 1.0, -31.0], 1.4, 'harp', [7.7, y + 1.5, -31.1]);
  const run = rest(L);
  can('bars', 'Play the bars', [5.6, y + 0.8, -28.35], 1.4, '', [5.6, y + 1.1, -27.6], run);
  can('keys', 'Play the harpsichord', [-8.85, y + 0.9, -29.1], 1.4, 'keys', [-8.9, y + 1.2, -29.6]);
  L.each((dt) => {
    L.swing(s, dt, 14, 0.7);
    plate.rotation.x = s.a * 0.3;
    for (const q of N) {
      if (q.t > 2) continue;
      q.t += dt;
      const t = Math.max(0, q.t);
      q.g.position.set(q.x + sin(t * 4 + q.p) * 0.12, q.y + t * 0.75, q.z);
      q.g.scale.setScalar(q.t <= 0 || q.t >= 2 ? 0.001 : Math.min(1, t * 6) * Math.min(1, (2 - t) * 2) * 1.3);
      const e = L.eye;
      if (e) q.g.rotation.y = Math.atan2(e.x - q.x, e.z - q.z);
    }
  });
}
