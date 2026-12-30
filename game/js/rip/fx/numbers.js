// What a hit cost, as a number that springs up beside whoever lost it, in that one's own colour: everything round a Lil Ripper in its
// colour is about it. The same layer says GUARD, PERFECT and THORNS beside whoever did it.
//
//   lost(seat, k, key, { last })    k: the share of its health, 0..1. Rapid ticks from the same source add up
//   battle    () => the battle (stage sets it). With it the number is in points, rounded after adding any rapid ticks
//   say(seat, text, key, size)
//
// They go with their Lil Ripper, on the side away from the other one, and are pushed off anything they would cover: neither of the two
// ever lies under one, and no two lie on each other. They wait while the held picture is on.
// Every loss is there for its whole time. The next one never takes its place: it comes in beside the Lil Ripper, and the older ones move up.
import { clear, deep, shout } from '../../ui/shout.js';
import { clamp, lerp } from '../../util.js';
import { RIPPER } from '../words.js';
import { THREE } from '../../render.js';
import { lossText } from './health.js';
const LIFE = 0.6,
  OUT = 0.09,
  LIGHT = 0.12, // these add up
  WAIT = 12, // so many pictures they wait for the held one at most. It is four long, and counted down where it is drawn: if that is ever
  // missed, no number would be seen again in the whole battle
  GAP = 4, // pixels between two numbers of the same one
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  BIG = { x: 0, y: 0, w: 0, h: 0 };
/** letter height for a loss, of the picture's height */
export const high = (k) => (k < 0.17 ? lerp(0.034, 0.085, clamp((k - 0.04) / 0.13)) : lerp(0.085, 0.13, clamp((k - 0.17) / 0.17))); // prettier-ignore
export class Numbers {
  constructor(fx) {
    this.fx = fx;
    this.battle = null;
    this.waited = 0; // for how many pictures the held one has been on
    this.count = 0; // how many there have been: the order they came in
    this.all = Array.from({ length: 10 }, () => {
      const root = document.createElement('div');
      // always there, and only seen or not: Safari has had bugs where a layer that is taken out and put back is not painted again
      root.style.cssText = 'position:absolute;left:0;top:0;opacity:0;white-space:nowrap;will-change:transform,opacity';
      fx.letters.host.append(root);
      return { root, on: false, parts: [], w: 0, h: 0, x: 0, y: 0, t: 0, life: LIFE, seat: 0, count: false, dirty: false, seen: false, n: 0 };
    });
    this.strip = null; // { l, r, b }: what the tutorial says, in pixels (hud.js). Nothing goes up onto it, or it could not be read there
    this.disc = [0, 1].map(() => ({ x: 0, y: 0, r: 0, on: false }));
  }
  take() {
    const q = this.all.find((n) => !n.on) || this.all.reduce((a, b) => (a.t > b.t ? a : b));
    this.off(q);
    return q;
  }
  off(q) {
    q.on = false;
    q.dirty = false;
    q.parts.length = 0;
    this.see(q, false);
  }
  see(q, on) {
    if (q.seen !== on) q.root.style.opacity = (q.seen = on) ? 1 : 0;
  }
  lost(seat, k, key, { last = false, cause = '', hp } = {}) {
    if (!(k > 0)) return;
    // small ones of the same kind, one right after the other, are one number that grows. Anything else gets its own
    const old = this.all.find((n) => n.on && n.count && n.seat === seat && n.cause === cause && (n.t < 0.25 || cause === 'Glance'));
    const q = old && k < LIGHT && old.sum < LIGHT * 2 && !last ? old : this.take();
    q.cause = cause;
    q.parts.push([key, k, hp ?? k * (this.battle?.()?.kits[seat].hp || 100)]);
    this.show(q, seat, true, last);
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
      fresh = !q.on,
      { host } = this.fx.letters;
    // a new battle on the same page has cleared it away, and no word has brought it back yet
    if (!host.isConnected) this.fx.app.ui.append(host);
    if (fresh) q.n = ++this.count;
    q.sum = q.parts.reduce((s, p) => s + p[1], 0);
    if (count) {
      const loss = q.parts.reduce((s, p) => s + p[2], 0);
      q.text = lossText(loss);
      q.size = high(q.sum) * (last ? 1.35 : 1);
    }
    // all of it in the one colour, light enough to stand out, on its dark edge
    const f = clear(c, deep(c)) || [c, c, '#1e1b45', '#1e1b45'];
    q.root.innerHTML = shout(q.text, [f[0], f[1], f[0], f[1], f[2], f[3]], { still: true });
    q.root.firstChild.style.fontSize = Math.max(16, innerHeight * q.size).toFixed(1) + 'px';
    this.see(q, false); // until it has its place
    q.dirty = true;
    q.seat = seat;
    q.count = count;
    q.on = true;
    q.placed = !fresh && q.placed;
    q.last = last;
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
    const held = this.fx.screen.left > 0;
    this.waited = held ? this.waited + 1 : 0;
    if (!this.all.some(on)) return;
    // Batch all pending layout measurements before writing opacity/transforms to avoid reflow thrashing
    for (const q of this.all) {
      if (!q.on || !q.dirty) continue;
      q.w = q.root.offsetWidth / 2;
      q.h = q.root.offsetHeight / 2;
      q.dirty = false;
    }
    this.look();
    const hide = held && this.waited <= WAIT;
    // the newest first: it has its place, and the older ones move up from there
    this.all.sort(newest);
    for (const q of this.all) {
      if (!q.on) continue;
      this.see(q, !hide);
      if (hide) continue;
      q.t += dt;
      if (q.t >= q.life) {
        this.off(q);
        continue;
      }
      this.put(q, dt);
    }
  }
  /** the room that the newer numbers of the same one take up below it */
  under(q) {
    let h = 0;
    for (const o of this.all) if (o.on && o.count && o.seat === q.seat && o.n > q.n) h += o.h * 2 + GAP;
    return h;
  }
  /** how far up it may go: to the top of the picture, or to the foot of the strip */
  roof(q) {
    const s = this.strip;
    return s && q.x + q.w > s.l && q.x - q.w < s.r ? s.b : 0;
  }
  put(q, dt) {
    const me = this.disc[q.seat],
      it = this.disc[1 - q.seat],
      left = me.x < it.x ? -1 : 1,
      rise = 1 - (1 - clamp(q.t / 0.18)) ** 3,
      // a number up and away from the other one, a word straight over it
      x = me.x + left * (q.count ? me.r * 0.55 + q.w * 0.75 : 0),
      y = me.y - me.r * 0.75 - q.h * (0.7 + 0.5 * rise) - (q.count ? this.under(q) : 0),
      word = this.fx.finish?.word, // how the round ended, in big letters
      k = q.placed ? 1 - Math.exp(-dt * 20) : 1;
    q.x += (x - q.x) * k;
    q.y += (y - q.y) * k;
    q.placed = true;
    // the last one has one place, at the big word. Pushed off it, it would run right across the picture
    if (q.last && word?.on && word.t >= 0) {
      const side = word.y > 0.6 ? -1 : 1;
      q.x = clamp(word.x * innerWidth, q.w + 8, innerWidth - q.w - 8);
      q.y = word.y * innerHeight + side * (word.tall * innerHeight + q.h);
    } else for (let n = 0; n < 4; n++) {
      for (const d of this.disc) if (d.on || d === me) push(q, d);
      for (const o of this.all) if (o !== q && o.on && o.placed) part(q, o, this.roof(q));
      if (word?.on && word.t >= 0) {
        BIG.x = word.x * innerWidth;
        BIG.y = word.y * innerHeight;
        BIG.w = word.wide * innerWidth;
        BIG.h = word.tall * innerHeight;
        part(q, BIG);
      }
      q.x = clamp(q.x, q.w + 8, innerWidth - q.w - 8);
      q.y = clamp(q.y, q.h + 8, innerHeight * 0.84 - q.h);
      // under the strip there is no room above a Lil Ripper at the back of the bowl: beside it then, away from the other one
      const top = this.roof(q) + q.h + 4;
      if (q.y < top && top > q.h + 4) {
        q.y = top;
        if (me.on && Math.abs(q.y - me.y) < me.r + q.h && Math.abs(q.x - me.x) < me.r + q.w) q.x = me.x + left * (me.r + q.w + 4);
      }
    }
    const a = q.t / 0.05,
      s = this.fx.calm ? 1 : a < 1 ? 0.4 + a : a < 2.6 ? lerp(1.4, 1, (a - 1) / 1.6) : clamp((q.life - q.t) / OUT);
    q.root.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${s.toFixed(3)}) translate(-50%,-50%)`;
  }
}
const on = (q) => q.on;
const newest = (a, b) => b.n - a.n;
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
function part(q, o, roof = 0) {
  const x = q.w + o.w + 4 - Math.abs(q.x - o.x),
    same = q.count && o.count && q.seat === o.seat,
    y = same ? q.h + o.h + GAP - Math.abs(q.y - o.y) : (q.h + o.h) * 0.9 - Math.abs(q.y - o.y);
  if (x <= 0 || y <= 0) return;
  // two of the same Lil Ripper: the older one makes room, upwards, and at the top of the picture towards its middle
  if (same) {
    if (q.n > o.n) return;
    if (q.y - q.h > roof + 9) q.y = Math.max(roof + q.h + 8, o.y - q.h - o.h - GAP);
    else q.x = o.x + (o.x < innerWidth / 2 ? 1 : -1) * (q.w + o.w + 4);
    return;
  }
  if (x < y) q.x += q.x < o.x ? -x : x;
  else q.y += q.y <= o.y ? -y : y;
}
