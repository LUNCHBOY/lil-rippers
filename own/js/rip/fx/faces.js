// Faces that cut in: a small torn strip with a Big Ripper's face, slammed in from their own side, in an upper corner. It never stops the
// fight and never covers a Lil Ripper. In a lock both of them, eye to eye across the picture, and the tear between them moves with
// whoever is winning.
//
// They are rare: one at a time, GAP seconds apart, MOST in a round, and the bar rises with every one. ask() only says that something
// would be worth a face; the strongest wins. A face waits until the hit's own stop is over, so the hit is read first, and online most of
// what will be taken back is gone by then. If it is taken back later, the face just leaves early: nobody has been told anything wrong.
import { clamp, lerp } from '../../util.js';
import { P, flat } from '../../throwfx/ink.js';
import { RIPPER } from '../words.js';
import { strip } from './strip.js';
import { Marks, K } from './marks.js';
import { Booth, cell } from './booth.js';
import { stageOf, breath } from './night.js';
import { temperOf } from '../folk/tempers.js';
import { THREE } from '../../render.js';
import { apart, white } from './clinch.js';
const GAP = 2.5,
  MOST = 3,
  BAR = [3.7, 4.2, 4.9], // how strong the first, the second and the third of a round have to be
  LIFE = 0.74,
  IN = 0.08,
  OUT = 0.1,
  TURN = 0.13, // when the feeling breaks out
  HALF = 0.135, // of the picture's height
  LONG = [0.72, 0.58], // how far it reaches in, and where a Lil Ripper is in the way of that. The face moves out with it
  FACE = [0.35, 0.265];
