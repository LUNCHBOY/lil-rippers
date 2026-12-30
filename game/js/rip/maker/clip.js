// The special, shown: a bowl on the floor where whoever is being made stood, and in it two Lil Rippers that play it out, over and over.
// The bowl, the two and everything that flies about are those of a battle. What happens: scenes.js.
//
//   const c = new Clip(app, ripper)      ripper: theirs, or none yet
//   c.play('freeze')                     from the top, and with its sound the first time
//   c.stop()   c.update(dt)   c.dispose()
import { THREE } from '../../render.js';
import { Bowl } from '../arena/bowl.js';
import { RipperMesh } from '../model/ripper.js';
import { BattleFX } from '../fx/index.js';
import { Cues, Stars } from '../stage/cues.js';
import { specOf } from '../parts/catalogue.js';
import { SAMPLES } from '../words.js';
import { clamp } from '../../util.js';
import { Scene } from './scenes.js';

const COLOURS = ['#f2552c', '#3f4bd1'],
  POP = 0.2, // seconds in which the two come and go
  LATE = 1.5, // seconds they wait for the effects at most. The bowl and the two are there at once: a phone may take long, and nobody looks at an empty floor
  FAIR = { person: 'p01', fair: true },
  SLOPE = { gx: 0, gz: 0 },
  { max, min } = Math;

/** what belongs to a battle and not on a page: the held picture, strips and faces that cut in, points, and music */
class Effects extends BattleFX {
  constructor(app, o) {
    super(app, o);
    this.sound.want = false;
    this.cuts.shout = this.faces.ask = this.numbers.lost = () => {};
    const { sound } = this,
      take = sound.take;
    sound.take = (...a) => (this.mute ? null : take.apply(sound, a));
  }
  flash() {
    return false;
  }
}

export class Clip {
  constructor(app, ripper) {
    this.app = app;
    const seats = [ripper || SAMPLES[0], SAMPLES[1]].map((r) => ({ ripper: r }));
    this.root = new THREE.Group();
    this.root.userData.clip = true;
    this.root.position.set(app.square.x, app.square.y, app.square.z);
    this.root.rotation.y = Math.PI / 2; // seen from the side: yours on the left
    this.root.visible = false;
    this.bowl = new Bowl({ colours: COLOURS });
    this.root.add(this.bowl.root);
    app.scene.add(this.root);
    const { inside } = this.bowl;
    this.tops = seats.map((s) => {
      const m = new RipperMesh(app.R, s.ripper);
      inside.add(m.root);
      return m;
    });
    this.cues = new Cues(app.R, COLOURS, this.bowl.shape, 0);
    inside.add(this.cues.mesh);
    this.stars = seats.map(() => {
      const s = new Stars(app.R);
      inside.add(s.root);
      return s;
    });
    this.marks = new THREE.Group(); // of the effects, not drawn before they are ready
    this.marks.visible = false;
    inside.add(this.marks);
    this.fx = new Effects(app, { bowl: this.marks, rippers: this.tops, seats, cam: app.cam, me: 0, colours: COLOURS });
    // how strong yours is does not matter here, only what it looks like
    this.specs = { mine: specOf(SAMPLES[0], FAIR), theirs: specOf(SAMPLES[1], FAIR) };
    this.eye = new THREE.Vector3();
    this.hp = [0, 1].map(() => ({ now: 1, was: 1, low: false }));
    this.scene = null;
    this.n = 0;
    this.gone = false;
    const ready = () => !this.gone && (this.marks.visible = true);
    this.fx.warm(false).then(ready, (e) => (console.warn('effects:', e), ready()));
    setTimeout(ready, LATE * 1000);
  }
  play(sig, again = false) {
    this.sig = sig;
    this.fx.mute = again;
    this.scene = new Scene(sig, this.specs);
    this.fx.queue.length = 0;
    this.fx.clear();
    for (const m of this.tops) m.whole();
    for (const h of this.hp) h.now = h.was = 1;
    this.t = 0;
    this.root.visible = true;
  }
  stop() {
    this.scene = null;
    this.root.visible = false;
    this.fx.queue.length = 0;
    this.fx.clear();
  }
  heard(e) {
    e.key = 'clip' + this.n++; // every time round it is a new one
    this.fx.on(e);
    if (e.type === 'dash') this.tops[e.seat].land(0.75);
    if (e.type === 'hit' && (e.size ?? 1) > 1) {
      const by = e.by ?? e.seat;
      this.react(by, e.even ? 'took' : 'dealt');
      this.react(1 - by, 'took');
    }
  }
  react(i, what) {
    const a = this.tops[i].root.position,
      b = this.tops[1 - i].root.position;
    this.tops[i].react(what, { x: b.x - a.x, z: b.z - a.z });
  }
  update(dt) {
    const s = this.scene;
    if (!s) return;
    // a slow picture is no reason to miss how they come
    this.t += min(dt, 0.05);
    const left = s.s.secs - s.t / 60,
      k = min(clamp(this.t / POP), clamp(left / POP)),
      pop = k * k * (3 - 2 * k),
      now = performance.now() / 1000,
      b = s.battle,
      { land } = b;
    if (this.t > POP && this.marks.visible) s.advance(dt, (e) => this.heard(e));
    this.root.updateWorldMatrix(true, false);
    this.bowl.inside.worldToLocal(this.eye.copy(this.app.cam.position));
    this.bowl.see(0, dt);
    const roll = b.freeze ? 0 : dt;
    this.tops.forEach((m, i) => {
      const v = s.view(i),
        r = b.rippers[i],
        o = b.rippers[1 - i],
        up = max(0, v.y - land.y(v.x, v.z)),
        h = this.hp[i];
      m.root.position.set(v.x, v.y, v.z);
      m.root.scale.setScalar(max(0.001, (v.size || 1) * pop));
      land.slope(v.x, v.z, SLOPE);
      m.ground(SLOPE.gx, SLOPE.gz, up, v.scrape);
      m.pose(v);
      m.stand(b.brace(i), o.x - r.x, o.z - r.z, !!(r.stun || r.open), 0);
      m.update(b.freeze ? dt * 0.12 : dt);
      m.clear(land);
      this.cues.under(i, v, up, k < 1 ? 0 : 1);
      h.now = r.whole;
      if (h.was < h.now) h.was = h.now;
      else h.was = max(h.now, h.was - roll * 0.5);
      this.cues.health(i, h, now);
      this.stars[i].put(m.root.position, this.eye, k < 1 ? 0 : v.helpless, now);
    });
    this.cues.from(this.eye.x, this.eye.z);
    if (this.marks.visible) this.fx.update(dt, s);
    if (s.over) this.play(this.sig, true);
  }
  dispose() {
    this.gone = true;
    this.scene = null;
    this.fx.dispose();
    this.cues.dispose();
    for (const s of this.stars) s.dispose();
    for (const m of this.tops) m.root.removeFromParent(), m.dispose();
    this.bowl.dispose();
    this.root.removeFromParent();
  }
}
