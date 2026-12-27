// Your Lil Ripper is with you: on the belt at your back, and one key takes it out. Then its creature jumps off your hand and is glad to see you.
//
//   const b = new Buddy(app, body, view, ripper)
//   b.out          it is out: the body should stand still
//   b.take()       out, or away again if it is out
//   b.away()       back to the belt, at once or in a moment
//   b.update(dt)   every frame, after the body
import { THREE } from '../../render.js';
import { EMOTES } from '../../anim/poses.js';
import { pose, mixPose, NC, STAND, C } from '../../anim/pose.js';
import { RipperMesh, creature } from '../ui/deps.js';
import { angleDiff, clamp, damp } from '../../util.js';
const { sin, cos, min, max } = Math,
  ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  /** seconds: the hand is at the belt, it is in front of you, the creature jumps, all is over */
  GRAB = 0.2,
  HELD = 0.52,
  JUMP = 0.66,
  LONG = 6.5,
  BACK = 0.42;
// for the right hand. Whoever is left-handed does the same with the other one: the engine's animator turns it round
const REACH = pose({
    chest: { turn: -9, lean: -3 },
    head: { turn: -14, down: 8 },
    R: { fwd: -26, out: 16, twist: 30, elbow: 48, palm: 40, curl: 0.3 },
  }),
  HOLD = pose({
    hips: { fwd: -1.5, turn: 6, lean: 2 },
    chest: { bend: -3, turn: 6 },
    head: { down: 14 },
    R: { shrug: 1, fwd: 38, out: 12, twist: -14, elbow: 66, palm: -78, wrist: -12, curl: 0.28, point: 0.2, thumb: 0.1 },
    L: { fwd: -6, out: 24, twist: 30, elbow: 74, palm: 30, curl: 0.5 },
    footL: { out: 13, fwd: 5, turn: 12 },
    footR: { out: 12, fwd: -4, turn: 22 },
  });