/** paint behind them: see FACE in strip.js. shake: how much they tremble */
const HOW = {
  dealt: { style: 0, zoom: 0.16, shake: 0 },
  took: { style: 1, zoom: 0.08, shake: 0.02 },
  cool: { style: 2, zoom: 0.03, shake: 0 },
  edge: { style: 3, zoom: 0.1, shake: 0.012 },
  saved: { style: 4, zoom: 0, shake: 0 },
  spent: { style: 5, zoom: 0.04, shake: 0.007 },
  lock: { style: 6, zoom: 0.08, shake: 0.012 },
  sudden: { style: 0, zoom: 0.08, shake: 0 },
};
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  back = (a) => 1 + 2.4 * (a - 1) ** 3 + 1.4 * (a - 1) ** 2;
export class Faces {
  constructor(fx, people) {
    this.fx = fx;
    this.people = people;
    this.booth = new Booth(fx.R);
    // yours always comes from the left, like your name
    this.left = fx.me === 1 ? 1 : 0;
    this.list = people.map((p, s) => p && [p.look, s === this.left ? 1 : -1, p.look?.wear?.top?.fabric && p.wears, temperOf(p)]).filter(Boolean);
    this.m = [strip(fx.R, 'face'), strip(fx.R, 'face')];
    this.over = new Marks({ cap: 24, now: 12, flat: true, order: 0.7 });
    fx.screen.top.add(...this.m, this.over.mesh);
    this.next = null;
    this.a = null; // the one that is on
    this.duel = null; // or both of them
    this.last = -9;
    this.who = -1;
    this.n = 0;
    this.told = [false, false];
    this.seed = 0.1;
  }
  /** a new round: everybody may be seen again */
  round() {
    this.n = 0;
    this.told[0] = this.told[1] = false;
    this.next = null;
    this.awake = false;
  }
  /** something worth a face happened. k: how strong, about 3..8 */
  ask(feel, seat, k, key) {
    const a = this.a,
      now = this.fx.t;
    // hanging over the edge, and saved: that is one story, so it is one strip
    if (feel === 'saved' && a && a.feel === 'edge' && a.s === seat && a.t < a.life - OUT) {
      a.feel = feel;
      a.key = key;
      a.t = 0.05;
      a.turned = false;
      a.keep = true;
      return;
    }
    if (this.fx.battle?.bag?.sudden) return; // both of them, once, and then nobody
    if (this.next && this.next.k >= k) return;
    this.next = { feel, seat, k, key, at: now };
  }
  /** a hit: the face of whoever was not seen last */
  hit(by, f, chain, key) {
    const s = this.who === by ? 1 - by : this.who === 1 - by ? by : f > 0.85 ? 1 - by : by;
    this.ask(s === by ? 'dealt' : 'took', s, 1.6 + f * 3.4 + Math.min(chain - 1, 4) * 0.3, key);
  }
  drop(key) {
    this.over.drop(key);
    if (this.next?.key === key) this.next = null;
    if (this.a?.key === key) this.leave();
    if (this.duel?.key === key) this.duel.out = Math.min(this.duel.out, this.duel.t);
  }
  /** away, quickly: something bigger is coming */
  leave() {
    if (this.a) this.a.life = Math.min(this.a.life, this.a.t + OUT);
    if (this.duel) this.duel.out = Math.min(this.duel.out, this.duel.t);
    this.next = null;
  }
  dress(m, s, feel) {
    const fx = this.fx,
      c = fx.col[s],
      f = m.u,
      flip = s === this.left ? 1 : -1;
    m.con = fx.R.u.uCon.value;
    m.lift = fx.R.u.uLift.value;
    f.uSide.value = flip;
    f.uSeed.value = this.seed = (this.seed + 0.37) % 1;
    f.uA.value = flat(c.main);
    f.uB.value = flat(c.deep);
    f.uE.value = flat(c.pale);
    f.uDir.value.set(1, 0);
    f.tV.value = this.booth.sheet(this.people[s]?.look, flip);
    f.uStyle.value = HOW[feel].style;
    return !!f.tV.value;
  }
  begin(q) {
    const s = q.seat;
    if (!this.dress(this.m[0], s, q.feel)) return;
    const at = this.room(s);
    if (!at) return;
    this.a = { s, feel: q.feel, key: q.key, t: 0, life: LIFE, ...at, turned: false };
    this.last = this.fx.t;
    this.who = s;
    this.n++;
    this.fx.sound.face(q.feel, s === this.left ? -0.5 : 0.5);
  }
  /** where the strip can hang without touching a Lil Ripper. y: 0..1 from the bottom, n: which of the lengths. null: nowhere */
  room(s) {
    // yours comes in under the list of controls. On a phone the health is up there, on both sides
    const under = s === this.left || this.phone() ? this.under() : 0;
    for (const n of LONG.keys())
      for (const y of under > 0 ? [under, under - 0.05] : [0.785, 0.85]) if (!this.covers(s, y, n)) return { y, n };
    return null;
  }
  /** fingers play: health in the upper corners, thumbs in the lower ones */
  phone() {
    return !!this.fx.app.ui?.querySelector?.('.bt.touch');
  }
  /** the middle of a strip that hangs just below the controls, 0..1 from the bottom. 0: there are none (stage: --ctl, their lower edge) */
  under() {
    const e = this.fx.app.ui?.querySelector?.('.bt'),
      v = e ? getComputedStyle(e).getPropertyValue('--ctl').trim() : '',
      y = v.endsWith('vh') ? parseFloat(v) / 100 : parseFloat(v) / innerHeight;
    return y > 0.12 ? Math.min(0.785, 1 - y - HALF * 1.42) : 0;
  }
  covers(s, y, n = 0) {
    const fx = this.fx,
      L = innerWidth / innerHeight,
      wide = (LONG[n] + 0.06) / L;
    for (let i = 0; i < 2; i++) {
      if (!fx.now[i].alive) continue;
      const p = fx.spot(fx.pos(i, A), A),
        r = this.big(i),
        x = s === this.left ? p.x : 1 - p.x;
      if (x - r / L < wide && 1 - p.y + r > y - HALF - 0.02) return true;
    }
    return false;
  }
  /** half of how high a Lil Ripper is on the screen */
  big(i) {
    const c = this.fx.cam,
      d = Math.max(0.3, this.fx.eye.distanceTo(this.fx.pos(i, B)));
    return (RIPPER.r * 1.15) / d / (2 * Math.tan((c.fov * Math.PI) / 360));
  }
  /** sudden death: both, wide awake and thrilled, when the words are gone and the two tear off */
  sudden() {
    this.awake = true;
    if (this.fx.cuts.a || this.duel || !this.fx.T.faces) return;
    if (![0, 1].every((s) => this.dress(this.m[s], s, 'sudden'))) return;
    this.a = null;
    this.duel = { feel: 'sudden', key: '', t: 0, won: -1, w: 0, k: 0, out: 0.74, push: [0, 0] };
    this.fx.sound.face('sudden', 0);
  }
  // ---------- the lock
  /** while it is explained the two in the bowl have the picture to themselves */
  lock(e, key) {
    this.leave();
    if (this.fx.graded) return;
    if (this.a) this.a.life = this.a.t;
    if (this.fx.cuts.a) return;
    if (![0, 1].every((s) => this.dress(this.m[s], s, 'lock'))) return;
    this.duel = { feel: 'lock', key, t: 0, won: -1, w: 0, k: 0, out: 9, push: [0, 0] };
    this.last = this.fx.t;
    this.who = -1;
    this.fx.sound.face('lock', 0);
  }
  push(seat, k) {
    if (this.duel) this.duel.push[seat] = 0.35 + 0.65 * k;
  }
  unlock(seat) {
    const d = this.duel;
    if (!d) return;
    d.won = seat;
    d.w = 0;
    d.out = Math.min(d.out, d.t + 0.34);
    this.last = this.fx.t;
    this.m[seat].u.uStyle.value = 0;
    this.m[1 - seat].u.uStyle.value = 1;
  }
  // ---------- every frame
  update(dt) {
    const fx = this.fx,
      b = fx.battle,
      busy = !!(fx.cuts.a || fx.moves.intro[0] || fx.moves.intro[1]),
      fight = (b?.phase ?? 2) === 2;
    if (!this.a && !this.duel && !fx.held) this.booth.step(this.list);
    const g = b?.bag?.sudden || 0;
    if (!this.awake && g >= breath() - 1 && g < breath() + 20 && stageOf(b) < 3) this.sudden();
    // somebody is nearly gone
    if (fight)
      for (let i = 0; i < 2; i++)
        if (!this.told[i] && fx.now[i].alive && (fx.now[i].whole < 0.2 || fx.now[i].spin < 0.17)) {
          this.told[i] = true;
          this.ask('spent', i, 5.7, '');
        }
    const q = this.next;
    if (q) {
      if (fx.t - q.at > 0.5 || busy || !fight || !fx.T.faces) this.next = null;
      else if (!fx.stop && fx.t - q.at > 0.07 && !this.a && !this.duel) {
        if (this.n < MOST && fx.t - this.last >= GAP && q.k >= BAR[this.n]) this.begin(q);
        this.next = null;
      }
    }
    for (const m of this.m) m.visible = false;
    if (this.a) this.one(this.a, dt, busy);
    if (this.duel) this.two(this.duel, dt, !!fx.cuts.a || !fight);
    this.over.update(dt, fx.axes, 0);
  }
  one(a, dt, busy) {
    const fx = this.fx,
      H = innerHeight,
      W = innerWidth,
      m = this.m[0],
      f = m.u,
      how = HOW[a.feel];
    a.t += dt;
    if (busy || a.t >= a.life) return void (this.a = null);
    // a Lil Ripper comes this way: make room
    if (a.t > IN && a.t < a.life - OUT && this.covers(a.s, a.y, a.n)) a.life = a.t + OUT;
    const t = a.t,
      still = fx.calm,
      side = a.s === this.left ? 0 : W,
      d = a.s === this.left ? 1 : -1,
      in1 = still ? 1 : back(clamp(t / IN)),
      out1 = clamp((t - a.life + OUT) / OUT),
      on = t >= TURN,
      snap = still ? 1 : back(clamp((t - TURN) / 0.09)),
      beat = Math.floor(t * 14) % 2 ? 1 : -1;
    if (on && !a.turned) {
      a.turned = true;
      f.uStyle.value = how.style;
      if (!still) this.emote(a, side + d * H * (FACE[a.n] + 0.01), a.y * H, d, H);
    }
    m.visible = true;
    m.look();
    f.uC.value.set(side, a.y * H);
    f.uHalf.value = HALF * (on ? 1 + 0.06 * (1 - clamp((t - TURN) / 0.2)) : 0.94);
    f.uIn.value = (a.keep ? 1 : in1) * LONG[a.n] * (1 - out1 * out1) - 0.12 * out1;
    f.uLean.value = 0.5;
    f.uT.value = still ? 0 : t;
    f.uFocus.value.set(FACE[a.n] + 0.01, 0.02);
    f.uFlash.value = 0;
    f.uCell.value.set(...cell(a.feel, on ? 1 : 0));
    const z = H * HALF * 2 * 1.52 * (1 + (on ? how.zoom * snap + how.zoom * 0.25 * (t - TURN) : 0)),
      x = side + d * H * (lerp(-0.4, FACE[a.n], a.keep ? 1 : in1) - 0.75 * out1 * out1) + (on && !still ? how.shake * H * beat * (a.feel === 'took' ? 1 - clamp((t - TURN) / 0.3) : 1) : 0); // prettier-ignore
    f.uBox.value.set(x, a.y * H - HALF * H + z * 0.5 - H * 0.006, z);
  }
  /** what comics draw next to a face. x, y: its middle, in pixels */
  emote(a, x, y, d, H) {
    const M = this.over,
      c = this.fx.col[a.s],
      add = (k, life, px, py, size, vx = 0, vy = 0, turn = 0, wait = 0, name = '') => {
        const m = M.spawn(k, life, a.key, a.s);
        m.cell = name;
        m.p.set(x + d * px * H, y + py * H, 0);
        m.vel.set(d * vx * H, vy * H, 0);
        m.size0 = size * H;
        m.turn = turn;
        m.wait = wait;
        m.move = comic;
        comic(m, 0, 0);
        return m;
      };
    if (a.feel === 'took')
      for (let i = 0; i < 3; i++) {
        const m = add(K.STAR, 0.4, -0.1 + i * 0.13, 0.13 + (i === 1 ? 0.04 : 0), 0.034 - i * 0.004, (i - 1) * 0.1, 0.1, i, i * 0.03).col(P.butter, P.butter, P.white); // prettier-ignore
        m.k0 = 5;
        m.k1 = 0.45;
      }
    else if (a.feel === 'cool') add(K.SHAPE, 0.34, 0.16, 0.075, 0.05, 0, 0, 0.2, 0.08, 'glint').col(P.white, c.pale);
    else if (a.feel === 'dealt')
      for (let i = 0; i < 3; i++) {
        // little stars of joy
        const m = add(K.STAR, 0.44, [-0.16, 0.16, 0.2][i], [0.04, 0.06, -0.03][i], [0.026, 0.03, 0.02][i], i ? 0.12 : -0.12, 0.08, i, i * 0.03).col(P.butter, P.butter, P.white); // prettier-ignore
        m.k0 = 5;
        m.k1 = 0.45;
      }
    else if (a.feel === 'edge')
      for (let i = 0; i < 4; i++)
        add(K.SHAPE, 0.42, [-0.15, -0.17, 0.13, 0.15][i], [0.05, 0, 0.055, 0.005][i], 0.03 - (i % 2) * 0.008, i < 2 ? -0.16 : 0.16, 0.16 - (i % 2) * 0.12, (i < 2 ? 0.7 : -0.7) * d, i * 0.02, 'drop').col(P.white, P.sky, P.white); // prettier-ignore
    else if (a.feel === 'spent')
      for (let i = 0; i < 3; i++)
        add(K.SHAPE, 0.5, [-0.17, 0.165, -0.19][i], [0.09, 0.1, 0.02][i], [0.03, 0.026, 0.02][i], 0, -0.12, 0, i * 0.09, 'drop').col(P.white, P.sky, P.white); // prettier-ignore
    else if (a.feel === 'saved')
      add(K.SHAPE, 0.5, 0.15, 0.07, 0.034, 0.03, -0.1, 0, 0.04, 'drop').col(P.white, P.sky, P.white); // phew
  }
  /** eye to eye. The tear between them goes where the lock goes; then one of them is swept out of the picture */
  two(d, dt, busy) {
    const fx = this.fx,
      W = innerWidth,
      H = innerHeight,
      L = W / H,
      bag = fx.battle?.bag || fx.battle || {};
    d.t += dt;
    d.low ??= Math.min(0.8, this.under() || 0.8); // below the controls, if the two in the bowl leave the room
    d.w += dt;
    // online the end may have been told while we looked elsewhere
    const lock = d.feel === 'lock';
    if (lock && d.won < 0 && d.t > 0.3 && !bag.lock && !fx.stop) d.out = Math.min(d.out, d.t + 0.1);
    if (busy || d.t > d.out + 0.12) return void (this.duel = null);
    const still = fx.calm,
      in1 = still ? 1 : back(clamp(d.t / 0.1)),
      gone = clamp((d.t - d.out) / 0.12),
      // the heads go with the two in the bowl, and flash with them
      since = lock && d.won < 0 && bag.lock ? bag.lock - bag.lockAt : -1,
      off = lock && d.won < 0 && !still && bag.lock ? apart(since) : 0,
      beat = Math.floor(d.t * 20) % 2 ? 1 : -1,
      s0 = this.left ? -1 : 1, // which way seat 0 pushes
      over = d.won < 0 ? 0 : clamp(d.w / 0.12);
    d.k += (clamp(bag.lockK || 0, -1, 1) - d.k) * (1 - Math.exp(-dt * 14));
    const mid = d.won < 0 ? s0 * (d.k * 0.26 + (still || !lock ? 0 : 0.012 * beat)) : (d.won === this.left ? 1 : -1) * lerp(0.2, L * 0.72, over * over); // prettier-ignore
    // over the heads of the two in the bowl, wherever the camera is
    let y = d.low;
    for (let i = 0; i < 2; i++) y = Math.max(y, 1 - fx.spot(fx.pos(i, A), A).y + this.big(i) + 0.17);
    y = Math.min(y, 0.87);
    for (let s = 0; s < 2; s++) {
      const m = this.m[s],
        f = m.u,
        own = s === this.left,
        dir = own ? 1 : -1,
        side = own ? 0 : W,
        won = d.won === s,
        lost = d.won >= 0 && !won,
        half = 0.15 * (won ? 1 + 0.1 * over : 1),
        p = (d.push[s] *= Math.exp(-dt * 7)),
        long = L / 2 + dir * mid - 0.012;
      if (long < -0.05) continue;
      m.visible = true;
      m.look();
      f.uC.value.set(side, y * H);
      f.uHalf.value = half;
      f.uLean.value = dir * 0.3;
      f.uIn.value = long * in1 * (1 - gone * gone) - 0.1 * gone;
      f.uT.value = still ? 0 : d.t;
      f.uFlash.value = white(since) * (still ? 0.45 : 0.85);
      f.uFocus.value.set(L * 0.27, 0);
      f.uCell.value.set(...cell(won ? 'dealt' : lost ? 'took' : d.feel, d.won >= 0 || d.t > 0.12 ? 1 : 0));
      const z = H * half * 2 * 1.36 * (1.04 + 0.2 * p + (won ? 0.12 * over : 0)),
        x =
          Math.min(L * 0.28, long - 0.2) +
          0.05 * p -
          0.085 * off +
          (lock && d.won < 0 && !still ? 0.006 * beat * dir : 0);
      f.uBox.value.set(side + dir * H * (lerp(-0.5, x, in1) - 0.9 * gone * gone), y * H - half * H + z * 0.5 - H * 0.008, z); // prettier-ignore
    }
    if (!lock || d.won >= 0 || still || d.t < 0.1) return;
    // what it costs them: a drop off each forehead, again and again
    for (let i = 0; i < 2; i++) {
      const q = (d.t * 2.2 + i * 0.5) % 1,
        dir = i ? -1 : 1,
        m = this.over.put(K.SHAPE).col(P.white, P.sky, P.white),
        z = 0.03 * H * (q > 0.75 ? 1 - ((q - 0.75) / 0.25) ** 2 : Math.min(1, q * 8));
      m.cell = 'drop';
      m.at(
        (i ? W : 0) + dir * H * (L * 0.28 - 0.19 - 0.07 * q),
        H * (y + 0.09 + 0.3 * q * (0.35 - q)),
        z,
        z,
        dir * -0.6,
      );
    }
    // sparks out of the tear, as if the two of them ground against each other
    for (let i = 0; i < 6; i++) {
      const n = Math.floor(d.t * 24) * 6 + i,
        h = (k) => ((Math.sin(n * 91.7 + k * 37.1) * 9871.3) % 1) + 1,
        up = (h(1) % 1) * 2 - 1,
        a = (up > 0 ? 1.57 : -1.57) + ((h(2) % 1) - 0.5) * 1.5,
        m = this.over.put(K.NEEDLE).col(i % 2 ? P.white : P.butter, P.butter, P.white);
      m.at(W / 2 + (mid + up * 0.15 * 0.3) * H, (y + up * 0.15) * H, H * (0.02 + 0.03 * (h(3) % 1)), H * 0.004, a);
    }
  }
  async warm() {
    for (let n = 0; n < 240; n++) {
      if (!this.booth.step(this.list)) break;
      await new Promise((ok) => setTimeout(ok, 4));
    }
  }
  dispose() {
    for (const m of this.m) {
      m.geometry.dispose();
      m.material.dispose();
      m.removeFromParent();
    }
    this.over.dispose();
    this.booth.dispose();
  }
}
const comic = (m, a, dt) => {
  m.p.x += m.vel.x * dt;
  m.p.y += m.vel.y * dt;
  const z = m.size0 * (a < 0.2 ? lerp(0.4, 1.2, a / 0.2) : a > 0.75 ? 1 - ((a - 0.75) / 0.25) ** 2 : 1),
    { x, y } = m.p;
  m.at(x, y, z, z, m.turn);
};
