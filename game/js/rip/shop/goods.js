// The things themselves: on the shelf, on the counter, in her hands, in a capsule that shuts and bursts open.
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { RipperMesh, partMesh, creature } from './deps.js';
import { Build, V, place } from './kit.js';

/** what holds a part, so that nothing hangs in the air: a cone for rings, a cup for tips, a gallows for cords. y: how high its foot is over
 * the board, h: how tall it is itself, k: how large the stand is. Cores stand on their own foot */
export function holder(b, slot, y, h, k, at = [0, 0, 0]) {
  const G = '#ffd56b',
    D = '#4a2747',
    [x, o, z] = at;
  if (slot === 'crown' || slot === 'weight') {
    b.cyl(0.12 * k, 0.03 * k, y, D, [x, o + y / 2, z], { n: 24 });
    b.cyl(0.034 * k, 0.03 * k, 0.014 * k, G, [x, o + y - 0.004 * k, z], { n: 20 });
  } else if (slot === 'tip') {
    b.cyl(0.05 * k, 0.075 * k, y + 0.02 * k, D, [x, o + (y + 0.02 * k) / 2, z], { n: 24 });
    b.cyl(0.054 * k, 0.054 * k, 0.012 * k, G, [x, o + y + 0.018 * k, z], { n: 24 });
  } else if (slot === 'cord') {
    const t = y + h + 0.012 * k,
      p = -0.12 * k;
    b.cyl(0.06 * k, 0.07 * k, 0.014 * k, D, [x + p, o + 0.007 * k, z - 0.02 * k], { n: 24 });
    b.rope([[x + p, o, z - 0.02 * k], [x + p, o + t * 0.6, z - 0.02 * k], [x + p, o + t, z - 0.02 * k], [x + p * 0.5, o + t + 0.025 * k, z - 0.01 * k], [x, o + t, z]], 0.009 * k, G); // prettier-ignore
  }
}

/** how large things are shown, metres across, on the shelf and on the counter; how far they lean back to show their top */
const BIG = { crown: 0.42, core: 0.31, weight: 0.38, tip: 0.25, cord: 0.34 },
  SMALL = { crown: 0.27, core: 0.21, weight: 0.24, tip: 0.17, cord: 0.23 },
  LEAN = { crown: 1.05, core: 0.12, weight: 1.0, tip: 0, cord: 0 };
const box = new THREE.Box3(),
  size = V();
const bin = (g) => (g.userData.dispose ? g.userData.dispose() : g.removeFromParent());
/** one part in a frame whose middle is 0,0,0 */
function fitted(R, slot, id, wide, dark) {
  const g = partMesh(R, slot, id);
  box.setFromObject(g).getSize(size);
  const k = wide / Math.max(size.x, size.y, size.z);
  g.scale.setScalar(k);
  if (dark) g.traverse((o) => o.isMesh && (o.material = dark));
  return { g, half: (size.y * k) / 2 };
}
export class Stock {
  constructor(R, room) {
    this.R = R;
    this.room = room;
    this.all = new Map();
    this.dark = paint({ color: '#43306b', kind: 'prop', gloss: 0, rim: 0, drift: 0 });
  }
  /** puts one on its shelf, or changes how it stands there */
  put(slot, id, dark) {
    const key = slot + ' ' + id,
      was = this.all.get(key);
    if (was && was.dark === dark) return;
    if (was) bin(was.g);
    const at = this.room.stock(slot, id);
    if (!at) return; // it stands in no shelf, only in the row below
    const { g } = fitted(this.R, slot, id, SMALL[slot], dark && this.dark);
    g.rotation.x = LEAN[slot];
    g.updateMatrixWorld(true);
    // on its lowest point, whichever way it leans
    box.setFromObject(g);
    g.position.y -= box.min.y;
    at.add(g);
    if (!at.userData.held) {
      // it stays when the thing itself is lying on the counter
      at.userData.held = true;
      const b = new Build();
      if (slot === 'cord') holder(b, slot, 0, box.max.y - box.min.y, 0.55);
      else if (slot === 'tip') holder(b, slot, 0.012, 0, 0.6), (at.userData.up = 0.012);
      else if (slot !== 'core') {
        // rings lean on a rod and stand behind a lip
        const h = box.max.y - box.min.y;
        b.rope([[0, 0.004, -0.1], [0, h * 0.45, -0.03], [0, h * 0.56, 0]], 0.006, '#ffd56b', { m: 6 }); // prettier-ignore
        b.box([0.11, 0.016, 0.012], '#4a2747', [0, 0.008, box.max.z + 0.004], { r: 0.003 });
      }
      if (slot !== 'core') at.add(b.mesh({ gloss: 0.2, shadow: false }));
    }
    g.position.y += at.userData.up || 0;
    this.all.set(key, { g, dark });
  }
  hide(slot, id, on) {
    const q = this.all.get(slot + ' ' + id);
    if (q) q.g.visible = !on;
  }
}

