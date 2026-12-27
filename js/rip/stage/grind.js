// The crown drags on the floor: sparks where it touches, and a grinding that grows with it. Drawn from the state every picture, so it begins and ends
// with it and there is nothing to take back online. The shapes and the sounds are fx's.
//   const g = new Grind(fx, me);   g.at(seat, root, view, dt)   every picture, for each of the two
import { RIPPER } from '../words.js';
import { THREE } from '../../render.js';
import { rumble } from './input.js';
const AT = new THREE.Vector3(),
  HOT = '#ffb02e',
  RED = '#ff5a24';
export class Grind {
  constructor(fx, me) {
    this.fx = fx;
    this.me = me;
    this.next = [0, 0];
    this.sound = [0, 0];
    this.shook = 0;
  }
  at(seat, root, v, dt) {
    const k = v.scrape || 0,
      { fx } = this;
    if (k < 0.05 || !dt) return;
    const l = Math.hypot(v.tiltX, v.tiltZ) || 1,
      x = v.tiltX / l,
      z = v.tiltZ / l,
      r = RIPPER.r * 1.02 * (v.size || 1);
    // the low side of the rim. It turns, so they fly off along it, and a little outwards
    AT.set(root.position.x + x * r, root.position.y + 0.02, root.position.z + z * r);
    if ((this.next[seat] -= dt) <= 0) {
      this.next[seat] = 0.045;
      fx.hits.sparks(AT, z + x * 0.45, -x + z * 0.45, 2 + Math.round(3 * k), { v: 1.6 + 2.2 * k, fan: 0.4, up: 0.6 + 0.9 * k, long: 0.11 + 0.1 * k, wide: 0.013 + 0.01 * k, a: k > 0.5 ? RED : HOT, life: 0.2 + 0.12 * k, seat }); // prettier-ignore
    }
    if ((this.sound[seat] -= dt) <= 0) {
      this.sound[seat] = 0.06;
      this.hear(k, seat === this.me || this.me < 0, fx.pan(root.position));
    }
    if (seat === this.me && (this.shook -= dt) <= 0) {
      this.shook = 0.16;
      rumble(0.12 + 0.3 * k, 0.1, 70 + 60 * k);
    }
  }
  /** one grain of it. They overlap, so it is one long rasp, higher and louder the deeper it bites */
  hear(k, mine, pan) {
    const t = this.fx.sound.take((mine ? 0.3 : 0.13) * (0.25 + 0.75 * k), pan);
    if (!t) return;
    t.sample('scrape', 0.67, 0.8 + 0.65 * k, 0, 0.115);
  }
}
