// What a Lil Ripper does while nobody needs it: it breathes, blinks, looks around, tilts its head, watches something fly past. For the bench and the
// box, where it stands still and is looked at from close by. In a battle none of this runs.
//
//   const i = new Idle()    i.update(dt, x, y)     x, y: where it would look by itself, -1..1 (the mouse)
//   i.glance(up)            it has something new on its head (up) or below, and looks at it
//   i.yaw i.nod i.roll      the head, in radians. nod: down, roll: an ear towards the shoulder
//   i.gx i.gy               the eyes, -1..1. They always go first, and the head comes after
//   i.shut i.glad i.air     eyes shut now, a happy face now, how far it has breathed in (-1..1)
const { sin, min, max } = Math,
  any = (a, b) => a + Math.random() * (b - a),
  side = () => (Math.random() < 0.5 ? -1 : 1);
// Each one is a list of [seconds, yaw, nod, roll, what else]. The last one always ends on the way back to you
const BEATS = {
  // something over there
  look: () => { const s = side(); return [[any(0.9, 1.5), s * any(0.45, 0.7), any(-0.08, 0.08), 0]]; }, // prettier-ignore
  // left, and right: nobody there
  both: () => { const s = side(); return [[0.75, s * 0.6, 0, 0], [0.95, -s * 0.6, 0.02, 0]]; }, // prettier-ignore
  // what did you say?
  tilt: () => { const s = side(); return [[any(1, 1.5), s * 0.12, 0.02, s * 0.27]]; }, // prettier-ignore
  // a fly goes past, up there
  fly: () => { const s = side(); return [[0.45, s * 0.6, -0.18, 0], [0.5, s * 0.25, -0.3, 0], [0.5, -s * 0.2, -0.24, 0], [0.7, -s * 0.6, -0.1, 0]]; }, // prettier-ignore
  // its own crown: still there
  down: () => { const s = side(); return [[any(0.8, 1.2), s * 0.35, 0.26, 0], [0.5, -s * 0.2, 0.22, 0]]; }, // prettier-ignore
  // shakes itself
  shiver: () => [[0.5, 0, 0.06, 0, 'shiver']],
  // pleased to see you
  glad: () => [[0.85, 0, -0.08, side() * 0.12, 'glad']],
};
const NAMES = Object.keys(BEATS);

export class Idle {
  constructor() {
    this.t = any(0, 9); // two of them side by side never breathe together
    this.yaw = this.nod = this.roll = this.vy = this.vn = this.vr = 0;
    this.gx = this.gy = this.air = 0;
    this.shut = this.glad = false;
    this.plan = [];
    this.left = any(0.7, 1.4); // it does something soon after you come in
    this.was = '';
    this.wink = any(0.6, 2);
    this.again = false;
  }
  /** back to you, at once: somebody touches it */
  rest() {
    this.plan.length = 0;
    this.left = any(1, 2);
    this.glad = false;
  }
  /** what is that? Up on its head or down there, each time from the other side, and then it is pleased with it */
  glance(up) {
    this.way = -(this.way || side());
    this.plan = [[0.42, this.way * 0.34, up ? -0.26 : 0.24, this.way * 0.2], [0.8, 0, -0.06, this.way * -0.12, 'glad']];
    this.left = 0.42;
    this.wink = max(this.wink, 0.3);
  }
  update(dt, x = 0, y = 0) {
    const t = (this.t += dt);
    if ((this.left -= dt) <= 0) {
      if (this.plan.length > 1) this.plan.shift();
      else if (this.plan.length) this.plan.length = 0;
      else {
        let n = this.was;
        while (n === this.was) n = NAMES[(Math.random() * NAMES.length) | 0];
        this.plan = BEATS[(this.was = n)]();
      }
      const p = this.plan[0];
      this.left = p ? p[0] : any(0.9, 2.2);
      // eyes shut for a moment while the head sets off, as with anybody
      if (Math.random() < 0.6) this.wink = min(this.wink, 0.02);
    }
    const p = this.plan[0],
      what = p?.[4],
      go = (now, v, to) => v + ((to - now) * 130 - v * 17) * dt;
    this.glad = what === 'glad';
    this.vy = go(this.yaw, this.vy, p ? p[1] : x * 0.22);
    this.vn = go(this.nod, this.vn, p ? p[2] : -y * 0.1);
    this.vr = go(this.roll, this.vr, p ? p[3] : 0);
    this.yaw += this.vy * dt + (what === 'shiver' ? sin(t * 44) * 0.05 * min(1, this.left * 5) : 0);
    this.nod += this.vn * dt;
    this.roll += this.vr * dt;
    // the eyes are there first. On the way back to you as well
    const k = min(1, dt * 22);
    this.gx += ((p ? max(-1, min(1, p[1] * 1.7)) : x) - this.gx) * k;
    this.gy += ((p ? max(-1, min(1, -p[2] * 3)) : y) - this.gy) * k;
    this.air = sin(t * 2.3);
    // blinks: never like clockwork, and now and then two
    this.wink -= dt;
    this.shut = this.wink < 0;
    if (this.wink < -0.11) {
      this.wink = this.again ? any(1.6, 4.6) : Math.random() < 0.25 ? 0.12 : any(1.4, 4.2);
      this.again = this.wink === 0.12;
    }
  }
}