/** the top of the counter, seen from the plate */
const FOOT = V(0, -0.05, 0);
const A = V(),
  B = V();
/** the one thing that is being looked at */
export class Show {
  constructor(R, room, pom) {
    this.R = R;
    this.room = room;
    this.pom = pom;
    this.root = new THREE.Group();
    this.spin = new THREE.Group();
    this.root.add(this.spin);
    room.root.add(this.root);
    this.held = null; // what the thing on the plate stands on
    this.dark = paint({ color: '#43306b', kind: 'prop', gloss: 0, rim: 0.5, drift: 0 });
    this.from = V();
    this.k = 1; // the way from where it came from to where it belongs
    this.hand = 0; // 1: she has it
    this.inHand = false;
    this.s = 1;
    this.sv = 0;
    this.lift = 0;
    this.angle = 0;
    this.rate = 0.7;
    this.how = '';
    this.trail = null; // made by the shop when the first one is tried
    this.turned = 0;
  }
  clear() {
    this.still();
    this.how = '';
    this.ripper?.dispose();
    this.pet?.dispose?.();
    if (this.g) bin(this.g);
    if (this.held) this.held.removeFromParent(), this.held.geometry?.dispose();
    this.held = null;
    this.ripper = this.pet = this.g = null;
    this.spin.clear();
  }
  /** from: where it comes from, in the room */
  part(slot, id, { dark, from } = {}) {
    this.clear();
    const { g, half } = fitted(this.R, slot, id, BIG[slot], dark && this.dark);
    this.g = g;
    this.spin.add(g);
    this.spin.rotation.set(LEAN[slot] * 0.5, 0, 0);
    // rings turn round the top of their cone, a tip stands in its cup, a cord hangs, a core has a foot
    const ring = slot === 'crown' || slot === 'weight',
      foot = ring ? 0.125 : slot === 'tip' ? 0.04 : slot === 'cord' ? 0.03 : 0;
    this.lift = ring ? foot : half + foot;
    if (foot) {
      const b = new Build();
      holder(b, slot, foot, half * 2, 1);
      this.held = b.mesh({ gloss: 0.2, alone: true });
      this.held.position.copy(this.room.stand.position);
      this.room.root.add(this.held);
    }
    this.start(from);
  }
  /** no trail in the air. It is painted once more, or the last pieces would stay on the picture */
  still() {
    this.trail?.clear();
    this.trail?.update(0.001, FOOT, 0);
  }
  /** a whole Lil Ripper. how: 'finish' it turns quickly, so that the light runs over it. 'trail' it is off at full speed */
  whole(ripper, how = '') {
    const same = !!this.ripper;
    if (same) this.ripper.set(ripper);
    else {
      this.clear();
      this.ripper = new RipperMesh(this.R, ripper);
      this.ripper.root.scale.setScalar(1.75);
      this.spin.add(this.ripper.root);
    }
    if (how !== 'trail') this.still();
    this.how = how;
    this.spin.rotation.set(how === 'trail' ? 0 : how === 'topper' ? 0.12 : 0.32, 0, 0);
    this.lift = 0.03;
    if (same) (this.s = 0.92), (this.sv = 2), (this.k = 1);
    else this.start(), (this.s = 0.82);
  }
  creature(core) {
    this.clear();
    this.pet = creature(this.R, core);
    this.pet.root.scale.setScalar(1.15);
    this.spin.add(this.pet.root);
    this.spin.rotation.set(0, 0, 0);
    this.lift = 0;
    this.start();
    this.s = 0.3;
    this.sv = 9;
  }
  start(from) {
    this.k = from ? 0 : 1;
    if (from) this.from.copy(from);
    this.s = from ? 0.6 : 0.75;
    this.sv = 0;
    this.angle = 0;
  }
  bump(v = 5) {
    this.sv += v;
  }
  update(dt, t) {
    this.k = Math.min(1, this.k + dt / 0.34);
    this.hand += ((this.inHand ? 1 : 0) - this.hand) * (1 - Math.exp(-11 * dt));
    this.sv += ((1 - this.s) * 420 - this.sv * 19) * dt;
    this.s += this.sv * dt;
    this.angle += dt * this.rate;
    const e = 1 - (1 - this.k) ** 3,
      st = this.room.stand.position;
    A.set(st.x, st.y + this.lift, st.z);
    if (this.k < 1) {
      A.lerpVectors(this.from, A, e);
      A.y += Math.sin(e * Math.PI) * 0.16;
      A.z += Math.sin(e * Math.PI) * 0.12;
    }
    if (this.hand > 0.002) {
      this.pom.held.getWorldPosition(B);
      this.room.root.worldToLocal(B);
      B.y += 0.06;
      A.lerp(B, this.hand);
    }
    this.root.position.copy(A);
    this.root.scale.set(this.s * (2 - this.s) ** 0.5, this.s, this.s * (2 - this.s) ** 0.5);
    if (this.ripper) {
      const { how } = this,
        run = how === 'trail';
      this.turned += dt * (run ? 21 : how === 'finish' ? 2.6 : this.rate * (how ? 1.2 : 2.2));
      this.ripper.pose({ angle: this.turned, spin: run ? 1 : 0.25, tilt: 0 });
      this.ripper.update(dt);
      if (run) this.trail?.demo(dt, FOOT); // what it leaves behind runs round it
    } else if (this.pet) {
      this.spin.rotation.y = Math.sin(t * 1.3) * 0.25;
      this.pet.update(dt);
    } else if (this.g) this.g.rotation.y = -0.45 + this.angle;
  }
}

