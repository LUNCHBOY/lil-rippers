// The lock: two crowns bitten together, grinding on the spot, until one of them is blasted across the bowl. Drawn from the state, so the
// fountain follows them while they push each other about. When to press Dash is told by the two themselves: they slam together three times, as
// steadily as one counts, each time harder and hotter, and the third is the moment (slam() below, the stage moves them by it). The faces over it are in faces.js.
import { THREE } from '../../render.js';
import { clamp, lerp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { RIPPER } from '../words.js';
import { K, floorAt } from './marks.js';
import { spark, aim, dryup } from './motion.js';
const A = new THREE.Vector3(),
  N = new THREE.Vector3(),
  S = new THREE.Vector3();
const BLOWS = 3;
/** how far the two have come apart between two blows, 0..1: slowly out, and back all at once. t: ticks since they bit */
export function slam(t, beat) {
  const p = (t / beat) * BLOWS;
  if (t < 0 || p >= BLOWS) return 0;
  const q = p % 1;
  return (q < 0.72 ? Math.sin((q / 0.72) * Math.PI * 0.5) : 1 - ((q - 0.72) / 0.28) ** 2) * (0.6 + 0.2 * Math.floor(p));
}
export class Clinch {
  constructor(fx) {
    this.fx = fx;
    this.beat = 24;
    this.time = 36;
    this.go = 0;
  }
  clear() {
    this.go = 0;
  }
  lock(e, key) {
    const fx = this.fx;
    this.beat = e.beat ?? 24;
    this.time = e.time ?? 36;
    this.key = key;
    this.go = this.blow = 0;
    N.set(e.nx ?? 0, 0, e.nz ?? 1);
    A.set(e.x, floorAt(e.x, e.z) + RIPPER.h * 0.6, e.z);
    fx.sound.lock(fx.pan(A), this.time / 60);
    fx.wipe();
    fx.moves.over();
    // it bites: one bright star, and the camera goes in
    fx.hits.star(A, 0.46, P.butter, P.cream, P.white, 9, 0.46, 0.16, key, 0);
    for (const r of fx.rippers) r?.flash?.(0.8, P.white);
    fx.kick(N, 0.02, 0.3, 0.02);
    fx.zoom(0.06);
    fx.crowd(0.5);
    fx.faces.lock(e, key);
  }
  push(e, key) {
    const fx = this.fx,
      s = e.seat,
      k = clamp(e.k ?? 0.5),
      c = fx.col[s];
    fx.pos(s, A);
    fx.sound.shove(k, fx.pan(A));
    fx.faces.push(s, k);
    fx.rippers[s]?.flash?.(0.4 + 0.6 * k, k > 0.6 ? P.white : c.pale);
    fx.between(N, s);
    // on the beat: sparks right through the other one, and a shove. Missed: nothing to see
    if (k > 0.3) {
      fx.hits.sparks(A, N.x, N.z, Math.round(3 + 6 * k), { a: c.main, v: 3 + 2 * k, fan: 0.5, up: 1.4, long: 0.12, wide: 0.013, life: 0.3, key, seat: s }); // prettier-ignore
      fx.kick(N, 0.012 * k, 0.1);
    }
  }
  /** they come together once more. The third is the one to dash on */
  slam(i, bowl) {
    const fx = this.fx,
      last = i === BLOWS;
    fx.sound.slam(i, fx.pan(A));
    if (!bowl) return;
    for (const s of [-1, 1]) fx.hits.sparks(A, S.x * s, S.z * s, last ? 9 : 2 + 2 * i, { a: P.butter, e: P.white, v: 2.2 + 0.9 * i, fan: 0.6, up: 1.2, long: 0.08 + 0.03 * i, wide: 0.012, life: 0.28, key: this.key }); // prettier-ignore
    fx.kick(N, 0.007 * i, last ? 0.35 : 0.12);
    fx.zoom(last ? 0.03 : 0.012);
  }
  /** the way out: nearly as big as a finish */
  unlock(e, key) {
    const fx = this.fx,
      s = e.seat,
      f = clamp(e.force ?? 0.8),
      c = fx.col[1 - s]; // like every hit: in the colour of the one that flies
    this.go = 0;
    N.set(e.nx ?? 0, 0, e.nz ?? 1);
    A.set(e.x, floorAt(e.x, e.z) + RIPPER.h * 0.6, e.z);
    if (fx.battle?.rippers?.[1 - s]?.gone) return fx.hits.decide(A, N, s, key);
    fx.faces.unlock(s);
    fx.sound.unlock(f, fx.pan(A));
    fx.wipe();
    if (!fx.flash(A, c.main, 1 - s)) fx.rippers[1 - s]?.flash?.(1, P.white);
    fx.live.thrown(1 - s, 3);
    fx.hits.touch(A, 0.09, key, s);
    fx.hits.star(A, 0.7 + 0.1 * f, c.main, c.pale, P.white, 13, 0.46, 0.24, key, s);
    // the blast has a direction: one long stroke over the floor, the way the loser goes
    S.set(-N.z, 0, N.x);
    const m = fx.floor.spawn(K.STROKE, 0.34, key, s).col(P.white, c.main),
      long = 0.44 * (0.7 + 0.3 * f);
    m.p.set(e.x, 0.014, e.z).addScaledVector(N, long + 0.1);
    m.u.copy(N).multiplyScalar(-long);
    m.v.copy(S).multiplyScalar(0.075);
    m.k0 = 0.4;
    m.k1 = 1;
    m.move = dryup;
    fx.hits.sparks(A, N.x, N.z, 9, { a: c.main, e: P.white, v: 5.5, fan: 0.42, up: 1.4, long: 0.22, wide: 0.019, life: 0.32, key, seat: s }); // prettier-ignore
    fx.hits.chips(A, 6, 0.03, [c.main, c.second], key, 1 - s, 2.4);
    fx.kick(N, 0.075, 0.9, 0.04);
    fx.zoom(0.08);
    fx.crowd(0.95);
  }
  update(dt, bowl) {
    const fx = this.fx,
      b = fx.battle?.bag;
    if (!b?.lock) return;
    const x = b.lockX,
      z = b.lockZ,
      t = this.time - b.lock, // ticks since it began
      late = clamp(t / this.time);
    N.set(b.lockNX, 0, b.lockNZ);
    S.set(-N.z, 0, N.x);
    A.set(x, floorAt(x, z) + RIPPER.h * 0.6, z);
    const n = Math.floor(fx.t * 30),
      hot = clamp(t / this.beat) ** 2,
      now = clamp(1 - Math.abs(t - this.beat - 2) / 8), // the moment, and a little after it
      blow = Math.min(BLOWS, Math.floor((t / this.beat) * BLOWS + 1e-6));
    if (blow > this.blow) this.slam((this.blow = blow), bowl);
    // white where they touch, painted anew thirty times a second and growing
    const m = fx.over.put(K.STAR).col(now > 0 || n % 2 ? P.white : P.butter, now > 0 ? P.white : P.butter, P.white);
    m.p.copy(A);
    // low between the crowns and in front of them: both heads stay in sight
    m.p.y -= 0.045;
    m.look((lerp(0.045, 0.09, hot) + 0.09 * now) * (n % 2 ? 1 : 0.8), n * 1.3);
    m.k0 = 7;
    m.k1 = 0.34;
    m.sd = (n * 0.37) % 1;
    m.bias = 0.26;
    if (!bowl) return;
    // the fountain: both ways out of the bite and up, more and more of it. Bent towards whoever is losing
    this.go += bowl * lerp(40, 130, hot);
    const lean = clamp(b.lockK || 0, -1, 1);
    for (; this.go >= 1; this.go--) {
      const s = fx.rnd() < 0.5 ? -1 : 1,
        by = fx.rnd() < 0.5 ? 0 : 1,
        q = fx.air.spawn(K.NEEDLE, lerp(0.2, 0.4, fx.rnd()), this.key, by),
        v = lerp(1.6, 4.4, fx.rnd()) * (0.8 + 0.4 * late);
      q.col(fx.rnd() < 0.4 ? P.butter : fx.col[by].main, P.butter, P.white);
      q.p.copy(A);
      q.p.y -= 0.03;
      q.vel.copy(S).multiplyScalar(s * v).addScaledVector(N, (fx.rnd() - 0.5) * 1.4 + lean * 1.3); // prettier-ignore
      q.vel.y = lerp(0.2, 1.7, fx.rnd() ** 1.5);
      q.x0 = lerp(0.06, 0.15, fx.rnd());
      q.x1 = lerp(0.007, 0.014, fx.rnd());
      q.bias = 0.15;
      q.move = spark;
      aim(q, q.x0, q.x1);
    }
    // they glow hotter and hotter, and white when it is time
    for (const r of fx.rippers) r?.flash?.(now > 0 ? 0.2 + 0.42 * now : 0.22 * hot, now > 0 ? P.white : P.butter);
    fx.k.buzz = Math.max(fx.k.buzz, fx.rough * (fx.calm ? 0.001 : 0.004 + 0.006 * late));
  }
}
