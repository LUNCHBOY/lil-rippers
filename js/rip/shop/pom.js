// Pom keeps the shop and builds half of what is in it. Pink hair in thick locks, goggles pushed up, a tank top, work gloves and a tool belt.
//
//   const p = new Pom(R);  scene.add(p.root);  p.root.position.set(..)
//   p.act('gasp', 'Ooh!')        an act of poses.js. Its line is said at the right moment: p.onsay(text, seconds)
//   p.watch(vec or null)         what her eyes and head follow, in the world. null: whoever is looking (the camera)
//   p.held                       a Group between her hands: put a thing in it and she holds it
//   p.update(dt)                 breath, blinks, glances, springs
import { THREE } from '../../render.js';
import { makeBody, bodyReady } from '../../body/body.js';
import { rgb } from '../../body/face.js';
import { HELPERS } from '../../body/rig.js';
import { paint } from '../../paint.js';
import { Build, V, place } from './kit.js';
import { POSES, ACTS, REST } from './poses.js';

export const LOOK = {
  face: { shape: 'soft', cheeks: 0.15, chin: -0.25, rest: 'smile', eyes: 'tall', eyeSize: 1.12, eye: '#a39a2c', pupil: 0.55, brows: 'arch', browSize: 1.05, nose: 'button', mouth: 'wide', lashes: 1.1, wing: 0.4, blush: 0.55, brow: '#b8506e' }, // prettier-ignore
  hair: { style: 'lowbun', color: '#f286a2', color2: '#ffb6c6' },
  body: { skin: '#fcd3b8', height: 1.7, weight: 0.32, shoulders: 0.5, age: 24, head: 1.14 },
  wear: {
    hat: null,
    top: { id: 'tank', colors: { main: '#3d4360', trim: '#2f344c' } },
    bottom: { id: 'cargo', colors: { main: '#3f5257', pocket: '#48605f', flap: '#55706c', button: '#d9a441', seam: '#2c3b40' } },
    shoes: { id: 'boot' },
    extra: [],
  },
};
const PINK = ['#f286a2', '#ea7492', '#f99bb2'],
  BRASS = '#d9a441',
  DARK = '#5a4038',
  GLOVE = '#4b4f68',
  CUFF = '#8d8fa3';
