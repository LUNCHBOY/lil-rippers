// A way to move, shown: whoever is being made stands, strolls, breaks into a run and comes to a stop, over and over, the way they will in the
// streets. It is the same body and the same steps as out there (roam/walker.js). They stay in the middle of the picture; the floor goes by.
//
//   const m = new Moves(app)
//   m.play(person)          from the top. Another person or another way to move: at once
//   m.stop()   m.update(dt, turn)   m.dispose()         turn: how far the picture was turned by hand, radians
import { THREE } from '../../render.js';
import { Walker } from '../roam/walker.js';
import { damp } from '../../util.js';

/** [seconds, metres a second]. The first time it starts with a step or two at once: something was pressed, and something moves */
const PLAN = [
    [2.9, 1.45],
    [2.7, 4.7],
    [3.0, 0],
  ],
  WAY = 0.72, // where they are headed: to the right and towards you, so that legs, arms and face can all be seen
  GAP = 0.62, // metres between two marks on the floor
  MARKS = 11;
export class Moves {
  constructor(app) {
    this.app = app;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.mat = new THREE.MeshBasicMaterial({ color: app.R.ink('#a99bf5'), fog: false, transparent: true });
    this.geo = new THREE.PlaneGeometry(0.3, 0.05).rotateX(-Math.PI / 2);
    this.marks = [-1, 1].flatMap((side) =>
      Array.from({ length: MARKS }, (_, i) => {
        const m = new THREE.Mesh(this.geo, this.mat.clone());
        m.userData = { side, i };
        this.root.add(m);
        return m;
      }),
    );
    app.scene.add(this.root);
    this.s = { x: 0, y: 0, z: 0, yaw: WAY, vx: 0, vz: 0 };
    this.far = 0;
    this.v = 0;
    this.t = 0;
  }
  play(p) {
    const old = this.w;
    this.w = new Walker(p);
    this.root.add(this.w.root);
    old?.dispose();
    this.w.mood = null;
    this.t = 0;
    this.v = 0;
    this.on = true;
    this.root.visible = true;
  }
  stop() {
    this.on = false;
    this.root.visible = false;
  }
  update(dt, turn = 0) {
    if (!this.on) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    let q = this.t % PLAN.reduce((n, [a]) => n + a, 0),
      want = 0;
    for (const [secs, v] of PLAN) {
      if (q < secs) {
        want = v;
        break;
      }
      q -= secs;
    }
    const { s, app, root } = this;
    this.v = damp(this.v, want, want > this.v ? 5 : 7, dt);
    if (this.v < 0.03 && !want) this.v = 0;
    this.far += this.v * dt;
    // standing still they turn to you
    const yaw = (this.yaw = damp(this.yaw ?? WAY, this.v > 0.35 || want ? WAY : 0.12, 5, dt)),
      sx = Math.sin(WAY),
      cz = Math.cos(WAY);
    s.yaw = yaw;
    s.x += sx * this.v * dt;
    s.z += cz * this.v * dt;
    s.vx = sx * this.v;
    s.vz = cz * this.v;
    this.w.update(dt, s);
    // the ground they stand on is always in the middle
    const { square } = app,
      a = turn * (this.v > 0.35 ? 0.6 : 1),
      c = Math.cos(a),
      n = Math.sin(a);
    root.rotation.y = a;
    root.position.set(square.x - (s.x * c + s.z * n), square.y, square.z - (s.z * c - s.x * n));
    for (const m of this.marks) {
      const { side, i } = m.userData,
        d = (i - (MARKS - 1) / 2) * GAP - (this.far % GAP),
        out = side * 0.42;
      m.position.set(s.x + sx * d + cz * out, 0.012, s.z + cz * d - sx * out);
      m.rotation.y = WAY - Math.PI / 2;
      // they fade in ahead and out behind
      m.material.opacity = 0.75 * Math.max(0, 1 - Math.abs(d) / (GAP * (MARKS - 1) * 0.42));
    }
  }
  dispose() {
    this.on = false;
    this.w?.dispose();
    this.w = null;
    this.root.removeFromParent();
    this.geo.dispose();
    this.mat.dispose();
    for (const m of this.marks) m.material.dispose();
  }
}
