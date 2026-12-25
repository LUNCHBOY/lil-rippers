// A tiny battle with the face of rip/sim/battle.js, for testing the network without it: two discs in a bowl that push, dash, fire a
// signature after a short tell, freeze, fall out and score. Same inputs, same bits.
const K = ['tick', 'phase', 'phaseT', 'round', 'p0', 'p1', 'freeze', 'freezeBy', 'winner', 'seed'];
const R = ['x', 'z', 'vx', 'vz', 'spin', 'angle', 'heat', 'prev', 'dash', 'tell', 'stun', 'hits'];
export const SIZE = K.length + 2 * R.length;
export class Battle {
  constructor({ seed = 1, rules = {} } = {}) {
    for (const k of K) this[k] = 0;
    this.seed = seed | 0;
    this.winner = -1;
    this.round = 1;
    this.toWin = rules.toWin || 3;
    this.rippers = [0, 1].map(() => Object.fromEntries(R.map((k) => [k, 0])));
    this.old = this.rippers.map((r) => ({ ...r }));
    this.events = [];
    this.place();
  }
  get points() {
    return [this.p0, this.p1];
  }
  place() {
    this.rippers.forEach((r, i) =>
      Object.assign(r, { x: i ? 0.3 : -0.3, z: i ? 0.9 : -0.9, vx: 0, vz: 0, spin: 1, dash: 0, tell: 0, stun: 0 }),
    );
  }
  say(type, seat, o) {
    this.events.push({ type, tick: this.tick, seat, ...o });
  }
  step(I) {
    this.events = [];
    this.rippers.forEach((r, i) => Object.assign(this.old[i], r));
    this.phaseT++;
    if (this.freeze > 0) this.freeze--;
    else if (this.phase === 0) {
      if (this.phaseT >= 30) (this.phase = 2), (this.phaseT = 0);
    } else if (this.phase === 2) this.fight(I);
    else if (this.phase === 3 && this.phaseT >= 40) {
      this.phaseT = 0;
      if (Math.max(this.p0, this.p1) >= this.toWin) {
        this.phase = 4;
        this.winner = this.p0 > this.p1 ? 0 : 1;
        this.say('end', this.winner, { winner: this.winner });
      } else {
        this.phase = 0;
        this.round++;
        this.place();
        this.say('round', 0, { n: this.round });
      }
    }
    for (const i of [0, 1]) this.rippers[i].prev = I[i]?.b || 0;
    this.tick++;
  }
  fight(I) {
    const [a, b] = this.rippers;
    for (const i of [0, 1]) {
      const r = this.rippers[i],
        q = I[i] || { b: 0, x: 0, z: 0 },
        press = q.b & ~r.prev;
      if (r.stun > 0) r.stun--;
      else (r.vx += q.x * 0.00012), (r.vz += q.z * 0.00012);
      if (press & 2) {
        const l = Math.sqrt(q.x * q.x + q.z * q.z) || 1;
        r.vx += (q.x / l) * 0.03;
        r.vz += (q.z / l) * 0.03;
        r.dash++;
        this.say('dash', i);
      }
      // a hit during the tell stops it: exactly what makes a guessed signature wrong
      if (press & 16 && r.heat >= 0.3 && !r.tell && !r.stun) (r.tell = 8), (r.heat = 0);
      if (r.tell > 0 && --r.tell === 0) {
        this.say('sig', i, { id: 'toy', level: 1 });
        this.freeze = 40;
        this.freezeBy = 2;
        const o = this.rippers[1 - i];
        o.vx += (o.x - r.x) * 0.05;
        o.vz += (o.z - r.z) * 0.05;
      }
      r.vx = r.vx * 0.985 - r.x * 0.0011;
      r.vz = r.vz * 0.985 - r.z * 0.0011;
      r.x += r.vx;
      r.z += r.vz;
      r.angle += r.spin * 0.7;
      r.spin -= 0.0004;
    }
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    if (d < 0.3) {
      const nx = dx / d,
        nz = dz / d,
        v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (v > 0) {
        const k = v * 1.1 + 0.012;
        (a.vx -= nx * k), (a.vz -= nz * k), (b.vx += nx * k), (b.vz += nz * k);
        if (v > 0.012) {
          for (const r of [a, b]) (r.stun = 6), (r.tell = 0), (r.heat = Math.min(1, r.heat + 0.1)), r.hits++;
          this.freeze = 3;
          this.freezeBy = 0;
          this.say('hit', v > 0 ? 0 : 1, { x: a.x + nx * 0.15, z: a.z + nz * 0.15, force: Math.min(1, v * 20) });
        }
      }
    }
    for (const i of [0, 1]) {
      const r = this.rippers[i];
      if (r.x * r.x + r.z * r.z < 1.5 * 1.5 && r.spin > 0) continue;
      this.say('finish', i, { how: 'out' });
      if (i) this.p0++;
      else this.p1++;
      this.say('point', 1 - i, { points: this.points });
      this.phase = 3;
      this.phaseT = 0;
      break;
    }
  }
  save(f = new Float64Array(SIZE)) {
    let n = 0;
    for (const k of K) f[n++] = this[k];
    for (const r of this.rippers) for (const k of R) f[n++] = r[k];
    return f;
  }
  load(f) {
    let n = 0;
    for (const k of K) this[k] = f[n++];
    for (const r of this.rippers) for (const k of R) r[k] = f[n++];
    this.rippers.forEach((r, i) => Object.assign(this.old[i], r));
    this.events = [];
  }
  views(k) {
    return this.rippers.map((r, i) => {
      const o = this.old[i],
        l = (f) => o[f] + (r[f] - o[f]) * k;
      return { x: l('x'), y: 0, z: l('z'), spin: l('spin'), angle: l('angle'), tilt: 0, tiltX: 0, tiltZ: 0 };
    });
  }
}
/** somebody who plays without looking further than a person could. The same seed, the same thoughts */
export class Bot {
  constructor({ seat, seed = 1, skill = 0.5 }) {
    Object.assign(this, {
      seat,
      s: (seed * 2654435761 + seat * 97 + 1) >>> 0 || 1,
      skill,
      i: { b: 0, x: 0, z: 0 },
      n: 0,
      hold: 0,
    });
  }
  rnd() {
    let s = this.s;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (this.s = s >>> 0) / 4294967296;
  }
  think(b) {
    const me = b.rippers[this.seat],
      o = b.rippers[1 - this.seat],
      i = this.i;
    if (this.hold > 0 && --this.hold === 0) i.b = 0;
    if (this.n-- <= 0) {
      this.n = 6 + Math.floor(this.rnd() * 14);
      const dx = o.x - me.x + (this.rnd() - 0.5),
        dz = o.z - me.z + (this.rnd() - 0.5),
        l = Math.sqrt(dx * dx + dz * dz) || 1;
      i.x = Math.round((dx / l) * 127);
      i.z = Math.round((dz / l) * 127);
      if (!this.hold && this.rnd() < 0.5)
        (i.b = this.rnd() < 0.4 ? 16 : 2), (this.hold = 3 + Math.floor(this.rnd() * 4));
    }
    return i;
  }
}
