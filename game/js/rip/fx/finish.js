// The frame round a fight: the count, the rip, coming down in the bowl, how a round ends, and who won.
import { THREE } from '../../render.js';
import { lerp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { FINISH, RIPPER } from '../words.js';
import { K } from './marks.js';
import { out, spark, aim } from './motion.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  N = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
// how a round ended is said low, where there is room: everybody's heads are at the top, and they jump up just then
const LOW = { size: 0.12, most: 0.34, turn: -3, life: 0.8 },
  WIDE = 0.15, // half of such a word, in shares of the picture's width
  TALL = 0.075, // and of its height
  // no health left: the one word that may stand in the middle. The loser is in pieces, so only the winner has to be kept clear
  KO = { size: 0.19, most: 0.66, turn: -4, life: 0.9 },
  MIDDLE = [
    [0.5, 0.4],
    [0.5, 0.3],
    [0.5, 0.54],
    [0.5, 0.66],
  ];
const HOW = ['', 'spent', 'out', 'broke'];
// how the rip was: the word, its colour, its size
const RIP = ['RIP!', undefined, 0.17],
  GRADE = {
    perfect: ['Perfect', '#ffd56b', 0.115],
    great: ['Great', '#ff8a4c', 0.115],
    good: ['Good', '#fff1d6', 0.105],
    early: ['Early', '#c3b1e6', 0.1],
    late: ['Late', '#c3b1e6', 0.1],
  };
export class Finish {
  constructor(fx) {
    this.fx = fx;
    this.far = [0, 1].map(() => ({ t: -1, key: '', d: new THREE.Vector3(), y: 0, fell: false, next: 0 }));
    this.spin = [0, 0];
    this.lost = ''; // the knockout of this round has been told
    this.ko = null; // a Lil Ripper that will burst when the hold is over
    this.word = null; // how the round ended, while it is seen
  }
  on(e, s, key) {
    const fx = this.fx;
    if (e.type === 'count') this.count(e.n, key);
    else if (e.type === 'rip') this.rip(s, e, key);
    else if (e.type === 'land') this.land(s, e, key);
    else if (e.type === 'finish') this.end(s, e, key);
    else if (e.type === 'round') {
      fx.clear();
      for (const r of fx.rippers) r?.whole?.();
      for (const f of this.far) f.t = -1;
      this.ko = this.debris = null;
      this.lost = '';
    } else if (e.type === 'end') fx.sound.won(!(fx.me >= 0) || fx.me === e.winner);
  }
  /** the ring that closes on the bowl belongs to the stage: here is only the sound */
  count(n) {
    this.fx.sound.count(n);
  }
  rip(s, e, key) {
    const fx = this.fx,
      c = fx.col[s],
      good = !!e.perfect,
      grade = e.grade || (good ? 'perfect' : 'good'),
      tired = grade === 'early' || grade === 'late';
    fx.sound.rip(e.power ?? 0.7, good);
    // how yours was, over the bowl, not in it, and beside the other one, who lets go in the same moment. The other one's gets no word. Whoever only watches hears one shout for both.
    // graded: the tutorial says it already
    const again = fx.t - (this.last ?? -9) < 0.7,
      word = fx.graded ? null : fx.me >= 0 ? (s === fx.me ? GRADE[grade] : null) : again ? null : RIP;
    this.last = fx.t;
    if (word) fx.letters.say(word[0], { x: word === RIP ? 0.5 : 0.4, y: 0.13, size: word[2], colour: word[1], enter: 'stamp', life: 0.56, turn: -4, key }); // prettier-ignore
    fx.pos(s, A);
    if (e.dx || e.dz) N.set(e.dx, 0, e.dz).normalize();
    else N.set(-A.x, 0, -A.z).normalize();
    // the cord comes out behind it: one long stroke, and a star where it let go
    for (let i = 0; i < (tired ? 1 : 3); i++) {
      const m = fx.air.spawn(K.NEEDLE, 0.26, key, s).col(i ? c.main : P.white, c.main, P.white);
      m.p.copy(A).addScaledVector(N, -0.2 - i * 0.12);
      m.p.y += (i - 1) * 0.07;
      m.vel.copy(N).multiplyScalar(2.4);
      m.x0 = 0.4 - i * 0.08;
      m.x1 = 0.022;
      m.x2 = 0.01;
      m.bias = 0.1;
      m.move = spark;
      aim(m, m.x0, m.x1);
    }
    fx.kick(N, 0.012 + 0.012 * (e.power ?? 0.6), 0.1);
    if (tired) {
      // it sighs: two small clouds, and that was that
      for (let i = 0; i < 2; i++) {
        const m = fx.air.spawn(K.PUFF, 0.42 + i * 0.08, key, s).col(P.white, P.cream);
        m.p.copy(A).addScaledVector(N, -0.05 - i * 0.1);
        m.p.y += 0.02 + i * 0.05;
        m.vel.set(N.z * (i ? -0.18 : 0.18), 0.26, N.x * (i ? 0.18 : -0.18));
        m.look(0.08);
        m.x0 = 0.12 - i * 0.03;
        m.sd = 0.3 + i * 0.41;
        m.move = sigh;
      }
      return;
    }
    if (!good) return;
    // off it goes: a broad stroke behind it all the way down, and lines that run ahead over the floor
    fx.live.shoot(s);
    for (let i = 0; i < 9; i++) {
      const m = fx.floor.spawn(K.NEEDLE, 0.4 + 0.04 * (i % 3), key, s).col(i % 3 ? c.main : P.white, c.main, P.white),
        side = (i - 4) * 0.075;
      m.p.set(
        A.x + N.x * (0.62 - Math.abs(side) * 0.6) - N.z * side,
        0.012,
        A.z + N.z * (0.62 - Math.abs(side) * 0.6) + N.x * side,
      );
      m.vel.copy(N).multiplyScalar(3.6 - (i % 2) * 0.9);
      m.x0 = 0.3 - Math.abs(side) * 0.35;
      m.x1 = i % 3 ? 0.02 : 0.027;
      m.wait = 0.02 * (i % 3);
      m.move = along;
      along(m, 0, 0);
    }
    fx.hits.star(A, 0.34, c.main, c.pale, P.white, 12, 0.5, 0.26, key, s);
    for (let i = 0; i < 2; i++) {
      const m = fx.air.spawn(K.DISC, 0.32, key, s).col(i ? c.main : P.butter);
      m.p.copy(A);
      m.look(0.4 + i * 0.2);
      m.x0 = 0.3;
      m.x1 = 0.12;
      m.wait = i * 0.05;
      m.bias = 0.2;
      m.move = ringout;
    }
    fx.hits.sparks(A, N.x, N.z, 6, {
      a: P.butter,
      v: 3,
      fan: 3.1,
      up: 1.4,
      long: 0.13,
      wide: 0.013,
      life: 0.42,
      key,
      seat: s,
    });
    fx.zoom(0.04);
  }
  /** -1: that seat is on the left of the picture */
  side(s) {
    const fx = this.fx,
      a = fx.spot(fx.pos(s, A), B).x,
      b = fx.spot(fx.pos(1 - s, A), B).x;
    return a < b ? -1 : 1;
  }
  /** how far a Lil Ripper reaches into a word at x, y, in heights of the picture. ahead: where it will be in so many seconds */
  over(n, x, y, ahead = 0, wide = WIDE, tall = TALL) {
    const fx = this.fx,
      c = fx.cam,
      p = fx.spot(A.set(n.x + n.vx * ahead, n.y + 0.08, n.z + n.vz * ahead), A),
      far = B.set(n.x, n.y, n.z).applyMatrix4(fx.bowl.matrixWorld).distanceTo(c.position),
      r = (RIPPER.r * 1.25) / far / (2 * Math.tan((c.fov * Math.PI) / 360)),
      w = fx.W / fx.H,
      dx = Math.max(0, Math.abs(p.x - x) - wide) * w,
      dy = Math.max(0, Math.abs(p.y - y) - tall);
    return Math.max(0, r - Math.hypot(dx, dy));
  }
  /** the best place for the word, found when it is about to be seen */
  room(w, places = this.low(), wide = WIDE, tall = TALL) {
    let least = 9;
    for (const [x, y] of places) {
      let full = 0;
      for (const n of this.fx.now)
        if (wide === WIDE || n.alive)
          full += 2 * this.over(n, x, y, 0, wide, tall) + this.over(n, x, y, 0.2, wide, tall) + this.over(n, x, y, 0.45, wide, tall); // prettier-ignore
      if (full >= least - 0.004) continue;
      least = full;
      w.x = x;
      w.y = y;
    }
    w.wide = wide;
    w.tall = tall;
    this.word = w;
  }
  /** low, but above the names and the bars of both, wherever the stage has them just now */
  low() {
    let top = 0.86;
    for (const e of this.fx.app.ui?.querySelectorAll?.('.bt .sd') || [])
      top = Math.min(top, e.getBoundingClientRect().top / innerHeight);
    const y = Math.max(0.55, top - TALL - 0.02);
    return [
      [0.2, y],
      [0.8, y],
      [0.5, y],
    ];
  }
  land(s, e, key) {
    const fx = this.fx,
      n = fx.now[s],
      c = fx.col[s];
    fx.rippers[s]?.land?.(e.first === true ? 1 : (e.force ?? 1));
    fx.sound.land(fx.pan(n), e.force ?? 1);
    // only a small hop
    if ((e.force ?? 1) < 0.35) return;
    fx.hits.ring(n.x, n.z, 0.42, c.main, key, s, 0.28, 0.15, 0.4);
    N.set(0, -1, 0);
    fx.kick(N, 0.012, 0);
  }
  end(s, e, key) {
    const fx = this.fx,
      how = typeof e.how === 'number' ? HOW[e.how] : e.how,
      c = fx.col[s],
      f = FINISH[how] || FINISH.spent,
      done = !!fx.ended; // the hit that decided it was picture enough: after it the bowl stays clean
    if (this.lost) return;
    if (how === 'broke') this.lost = key;
    fx.letters.hush();
    fx.faces.leave();
    if (!done) fx.wipe();
    fx.moves.over();
    if (how !== 'broke') fx.sound.finish(how);
    fx.pos(s, A);
    if (how === 'spent') {
      // quiet: a last lie-down, one small ring, and the word comes gently
      fx.hits.ring(A.x, A.z, 0.36, P.cream, key, s, 0.34, 0.07, 0.4);
      fx.letters.say(f.name, { ...LOW, find: (w) => this.room(w), mood: 'bad', enter: 'sink', wait: 0.2, key });
      return;
    }
    if (how === 'out') {
      const o = this.far[s];
      o.t = 0;
      o.key = key;
      o.y = fx.now[s].y;
      o.fell = false;
      o.next = 0;
      o.d.set(fx.now[s].vx, 0, fx.now[s].vz);
      if (o.d.lengthSq() < 0.05) o.d.set(A.x, 0, A.z);
      o.d.normalize();
      fx.live.leaves(s);
      if (!done) {
        // no held picture: this one is about how far it flies
        fx.kick(o.d, 0.04, 0.5, 0.012);
        fx.hits.sparks(A, o.d.x, o.d.z, 10, { a: c.main, v: 4, fan: 0.5, up: 1.8, long: 0.18, wide: 0.016, life: 0.33, key, seat: s }); // prettier-ignore
        fx.hits.ring(A.x, A.z, 0.5, P.white, key, s, 0.3, 0.12);
      }
      fx.letters.say(f.name, {
        ...LOW,
        find: (w) => this.room(w),
        colour: c.main,
        enter: 'out',
        wait: 0.3,
        key,
      });
      return;
    }
    // KNOCKOUT. The hit that did it has the picture, and its number. Lost in another way: then this is that hit
    fx.between(N, 1 - s);
    if (!fx.ended) fx.hits.decide(A, N, 1 - s, key);
    this.ko = { s, key, n: N.clone(), t: 0 };
  }
  /** the hold is over: everything flies, nothing is hurt. Big round shapes and its own colours */
  burst({ s, key, n }) {
    const fx = this.fx,
      c = fx.col[s];
    fx.pos(s, A);
    fx.sound.key = key;
    fx.sound.finish('broke');
    fx.sound.key = '';
    const ripper = fx.rippers[s];
    ripper?.explode?.(n);
    if (ripper?.bits) this.debris = { ripper, bits: ripper.bits, key, heard: {} };
    fx.wipe();
    fx.hits.star(A, 0.5, c.main, P.butter, P.white, 13, 0.52, 0.24, key, s);
    fx.hits.sparks(A, n.x, n.z, 10, { a: P.butter, v: 4.4, fan: 3.1, up: 2, long: 0.18, wide: 0.017, life: 0.33, key, seat: s }); // prettier-ignore
    fx.hits.chips(A, 8, 0.034, [c.main, c.second, P.butter], key, s, 2.6);
    fx.hits.ring(A.x, A.z, 1.1, P.white, key, s, 0.34, 0.16);
    fx.kick(n, 0.07, 0.9, 0.035);
    fx.zoom(0.08);
    fx.letters.say(FINISH.broke.name, {
      ...KO,
      find: (w) => this.room(w, MIDDLE, 0.31, 0.12), // the numbers move off it by themselves
      colour: c.main,
      enter: 'broke',
      quick: 0.75,
      wait: 0.1,
      key,
    });
  }
  // The mesh owns the bounce timing, including pauses and slow motion.
  bounces() {
    const { ripper, bits, key, heard } = this.debris;
    if (ripper.bits !== bits) {
      this.debris = null;
      return;
    }
    const fx = this.fx;
    for (const { slot, hops, m } of bits) {
      if (!hops || heard[slot] === hops) continue;
      heard[slot] = hops;
      fx.bowl.worldToLocal(m.getWorldPosition(A));
      fx.sound.bounce?.(slot, hops, fx.pan(A), key);
    }
  }
  /** the way out of the bowl: live.js draws the broad stroke behind it, here are the streaks that come off it, and the star where it lands */
  update(dt, bowl) {
    const fx = this.fx,
      w = this.word,
      ko = this.ko;
    // the held picture, the stop of the hit, and then it goes to pieces
    if (ko && (ko.t += dt) > 0.26 && !(fx.screen.left > 0) && (!fx.stop || ko.t > 0.5)) {
      this.ko = null;
      this.burst(ko);
    }
    if (this.debris) this.bounces();
    // the word has been read by now: whoever comes near it gets the place
    if (w && !w.on) this.word = null;
    else if (w && w.wide === WIDE && w.t > 0.36 && fx.now.some((n) => this.over(n, w.x, w.y) > 0)) {
      w.end();
      this.word = null;
    }
    for (let s = 0; s < 2; s++) {
      const o = this.far[s];
      if (o.t < 0) continue;
      if (!bowl) continue;
      o.t += bowl;
      const n = fx.now[s],
        c = fx.col[s];
      if (n.y < o.y - 1e-4) o.fell = true;
      else if (o.fell) {
        // down on the floor, and it stays there
        o.t = -1;
        fx.live.landed(s);
        fx.pos(s, A);
        fx.hits.star(A, 0.42, c.main, P.white, P.white, 11, 0.5, 0.3, o.key, s);
        fx.hits.sparks(A, o.d.x, o.d.z, 9, { a: c.main, v: 3, fan: 1.6, up: 1.6, long: 0.16, wide: 0.016, life: 0.36, key: o.key, seat: s }); // prettier-ignore
        fx.kick(UP, 0.03, 0, 0.018);
        continue;
      }
      o.y = n.y;
      // streaks torn off its sides, along the way it came
      for (o.next -= bowl; o.next <= 0; o.next += 0.022) {
        const q = fx.rnd() * 6.283,
          m = fx.air.spawn(K.NEEDLE, 0.2 + 0.12 * fx.rnd(), o.key, s).col(fx.rnd() < 0.5 ? P.white : c.main, c.main, P.white);
        fx.pos(s, m.p);
        m.p.x -= o.d.z * Math.cos(q) * 0.2;
        m.p.z += o.d.x * Math.cos(q) * 0.2;
        m.p.y += Math.sin(q) * 0.15;
        m.vel.copy(o.d).multiplyScalar(n.v * 0.35);
        m.x0 = 0.2 + 0.16 * fx.rnd();
        m.x1 = 0.02;
        m.x2 = 0;
        m.bias = 0.1;
        m.move = spark;
        aim(m, m.x0, m.x1);
      }
      if (o.t > 1.4) (o.t = -1), fx.live.landed(s);
    }
  }
  drop(key, r) {
    this.far.forEach((o, s) => o.key === key && o.t >= 0 && ((o.t = -1), this.fx.live.landed(s)));
    if (this.ko?.key === key) this.ko = null;
    if (this.debris?.key === key) this.debris = null;
    if (this.lost === key) this.lost = '';
    if (r?.type === 'finish') this.fx.rippers[r.seat]?.whole?.();
  }
}
const ringout = (m, a) => {
  m.grow = lerp(m.x0, 1, out(a));
  m.k0 = m.x1 * (1 - a) ** 1.2 * m.grow + 0.005;
  m.alpha = 1 - a * a;
};
/** a small cloud that rises, swells and is gone. x0: its size */
const sigh = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt);
  m.vel.multiplyScalar(0.1 ** dt);
  m.size = m.x0 * (0.6 + 0.4 * out(a));
  m.dry = a < 0.35 ? 0 : ((a - 0.35) / 0.65) * 0.9;
};
/** a line that runs over the floor the way it points and gets short. x0: half its length, x1: half its width */
const along = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt * (1 - a * 0.6));
  const l = m.x0 * (1 - a) ** 0.8,
    w = m.x1 * (1 - a * a),
    v = Math.hypot(m.vel.x, m.vel.z) || 1;
  m.u.set((m.vel.x / v) * l, 0, (m.vel.z / v) * l);
  m.v.set((-m.vel.z / v) * w, 0, (m.vel.x / v) * w);
};