const SKIN = { common: ['#fff1d6', '#f7a63f'], uncommon: ['#8fe3cf', '#fff1d6'], rare: ['#3f4bd1', '#fff1d6'], epic: ['#e8447a', '#ffd56b'], legendary: ['#ffd56b', '#f2552c'], mythic: ['#ff5a7d', '#fff1d6'] }, // prettier-ignore
  N = 64,
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = V();
/** a capsule that shuts over the counter, trembles and bursts: shut(rarity), then it calls inside() while nothing can be seen, and open() */
export class Capsule {
  constructor(room) {
    this.root = new THREE.Group();
    this.root.position.copy(room.stand.position);
    this.root.position.y += 0.2;
    this.root.visible = false;
    room.root.add(this.root);
    this.halves = [0, 1].map((low) => {
      const b = new Build();
      b.add(new THREE.SphereGeometry(0.29, 36, 12, 0, 7, low ? Math.PI / 2 : 0, Math.PI / 2), '#ffffff', place());
      if (!low) b.cyl(0.302, 0.302, 0.04, '#ffffff', [0, 0.01, 0], { n: 40 });
      const m = b.mesh({ gloss: 0.6 });
      m.material.side = THREE.DoubleSide;
      this.root.add(m);
      return m;
    });
    // bits of wrapping paper. Everything is made once
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, 0.045), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); // prettier-ignore
    this.bits.frustumCulled = false;
    this.bits.visible = false;
    const c = new THREE.Color(),
      C = ['#f2552c', '#ffd56b', '#8fe3cf', '#e8447a', '#3f4bd1', '#fff1d6', '#b9a5e8'];
    for (let i = 0; i < N; i++) this.bits.setColorAt(i, c.set(C[i % 7]));
    this.p = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3);
    room.root.add(this.bits);
    this.t = 99;
    this.fly = 99;
  }
  shut(rarity, inside, open, long = 0) {
    const [a, b] = SKIN[rarity] || SKIN.common;
    this.halves.forEach((h, i) => h.material.color.set(i ? b : a));
    Object.assign(this, { t: 0, inside, open, wait: 0.95 + long });
    this.root.visible = true;
  }
  burst() {
    this.fly = 0;
    this.bits.visible = true;
    const o = this.root.position;
    for (let i = 0; i < N; i++) {
      const a = i * 2.4,
        r = 0.5 + ((i * 7) % 11) / 9;
      this.p.set([o.x + Math.cos(a) * 0.1, o.y, o.z + Math.sin(a) * 0.1], i * 3);
      this.v.set([Math.cos(a) * r, 1.4 + ((i * 5) % 13) / 9, Math.sin(a) * r * 0.8 + 0.2], i * 3);
    }
  }
  update(dt) {
    if (this.fly < 2.2) {
      this.fly += dt;
      const { p, v, bits } = this,
        d = Math.exp(-2.6 * dt);
      for (let i = 0; i < N; i++) {
        const o = i * 3;
        v[o] *= d;
        v[o + 1] = v[o + 1] * d - 2.6 * dt;
        v[o + 2] *= d;
        for (let k = 0; k < 3; k++) p[o + k] += v[o + k] * dt;
        const s = Math.max(0, Math.min(1, (2.2 - this.fly) * 2));
        M.compose(B.set(p[o], p[o + 1], p[o + 2]), Q.setFromEuler(E.set(this.fly * (5 + (i % 5)), this.fly * (3 + (i % 7)), i)), S.set(s, s, s)); // prettier-ignore
        bits.setMatrixAt(i, M);
      }
      bits.instanceMatrix.needsUpdate = true;
      if (this.fly >= 2.2) bits.visible = false;
    }
    if (!this.root.visible) return;
    const t = (this.t += dt),
      [a, b] = this.halves,
      { wait } = this;
    // shuts, with a knock
    const shut = Math.min(1, t / 0.2),
      gap = (1 - shut * shut) * 0.75;
    let s = 1;
    if (shut === 1) s = 1 - 0.1 * Math.exp(-(t - 0.2) * 11) * Math.cos((t - 0.2) * 34);
    if (t > 0.2 && this.inside) this.inside(), (this.inside = null);
    // trembles twice, harder the second time
    const w = t < 0.38 ? 0 : t < 0.58 ? 0.07 : t < 0.68 ? 0 : t < wait ? 0.13 : 0;
    this.root.rotation.set(0, 0, Math.sin(t * 46) * w);
    const o = Math.max(0, t - wait);
    if (o > 0 && this.open) this.burst(), this.open(), (this.open = null);
    const f = o * 4;
    a.position.set(-f * 0.24, gap + f * 0.75 - o * o * 3, 0);
    a.rotation.z = f * 0.9;
    b.position.set(f * 0.12, -gap * 0.2 - f * 0.3, -f * 0.1);
    b.rotation.z = -f * 0.5;
    this.root.scale.set(s ? 2 - s : 1, s, 2 - s).multiplyScalar(Math.max(0.001, 1 - Math.max(0, o - 0.12) * 4.5));
    if (o > 0.33) this.root.visible = false;
  }
  /** nothing in the air */
  rest() {
    this.root.visible = this.bits.visible = false;
    this.t = this.fly = 99;
    this.inside = this.open = null;
  }
}
