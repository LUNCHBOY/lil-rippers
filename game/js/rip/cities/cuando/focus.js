// Group portraits from the hide. Preview and shutter share the same projected frame.
import { WATER, landAt, reedAt } from './ground.js';
const { tan, PI, max, min, abs, hypot, sin, cos } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
export const HOLD = {
  eye: [-1.35, 2.7, 16.8], // over the foreground reeds
  yaw: [-2.95, -1.78], // how far it turns: from the trees in the north to the end of the papyrus
  pitch: [-0.24, 0.26],
  fov: 24,
  secs: 24,
  kinds: 5,
  film: 3,
  frame: [0.51, 0.29],
  turn: 0.59,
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
/** Project animal centres onto the actual film plane. Reject submerged,
 * hidden and off-frame animals, then count each species once per shot. */
export function compose(all, yaw, pitch, marks) {
  const [ex, ey, ez] = HOLD.eye, h = tan(HOLD.fov * PI / 360), names = new Set();
  for (const a of all) {
    const s = SIZE[a.kind], name = species(a);
    if (!s || a.show === 0 || names.has(name)) continue;
    if (a.kind === 'hippo' && a.up < 0.55 && a.act !== 'asleep' && a.act !== 'go') continue;
    const x = a.x - ex, z = a.z - ez, y = a.y + s[0] * a.k - ey,
      along = x * sin(yaw) + z * cos(yaw), right = z * sin(yaw) - x * cos(yaw),
      depth = along * cos(pitch) + y * sin(pitch), up = y * cos(pitch) - along * sin(pitch);
    if (depth <= 0 || hypot(x, z) > 62 || abs(right) > depth * h * HOLD.frame[0] || abs(up) > depth * h * HOLD.frame[1]) continue;
    if (sight(HOLD.eye, a.x, y + ey, a.z)) {
      names.add(name);
      marks?.push({ name, x: right / depth, y: up / depth });
    }
  }
  return [...names];
}

export class Album {
  constructor() {
    this.yaw = -2.16;
    this.pitch = 0.035;
    this.left = HOLD.film;
    this.got = new Set();
    this.marks = [];
    this.frame = this.fresh = [];
  }
  get won() { return this.got.size >= HOLD.kinds; }
  step(dt, all, hands) {
    if (this.won || !this.left) return;
    this.yaw = clamp(this.yaw - hands.mx * HOLD.turn * dt - (hands.dx || 0) * 0.35, ...HOLD.yaw);
    this.pitch = clamp(this.pitch + hands.mz * HOLD.turn * dt * 0.55 - (hands.dy || 0) * 0.35, ...HOLD.pitch);
    this.marks.length = 0;
    this.frame = compose(all, this.yaw, this.pitch, this.marks);
    this.fresh = this.frame.filter((name) => !this.got.has(name));
    if (!hands.hit) return;
    this.left--;
    for (const name of this.fresh) this.got.add(name);
    return this.fresh;
  }
}
