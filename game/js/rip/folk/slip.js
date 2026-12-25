// What somebody says: a small paper slip beside their head. At most two short lines, never over a face.
//
//   const s = new Slip(app)      s.say(person, ['..', '..'], secs)      s.update(dt, people)      s.dispose()
import { THREE } from '../../render.js';
const P = new THREE.Vector3(),
  Q = new THREE.Vector3(),
  { max, min, abs } = Math;
// right, left, and the same a little higher
const SPOTS = [[1, 0], [-1, 0], [1, 1], [-1, 1]]; // prettier-ignore
const MINE = { eye: null, actor: { body: { size: 1 } }, top: (o) => o.set(MINE.eye.x, MINE.eye.y + 0.14, MINE.eye.z) };
let styled = false;
export class Slip {
  constructor(app) {
    this.app = app;
    if (!styled) {
      styled = true;
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = new URL('./folk.css', import.meta.url).href;
      document.head.append(l);
    }
    this.el = document.createElement('div');
    this.el.className = 'folk-say';
    this.el.setAttribute('role', 'status');
    this.who = null;
    this.t = 0;
  }
  say(who, lines, secs = 2.6) {
    this.who = who;
    this.t = secs;
    this.el.replaceChildren(
      ...lines.slice(0, 2).map((w) => Object.assign(document.createElement('b'), { textContent: w })),
    );
    if (this.el.parentNode !== this.app.ui) this.app.ui.append(this.el);
    this.w = this.el.offsetWidth;
    this.h = this.el.offsetHeight;
    this.side = 0;
    who.say(min(1.6, 0.35 + 0.05 * lines.join('').length));
  }
  hush() {
    this.t = 0;
  }
  /** a head on the screen: { x, y, r } in pixels, r its half width */
  head(p, W, H, out) {
    p.top(P);
    P.y -= 0.12 * p.actor.body.size;
    Q.copy(P).project(this.app.cam);
    out.x = ((Q.x + 1) / 2) * W;
    out.y = ((1 - Q.y) / 2) * H;
    out.r = (0.15 * p.actor.body.size * H) / (2 * Math.tan((this.app.cam.fov * Math.PI) / 360) * max(0.4, P.distanceTo(this.app.cam.position))); // prettier-ignore
    out.ok = Q.z < 1;
    return out;
  }
  update(dt, people, you, size) {
    const { el, who } = this;
    if (!who) return;
    this.t -= dt;
    const W = this.app.ui.clientWidth || innerWidth,
      H = this.app.ui.clientHeight || innerHeight,
      a = this.head(who, W, H, (this.a ||= {})),
      on = this.t > 0 && a.ok && who.seen && a.x > -40 && a.x < W + 40;
    el.classList.toggle('on', on);
    if (this.t < -0.3) return void ((this.who = null), el.remove());
    if (!on) return;
    // to the right of the head or to the left: where fewer other faces are. It stays where it is unless the other side is much better
    let best = 1e9,
      at = null;
    for (const [side, up] of SPOTS) {
      const x = side > 0 ? a.x + a.r * (up ? 0.7 : 1.25) : a.x - a.r * (up ? 0.7 : 1.25) - this.w,
        y = a.y - this.h * (up ? 1.1 : 0.55) - a.r * (up ? 1.3 : 0.2);
      let cost = (side < 0 ? 40 : 0) + (up ? 260 : 0) - (side === this.side && up === this.up ? 900 : 0);
      cost += (max(0, 12 - x) + max(0, x + this.w - W + 12)) * 30;
      // your own head as well
      if (you) {
        MINE.eye = you;
        MINE.actor.body.size = size;
        const b = this.head(MINE, W, H, (this.b ||= {})),
          over = min(x + this.w, b.x + b.r) - max(x, b.x - b.r),
          down = min(y + this.h, b.y + b.r * 1.2) - max(y, b.y - b.r * 1.2);
        if (b.ok && over > 0 && down > 0) cost += over * down;
      }
      for (const p of people) {
        if (p === who || !p.seen || p.far > 12) continue;
        const b = this.head(p, W, H, (this.b ||= {})),
          over = min(x + this.w, b.x + b.r) - max(x, b.x - b.r),
          down = min(y + this.h, b.y + b.r) - max(y, b.y - b.r);
        if (b.ok && over > 0 && down > 0) cost += over * down;
      }
      if (cost < best) (best = cost), (at = { side, up, x, y });
    }
    this.side = at.side;
    this.up = at.up;
    el.classList.toggle('left', at.side < 0);
    const x = max(12, min(W - this.w - 12, at.x)),
      y = max(12, min(H - this.h - 12, at.y));
    if (abs(x - this.x) + abs(y - this.y) > 0.4 || this.x === undefined) el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${at.side * -2}deg)`; // prettier-ignore
    this.x = x;
    this.y = y;
  }
  dispose() {
    this.el.remove();
    this.who = null;
  }
}
