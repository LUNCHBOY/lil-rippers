// Three pictures, not one in three sizes. LIGHT: a spark and a scratch where they touch. SOLID: a small burst behind the one that comes off
// worse, and its ribbon. HEAVY: the held picture, the large star, the long cut. In all of them only the one that pays more flashes and flies,
// and the paint is in ITS colour: whatever is orange is about the orange one. When both pay the same both flash, and the burst has two halves.
// Whoever stood firm shows that too: a dull clang, and sparks that slide off it.
// Two kinds are never mixed up. CLEAN: all sparks fly one way, over the one that was hit, the more it cost the more of them, the faster and
// longer. EVEN: a clink, one small white ring and a few short white sparks to both sides, and the two bounce apart.
//
// All paint lies behind the two (marks.js, `behind`), only a small white spark sits on the very place. During the stop the shapes stand
// at the start of their life; a third of a second later the bowl is clean. A new hit wipes away what is left of the last one.
import { THREE } from '../../render.js';
import { clamp, lerp } from '../../util.js';
import { stageOf } from './night.js';
import { P } from '../../throwfx/ink.js';
import { BOWL } from '../words.js';
import { K, floorAt } from './marks.js';
import { hollow, wave, spark, chip, aim } from './motion.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  N = new THREE.Vector3(),
  S = new THREE.Vector3();
