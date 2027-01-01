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
const levelBySurface = {
  carpet: 0.61, wood: 0.83, 'hollow-wood': 0.82, tin: 0.86,
  grass: 0.55, gravel: 0.62, snow: 0.65, 'sand-dry': 0.58, 'sand-wet': 0.64, 'shallow-water': 0.81,
};
const N = 14;
export class Ground {
  constructor(app, body, hands) {
    this.app = app;
    this.body = body;
    this.hands = hands;
    this.rub = this.wind = null;
    this.last = -1;
    this.turn = -1;
    this.t = 0;
    body.a.onstep = (foot) => this.step(foot);
    this.off = body.on((e) => {
      if (e.type === 'jump' || e.type === 'walljump') {
        this.dust(3, 0.6);
        this.sound(e.type, 0.93);
        if (e.type === 'walljump') this.shake(0.15, 0.35, 50);
      } else if (e.type === 'land' && e.v > 3) {
        this.dust(Math.min(6, 2 + e.v * 0.5), Math.min(1.1, e.v / 8));
        // A roll supplies the impact on this same frame.
        if (e.how !== 'roll') this.sound('land', Math.min(1.42, e.v / 6));
        if (e.v > 5) this.shake(clamp((e.v - 4) / 9), 0.3, 70);
      } else if (e.type === 'slide' || e.type === 'roll') {
        this.dust(4, 0.8);
        this.sound(e.type, e.type === 'roll' ? 1.28 : 1.06);
        this.shake(0.1, 0.35, 90);
      } else if (e.type === 'vault' || e.type === 'mantle') {
        this.sound(e.type, 0.92);
        this.shake(0, 0.3, 40);
      } else if (e.type === 'hang') {
        this.sound(e.type, 0.82);
        this.shake(0.2, 0.35, 60);
      } else if (e.type === 'wallrun') {
        this.sound(e.type, 0.93);
        this.shake(0, 0.35, 50);
      } else if (e.type === 'turn' && this.t - this.turn > 0.22) {
        this.turn = this.t;
        this.sound('turn', 0.56 * clamp(e.v / 5));
      } else return;
      this.last = this.t;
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
    // A low pass on the broadband texture stays unpitched at sprint speed.
    const sample = a?.samples.scuffBed;
    if (!sample) return null;
    const n = a.A.createBufferSource(),
      f = a.A.createBiquadFilter(),
      g = a.A.createGain();
    n.buffer = sample;
    n.loop = true;
    n.playbackRate.value = name === 'wind' ? 0.76 : 0.86;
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
    this.set('rub', slide ? 0.015 * clamp(s / 7) : wall ? 0.008 * clamp(s / 6) : 0, hz * (0.42 + 0.043 * s), 'bandpass', 0.62); // prettier-ignore
    const v = Math.hypot(s, p.mode === MOVE.AIR ? Math.min(0, p.vy) : 0);
    this.set('wind', 0.044 * clamp((v - 6.4) / 8) ** 1.5, 210 + 45 * v, 'lowpass', 0.25);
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
  sound(move, k, pan = 0) {
    const a = parts();
    if (!a) return;
    const { x, y, z } = this.body.p;
    const surface = treadAt(this.app.phys, this.app.place, x, y, z);
    const close = this.t - this.last < 0.15;
    const take = new Take(a, STEP * k * this.body.a.tall ** 0.6, pan);
    const rate = 0.95 + Math.random() * 0.1;
    if (!has('steps/' + surface)) {
      take.sample('foot', 4, rate * 0.91, 0, 0.16);
      return;
    }
    const floor = levelBySurface[surface] ?? 1;
    const shoe = (gain, pitch = 1) => take.sample('steps/' + surface, floor * gain, rate * pitch);
    switch (move) {
      case 'step':
        // Keep the soft shoe in the house. Outside, concrete has a shorter running stride.
        if (surface === 'stone' && this.app.place?.name !== 'home' && k > 0.82 && this.floor() === FLOORS.stone)
          take.sample('steps/jog', 0.91, rate);
        else shoe(1);
        break;
      case 'jump':
      case 'walljump':
        // A buffered jump can fire one tick after landing. Keep only the jacket rustle then.
        if (!close) shoe(0.68, 1.04);
        take.sample('steps/push', close ? 0.22 : 0.34, rate * 1.08, 0.015);
        break;
      case 'land':
      case 'roll':
        shoe(1.07, 0.94);
        // The second foot settles later and softer, preserving the floor texture.
        take.sample('steps/plant', floor * k * 0.42, rate, 0.032);
        if (move === 'roll') take.sample('steps/tumble', 0.52, rate, 0.065);
        break;
      case 'slide':
      case 'turn':
        if (!close) shoe(0.66);
        take.sample('steps/skid', floor * (close ? 0.29 : 0.48), rate * (move === 'turn' ? 1.16 : 0.88), 0.01);
        break;
      case 'wallrun':
        take.sample('steps/jog', close ? 0.43 : 0.86, rate).sample('steps/skid', 0.26, rate * 1.15);
        break;
      case 'hang':
      case 'vault':
      case 'mantle':
        take.sample('steps/grip', close ? 0.5 : 0.88, rate);
        if (!close) take.sample('steps/push', 0.28, move === 'vault' ? 1.1 : 0.94, 0.034);
        break;
    }
  }
  step(foot) {
    // A two-foot landing and its animation callbacks make one contact.
    const p = this.body.p;
    if (p.mode !== MOVE.GROUND || this.t - this.last < 0.085) return;
    this.last = this.t;
    const s = Math.hypot(p.vx, p.vz);
    this.sound('step', Math.min(1, 0.32 + s * 0.09), -0.075 * foot.s);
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
    if (!this.asked) {
      const audio = parts();
      if (audio) this.asked = want(audio.A, 'steps');
    }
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
