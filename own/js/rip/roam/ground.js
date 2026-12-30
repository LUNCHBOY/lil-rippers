// What feet do to the ground: a sound for each step, and a little dust when it is a hard one.
//   const g = new Ground(app, body, hands)     listens to the body by itself     g.update(dt)     g.dispose()
// Steps, jump, landing and their dust are where Risky Business has them. It is silent in a slide, on a wall and in the wind; here they have a
// sound that follows the speed, and a controller feels a landing, a wall and an edge.
import { THREE } from '../../render.js';
import { parts, Take } from '../fx/speaker.js';
import { MOVE } from '../../sim/state.js';
import { clamp } from '../../util.js';
import { FLOORS, floorAt, treadAt } from './floors.js';
import { want, has } from '../fx/bank.js';
/** so loud is a step at a run. At a walk it is about half of it */
const STEP = 10 ** (-33 / 20);
const N = 14;
export class Ground {
  constructor(app, body, hands) {
    this.app = app;
    this.body = body;
    this.hands = hands;
    this.rub = this.wind = null;
    this.last = 0;
    this.side = 0;
    this.t = 0;
    body.a.onstep = (foot, v) => this.step(foot, v);
    this.off = body.on((e) => {
      if (e.type === 'jump' || e.type === 'walljump') this.dust(3, 0.6), this.sound(0.8, 1.15);
      else if (e.type === 'land' && e.v > 3) {
        this.dust(Math.min(6, 2 + e.v * 0.5), Math.min(1.1, e.v / 8));
        this.sound(Math.min(1.3, e.v / 6), 0.8);
        if (e.v > 5) this.shake(clamp((e.v - 4) / 9), 0.3, 70);
      } else if (e.type === 'slide' || e.type === 'roll')
        this.dust(4, 0.8), this.sound(1, 0.9), this.shake(0.1, 0.35, 90);
      else if (e.type === 'vault' || e.type === 'mantle') this.sound(0.8, 1), this.shake(0, 0.3, 40);
      else if (e.type === 'hang') this.sound(0.6, 1.3), this.shake(0.2, 0.35, 60);
      else if (e.type === 'wallrun') this.sound(0.7, 1.25), this.shake(0, 0.35, 50);
      if (e.type === 'walljump') this.shake(0.15, 0.35, 50);
    });
    const s = new THREE.Shape();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        r = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5);
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.82);
    }
    this.mat = new THREE.MeshBasicMaterial({ color: '#efcfb0', transparent: true, opacity: 0.55, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(s), this.mat, N);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    app.scene.add(this.mesh);
    this.bits = Array.from({ length: N }, () => ({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      t: 9,
      long: 1,
      r: 0.1,
      turn: 0,
    }));
    this.next = 0;
    this.O = new THREE.Object3D();
  }
  shake(a, b, ms) {
    this.hands?.rumble(a, b, ms);
  }
  /** a sound that goes on: noise through one filter, whose loudness follows what you do. null before the first click */
  hum(name, type, q) {
    const a = parts();
    if (!a?.samples[name]) return null;
    const n = a.A.createBufferSource(),
      f = a.A.createBiquadFilter(),
      g = a.A.createGain();
    n.buffer = a.samples[name === 'wind' ? 'airBed' : 'scuffBed'];
    n.loop = true;
    f.type = type;
    f.Q.value = q;
    g.gain.value = 0;
    n.connect(f).connect(g).connect(a.effects);
    n.start(0, Math.random() * n.buffer.duration);
    return { a, n, f, g, on: 0 };
  }
  /** loud, Hz. It eases, and costs nothing while it is silent */
  set(k, loud, hz, type, q) {
    let h = this[k];
    if (!h) {
      if (!(loud > 0.001)) return;
      if (!(h = this[k] = this.hum(k, type, q))) return;
    }
    if (!(loud > 0.001) && !h.on) return;
    const t = h.a.A.currentTime;
    h.on = loud > 0.001 ? 1 : 0;
    h.g.gain.setTargetAtTime(h.on ? loud : 0, t, h.on ? 0.05 : 0.09);
    h.f.frequency.setTargetAtTime(hz, t, 0.08);
  }
  /** cloth over the ground, a shoe along a wall, the air at a sprint and in a fall */
  air() {
    const p = this.body.p,
      s = Math.hypot(p.vx, p.vz),
      slide = p.mode === MOVE.SLIDE,
      wall = p.mode === MOVE.WALLRUN,
      [hz] = (slide ? this.floor() : FLOORS.stone).scuff;
    this.set('rub', 1.8 * (slide ? 0.05 * clamp(s / 7) : wall ? 0.022 * clamp(s / 6) : 0), hz * (0.6 + 0.06 * s), 'bandpass', 0.8); // prettier-ignore
    const v = Math.hypot(s, p.mode === MOVE.AIR ? Math.min(0, p.vy) : 0);
    this.set('wind', 0.12 * clamp((v - 5.6) / 7) ** 1.5, 260 + 55 * v, 'lowpass', 0.4);
  }
  /** nobody hears you move: a menu lies over the picture */
  hush() {
    this.set('rub', 0, 400);
    this.set('wind', 0, 300);
  }
  floor() {
    const { x, y, z } = this.body.p;
    return FLOORS[floorAt(this.app.phys, x, y, z)];
  }
  sound(k, high = 1) {
    const a = parts();
    if (!a) return;
    const f = this.floor();
    const [name, rate, gain] =
      f === FLOORS.wood
        ? ['wood', 0.97, 0.27]
        : f === FLOORS.carpet
          ? ['soft', 0.84, 0.14]
          : f === FLOORS.tin
            ? ['light', 0.77, 0.29]
            : f === FLOORS.tile
              ? ['foot', 1.31, 0.22]
              : f === FLOORS.slate
                ? ['snap', 1.1, 0.24]
                : ['foot', 1, 0.23];
    const { x, y, z } = this.body.p,
      fresh = has('steps/stone') && treadAt(this.app.phys, this.app.place, x, y, z);
    const n = new Take(a, gain * k * this.body.a.tall ** 0.6, high === 1 ? this.side : 0);
    if (fresh) n.sample('steps/' + fresh, STEP / gain, (0.6 + 0.4 * high) * (0.95 + Math.random() * 0.1));
    else {
      if (name !== 'foot') n.sample('foot', 0.36, high * 0.94, 0, 0.19);
      n.sample(name, 1, rate * high * (0.93 + Math.random() * 0.14), 0, 0.25);
    }
    if (high < 0.9) n.sample('thud', 0.88, 0.92).sample('bowl', 0.43 * k, 1.12, 0.012);
    if (high > 1.1) n.sample('pass', 0.27, 1.35, 0, 0.17).sample('wind', 0.37, 1.47);
    if (high === 0.9) n.sample('slide', 0.88).sample('whoosh', 0.46, 1.25, 0, 0.23);
  }
  step(foot, v = 0) {
    // two feet that come down together are one sound
    if (this.t - this.last < 0.07) return;
    this.last = this.t;
    this.side = this.side > 0 ? -0.095 : 0.095;
    const s = Math.hypot(this.body.p.vx, this.body.p.vz);
    this.sound(Math.min(1, 0.32 + s * 0.09));
    if (s > 4) this.dust(1, s > 7 ? 0.45 : 0.28);
  }
  dust(n, k) {
    const much = this.floor().dust;
    if (!much) return;
    k *= much;
    const { x, z, gy, vx, vz } = this.body.p;
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.next++ % N],
        a = Math.random() * 6.28,
        s = (0.5 + Math.random() * 0.8) * k;
      b.x = x + Math.cos(a) * 0.12;
      b.y = gy + 0.05;
      b.z = z + Math.sin(a) * 0.12;
      b.vx = Math.cos(a) * s + vx * 0.12;
      b.vz = Math.sin(a) * s + vz * 0.12;
      b.vy = 0.35 + Math.random() * 0.4;
      b.t = 0;
      b.long = 0.34 + Math.random() * 0.22;
      b.r = (0.05 + Math.random() * 0.06) * (0.6 + 0.4 * k) * (0.35 + 0.4 * this.body.a.tall);
      b.turn = a;
    }
  }
  update(dt) {
    this.t += dt;
    // the steps of all places come a while after everything else
    if (this.t > 4 && !this.asked) (this.asked = parts()) && want(this.asked.A, 'steps');
    this.air();
    const { O, mesh } = this;
    let n = 0;
    for (const b of this.bits) {
      if (b.t >= b.long) continue;
      b.t += dt;
      const u = Math.min(1, b.t / b.long),
        slow = Math.exp(-4 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vx *= slow;
      b.vy *= slow;
      b.vz *= slow;
      O.position.set(b.x, b.y, b.z);
      O.quaternion.copy(this.app.cam.quaternion);
      O.rotateZ(b.turn);
      // no fading: it opens fast and closes, as painted dust does
      O.scale.setScalar(Math.max(1e-3, b.r * Math.min(1, u * 7) * (1 - u ** 2.5)));
      O.updateMatrix();
      mesh.setMatrixAt(n++, O.matrix);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.off?.();
    for (const h of [this.rub, this.wind])
      if (h) h.g.gain.setTargetAtTime(0, h.a.A.currentTime, 0.03), h.n.stop(h.a.A.currentTime + 0.2);
    this.body.a.onstep = null;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.mat.dispose();
  }
}
