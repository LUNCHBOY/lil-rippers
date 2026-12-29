// Pom keeps the shop and builds half of what is in it. Blue hair up in one spiky bun with her pencil through it, and an open orange jacket
// with dark lapels, a size too big.
//
//   const p = new Pom(R);  scene.add(p.root);  p.root.position.set(..)
//   p.act('gasp', 'Ooh!')        an act of poses.js. Its line is said at the right moment: p.onsay(text, seconds)
//   p.watch(vec or null)         what her eyes and head follow, in the world. null: whoever is looking (the camera)
//   p.held                       a Group between her hands: put a thing in it and she holds it
//   p.update(dt)                 breath, blinks, glances, springs
import { THREE } from '../../render.js';
import { makeBody, bodyReady } from '../../body/body.js';
import { JOINT } from '../../body/rig.js';
import { INDEX } from '../../anim/skeleton.js';
import { paint } from '../../paint.js';
import { Build, V, place } from './kit.js';
import { POSES, ACTS, REST } from './poses.js';

const BLUE = ['#3a80dc', '#2f6fc8', '#5b9cf0'],
  ORANGE = '#ff9420',
  NAVY = '#1d2850';
export const LOOK = {
  face: { shape: 'soft', cheeks: 0.35, chin: -0.25, rest: 'smile', eyes: 'smooth', eyeSize: 1.13, eye: '#5e3829', pupil: 0.62, brows: 'soft', browSize: 0.85, browY: 0.2, nose: 'button', noseSize: 0.1, mild: 0.7, mouth: 'wide', lashes: 0.9, wing: 0.45, blush: 0.4, brow: '#22305c' }, // prettier-ignore
  hair: { style: 'bun', color: BLUE[0], color2: '#a5dcff' },
  body: { skin: '#fcd3b8', height: 1.7, weight: 0.32, shoulders: 0.5, age: 24, head: 1.14 },
  wear: {
    hat: null,
    // dark lapels and bands: the wall behind her is nearly the colour of the jacket
    top: { id: 'block', print: 'none', colors: { main: ORANGE, low: ORANGE, band: NAVY, lapel: NAVY, lining: NAVY, rib: NAVY, zip: '#fff1d6', tee: '#fff6ea', collar: '#dfe6f0' } }, // prettier-ignore
    bottom: { id: 'cargo', colors: { main: '#2c3354', pocket: '#363e64', flap: '#3f4872', button: '#ffd56b', seam: '#1f2540' } }, // prettier-ignore
    shoes: { id: 'boot' },
    extra: [],
  },
};
/** one strand of hair through points [x, y, z]: flat, widest a third of the way along, and it ends in a point. Its broad side looks away from mid */
function spike(b, pts, r, c, flat, mid) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))),
    n = 14,
    k = 8,
    P = [],
    I = [],
    at = V(),
    t = V(),
    out = V(),
    side = V();
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      R = r * (u < 0.3 ? 0.75 + 0.25 * Math.sin((u / 0.3) * Math.PI * 0.5) : Math.pow(1 - (u - 0.3) / 0.7, 0.8));
    curve.getPointAt(u, at);
    curve.getTangentAt(u, t);
    out.set(at.x, at.y - mid, at.z);
    out.addScaledVector(t, -out.dot(t)).normalize();
    side.crossVectors(t, out);
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2,
        w = Math.cos(a) * R,
        h = Math.sin(a) * R * flat;
      P.push(at.x + side.x * w + out.x * h, at.y + side.y * w + out.y * h, at.z + side.z * w + out.z * h);
      if (i < n) {
        const o = i * k + j,
          q = i * k + ((j + 1) % k);
        I.push(o, q, o + k, q, q + k, o + k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  b.add(g, c);
}
/** her sleeve bends this far up and down from the elbow, metres */
const BEND = 0.125;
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
    this.sleeves();
    bodyReady.then(() => this.sleeves());
    this.update(0.016);
  }
  /** her bun with every end sticking out of it, a few short strands round the face, and the pencil she is always looking for */
  dress() {
    const h = (this.hat = new THREE.Group()),
      hair = new Build(),
      bits = new Build(),
      // where the bun sits: the back of the crown, leaning back with it
      seat = place([0, 0.236, -0.076], [-0.36, 0, 0]),
      ring = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    hair.in(seat, (g) => {
      g.ball(0.055, BLUE[1], [0, 0, 0], { n: 22, s: [1, 0.78, 1] });
      // wound round: three broad strands, each a good half turn
      for (const [a, y, c] of [[0.4, -0.018, 0], [2.5, -0.012, 2], [4.6, -0.016, 0]]) // prettier-ignore
        spike(g, [0, 0.8, 1.6, 2.4, 3.2].map((d, i) => ring(a + d, 0.052 - i * 0.002, y + i * 0.009)), 0.02, BLUE[c], 0.5, 0);
      // [way round in degrees: 0 her left, 90 towards us; how far up; how long; colour]
      for (const [a, up, l, c] of [
        [4, 14, 0.1, 0], [44, 2, 0.088, 1], [84, 20, 0.092, 0], [122, 6, 0.09, 1], [168, 16, 0.104, 0], [206, 4, 0.094, 1], [246, 14, 0.1, 0], [286, 4, 0.096, 1], [326, 12, 0.1, 0],
        [24, 42, 0.104, 2], [72, 50, 0.094, 0], [128, 40, 0.102, 2], [190, 46, 0.102, 0], [250, 42, 0.1, 1], [312, 48, 0.1, 0],
        [50, 74, 0.1, 2], [190, 70, 0.104, 1],
      ]) { // prettier-ignore
        const [w, e] = [a * RAD, up * RAD],
          d = [Math.cos(w) * Math.cos(e), Math.sin(e), Math.sin(w) * Math.cos(e)],
          p = (k, turn, lift) => [(d[0] - d[2] * turn) * k, d[1] * k + lift, (d[2] + d[0] * turn) * k];
        // it leaves the bun a little sideways, as hair does that was wound round it
        spike(g, [p(0.026, -0.7, 0), p(l * 0.62, -0.32, 0.002), p(l, 0.1, 0.01)], 0.023, BLUE[c], 0.6, -0.03);
      }
    });
    // a short fringe swept to one side, close to the forehead, and one strand in front of each ear
    for (const [pts, r, c] of [
      [[[-0.034, 0.196, 0.05], [0.012, 0.187, 0.079], [0.056, 0.167, 0.072], [0.088, 0.12, 0.046]], 0.025, 1],
      [[[-0.035, 0.196, 0.05], [0.0, 0.184, 0.083], [0.036, 0.16, 0.085], [0.067, 0.116, 0.067]], 0.026, 0],
      [[[-0.035, 0.195, 0.05], [-0.01, 0.181, 0.084], [0.014, 0.158, 0.088], [0.036, 0.124, 0.088]], 0.024, 2],
      [[[-0.032, 0.196, 0.05], [-0.05, 0.176, 0.071], [-0.069, 0.15, 0.063], [-0.082, 0.11, 0.049]], 0.024, 0],
      [[[-0.033, 0.195, 0.05], [-0.032, 0.178, 0.081], [-0.034, 0.158, 0.082], [-0.045, 0.128, 0.081]], 0.022, 1],
    ]) spike(hair, pts, r, BLUE[c], 0.32, 0.09); // prettier-ignore
    for (const s of [-1, 1])
      spike(hair, [[s * 0.078, 0.155, 0.044], [s * 0.083, 0.1, 0.046], [s * 0.085, 0.05, 0.046], [s * 0.08, 0.0, 0.05]], 0.012, BLUE[0], 0.4, 0.09); // prettier-ignore
    bits.in(seat, (g) => {
      g.ring(0.045, 0.008, ORANGE, [0, -0.034, 0], { rot: [Math.PI / 2, 0, 0], n: 28 });
      // the pencil: rubber, band, wood, lead
      g.in(place([0, 0.006, 0.02], [0.3, 0.3, 1.2]), (p) => {
        p.cyl(0.0066, 0.0066, 0.17, '#ffd23f', [0, 0, 0], { n: 6 });
        p.cyl(0.0072, 0.0072, 0.014, '#c9ccd6', [0, 0.09, 0], { n: 12 });
        p.cyl(0.0066, 0.0066, 0.014, '#ff8f9c', [0, 0.103, 0], { n: 12 });
        p.cyl(0.002, 0.0066, 0.018, '#f6d9ac', [0, -0.094, 0], { n: 6 });
        p.cyl(0.0003, 0.002, 0.007, NAVY, [0, -0.106, 0], { n: 6 });
      });
    });
    const bun = new THREE.Mesh(hair.geometry(), paint({ vertexColors: true, kind: 'hair', brush: 0, gloss: 0 }));
    bun.castShadow = bun.receiveShadow = true;
    h.add(bits.mesh({ gloss: 0.2 }), bun);
    this.b.head.add(h);
  }
  /**
   * She folds her arms further than anybody else, hands to her cheeks. A roomy sleeve is wider than the few centimetres an elbow bends
   * in and tore into a fringe there: hers bends over a longer stretch and is a little narrower at the elbow. Only the jacket, and only its share of the arm
   */
  sleeves() {
    const g = this.body.root.children.find((o) => o.name === 'cloth').geometry,
      { position: P, skinIndex: J, skinWeight: K } = g.attributes;
    if (!J || g.userData.sleeves) return;
    g.userData.sleeves = true;
    const soft = (k) => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k)),
      W = new Map();
    for (const [s, side] of [['L', 1], ['R', -1]]) { // prettier-ignore
      const [up, half, fore, twist, hang] = ['uparm', 'el', 'forearm', 'tw', 'sleeve'].map((n) => JOINT[n + s]),
        arm = [up, half, fore, twist, hang];
      m.copy(this.body.rig.boneInverses[INDEX['forearm' + s]]);
      for (let i = 0; i < J.count; i++) {
        // metres beyond the elbow, along the arm
        v.fromBufferAttribute(P, i).applyMatrix4(m);
        const far = (side * v.x - v.y) * A;
        if (Math.abs(far) > BEND) continue;
        W.clear();
        let all = 0;
        for (let k = i * 4; k < i * 4 + 4; k++)
          if (arm.includes(J.array[k])) all += K.array[k];
          else if (K.array[k] > 0) W.set(J.array[k], K.array[k]);
        if (!all) continue;
        // towards the middle of the arm
        const slim = 0.3 * all * soft(1 - Math.abs(far) / BEND);
        P.setXYZ(i, P.getX(i) - (v.x - side * far * A) * slim, P.getY(i) - (v.y + far * A) * slim, P.getZ(i) - v.z * slim);
        const u = soft((far + BEND) / (2 * BEND)),
          low = Math.max(0, 2 * u - 1),
          t = soft((far + 0.01) / 0.15);
        W.set(up, all * Math.max(0, 1 - 2 * u)).set(half, all * (1 - Math.abs(2 * u - 1)));
        W.set(fore, all * low * (1 - t)).set(twist, all * low * t);
        const best = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4),
          sum = best.reduce((n, b) => n + b[1], 0);
        for (let k = 0; k < 4; k++) {
          J.array[i * 4 + k] = best[k]?.[0] ?? 0;
          K.array[i * 4 + k] = (best[k]?.[1] ?? 0) / sum;
        }
      }
    }
    P.needsUpdate = J.needsUpdate = K.needsUpdate = true;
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
