// What a hit cost, as a number that springs up beside whoever lost it, in that one's own colour: everything round a Lil Ripper in its
// colour is about it. The same layer says GUARD, PERFECT and THORNS beside whoever did it.
//
//   lost(seat, k, key, { last })    k: the share of its health, 0..1. Quick light ones add up to one number
//   battle    () => the battle (stage sets it). With it the number is in points, exactly what the number at the health goes down by
//   say(seat, text, key, size)
//
// They go with their Lil Ripper, on the side away from the other one, and are pushed off anything they would cover: neither of the two
// ever lies under one, and no two lie on each other. They wait while the held picture is on.
import { clear, deep, shout } from '../../ui/shout.js';
import { clamp, lerp } from '../../util.js';
import { RIPPER } from '../words.js';
import { THREE } from '../../render.js';
/** health as it is shown: whoever still plays never reads 0 */
export const left = (hp) => Math.max(0, Math.ceil(hp - 1e-6));
const LEAST = 0.02, // of the health: below this nobody is told
  LIFE = 0.6,
  OUT = 0.09,
  LIGHT = 0.12, // these add up
  A = new THREE.Vector3(),
  B = new THREE.Vector3();
/** letter height for a loss, of the picture's height */
export const high = (k) => (k < 0.17 ? lerp(0.05, 0.085, clamp((k - 0.04) / 0.13)) : lerp(0.085, 0.13, clamp((k - 0.17) / 0.17))); // prettier-ignore
export class Numbers {
  constructor(fx) {
    this.fx = fx;
    this.battle = null;
    this.rest = [0, 0];
    this.all = Array.from({ length: 5 }, () => {
      const root = document.createElement('div');
      root.style.cssText = 'position:absolute;left:0;top:0;display:none;white-space:nowrap;will-change:transform';
      fx.letters.host.append(root);
      return { root, on: false, parts: [], w: 0, h: 0, x: 0, y: 0, t: 0, life: LIFE, seat: 0, count: false };
    });
    this.disc = [0, 1].map(() => ({ x: 0, y: 0, r: 0, on: false }));
  }
  take() {
    const q = this.all.find((n) => !n.on) || this.all.reduce((a, b) => (a.t > b.t ? a : b));
    this.off(q);
    return q;
  }
  off(q) {
    q.on = false;
    q.parts.length = 0;
    q.root.style.display = 'none';
  }
  lost(seat, k, key, { last = false } = {}) {
    // too little to show by itself: it goes with the next one, so that all of them add up
    if (!(k >= LEAST)) return void (k > 0 && (this.rest[seat] += this.points(seat, k)));
    const old = this.all.find((n) => n.on && n.count && n.seat === seat);
    let q = old;
    if (old && !(k < LIGHT && old.sum < LIGHT * 2 && !last)) this.off(old), (q = null);
    q ||= this.take();
    q.parts.push([key, k, this.points(seat, k) + this.rest[seat]]);
    this.rest[seat] = 0;
    this.show(q, seat, true, last);
  }
  /** points: what is shown as left before it, less what is shown after it */
  points(seat, k) {
    const b = this.battle?.(),
      hp = b?.kits[seat].hp || 100,
      now = b ? b.rippers[seat].whole : 1 - k;
    return left(Math.min(1, now + k) * hp) - left(now * hp);
  }
  say(seat, text, key, size = 0.055) {
    for (const n of this.all) if (n.on && !n.count && n.seat === seat) this.off(n);
    const q = this.take();
    q.parts.push([key, 0]);
    q.text = text;
    q.size = size;
    this.show(q, seat, false);
  }
  show(q, seat, count, last = false) {
    const c = this.fx.col[seat].main,
      fresh = !q.on;
    q.sum = q.parts.reduce((s, p) => s + p[1], 0);
    if (count) {
      q.text =
        '-' +
        Math.max(
          1,
          q.parts.reduce((s, p) => s + p[2], 0),
        );
      q.size = high(q.sum) * (last ? 1.35 : 1);
    }
    // all of it in the one colour, light enough to stand out, on its dark edge
    const f = clear(c, deep(c)) || [c, c, '#1e1b45', '#1e1b45'];
    q.root.innerHTML = shout(q.text, [f[0], f[1], f[0], f[1], f[2], f[3]], { still: true });
    q.root.firstChild.style.fontSize = (innerHeight * q.size).toFixed(1) + 'px';
    q.root.style.display = 'block';
    q.root.style.visibility = 'hidden';
    q.w = q.root.offsetWidth / 2;
    q.h = q.root.offsetHeight / 2;
    q.seat = seat;
    q.count = count;
    q.on = true;
    q.placed = !fresh && q.placed;
    q.life = last ? 0.85 : LIFE;
    q.t = 0;
  }
  drop(key) {
    for (const q of this.all) {
      const i = q.on ? q.parts.findIndex((p) => p[0] === key) : -1;
      if (i < 0) continue;
      q.parts.splice(i, 1);
      if (!q.parts.length) this.off(q);
      else this.show(q, q.seat, q.count);
    }
  }
  clear() {
    for (const q of this.all) if (q.on) this.off(q);
    this.rest[0] = this.rest[1] = 0;
  }
  /** where the two are on the screen, in pixels, and how large */
  look() {
    const fx = this.fx,
      c = fx.cam;
    for (let i = 0; i < 2; i++) {
      const d = this.disc[i],
        n = fx.now[i],
        p = fx.spot(fx.pos(i, A), A);
      B.set(n.x, n.y, n.z).applyMatrix4(fx.bowl.matrixWorld);
      d.x = p.x * innerWidth;
      d.y = p.y * innerHeight;
      d.r = ((RIPPER.r * 1.2) / B.distanceTo(c.position) / (2 * Math.tan((c.fov * Math.PI) / 360))) * innerHeight;
      d.on = n.alive;
    }
  }
  update(dt) {
    if (!this.all.some(on)) return;
    this.look();
    const hide = this.fx.screen.left > 0;
    for (const q of this.all) {
      if (!q.on) continue;
      q.root.style.visibility = hide ? 'hidden' : '';
      if (hide) continue;
      q.t += dt;
      if (q.t >= q.life) {
        this.off(q);
        continue;
      }
      this.put(q, dt);
    }
  }
  put(q, dt) {
    const me = this.disc[q.seat],
      it = this.disc[1 - q.seat],
      left = me.x < it.x ? -1 : 1,
      rise = 1 - (1 - clamp(q.t / 0.18)) ** 3,
      // a number up and away from the other one, a word straight over it
      x = me.x + left * (q.count ? me.r * 0.55 + q.w * 0.75 : 0),
      y = me.y - me.r * 0.75 - q.h * (0.7 + 0.5 * rise),
      k = q.placed ? 1 - Math.exp(-dt * 20) : 1;
    q.x += (x - q.x) * k;
    q.y += (y - q.y) * k;
    q.placed = true;
    for (let n = 0; n < 4; n++) {
      for (const d of this.disc) if (d.on || d === me) push(q, d);
      for (const o of this.all) if (o !== q && o.on && o.placed) part(q, o);
      q.x = clamp(q.x, q.w + 8, innerWidth - q.w - 8);
      q.y = clamp(q.y, q.h + 8, innerHeight * 0.84 - q.h);
    }
    const a = q.t / 0.05,
      s = this.fx.calm ? 1 : a < 1 ? 0.4 + a : a < 2.6 ? lerp(1.4, 1, (a - 1) / 1.6) : clamp((q.life - q.t) / OUT);
    q.root.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${s.toFixed(3)}) translate(-50%,-50%)`;
  }
}
const on = (q) => q.on;
/** out of a circle, the shortest way */
function push(q, d) {
  const nx = clamp(d.x, q.x - q.w, q.x + q.w),
    ny = clamp(d.y, q.y - q.h, q.y + q.h),
    dx = nx - d.x,
    dy = ny - d.y,
    l = Math.hypot(dx, dy);
  if (l >= d.r) return;
  if (l < 1) return void (q.y = d.y - d.r - q.h);
  q.x += (dx / l) * (d.r - l);
  q.y += (dy / l) * (d.r - l);
}
/** off another one, up or down or aside, whatever is nearer */
function part(q, o) {
  const x = q.w + o.w + 4 - Math.abs(q.x - o.x),
    y = (q.h + o.h) * 0.9 - Math.abs(q.y - o.y);
  if (x <= 0 || y <= 0) return;
  if (x < y) q.x += q.x < o.x ? -x : x;
  else q.y += q.y <= o.y ? -y : y;
}