/** one thick lock of hair through points [x, y, z]: thin at the root, full towards the end, and the end is round */
function lock(b, pts, r, c) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))),
    n = 32,
    m = 14,
    f = curve.computeFrenetFrames(n),
    P = [],
    I = [],
    at = V();
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      tip = Math.max(0, (u - 0.86) / 0.14),
      R = r * (0.62 + 0.38 * Math.sin(Math.min(1, u / 0.7) * Math.PI * 0.5)) * Math.sqrt(Math.max(0, 1 - tip * tip));
    curve.getPointAt(u, at);
    for (let k = 0; k < m; k++) {
      const a = (k / m) * Math.PI * 2,
        co = Math.cos(a) * R,
        si = Math.sin(a) * R * 0.82;
      P.push(at.x + f.normals[i].x * co + f.binormals[i].x * si, at.y + f.normals[i].y * co + f.binormals[i].y * si, at.z + f.normals[i].z * co + f.binormals[i].z * si); // prettier-ignore
      if (i < n) {
        const o = i * m + k,
          q = i * m + ((k + 1) % m);
        I.push(o, q, o + m, q, q + m, o + m);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  b.add(g, c);
}
const A = Math.SQRT1_2,
  RAD = Math.PI / 180,
  KEYS = Object.keys(REST),
  AT = {};
let N = 0;
for (const k of KEYS) (AT[k] = N), (N += REST[k].length);
/** how much sooner or later than the rest each part gets there: hips lead, hands and head follow through */
const QUICK = { at: 1.12, turn: 1.1, spine: 1.05, chest: 0.98, neck: 0.92, head: 0.86, up: 1.1, L: 0.95, R: 0.95, Lf: 0.82, Rf: 0.82, Lc: 0.9, Rc: 0.9 }, // prettier-ignore
  RATE = new Float32Array(N).fill(1);
for (const k in QUICK) for (let i = 0; i < REST[k].length; i++) RATE[AT[k] + i] = QUICK[k];
const flat = {};
for (const n in POSES) {
  const f = (flat[n] = new Float32Array(N));
  for (const k of KEYS) f.set(POSES[n][k], AT[k]);
  // the poses were set on somebody 1.62 m tall. Hands on the counter stay on it
  for (const k of ['L', 'R']) if (f[AT[k] + 1] > 1.05) f[AT[k] + 1] *= LOOK.body.height / 1.62;
}
const MOODS = ['happy', 'grin', 'focus', 'wow', 'sad', 'smug', 'wince', 'sleepy'];

const e = new THREE.Euler(0, 0, 0, 'ZYX'),
  q = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  m = new THREE.Matrix4(),
  m2 = new THREE.Matrix4(),
  v = V(),
  S = V(),
  T = V(),
  E = V(),
  D = V(),
  F = V(),
  H = V(),
  X = V(),
  Y = V(),
  Z = V();
/** the turn that carries the pair (d0, f0) to (d, f). d counts exactly, f as well as it can */
function frame(out, d, f) {
  X.copy(d).normalize();
  Z.crossVectors(X, f).normalize();
  Y.crossVectors(Z, X);
  return out.makeBasis(X, Y, Z);
}
/** rest frames of the arm (which way it points, which way the elbow folds) and the hand (fingers, palm), left and right, undone */
const undo = (d, f) => new THREE.Matrix4().copy(frame(new THREE.Matrix4(), V(...d), V(...f))).transpose(),
  ARM0 = [1, -1].map((s) => undo([s * A, -A, 0], [0, 0, 1])),
  HAND0 = [1, -1].map((s) => undo([s * A, -A, 0], [-s * A, -A, 0]));

export class Pom {
  constructor(R) {
    this.R = R;
    this.root = new THREE.Group();
    this.body = makeBody(LOOK);
    this.root.add(this.body.root);
    this.b = this.body.bones.by;
    this.held = new THREE.Group();
    this.root.add(this.held);
    this.x = flat.rest.slice();
    this.v = new Float32Array(N);
    this.to = flat.rest;
    this.f = 2;
    this.z = 0.7;
    this.t = 0;
    this.act0 = null;
    this.beat = '';
    this.beatT = 0;
    this.beatK = 0;
    this.mood = Object.fromEntries(MOODS.map((k) => [k, 0]));
    this.moodTo = { happy: 0.7 };
    this.eye = V(); // yaw, pitch of the gaze, degrees
    this.eyeV = V();
    this.target = null;
    this.glance = V();
    this.nextBlink = 1.5;
    this.blinkT = 9;
    this.talkT = 0;
    this.quiet = 0;
    this.onsay = null;
    this.dress();
    this.update(0.016);
  }
  dress() {
    const h = new THREE.Group();
    // hair: parted in the middle, a long lock down each side of the face, the rest tied up at the back and falling where it likes
    const hair = new Build();
    for (const s of [-1, 1]) {
      lock(hair, [[s * 0.012, 0.222, 0.05], [s * 0.05, 0.2, 0.086], [s * 0.094, 0.13, 0.076], [s * 0.112, 0.04, 0.062], [s * 0.113, -0.06, 0.066], [s * 0.104, -0.155, 0.078]], 0.029, PINK[0]); // prettier-ignore
      lock(hair, [[s * 0.03, 0.225, 0.02], [s * 0.088, 0.175, 0.036], [s * 0.117, 0.09, 0.022], [s * 0.121, 0.0, 0.012], [s * 0.117, -0.06, 0.012]], 0.024, PINK[1]); // prettier-ignore
    }
    // [way it leaves the knot in degrees, 0 to her left and 90 up, how long, how far back, colour]
    for (const [a, l, z, c] of [
      [112, 0.12, -0.1, 1],
      [82, 0.155, -0.075, 0],
      [55, 0.18, -0.1, 2],
      [30, 0.195, -0.07, 0],
      [6, 0.2, -0.1, 1],
      [-20, 0.19, -0.075, 2],
      [-48, 0.18, -0.105, 0],
      [150, 0.12, -0.09, 0],
      [186, 0.12, -0.1, 2],
    ]) {
      const w = a * RAD,
        [x, y] = [0.045, 0.15],
        c0 = Math.cos(w),
        s0 = Math.sin(w);
      lock(hair, [[x, y, -0.085], [x + c0 * l * 0.45, y + s0 * l * 0.5, z - 0.02], [x + c0 * l * 0.85, y + s0 * l * 0.8 - 0.006, z - 0.012], [x + c0 * l * 1.08, y + s0 * l * 0.86 - 0.045, z]], 0.027, PINK[c]); // prettier-ignore
    }
    hair.ring(0.034, 0.013, '#3fb8a4', [0.04, 0.148, -0.088], { rot: [0.2, 0.5, 0], n: 18 });
    // goggles, pushed up over the forehead: a strap, a brass bridge and two short scopes that look at the ceiling
    const gog = new Build(),
      strap = (r, flip) => {
        const g = new THREE.CylinderGeometry(r, r * 1.02, 0.03, 40, 1, true);
        if (flip) g.index.array.reverse();
        gog.add(g, flip ? '#453029' : DARK, place([0, 0.158, -0.006], [-0.16, 0, 0], [1.02, 1, 1.05]));
      };
    strap(0.109);
    strap(0.107, true);
    gog.box([0.05, 0.02, 0.02], BRASS, [0, 0.176, 0.106], { r: 0.006, rot: [-0.5, 0, 0] });
    for (const s of [-1, 1])
      gog.in(place([s * 0.048, 0.176, 0.094], [0.42, 0, -s * 0.16]), (g) => {
        g.cyl(0.038, 0.04, 0.026, BRASS, [0, 0, 0], { n: 26 });
        g.ring(0.039, 0.006, '#b57f2e', [0, 0.013, 0], { rot: [Math.PI / 2, 0, 0], n: 26 });
        g.cyl(0.026, 0.023, 0.05, '#6d5f5a', [0, 0.036, 0], { n: 22 });
        g.ring(0.0255, 0.0045, BRASS, [0, 0.03, 0], { rot: [Math.PI / 2, 0, 0], n: 22 });
        g.cyl(0.028, 0.029, 0.014, BRASS, [0, 0.066, 0], { n: 22 });
        g.ball(0.024, '#8fe3cf', [0, 0.07, 0], { n: 18, s: [1, 0.4, 1] });
        g.ball(0.007, '#e8452c', [s * 0.041, 0, 0.012], { n: 10 });
      });
    this.goggles = gog.mesh({ gloss: 0.5 });
    const locks = new THREE.Mesh(hair.geometry(), paint({ vertexColors: true, kind: 'hair', brush: 0, gloss: 0 }));
    locks.castShadow = locks.receiveShadow = true;
    h.add(this.goggles, locks);
    this.b.head.add(h);
    this.hat = h;
    this.belt();
    this.gloves();
    bodyReady.then(() => this.gloves());
  }
  /** a tool belt, and over it the sleeves of her overall, tied in a knot */
  belt() {
    const b = new Build(),
      at = this.b.hips.getWorldPosition(V()),
      up = (y) => y - at.y / this.body.size,
      round = (y, rx, rz, r, c) =>
        b.rope(Array.from({ length: 16 }, (_, i) => [Math.sin((i / 8) * Math.PI) * rx, up(y), Math.cos((i / 8) * Math.PI) * rz]), r, c, { closed: true, n: 48, m: 8 }); // prettier-ignore
    round(1.075, 0.124, 0.108, 0.021, '#4a6166');
    const g = new THREE.CylinderGeometry(1, 1.03, 0.042, 40, 1, true);
    b.add(g, '#8a5a3c', place([0, up(1.028), 0.002], [0, 0, 0], [0.149, 1, 0.13]));
    b.box([0.056, 0.05, 0.014], BRASS, [0.03, up(1.028), 0.131], { r: 0.006 });
    b.box([0.034, 0.028, 0.016], '#8a5a3c', [0.03, up(1.028), 0.132], { r: 0.004 });
    // the knot and its two ends
    b.ball(0.027, '#526b70', [-0.02, up(1.075), 0.115], { n: 14, s: [1.1, 0.9, 0.8] });
    for (const s of [-1, 1])
      b.rope([[-0.02, up(1.07), 0.122], [-0.02 + s * 0.026, up(1.0), 0.145], [-0.02 + s * 0.036, up(0.9), 0.15]], 0.022, '#4a6166', { n: 12, m: 8 }); // prettier-ignore
    // pouches: red screwdrivers on one side, a spanner on the other
    b.box([0.075, 0.1, 0.045], DARK, [-0.125, up(0.975), 0.085], { r: 0.012, rot: [0, -0.75, 0] });
    for (const i of [-1, 0, 1]) b.cyl(0.009, 0.009, 0.05, '#e8452c', [-0.125 + i * 0.017, up(1.04), 0.09 + i * 0.016], { n: 10 });
    b.box([0.06, 0.08, 0.04], DARK, [0.135, up(0.985), 0.07], { r: 0.012, rot: [0, 0.85, 0] });
    b.box([0.014, 0.08, 0.01], '#c9ccd6', [0.14, up(1.04), 0.075], { r: 0.004, rot: [0, 0.85, 0.12] });
    this.b.hips.add(b.mesh({ kind: 'cloth', brush: 0 }));
    // the cuffs of the gloves
    for (const [s, k] of [['L', 1], ['R', -1]]) { // prettier-ignore
      const c = new Build(),
        w = this.b['hand' + s].position;
      c.cyl(0.037, 0.044, 0.05, CUFF, [w.x * 0.88, w.y * 0.88, w.z * 0.88], { n: 20, rot: [0, 0, (k * Math.PI) / 4] });
      this.b['forearm' + s].add(c.mesh({ kind: 'cloth', brush: 0 }));
    }
  }
  /** her hands are the hands everybody has, in another colour */
  gloves() {
    const g = this.body.root.children.find((m) => m.name === 'skin')?.geometry,
      { color: C, skinIndex: J, skinWeight: K } = g?.attributes || {};
    if (!J) return;
    const n = this.body.bones.list.length,
      hand = new Set(this.body.bones.list.flatMap((b, i) => (/^(hand|thumb|index|fing)/.test(b.name) ? [i] : []))),
      c = rgb(GLOVE);
    HELPERS.forEach((h, i) => /^wr/.test(h.name) && hand.add(n + i));
    for (let i = 0; i < J.count; i++) {
      let w = 0;
      for (let q = 0; q < 4; q++) if (hand.has(J.array[i * 4 + q])) w += K.array[i * 4 + q];
      if (w > 0.08) C.setXYZ(i, ...c);
    }
    C.needsUpdate = true;
  }
  act(name, line) {
    if (!ACTS[name]) return 0;
    this.act0 = ACTS[name];
    this.name = name;
    this.line = line;
    this.step = 0;
    this.t = 0;
    this.quiet = 0;
    this.beat = '';
    return this.act0[this.act0.length - 1][0];
  }
  watch(target) {
    this.target = target;
  }
  say(text) {
    if (!text) return;
    const s = 0.35 + text.length * 0.055;
    this.talkT = s;
    this.onsay?.(text, s);
  }
  clock(dt) {
    this.t += dt;
    if (this.act0) {
      while (this.act0 && this.t >= this.act0[this.step][0]) {
        const [, pose, o] = this.act0[this.step];
        this.to = flat[pose];
        this.f = o.f;
        this.z = o.z;
        if (o.mood) this.moodTo = o.mood;
        this.beat = o.beat || '';
        if (this.beat) this.beatT = 0;
        if (o.say !== undefined) this.say(this.line);
        if (++this.step >= this.act0.length) this.act0 = null;
      }
    } else if ((this.quiet += dt) > 5.5) {
      const n = (this.turnN = (this.turnN || 0) + 1);
      this.act(['idle', 'wipe', 'idle', 'wait'][n % 4]);
    }
  }
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.clock(dt);
    const { x, v: w, to } = this,
      n = dt > 0.012 ? 2 : 1,
      h = dt / n;
    for (let s = 0; s < n; s++)
      for (let i = 0; i < N; i++) {
        const o = this.f * RATE[i] * 6.283;
        w[i] += (o * o * (to[i] - x[i]) - 2 * this.z * o * w[i]) * h;
        x[i] += w[i] * h;
      }
    this.life = (this.life || 0) + dt;
    this.beatT += dt;
    this.beatK += ((this.beat ? 1 : 0) - this.beatK) * Math.min(1, dt * 9);
    this.pose();
    this.face(dt);
  }
  euler(bone, k, dx = 0, dy = 0, dz = 0) {
    const i = AT[k],
      x = this.x;
    this.b[bone].quaternion.setFromEuler(e.set((x[i] + dx) * RAD, (x[i + 1] + dy) * RAD, (x[i + 2] + dz) * RAD, 'ZYX'));
  }
  pose() {
    const x = this.x,
      b = this.b,
      B = this.body.root,
      t = this.life,
      k = this.beatK,
      bt = this.beatT,
      breath = Math.sin(t * 1.75),
      hop = this.beat === 'clap' ? Math.abs(Math.sin(bt * 9.4)) * 0.022 * k : this.beat === 'bounce' ? Math.abs(Math.sin(bt * 7)) * 0.03 * k : 0; // prettier-ignore
    B.position.set(x[0], x[1] + hop + breath * 0.0015, x[2]);
    B.rotation.y = x[AT.turn] * RAD;
    const wave = this.beat === 'wave' ? Math.sin(bt * 11) * k : 0;
    this.euler('spine', 'spine', breath * 0.5, 0, wave * 0.8);
    this.euler('chest', 'chest', breath * -0.9);
    // the head carries most of a look, the eyes the rest and get there first
    const gy = this.eye.x * 0.62,
      gp = this.eye.y * 0.5;
    this.euler('neck', 'neck', gp * 0.4, gy * 0.35);
    this.euler('head', 'head', gp * 0.6 + breath * 0.5 + (this.talkT > 0 ? Math.sin(t * 13) * 1.1 : 0), gy * 0.65, wave * -1.6); // prettier-ignore
    for (const [i, c] of ['clavL', 'clavR'].entries()) {
      const s = i ? -1 : 1;
      b[c].quaternion.setFromEuler(e.set(0, 0, s * (x[AT.up + i] * 260 + breath * 0.8) * RAD, 'ZYX'));
    }
    B.updateMatrixWorld(true);
    this.arm('L', 0, wave);
    this.arm('R', 1, 0);
    // what she holds hangs between the two hands
    const iL = AT.L,
      iR = AT.R;
    this.held.position.set((x[iL] + x[iR]) / 2 + x[0], (x[iL + 1] + x[iR + 1]) / 2 + x[1] + hop + 0.1, (x[iL + 2] + x[iR + 2]) / 2 + x[2] + 0.05); // prettier-ignore
  }
  /** two bones and a hand to where the numbers say */
  arm(s, i, wave) {
    const x = this.x,
      b = this.b,
      B = this.body.root,
      up = b['uparm' + s],
      fore = b['forearm' + s],
      hand = b['hand' + s],
      side = i ? -1 : 1,
      a = AT[s],
      ph = this.beatT,
      k = this.beatK;
    T.set(x[a], x[a + 1], x[a + 2]);
    if (this.beat === 'clap') T.x += side * (0.5 + 0.5 * Math.cos(ph * 18.8)) * 0.085 * k;
    if (this.beat === 'wipe' && i) T.add(v.set(Math.cos(ph * 5) * 0.075 * k, 0.004, Math.sin(ph * 5) * 0.035 * k));
    T.x += wave * 0.035;
    B.localToWorld(T);
    S.setFromMatrixPosition(up.matrixWorld);
    const size = this.body.size,
      l1 = fore.position.length() * size,
      l2 = hand.position.length() * size;
    D.subVectors(T, S);
    const d = Math.min(D.length(), (l1 + l2) * 0.997);
    D.normalize();
    T.copy(S).addScaledVector(D, d);
    // the elbow: on the side the pose asks for
    H.set(x[AT[s + 'e']], x[AT[s + 'e'] + 1], x[AT[s + 'e'] + 2]).transformDirection(B.matrixWorld);
    H.addScaledVector(D, -H.dot(D)).normalize();
    const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d),
      si = Math.sqrt(Math.max(0, 1 - c * c));
    E.copy(S)
      .addScaledVector(D, l1 * c)
      .addScaledVector(H, l1 * si);
    // upper arm: along S-E, folding towards the hand. The forearm turns about the same hinge
    X.subVectors(E, S);
    F.subVectors(T, E);
    this.point(up, D.copy(X), F, ARM0[i]);
    up.updateMatrixWorld(true);
    H.copy(D).multiplyScalar(-1);
    this.point(fore, X.subVectors(T, E).clone(), H, ARM0[i]);
    fore.updateMatrixWorld(true);
    // the hand
    const f = AT[s + 'f'],
      p = AT[s + 'p'];
    D.set(x[f] + wave * 0.42, x[f + 1], x[f + 2]).transformDirection(B.matrixWorld);
    F.set(x[p], x[p + 1], x[p + 2]).transformDirection(B.matrixWorld);
    this.point(hand, D, F, HAND0[i]);
    const g = AT[s + 'c'],
      [ci, cf, ct] = [x[g], x[g + 1], x[g + 2]],
      z = (n, deg) => b[n + s].quaternion.setFromAxisAngle(v.set(0, 0, -side), deg * RAD);
    z('index1', ci);
    z('index2', ci * 1.15);
    z('fing1', cf);
    z('fing2', cf * 1.15);
    b['thumb1' + s].quaternion.setFromAxisAngle(v.set(side * A, -A, 0), -side * ct * 0.9 * RAD).multiply(q.setFromAxisAngle(v.set(0, side, 0), ct * 0.5 * RAD)); // prettier-ignore
    z('thumb2', ct * 0.5);
  }
  /** turns a bone so that its rest directions come to lie along d and f, both in the world */
  point(bone, d, f, rest) {
    m.multiplyMatrices(frame(m2, d, f), rest);
    q.setFromRotationMatrix(m);
    bone.parent.getWorldQuaternion(q2).invert();
    bone.quaternion.copy(q2.multiply(q));
  }
  face(dt) {
    const f = this.body.face,
      k = 1 - Math.exp(-13 * dt);
    for (const n of MOODS) this.mood[n] += ((this.moodTo[n] || 0) - this.mood[n]) * k;
    f.blend(this.mood);
    // where to look, as seen from her head
    const at = this.target || this.R.cam.position;
    v.setFromMatrixPosition(this.b.head.matrixWorld);
    v.y += 0.07;
    T.copy(at).sub(v);
    const turned = this.root.rotation.y + this.body.root.rotation.y,
      yaw = Math.max(-62, Math.min(62, (Math.atan2(T.x, T.z) - turned) / RAD)),
      pitch = Math.max(-32, Math.min(38, -Math.atan2(T.y, Math.hypot(T.x, T.z)) / RAD));
    if ((this.glanceT = (this.glanceT || 0) - dt) < 0) {
      this.glanceT = 0.9 + ((this.life * 7.31) % 1) * 1.8;
      this.glance.set((((this.life * 3.7) % 1) - 0.5) * 7, (((this.life * 5.1) % 1) - 0.5) * 4, 0);
    }
    for (const [a, to] of [
      ['x', yaw + this.glance.x],
      ['y', pitch + this.glance.y],
    ]) {
      // prettier-ignore
      this.eyeV[a] += (260 * (to - this.eye[a]) - 25 * this.eyeV[a]) * dt;
      this.eye[a] += this.eyeV[a] * dt;
    }
    f.look(Math.max(-1, Math.min(1, (yaw + this.glance.x - this.eye.x * 0.62) / 26)), Math.max(-1, Math.min(1, -(pitch + this.glance.y - this.eye.y * 0.5) / 22))); // prettier-ignore
    // blinks, sometimes two
    this.blinkT += dt;
    if ((this.nextBlink -= dt) < 0) {
      this.blinkT = 0;
      const r = (this.life * 9.17) % 1;
      this.nextBlink = r < 0.18 ? 0.24 : 1.6 + r * 3;
    }
    const c = this.blinkT;
    f.blink(this.mood.wow > 0.75 ? 0 : c < 0.055 ? c / 0.055 : c < 0.09 ? 1 : c < 0.2 ? 1 - (c - 0.09) / 0.11 : 0);
    this.talkT -= dt;
    f.talk(this.talkT > 0 ? 0.25 + 0.75 * Math.abs(Math.sin(this.life * 15) * Math.sin(this.life * 6.3 + 1)) : 0);
  }
  /** the right-hand edge of everything she has on her head, in the world: out.x, at the height of her mouth. Speech starts beyond it */
  edge(out) {
    this.hat.traverse((o) => {
      if (o.isMesh && !o.geometry.boundingBox) o.geometry.computeBoundingBox();
    });
    let x = -1e9;
    this.b.head.updateWorldMatrix(true, true);
    for (const o of this.hat.children) {
      const { min, max } = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        X.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld);
        if (X.x > x) x = X.x;
      }
    }
    out.setFromMatrixPosition(this.b.head.matrixWorld);
    out.x = x;
    return out;
  }
}
