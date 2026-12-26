// The lens, focus and collected species. Kept free of rendering code so that
// sight lines and the exact frame a shutter can fire can be checked in node.
import { WATER, landAt, reedAt } from './ground.js';
const { tan, PI, max, min, abs, hypot, atan2 } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const HOLD = {
  eye: [-1.35, 1.24, 16.8], // before the lens
  yaw: [-2.95, -1.78], // how far it turns: from the trees in the north to the end of the papyrus
  pitch: [-0.24, 0.26],
  fov: 24,
  secs: 32,
  kinds: 5,
  film: 6,
  focus: 0.36, // seconds in steady view before the frame turns gold
  frame: [0.17, 0.13],
  turn: 0.62, // radians a second with the stick
  rush: 0.56, // faster than that rustles
  nerve: 0.64, // seconds of rustling they put up with
};
/** what to aim at: how high its middle is, how much of the picture it needs */
const SIZE = { elephant: [1.5, 1.5], hippo: [1.0, 0.8], lechwe: [0.75, 0.6], zebra: [0.9, 0.7], giraffe: [2.6, 1.8], croc: [0.15, 0.9], egret: [0.35, 0.28], eagle: [0.3, 0.35] }; // prettier-ignore
SIZE.ram = SIZE.lechwe;
const LABEL = { elephant: 'Elephant', hippo: 'Hippo', lechwe: 'Lechwe', zebra: 'Zebra', giraffe: 'Giraffe', croc: 'Crocodile', egret: 'Egret', eagle: 'Fish eagle' };
export const species = (a) => LABEL[a.kind === 'ram' ? 'lechwe' : a.kind];
/** can it be seen from there? Over the reeds and the land, step by step */
export function sight([ex, ey, ez], x, y, z) {
  const d = hypot(x - ex, z - ez),
    n = Math.ceil(d / 0.4);
  for (let i = 2; i < n - 1; i++) {
    const t = i / n,
      a = ex + (x - ex) * t,
      b = ez + (z - ez) * t,
      h = ey + (y - ey) * t,
      r = reedAt(a, b);
    if ((r && WATER + r * 0.9 > h) || landAt(a, b) > h) return false;
  }
  return true;
}
/** the animal nearest to the middle of the picture, and big enough in it. all: herd.js */
export function aim(all, eye, yaw, pitch, fov) {
  let best = null,
    near = 1;
  const h = tan((fov * PI) / 360);
  for (const a of all) {
    const s = SIZE[a.kind];
    if (!s || a.show === 0) continue;
    const y = a.y + s[0] * a.k,
      dx = a.x - eye[0],
      dz = a.z - eye[2],
      d = hypot(dx, dz);
    if (d > 62 || (a.kind === 'hippo' && a.up !== undefined && a.up < 0.55 && a.act !== 'asleep' && a.act !== 'go')) continue;
    const u = abs(wrap(atan2(dx, dz) - yaw)),
      v = abs(atan2(y - eye[1], d) - pitch),
      r = min(0.01, s[1] * a.k * 0.23 / d),
      q = max(u / (h * HOLD.frame[0] + r), v / (h * HOLD.frame[1] + r));
    if (q < near && sight(eye, a.x, y, a.z)) (near = q), (best = a);
  }
  return best;
}
/** A clue after a long search. Never direct a player to a hidden animal,
 * a duplicate species or a point beyond the actual stops of the tripod. */
export function nearby(all, got, yaw, pitch) {
  let nearest = Infinity, clue = '';
  const { eye } = HOLD;
  for (const a of all) {
    const name = species(a);
    if (!name || got.has(name)) continue;
    const x = a.x - eye[0], z = a.z - eye[2],
      y = a.y + SIZE[a.kind][0] * a.k - eye[1],
      turn = clamp(atan2(x, z), ...HOLD.yaw),
      tilt = clamp(atan2(y, hypot(x, z)), ...HOLD.pitch),
      dx = turn - yaw, dy = tilt - pitch, d = hypot(dx, dy);
    if (d >= nearest || aim(all, eye, turn, tilt, HOLD.fov) !== a) continue;
    nearest = d;
    const way = abs(dx) > abs(dy) ? dx > 0 ? 'left' : 'right' : dy > 0 ? 'up' : 'down';
    clue = name + ' · look ' + way;
  }
  return clue || 'Scan the riverbank';
}
/** Let the frame settle, then take a single exposure on the shutter press.
 * Holding the button cannot queue a shot or fire automatically. */
export class Focus {
  constructor() {
    this.got = new Set();
    this.left = HOLD.film;
    this.subject = null;
    this.steady = 0;
  }
  get ready() {
    return this.steady >= HOLD.focus;
  }
  get short() {
    return this.got.size + this.left < HOLD.kinds;
  }
  step(dt, animal, speed, hands, blocked = false) {
    if (animal !== this.subject || speed > 0.12 || blocked) this.steady = 0;
    this.subject = animal;
    if (blocked || this.short || !this.left) return '';
    if (animal && speed <= 0.12) this.steady = min(HOLD.focus, this.steady + dt);
    if (!hands.hit) return '';
    this.left--;
    if (!this.ready) return '';
    const name = species(animal);
    if (this.got.has(name)) return '';
    this.got.add(name);
    return name;
  }
}