export class Hits {
  constructor(fx) {
    this.fx = fx;
  }
  /** n sparks from a place, round a direction. fan: how wide, radians */
  sparks(
    at,
    dx,
    dz,
    n,
    { v = 2.4, fan = 0.8, up = 0.9, long = 0.1, wide = 0.011, a, e = P.white, life = 0.3, key = '', seat = 0 },
  ) {
    const base = Math.atan2(dz, dx);
    for (let i = 0; i < n; i++) {
      const m = this.fx.air.spawn(K.NEEDLE, life * lerp(0.6, 1.25, this.fx.rnd()), key, seat),
        q = base + ((i + 0.5) / n - 0.5) * 2 * fan + (this.fx.rnd() - 0.5) * 0.24,
        s = v * lerp(0.5, 1.2, this.fx.rnd());
      m.col(a, a, e);
      m.vel.set(Math.cos(q) * s, up * lerp(0.25, 1.3, this.fx.rnd()), Math.sin(q) * s);
      m.p.copy(at).addScaledVector(m.vel, 0.02 + 0.03 * this.fx.rnd());
      m.x0 = long * lerp(0.6, 1.5, this.fx.rnd());
      m.x1 = wide;
      m.bias = 0.12;
      m.jit = 0.1;
      m.move = spark;
      aim(m, m.x0, m.x1);
    }
  }
  /** a few loose chips, small and soon gone */
  chips(at, n, size, cols, key, seat, v = 1.7) {
    for (let i = 0; i < n; i++) {
      const m = this.fx.air.spawn(K.CHIP, lerp(0.24, 0.34, this.fx.rnd()), key, seat),
        q = (i / n) * 6.283 + this.fx.rnd(),
        s = v * lerp(0.4, 1.1, this.fx.rnd());
      m.col(cols[i % cols.length], P.plum);
      m.p.copy(at);
      m.vel.set(Math.cos(q) * s, lerp(1.1, 2.6, this.fx.rnd()), Math.sin(q) * s);
      m.look(size, this.fx.rnd() * 6);
      m.x0 = size * lerp(0.6, 1.3, this.fx.rnd());
      m.x1 = lerp(-16, 16, this.fx.rnd());
      m.bias = 0.06;
      m.move = chip;
    }
  }
  /** a ring over the bowl floor */
  ring(x, z, r, a, key, seat, life = 0.33, thick = 0.2, from = 0.18) {
    const m = this.fx.floor.spawn(K.DISC, life, key, seat).col(a);
    m.p.set(x, 0.012, z);
    m.lie(r);
    m.grow = m.x0 = from;
    m.k0 = m.x1 = thick;
    m.k0 *= from;
    m.move = wave;
    return m;
  }
  star(at, size, a, b, e, n, inner, life, key, seat) {
    const m = this.fx.air.spawn(K.STAR, life, key, seat).col(a, b, e);
    m.p.copy(at);
    m.p.y += 0.03;
    m.look(size, this.fx.rnd() * 6);
    m.k0 = n;
    m.k1 = inner;
    m.bias = 0.3;
    m.jit = 0.05;
    m.move = hollow;
    m.grow = 0.86;
    return m;
  }
  /** the one thing that may lie over them: a small white spark where they touch */
  touch(at, size, key, seat) {
    const m = this.fx.over.spawn(K.STAR, 0.05, key, seat).col(P.white, P.white, P.white);
    m.p.copy(at);
    m.look(size, this.fx.rnd() * 6);
    m.k0 = 5;
    m.k1 = 0.3;
    m.bias = 0.2;
    m.jit = 0.15;
  }
  /** a tick: two or three flat sparks along the crowns, nothing else */
  scrape(e, key) {
    const fx = this.fx,
      c = fx.col[e.seat ?? 0];
    fx.sound.scrape(e.force ?? 0.2, fx.pan(e));
    if (fx.t - this.last < 0.07) return;
    this.last = fx.t;
    fx.at(e, A);
    fx.between(N);
    const s = fx.rnd() < 0.5 ? 1 : -1;
    this.sparks(A, -N.z * s, N.x * s, 2, { v: 1.3, fan: 0.25, up: 0.4, long: 0.05, wide: 0.006, a: c.main, life: 0.16, key, seat: e.seat }); // prettier-ignore
  }
  last = -9;
  /** the size of a hit, also of one that does not say */
  sizeOf(e) {
    const f = e.force ?? 0.4;
    return e.size || ((e.heavy ?? f > 0.62) ? 3 : f < 0.3 ? 1 : 2);
  }
  hit(e, key) {
    const fx = this.fx,
      R = fx.battle?.rippers,
      out = (i, k) => !!R?.[i]?.gone || (k > 0 && R?.[i]?.whole <= 0),
      more = e.to ?? 1 - (e.by ?? e.seat ?? 0),
      // whoever has nothing left is what this hit is about, even if the other one paid more
      turned = !out(more, e.hurt) && out(1 - more, e.back),
      to = turned ? 1 - more : more,
      by = 1 - to,
      hurt = (turned ? e.back : e.hurt) ?? 0,
      back = (turned ? e.hurt : e.back) ?? 0,
      even = !!e.even,
      // no health left, or out in sudden death: this was the last one
      last = out(to, hurt),
      sudden = stageOf(fx.battle) > 0,
      size = sudden ? Math.min(2, this.sizeOf(e)) : this.sizeOf(e),
      firm = !even && hurt > 0 && back < Math.max(0.02, hurt * 0.2),
      chain = Math.min(7, e.chain || 1),
      c = fx.col[to];
    fx.at(e, A);
    // from the one that stands to the one that flies
    fx.between(N, by);
    if (e.nx !== undefined && e.nx * e.nx + e.nz * e.nz > 0.2) {
      const s = e.nx * N.x + e.nz * N.z < 0 ? -1 : 1;
      N.set(e.nx * s, 0, e.nz * s);
    }
    A.y = Math.max(A.y, floorAt(A.x, A.z) + 0.07);
    S.set(-N.z, 0, N.x);
    const cause = e.why === 'move' ? 'Special' : e.why === 'back' ? 'Counter' :
      e.why === 'dash' ? 'Dash' : size === 1 ? 'Glance' :
      e.at === 'under' ? 'Underside' : e.at === 'edge' ? 'Edge' : 'Side';
    fx.numbers.lost(to, hurt, key, { last, cause: turned ? 'Recoil' : cause, hp: turned ? e.backHp : e.hurtHp });
    fx.numbers.lost(by, back, key, { cause: turned || even ? cause : 'Recoil', hp: turned ? e.hurtHp : e.backHp });
    if (e.why === 'thorn') fx.numbers.say(by, 'Thorns', key, 0.045);
    // it is over already. Its number is still shown: online the end can be guessed too early, and then this is the hit that really did it
    if (last && fx.ended) return;
    if (last) return this.decide(A, N, by, key, chain);
    fx.sound.hit(size, {
      pan: fx.pan(A),
      metal: fx.metal(by) + fx.metal(to),
      chain,
      firm,
      counter: e.why === 'back',
      mine: even || !(fx.me >= 0) ? 0 : fx.me === by ? 1 : -1,
    });
    // while something bigger has the picture a hit is only a spark
    const quiet = size < 3 && fx.busy;
    if (size > 1 && !quiet) fx.wipe();
    if (size > 2) fx.faces.leave();
    if (size > 1) fx.faces.hit(by, size > 2 ? 0.9 : 0.5, chain, key);
    this.touch(A, [0.035, 0.06, 0.085][size - 1], key, by);
    if (firm) this.slide(A, N, by, size, key);
    const flash = size > 1 ? 1 : 0.5;
    if (size < 3) {
      fx.rippers[to]?.flash?.(flash, P.white);
      if (even) fx.rippers[by]?.flash?.(flash, P.white);
    }
    if (size > 1) {
      fx.live.thrown(to, size);
      if (even) fx.live.thrown(by, size);
    }
    if (even) return this.clink(A, N, key, by, size);
    // in health points: what flies is what it cost
    if (!quiet) this.spray(A, N, e.hurtHp ?? hurt * 100, c, key, to);
    if (size === 1) return this.light(A, N, S, c, key, to);
    if (size === 2) fx.kick(N, 0.012, 0.2);
    if (quiet) return;
    if (size === 2) this.solid(A, N, to, key);
    else this.heavy(A, N, to, key);
  }
  /** a clean hit: everything goes one way, on past the one that was hit */
  spray(at, n, cost, c, key, to) {
    const k = clamp(cost / 40);
    if (cost < 5) return;
    this.sparks(at, n.x, n.z, Math.round(4 + 16 * k), { a: P.butter, e: P.white, v: 3.4 + 4.2 * k, fan: 0.22 + 0.2 * k, up: 0.9 + 0.8 * k, long: 0.12 + 0.16 * k, wide: 0.012 + 0.008 * k, life: 0.26 + 0.16 * k, key, seat: to }); // prettier-ignore
    if (k > 0.4) this.sparks(at, n.x, n.z, Math.round(8 * k), { a: c.main, e: P.butter, v: 2.4 + 2.4 * k, fan: 0.6, up: 1.6, long: 0.1, wide: 0.014, life: 0.4, key, seat: to }); // prettier-ignore
  }
  /** nobody won it: small, white, the same to both sides */
  clink(at, n, key, seat, size) {
    this.ring(at.x, at.z, 0.2 + 0.07 * size, P.white, key, seat, 0.2, 0.14, 0.3);
    for (const s of [-1, 1])
      this.sparks(at, -n.z * s, n.x * s, 2 + size, { v: 1.7, fan: 0.3, up: 0.7, long: 0.06, wide: 0.008, a: P.white, life: 0.17, key, seat }); // prettier-ignore
  }
  /** a scratch where they touch, and three sparks */
  light(at, n, side, c, key, to) {
    const m = this.fx.air.spawn(K.SLASH, 0.15, key, to).col(P.white, c.main, P.white);
    m.p.copy(at);
    m.look(0.17, this.fx.slant(side));
    m.k0 = 0.16;
    m.k1 = 0.35;
    m.bias = 0.12;
    this.sparks(at, n.x, n.z, 3, { v: 1.7, fan: 0.7, up: 0.6, long: 0.075, wide: 0.009, a: c.main, life: 0.18, key, seat: to }); // prettier-ignore
  }
  /** a small burst at the back of the one that was hit, open to the side it flies to */
  solid(at, n, to, key) {
    const fx = this.fx,
      c = fx.col[to];
    fx.pos(to, B).addScaledVector(n, 0.1);
    // its middle is in colour: the toy in front of it is white for a moment, and white on white is nobody
    this.star(B, 0.33, c.main, c.pale, c.main, 7, 0.5, 0.17, key, to);
    this.sparks(at, n.x, n.z, 5, { v: 3.6, fan: 0.4, up: 0.8, long: 0.15, wide: 0.014, a: c.main, life: 0.24, key, seat: to }); // prettier-ignore
  }
  /** it does not even move: white sparks run along its crown, both ways, and off */
  slide(at, n, by, size, key) {
    for (const s of [-1, 1])
      this.sparks(at, S.x * s - n.x * 0.35, S.z * s - n.z * 0.35, 1 + size, { v: 1.5 + size * 0.7, fan: 0.16, up: 0.25, long: 0.05 + size * 0.03, wide: 0.007, a: P.butter, life: 0.2, key, seat: by }); // prettier-ignore
  }
  /** the hit that ends the round: the largest picture there is, one star, and one ring that runs out to the edge and takes the dark along */
  decide(at, n, by, key, chain = 1) {
    const fx = this.fx,
      to = 1 - by,
      c = fx.col[to],
      full = fx.bright;
    fx.ended = key || 'ended';
    fx.wipe();
    fx.faces.leave();
    fx.moves.over();
    fx.sound.hit(3, { pan: fx.pan(at), metal: fx.metal(by) + fx.metal(to), chain });
    fx.sound.decided(fx.pan(at));
    if (!fx.flash(at, c.main, to, 'last')) fx.rippers[to]?.flash?.(1, P.white);
    fx.live.thrown(to, 3);
    fx.pos(to, B).addScaledVector(n, 0.06);
    this.touch(at, 0.1, key, by);
    this.star(B, full ? 1.05 : 0.6, c.main, c.pale, P.white, 15, 0.46, 0.3, key, to);
    this.ring(at.x, at.z, BOWL.r * 2.1, P.white, key, by, 0.34, 0.1, 0.12);
    this.sparks(at, n.x, n.z, full ? 8 : 4, { a: c.main, e: P.white, v: 6, fan: 0.4, up: 1.4, long: 0.24, wide: 0.02, life: 0.33, key, seat: by }); // prettier-ignore
    fx.kick(n, 0.09, 1, 0.045);
    fx.zoom(0.1);
    fx.crowd(1);
  }
  /** the held picture, then the large star behind the one that flies */
  heavy(at, n, to, key) {
    const fx = this.fx,
      c = fx.col[to];
    fx.moves.over();
    const held = fx.flash(at, c.main, to);
    if (!held) fx.rippers[to]?.flash?.(1, P.white);
    fx.pos(to, B).addScaledVector(n, 0.1);
    this.star(B, 0.7, c.main, c.pale, held ? P.white : c.main, 12, 0.46, 0.22, key, to);
    // one long cut through all of it, along the edge where they met
    const cut = fx.air.spawn(K.SLASH, 0.2, key, to).col(P.white, c.main, P.white);
    cut.k0 = 0.8;
    cut.p.copy(at);
    cut.on_(fx.back, 0.95, 0.07, fx.axes.y, fx.slant(S) + 0.12);
    cut.bias = 0.32;
    cut.jit = 0.05;
    cut.move = thin;
    cut.x0 = 1;
    this.sparks(at, n.x, n.z, 7, { v: 4.8, fan: 0.5, up: 1.3, long: 0.2, wide: 0.018, a: c.main, life: 0.3, key, seat: to }); // prettier-ignore
    this.ring(at.x, at.z, BOWL.r * 0.8, P.white, key, to, 0.32, 0.13, 0.36);
    this.chips(at, 5, 0.028, [c.main, c.second], key, to, 2.2);
    fx.kick(n, 0.06, 0.85, 0.03);
    fx.zoom(0.08);
    fx.crowd(0.8);
  }
  /** what the ground of an arena did: a post, the volcano */
  floor(e, key) {
    const fx = this.fx;
    A.set(e.x, 0.09, e.z);
    const pan = fx.pan(A);
    if (e.id !== 'post') return fx.sound.floor(e.id, pan);
    const f = clamp(e.force / 4);
    N.set(e.nx, 0, e.nz);
    A.addScaledVector(N, 0.07);
    fx.sound.floor('post', pan, f);
    for (const k of [-1, 1]) this.sparks(A, N.x - N.z * k, N.z + N.x * k, Math.round(2 + f * 3), { v: 1 + f * 2, fan: 0.4, up: 0.7, long: 0.07, wide: 0.009, a: P.butter, life: 0.24, key, seat: e.seat }); // prettier-ignore
  }
  rim(e, key, seat) {
    const fx = this.fx,
      f = clamp(e.force ?? 0.4);
    fx.pos(seat, A);
    const r = Math.hypot(A.x, A.z) || 1;
    N.set(A.x / r, 0, A.z / r);
    A.addScaledVector(N, 0.13);
    fx.sound.rim(f, fx.pan(A));
    if (f < 0.15) return;
    this.sparks(A, -N.z, N.x, Math.round(2 + f * 4), { v: 1 + f * 2, fan: 0.35, up: 0.8, long: 0.08, wide: 0.009, a: fx.col[seat].main, life: 0.26, key, seat }); // prettier-ignore
    this.sparks(A, N.z, -N.x, Math.round(1 + f * 3), { v: 1 + f * 1.4, fan: 0.35, up: 0.7, long: 0.06, wide: 0.008, a: P.cream, life: 0.22, key, seat }); // prettier-ignore
    if (f > 0.5) fx.kick(N, 0.008 * f, 0.15 * f);
  }
}
/** the long cut through the flash gets thin */
const thin = (m, a) => {
  if (m.x0 === 1) {
    m.x0 = m.v.length();
    m.vel.copy(m.v).normalize();
    m.x1 = m.u.length();
  }
  m.v.copy(m.vel).multiplyScalar(m.x0 * (1 - a) ** 0.8);
  m.u.multiplyScalar((m.x1 * (1 - a * a)) / (m.u.length() || 1));
};
