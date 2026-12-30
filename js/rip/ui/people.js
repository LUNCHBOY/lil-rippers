// People and Lil Rippers standing in a room, for the menus. Drawn only: nothing here knows any rules.
//
//   const p = new Person(app, castEntry, 'show' | 'cool')   p.at(x, z, yaw)  p.hold(ripperMesh)  p.watch(vector | null)  p.update(dt)  p.dispose()
//   const t = new Top(app, ripper)      t.at(x, z)  t.go(1)  t.update(dt)      a Lil Ripper turning by itself
//   faces(app, people, got)             pictures of faces, one after the other while nothing else happens: got(person, canvas)
import { THREE } from '../../render.js';
import { Figure, lookOf, portrait } from '../../ui/figure.js';
import { MOODS, RESTS } from '../../body/face.js';
import { heightOf } from '../../net/cast.js';
import { friendly } from '../stage/faces.js'; // brings MOODS.bowl...
import { RipperMesh } from './deps.js';
import { calm } from './shell.js';
import { angleDiff, clamp, damp, TAU } from '../../util.js';

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  E = new THREE.Euler(),
  Q = new THREE.Quaternion();
// Nobody ever looks evil: big open eyes, brows up, a real smile, the same faces as round the bowl and on the strips. The engine's own
// faces at rest are cooler than that, so nobody here shows one, whoever asks for it (the figure does, too)
MOODS.uiAwake = { ...MOODS.bowlCool, open: 1.45 }; // heavy lids look tired or stern in a picture that stands still
// a moustache hides the corners of the mouth, and what is left looks sad from far away: a wide open laugh does not
MOODS.uiLaugh = { ...MOODS.uiAwake, mw: 2.3, mc: 1.35, mo: 1.25, teeth: 0.9 };
const KIND = {
  rest: { bowlCool: 0.85 },
  awake: { uiAwake: 0.85 },
  laugh: { uiLaugh: 0.9 },
  happy: { bowlDealt: 0.6, bowlCool: 0.4 },
  grin: { bowlDealt: 1 },
  wow: { bowlEdge: 0.9 },
  sleepy: { bowlBreath: 0.8 },
};
/** Figure, with a friendly face */
function figure(R, p, pose) {
  p = { colour: '#ff7a59', ...p }; // people of the cities have none of their own
  const look = friendly(lookOf(p));
  // a borrowed look is as tall as the game takes them to be
  if (!p.look?.body) look.height = heightOf(p);
  const f = new Figure(R, { ...p, look }, pose),
    { face } = f.body,
    blend = face.blend.bind(face);
  // somebody made in the game wears the mouth that was chosen for them. It is a friendly one: they all are
  const own = p.portraitMood || (RESTS[look.face.rest]?.chosen && {}) || (look.face.stache ? KIND.laugh : look.face.eyes === 'hooded' ? KIND.awake : KIND.rest);
  face.set = (name) => blend(KIND[name] || own);
  face.set('neutral');
  return f;
}
/** the game's figure, without the ball, with whatever a Big Ripper carries */
export class Person {
  constructor(app, p, pose = 'show') {
    this.app = app;
    this.who = p;
    this.f = figure(app.R, p, pose);
    this.f.ball.visible = false;
    this.root = this.f.root;
    this.root.visible = false;
    this.see = [0, 0];
    this.mood = null;
    this.yaw = 0;
    app.scene.add(this.root);
  }
  get height() {
    return this.f.height;
  }
  /** somebody else, or the same one with other hair: what stands there already is only dressed anew */
  dress(p) {
    this.who = p;
    this.f.dress({ ...p, look: friendly(lookOf(p)) });
    this.f.body.face.set('neutral');
    return this;
  }
  /** metres from app.square */
  at(x, z, yaw = 0) {
    const s = this.app.square;
    this.root.position.set(s.x + x, s.y, s.z + z);
    this.root.rotation.y = this.yaw = yaw;
    this.root.visible = true;
    return this;
  }
  hold(mesh) {
    this.held = mesh;
    if (mesh) this.app.scene.add(mesh.root);
    return this;
  }
  watch(v) {
    this.eye = v;
    return this;
  }
  feel(name, secs = 0) {
    this.f.body.face.set(name);
    this.moodT = secs;
    return this;
  }
  update(dt) {
    const { f, root } = this;
    f.update(dt);
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) f.body.face.set('neutral');
    // the head follows what they look at, the eyes a little further
    let x = 0,
      y = 0;
    if (this.eye) {
      f.by.head.getWorldPosition(V);
      W.copy(this.eye).sub(V);
      x = clamp(angleDiff(root.rotation.y, Math.atan2(W.x, W.z)), -1.1, 1.1);
      y = clamp(-Math.atan2(W.y, Math.hypot(W.x, W.z)), -0.5, 0.75);
    }
    this.see[0] = damp(this.see[0], x, 5, dt);
    this.see[1] = damp(this.see[1], y, 5, dt);
    f.by.neck.quaternion.multiply(Q.setFromEuler(E.set(this.see[1] * 0.3, this.see[0] * 0.3, 0)));
    f.by.head.quaternion.multiply(Q.setFromEuler(E.set(this.see[1] * 0.45, this.see[0] * 0.45, 0)));
    f.body.face.look(clamp(this.see[0] * 0.5, -1, 1), clamp(-this.see[1] * 0.6, -1, 1));
    if (this.held) {
      f.ball.updateWorldMatrix(true, false);
      f.ball.getWorldPosition(V);
      this.held.root.position.copy(V);
      this.held.root.position.y += 0.012;
    }
  }
  dispose() {
    this.held?.dispose?.();
    this.f.dispose();
  }
}
/** a Lil Ripper on the floor (or a table: y), turning. go(0..1): how fast. It leans and wanders a little, as they do */
export class Top {
  constructor(app, ripper) {
    this.app = app;
    this.m = new RipperMesh(app.R, ripper);
    this.home = new THREE.Vector3();
    this.t = Math.random() * 9;
    this.a = 0;
    this.v = 0;
    this.want = 1;
    this.wander = 0.03;
    app.scene.add(this.m.root);
  }
  at(x, z, y = 0) {
    const s = this.app.square;
    this.home.set(s.x + x, s.y + y, s.z + z);
    return this;
  }
  go(v, now) {
    this.want = v;
    if (now) this.v = v;
    return this;
  }
  update(dt) {
    this.t += dt;
    this.v = damp(this.v, this.want, this.want > this.v ? 2.2 : 1.1, dt);
    this.a = (this.a + this.v * 26 * dt) % TAU;
    const { t, v } = this,
      w = this.wander * v,
      lean = 0.035 * v + (v < 0.35 ? (0.35 - v) * 0.5 * Math.min(1, v * 8) : 0);
    this.m.root.position.set(
      this.home.x + Math.sin(t * 0.7) * w,
      this.home.y,
      this.home.z + Math.sin(t * 0.93 + 1) * w,
    );
    this.m.pose({
      angle: this.a,
      spin: v,
      tilt: lean,
      tiltX: Math.sin(t * 2.3) * lean,
      tiltZ: Math.cos(t * 2.3) * lean,
    });
    this.m.update(dt);
  }
  dispose() {
    this.m.dispose();
  }
}
const album = new Map();
export const copy = (c) => {
  const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
export function faces(app, people, got) {
  const late = people.filter((p) => {
    if (album.has(p.id)) got(p, copy(album.get(p.id)));
    return !album.has(p.id);
  });
  let t = 0;
  const stop = app.each((dt) => {
    if ((t += dt) < 0.05) return;
    t = 0;
    const p = late.shift();
    if (!p) return stop();
    const f = figure(app.R, p, 'cool'),
      c = portrait(app.R, f);
    f.dispose();
    album.set(p.id, c);
    got(p, copy(c));
  });
  return stop;
}
/** a painted sheet behind somebody, in their colour, with one broad brush stroke across it; and a low round stand to put things on */
export class Booth {
  constructor(app, { z = -1.25, y = 0 } = {}) {
    this.app = app;
    const s = app.square,
      flat = () => new THREE.MeshBasicMaterial({ fog: false }),
      shape = (p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, h]) => new THREE.Vector2(x, h))));
    this.g = new THREE.Group();
    this.g.position.set(s.x, s.y + y, s.z + z);
    // whatever stands or lies in the room is not in the picture: rugs would come through the floor. It is also a whole house less to draw
    this.place = app.place;
    this.place.group.visible = false;
    this.back = new THREE.Mesh(shape([[-7, -2], [7, -2], [7, 5], [-7, 5]]), flat()); // prettier-ignore
    // the stroke leans as everything here leans, and runs dry on the right
    this.band = new THREE.Mesh(shape([[-7, 0.35], [7, 1.2], [7, 2.5], [-7, 1.65]]), flat()); // prettier-ignore
    this.low = new THREE.Mesh(shape([[-7, 0.35], [7, 1.2], [7, 1.36], [-7, 0.46]]), flat()); // prettier-ignore
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), flat());
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set(0, 0.006, 3);
    this.shade = new THREE.Mesh(this.floor.geometry, new THREE.ShadowMaterial({ color: '#0d0a2a', opacity: 0.45, fog: false })); // prettier-ignore
    this.shade.rotation.x = -Math.PI / 2;
    this.shade.position.set(0, 0.009, 3);
    this.shade.receiveShadow = true;
    this.shade.renderOrder = 5; // on the pool of light, too
    this.band.position.z = 0.02;
    this.low.position.z = 0.03;
    // and a lid just under the ceiling, or the room would look in from above
    this.lid = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), this.back.material);
    this.lid.rotation.x = Math.PI / 2;
    this.lid.position.set(0, app.room.max.y - s.y - y - 0.02, 3);
    this.g.add(this.back, this.band, this.low, this.floor, this.shade, this.lid);
    // for a big moment: rays that turn slowly behind it, and a pool of light on the floor
    const fan = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        b = a + TAU / 28;
      fan.push(0, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9, 0, Math.cos(b) * 9, Math.sin(b) * 9, 0);
    }
    this.rays = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(fan, 3)), flat()); // prettier-ignore
    this.rays.position.set(0, 0.2, 0.04);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 56), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, fog: false })); // prettier-ignore
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.position.set(0, 0.008, -z);
    this.pool.renderOrder = 4;
    this.rays.visible = this.pool.visible = false;
    this.g.add(this.rays, this.pool);
    app.scene.add(this.g);
    this.now = ['#241f55', '#322b73', '#2a2463'].map((c) => new THREE.Color(c));
    this.want = this.now.map((c) => c.clone());
  }
  tint(colour, now) {
    // evening behind them, a shade towards their colour, and the lower edge of the stroke in the colour itself. Mixing more of a yellow
    // into navy only gives mud
    const mix = (a, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(colour), k).getHexString();
    [mix('#231d52', 0.05), mix('#3b3186', 0.1), mix('#3b3186', 0.8)].forEach((c, i) => {
      this.want[i].copy(this.app.R.ink(c));
      if (now) this.now[i].copy(this.want[i]);
    });
  }
  /** light it up, in this colour */
  party(colour) {
    this.rays.visible = this.pool.visible = true;
    this.band.visible = this.low.visible = false;
    this.rays.material.color.copy(
      this.app.R.ink('#' + new THREE.Color('#3b3186').lerp(new THREE.Color(colour), 0.55).getHexString()),
    );
    this.pool.material.color.copy(this.rays.material.color);
  }
  update(dt) {
    if (!calm()) this.rays.rotation.z += dt * 0.22;
    this.now.forEach((c, i) => c.lerp(this.want[i], 1 - Math.exp(-9 * dt)));
    this.back.material.color.copy(this.now[0]);
    this.floor.material.color.copy(this.now[0]);
    this.band.material.color.copy(this.now[1]);
    this.low.material.color.copy(this.now[2]);
  }
  dispose() {
    this.g.removeFromParent();
    if (this.app.place === this.place) this.place.group.visible = true;
    for (const m of this.g.children) m.geometry.dispose(), m.material.dispose();
  }
}