const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0);
/** where cloth ends behind the hip, straight from the body: hips' own coordinates, before scaling */
function seatOf(a, way) {
  const h = a.body.bones.by.hips.position,
    s = sin(way),
    c = cos(way);
  let far = 0.1;
  a.root.traverse((o) => {
    const P = o.isSkinnedMesh && o.visible && o.geometry.attributes.position;
    if (!P) return;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) - h.x,
        y = P.getY(i) - h.y,
        z = P.getZ(i) - h.z;
      if (y < -0.03 || y > 0.09) continue;
      const d = x * s + z * c;
      if (d > far && Math.abs(x * c - z * s) < 0.07 && d < 0.32) far = d;
    }
  });
  // a wide jacket gives way: it is pressed in, instead of the toy floating behind it
  return far > 0.13 ? 0.13 + (far - 0.13) * 0.4 : far;
}
let made = 0;
export class Buddy {
  constructor(app, body, view, ripper) {
    Object.assign(this, { app, body, view, ripper });
    const a = (this.a = body.a);
    this.left = a.an.fit.left ? 1 : -1; // the side of the hand that takes it, in the body's x
    this.toy = new RipperMesh(app.R, ripper);
    this.toy.facing = false;
    this.pet = creature(app.R, ripper.core, { paint: ripper.paint });
    this.pet.root.visible = false;
    app.scene.add(this.toy.root, this.pet.root);
    this.size = clamp(a.tall / 1.74, 0.62, 1.05); // small people have a small belt
    this.way = this.left * 2.45; // behind, towards that hand
    this.far = seatOf(a, this.way);
    this.on = new THREE.Vector3(sin(this.way), 0, cos(this.way));
    // lying against the hip, face outwards, a little up so that it can be seen from above
    this.lie = new THREE.Quaternion().setFromUnitVectors(UP, V.copy(this.on).setY(0.32).normalize());
    this.out = false;
    this.t = 0;
    this.back = 0;
    this.k = 0; // 0 on the belt, 1 in the hand
    this.o = new Float64Array(NC);
    this.name = 'buddy' + made++;
    EMOTES[this.name] = { clip: { end: 1e9, sample: (o) => o.set(this.o) }, face: 'folkKeen' };
    this.look = new THREE.Vector3();
    this.shot = null;
    this.eye = new THREE.Vector3();
    this.see = new THREE.Vector3();
    this.u = this.w = 0;
    this.update(1e-3);
  }
  take() {
    if (this.out) return this.away();
    if (this.back > 0) return false;
    const { p, me } = this.body;
    if (p.mode !== 0 || Math.hypot(me.vx, me.vz) > 1.2) return false;
    this.out = true;
    this.t = 0;
    this.jumped = false;
    // the creature lands where there is room, ahead and a little to the free side
    const { phys } = this.app;
    let best = 0,
      yaw = me.yaw;
    for (const t of [-0.35, 0.35, -0.9, 0.9, 1.6, -1.6]) {
      const y = me.yaw + t * -this.left,
        d = phys.ray(me.x, me.y + 0.35, me.z, sin(y), 0, cos(y), 2.4, phys.now, 0.15, 'crew');
      if (min(d, 2.4) > best + 0.4) (best = min(d, 2.4)), (yaw = y);
    }
    const r = min(0.95, best * 0.5) * (0.7 + 0.3 * this.size),
      x = me.x + sin(yaw) * r,
      z = me.z + cos(yaw) * r,
      y = phys.ground(x, me.y + 0.7, z, phys.now, 'crew');
    this.pet.root.position.set(x, Math.abs(y - me.y) < 0.6 ? y : me.y, z);
    // the picture: from beside the two, so that both faces are in it. From the side with more room
    const tall = this.a.tall;
    let side = 1,
      room = 0;
    for (const s of [-this.left, this.left]) {
      const w = yaw + s * 0.95,
        d = phys.ray(x, me.y + 0.8 * tall, z, sin(w), 0, cos(w), 3, phys.now, 0.2, 'view');
      if (d > room + 0.3) (room = d), (side = s);
    }
    const w = yaw + side * 0.95,
      far = clamp(room - 0.15, 0.7, 0.95 + 0.5 * tall),
      ex = x + sin(w) * far,
      ez = z + cos(w) * far;
    this.pet.root.rotation.y = Math.atan2(ex - x, ez - z);
    // both of them from top to toe, with a little air
    const ey = me.y + 0.25 + 0.3 * tall,
      low = Math.atan2(this.pet.root.position.y - ey, far),
      high = Math.atan2(me.y + tall - ey, Math.hypot(ex - me.x, ez - me.z)),
      lx = x * 0.42 + me.x * 0.58,
      lz = z * 0.42 + me.z * 0.58;
    this.fov = clamp(((high - low) * 180) / Math.PI + 11, 36, 62);
    this.orbit(ex, ey, ez, lx, ey + Math.tan((high + low) / 2) * Math.hypot(ex - lx, ez - lz), lz);
    this.shot = this.view.rig.request({ from: () => this.eye, look: () => this.see, fov: () => 66 + (this.fov - 66) * this.u, blend: { in: 0.12, out: 0.3 }, maxTime: LONG + 2, priority: 2 }); // prettier-ignore
    this.look.set(x, this.pet.root.position.y + 0.28, z);
    return true;
  }
  away() {
    if (!this.out) return false;
    this.out = false;
    this.back = BACK;
    return true;
  }
  /** the camera walks round you to there, and back the same way: straight there it would see nothing but sky half the time */
  orbit(x, y, z, lx, ly, lz) {
    const c = this.app.cam,
      { me } = this.body,
      f = c.getWorldDirection(V),
      d = Math.hypot(c.position.x - me.x, c.position.z - me.z);
    this.u = 0;
    this.A = [Math.atan2(c.position.x - me.x, c.position.z - me.z), d, c.position.y, c.position.x + f.x * d, c.position.y + f.y * d, c.position.z + f.z * d]; // prettier-ignore
    this.Z = [Math.atan2(x - me.x, z - me.z), Math.hypot(x - me.x, z - me.z), y, lx, ly, lz];
    this.Z[0] = this.A[0] + angleDiff(this.A[0], this.Z[0]);
    this.turn(0);
  }
  turn(dt) {
    if (!this.shot && dt) return;
    this.w = dt ? clamp(this.w + (this.out ? dt / 0.85 : -dt / 0.6)) : 0;
    this.u = ease(this.w);
    const { A, Z, u, eye, see } = this,
      { me } = this.body,
      // the look gets there first
      q = ease(this.w * 1.35),
      a = A[0] + (Z[0] - A[0]) * u,
      r = A[1] + (Z[1] - A[1]) * u;
    eye.set(me.x + sin(a) * r, A[2] + (Z[2] - A[2]) * u, me.z + cos(a) * r);
    see.set(A[3] + (Z[3] - A[3]) * q, A[4] + (Z[4] - A[4]) * q, A[5] + (Z[5] - A[5]) * q);
    if (dt && !this.out && this.w < 0.25) {
      this.shot.end(0.28);
      this.shot = null;
    }
  }
  update(dt) {
    const { a, toy, pet, o } = this;
    this.turn(dt);
    if (this.out) {
      this.t += dt;
      if (this.t > LONG || (this.shot && !this.shot.alive && this.t > 1)) this.away();
    }
    if (this.back > 0 && (this.back -= dt) <= 0) {
      pet.root.visible = false;
      if (a.an.act?.name === this.name) a.an.act = null;
      a.look = null;
      a.mood = null;
    }
    const t = this.t,
      busy = this.out || this.back > 0;
    if (busy) {
      const r = this.out ? ease(t / GRAB) : 0,
        h = this.out ? ease((t - GRAB) / (HELD - GRAB)) : ease(this.back / BACK);
      if (this.out) mixPose(o, STAND, REACH, r);
      else o.set(STAND);
      mixPose(o, o, HOLD, h);
      // breathing, and a nod when it lands
      o[C.hips.up] += sin(t * 2.4) * 0.35 * h - 3 * h * Math.exp(-(((t - JUMP - 0.8) / 0.12) ** 2));
      if (a.an.act?.name !== this.name) {
        a.an.act = null;
        a.an.emote(this.name, 1e9);
      }
      a.look = this.look;
      a.mood = t > HELD ? 'folkKeen' : 'folkGlad';
      this.k = this.out ? ease((t - GRAB + 0.04) / 0.2) : min(this.k, ease((this.back - 0.12) / 0.2));
    } else this.k = 0;
    // the toy: between belt and hand
    const B = a.B,
      hand = this.left > 0 ? B.handL : B.handR,
      s = lerp(0.46 * this.size, 0.62 * (0.55 + 0.45 * this.size), this.k),
      hips = B.hips;
    hips.updateWorldMatrix(true, false);
    V.copy(this.on).multiplyScalar(this.far + 0.012 / a.body.size);
    V.y = 0.035;
    hips.localToWorld(V);
    hips.getWorldQuaternion(Q).multiply(this.lie);
    if (this.k > 0) {
      hand.updateWorldMatrix(true, false);
      W.setFromMatrixPosition(hand.matrixWorld);
      W.x += sin(a.face) * 0.07 * this.size;
      W.z += cos(a.face) * 0.07 * this.size;
      W.y += 0.045 * this.size;
      V.lerp(W, this.k);
      Q.slerp(Q2.setFromAxisAngle(UP, a.face), this.k);
    }
    toy.root.position.copy(V);
    toy.root.quaternion.copy(Q);
    toy.root.scale.setScalar(s);
    toy.update(dt);
    if (this.out && t > JUMP && !this.jumped) {
      this.jumped = true;
      pet.root.visible = true;
      pet.root.scale.setScalar(this.size);
      toy.empty(true);
      pet.pop(toy.root.position);
    }
    if (!pet.root.visible) return;
    if (!this.out) {
      // and back in: small, up into the toy
      const g = damp(pet.root.scale.x, 0, 16, dt);
      pet.root.scale.setScalar(max(0.001, g));
      pet.root.position.lerp(toy.root.position, 1 - Math.exp(-13 * dt));
      if (this.back < 0.14) toy.empty(false);
    }
    pet.update(dt);
  }
  /** both of them drawn once while nobody can see it, so that taking it out for the first time does not stall */
  rehearse(on) {
    const r = this.pet.root;
    r.visible = on;
    if (!on) return;
    const c = this.app.cam;
    r.position.set(0, 0, -2).applyMatrix4(c.matrixWorld);
    r.scale.setScalar(0.02);
  }
  dispose() {
    delete EMOTES[this.name];
    this.shot?.end(0);
    this.toy.root.removeFromParent();
    this.pet.root.removeFromParent();
    this.toy.dispose?.();
    this.pet.dispose?.();
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
