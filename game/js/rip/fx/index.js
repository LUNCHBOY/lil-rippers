// Everything you see and hear of a battle, besides the bowl and the two Lil Rippers themselves.
//
//   fx = new BattleFX(app, { bowl, rippers: [RipperMesh ×2], seats, cam, sure })
//   await fx.warm()                builds all of it, so nothing stalls the first time it is used
//   session.on((e) => fx.on(e))    every event, also { type: 'undo', key }. Coming twice is fine: it is drawn and heard once
//   fx.update(dt, session)         every frame, after the two RipperMeshes were posed and the camera was placed
//   fx.shake                       { x, y, roll, zoom }: metres to the right and up in the camera's own axes, radians, and how much nearer
//                                  it looks (0.05: 5%). Add it to the camera after placing it. It is last frame's
//   fx.undo(key), fx.dispose(), fx.colours: [{ main, pale, deep, second } ×2]
//
// It only listens and draws. The stop at a hit belongs to the simulation (battle.freeze): while it lasts the shapes in the bowl stand
// still at their start and tremble. What lasts (heat, guard, patches, a move going on) is drawn from the state every frame, so there is
// nothing to take back online.
import { THREE } from '../../render.js';
import { define, T } from '../../tuning.js';
import { clamp, damp } from '../../util.js';
import { useRenderer } from '../../throwfx/ink.js';
import { RIPPER } from '../words.js';
import { Marks, LAYER, BEHIND, setLand } from './marks.js';
import { Screen } from './screen.js';
import { Hits } from './hits.js';
import { EYE } from './motion.js';
import { seatColours } from './colours.js';
import { BattleSound } from './sound.js';
import { Live } from './live.js';
import { Moves } from './moves.js';
import { Cuts } from './cutin.js';
import { Faces } from './faces.js';
import { Letters } from './letters.js';
import { Clinch } from './clinch.js';
import { Finish } from './finish.js';
import { Night } from './night.js';
import { Numbers } from './numbers.js';
import { Trails } from './trails.js';
import { Entrance } from './entrance.js';
define('ripFx', 'Battle effects', {
  shake: [1, 0, 2, 'Camera shake'],
  impact: [true, 'bool', 'Impact pictures'],
  cuts: [true, 'bool', 'Strips that cut in'],
  faces: [true, 'bool', 'Faces that cut in'],
  calm: ['system', ['system', 'on', 'off'], 'Reduced motion'],
  music: [0.5, 0, 1, 'Battle music'],
  sound: [1, 0, 1.5, 'Battle sounds'],
});
const still = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
const METAL = { trio: 0.5, petal: 0.1, ring: 0.6, saw: 1, hook: 0.8, hammer: 1, wing: 0.3, bramble: 0.2 };
const A = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  OUT = new THREE.Vector3();
/** online the same thing may be told again a few ticks off. Then it is the same one */
const NEAR = 12;
export const keyOf = (e) => e.key || `${e.seat ?? ''}:${e.type}:${e.tick}`;
export class BattleFX {
  constructor(
    app,
    { bowl = app.bowl, rippers = [], seats = [], cam = app.cam, me = -1, colours, riplord, again } = {},
  ) {
    if (!cam?.isCamera) cam = app.cam; // the stage hands over the one that decides where it stands
    Object.assign(this, { app, me, R: app.R, bowl, rippers, seats, cam, t: 0, hush: false });
    useRenderer(app.R);
    this.col = this.colours = seatColours(seats, colours);
    this.shake = { x: 0, y: 0, roll: 0, zoom: 0 };
    this.k = { x: 0, y: 0, r: 0, z: 0, vx: 0, vy: 0, vr: 0, vz: 0, buzz: 0 };
    this.axes = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };
    this.back = new THREE.Vector3(0, 0, 1);
    this.seen = new Map();
    this.queue = [];
    this.lost = [];
    this.held = 0;
    this.battle = null;
    /** the two, as drawn this frame, plus everything the simulation knows about them */
    this.now = [0, 1].map(() => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, v: 0, spin: 1, whole: 1, tilt: 0, s: {} }));
    this.seed = 1;
    this.group = new THREE.Group();
    // everything is painted after the bowl and before the Lil Rippers. Only `over` lies on them: the spark where they touch
    this.floor = new Marks({ cap: 60, now: 70, floor: true, behind: true, order: BEHIND });
    this.air = new Marks({ cap: 220, now: 120, behind: true, order: BEHIND + 0.2 });
    this.over = new Marks({ cap: 8, now: 2, order: 9 });
    this.trails = new Trails(); // what they leave behind when they are fast
    this.screen = new Screen(app.R, { rippers, cam, colours: this.col });
    this.sound = new BattleSound();
    this.hits = new Hits(this);
    this.live = new Live(this);
    this.clinch = new Clinch(this);
    this.letters = new Letters(this);
    this.numbers = new Numbers(this); // what a hit cost
    this.cuts = new Cuts(this);
    this.faces = new Faces(this, this.cuts.people);
    this.moves = new Moves(this);
    this.finish = new Finish(this);
    this.night = new Night(this); // sudden death
    this.ended = ''; // the event of the hit that decided it
    this.entrance = riplord ? new Entrance(this, riplord, { again, seat: me === 1 ? 0 : 1 }) : null;
    this.eye = EYE;
    if (this.entrance) this.group.add(this.entrance.ring.mesh);
    this.group.add(
      this.night.sheet,
      this.night.edge,
      this.floor.mesh,
      this.trails.mesh,
      this.live.ribbons.mesh,
      this.live.walls.mesh,
      this.live.fields.mesh,
      this.air.mesh,
      this.over.mesh,
    );
    bowl.add(this.group);
    this.raise();
    cam.layers.enable(LAYER);
    this.sound.start(seats);
  }
  get T() {
    return T.ripFx;
  }
  get settings() {
    return this.app.save?.data?.settings || {};
  }
  /** how much the camera shakes: the player may turn it off */
  get rough() {
    const s = this.settings.shake;
    return T.ripFx.shake * (s === false ? 0 : typeof s === 'number' ? s : 1);
  }
  get calm() {
    const c = T.ripFx.calm;
    return c === 'on' || !!this.settings.calm || (c === 'system' && !!still?.matches);
  }
  /** full flashes, or softened by the player or the computer's own setting */
  get bright() {
    const f = this.settings.flashes;
    return T.ripFx.impact && !this.calm && !(f === false || f === 0 || f === 'soft' || f === 'off' || f === 'low');
  }
  // ---------- small things the others ask for
  /** even chance numbers of its own: nothing here may touch the simulation's */
  rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  at(e, v) {
    if (e.x === undefined) {
      this.pos(0, v).add(this.pos(1, A)).multiplyScalar(0.5);
      return v;
    }
    return v.set(e.x, e.y ?? 0.12, e.z);
  }
  /** the middle of a Lil Ripper, at the height of its crown */
  pos(seat, v = OUT) {
    const n = this.now[seat];
    return v.set(n.x, n.y + RIPPER.h * 0.62, n.z);
  }
  /** flat direction from one to the other */
  between(v, from = 0) {
    const a = this.now[from],
      b = this.now[1 - from];
    v.set(b.x - a.x, 0, b.z - a.z);
    const l = v.length();
    return l > 1e-4 ? v.multiplyScalar(1 / l) : v.set(1, 0, 0);
  }
  /** the angle of a direction in the bowl, on the screen */
  slant(d) {
    return Math.atan2(d.dot(this.axes.y), d.dot(this.axes.x));
  }
  /** where a place in the bowl is on the screen, 0..1 from the top left */
  spot(p, v = OUT) {
    v.copy(p).applyMatrix4(this.bowl.matrixWorld);
    return this.R.project(v, v);
  }
  /** how far left or right something is heard. p: anything with x and z in the bowl */
  pan(p) {
    return p?.x === undefined ? 0 : clamp(this.spot(A.set(p.x, 0, p.z), A).x * 1.4 - 0.7, -0.7, 0.7);
  }
  metal(seat) {
    return METAL[this.seats[seat]?.ripper?.crown] ?? 0.5;
  }
  /** push the camera. d: a direction in the bowl, m: metres, turn: roll, jump: how much it shivers */
  kick(d, m, roll = 0, buzz = 0) {
    const k = this.k,
      f = this.rough * (this.calm ? 0.2 : 1);
    k.vx += d.dot(this.axes.x) * m * 26 * f;
    k.vy += (d.dot(this.axes.y) - 0.35) * m * 26 * f;
    k.vr += (d.dot(this.axes.x) < 0 ? -1 : 1) * roll * 0.6 * f;
    k.buzz = Math.max(k.buzz, Math.max(m * 0.5, buzz) * f);
  }
  zoom(z) {
    this.k.z = Math.max(this.k.z, z * (this.calm ? 0.25 : 1) * this.rough);
  }
  /** the Lil Rippers, and what the stage hangs on them, are drawn after the paint */
  raise() {
    // the bowl itself was there before them: it stays under the paint, but over the room and the dark of night.js
    const all = this.bowl.children,
      from = all.indexOf(this.rippers[0]?.root);
    all.forEach((o, i) => {
      if (o === this.group) return;
      const up = BEHIND + (i < from ? -1 : 1);
      o.traverse((m) => {
        if (!m.isMesh || m.material?.transparent || m.userData.raised) return;
        m.userData.raised = true;
        m.renderOrder += up;
      });
    });
  }
  /** something else has the picture: a strip, both faces, or the drawing of a special */
  get busy() {
    return !!(this.cuts.a || this.faces.duel || this.moves.intro[0] || this.moves.intro[1]);
  }
  /** one thing at a time: the bowl is clean before the next one begins */
  wipe() {
    this.floor.sweep();
    this.air.sweep();
    this.over.sweep();
    this.trails.hush();
  }
  /** the held picture, at most four frames. to: the seat that pays more, -1: both the same. why: 'last' the hit that ends the round,
   *  larger than all others; in sudden death it is the only one. True if it is on. Softened: the corners go dark for a moment instead */
  flash(at, hot, to = -1, why = '') {
    if (why !== 'last' && this.battle?.bag?.sudden) return false;
    const s = this.spot(at, A);
    if (!this.bright) {
      this.R.setGrade({ vignette: 0.7, in: 0.02, hold: 0.05, out: 0.25 });
      return false;
    }
    if (!this.screen.may(this.t)) return false;
    const x = clamp(s.x),
      y = clamp(s.y),
      p = to < 0 ? s : this.spot(this.pos(to, A), A);
    this.screen.impact(x, y, 4, hot, why === 'last', to < 0 ? null : { seat: to, x: p.x, y: p.y });
    return true;
  }
  crowd(k) {
    this.sound.crowd(k);
  }
  // ---------- events
  on(e, sure) {
    if (e.type === 'undo') this.undo(e.key);
    else this.queue.push(e);
  }
  undo(key) {
    const r = this.seen.get(key);
    if (r && !this.lost.includes(r)) this.lost.push(r);
  }
  /** once a frame, all that came in: first what turned out wrong, then the new. A thing that only moved a few ticks is not told again */
  take() {
    for (const e of this.queue) {
      const key = keyOf(e),
        old = this.seen.get(key);
      if (old) {
        // it was taken back and is told again in the same breath
        const i = this.lost.indexOf(old);
        if (i >= 0) this.lost.splice(i, 1);
        continue;
      }
      const i = this.lost.findIndex((r) => r.type === e.type && r.seat === e.seat && Math.abs(r.tick - e.tick) <= NEAR);
      if (i >= 0) {
        const r = this.lost.splice(i, 1)[0];
        this.seen.delete(r.key);
        r.key = key;
        r.tick = e.tick;
        this.seen.set(key, r);
        continue;
      }
      // own: what its shapes and sounds are kept under. It stays when the event moves
      this.seen.set(key, { key, own: key, type: e.type, seat: e.seat, tick: e.tick, t: this.t });
      this.tell(e, key);
    }
    this.queue.length = 0;
    for (const r of this.lost) {
      if (r.own === this.ended) this.ended = '';
      this.seen.delete(r.key);
      this.air.drop(r.own);
      this.floor.drop(r.own);
      this.over.drop(r.own);
      this.letters.drop(r.own);
      this.numbers.drop(r.own);
      this.cuts.drop(r.own);
      this.faces.drop(r.own);
      this.moves.drop(r.own);
      this.finish.drop(r.own, r);
      this.sound.drop(r.own);
    }
    this.lost.length = 0;
    if (this.seen.size > 160) for (const [k, r] of this.seen) if (this.t - r.t > 6) this.seen.delete(k);
  }
  tell(e, key) {
    const s = e.seat ?? 0;
    this.sound.key = key;
    if (e.type === 'hit' || e.type === 'lock') for (const i of [0, 1]) this.live.touch(i);
    else if (e.type === 'rim') this.live.touch(s);
    if (e.type === 'hit') {
      this.trails.hush();
      this.hits.hit(e, key);
    } else if (e.type === 'hurt') {
      const cause = { move: 'Special', wall: 'Wall', lock: 'Clash', graze: 'Glance', grab: 'Grab' }[e.why];
      this.numbers.lost(s, e.k ?? 0, key, { hp: e.hp, cause });
    } else if (e.type === 'scrape') this.hits.scrape(e, key);
    else if (e.type === 'rim') this.hits.rim(e, key, s);
    else if (e.type === 'floor') this.hits.floor(e, key);
    else if (e.type === 'dash') this.live.dash(s, key);
    else if (e.type === 'guard') this.live.guard(s, !!e.perfect, key);
    else if (e.type === 'whiff') this.live.whiff(s, key);
    else if (e.type === 'wobble') this.live.wobble(s, key);
    else if (e.type === 'edge') this.live.edge(s, key);
    else if (e.type === 'saved') this.live.saved(s, key);
    else if (e.type === 'raise') this.sound.raise(this.pan(this.now[s]));
    else if (e.type === 'lock') this.clinch.lock(e, key);
    else if (e.type === 'push') this.clinch.push(e, key);
    else if (e.type === 'unlock') this.clinch.unlock(e, key);
    else if (e.type === 'sudden') this.sudden();
    else if (e.type === 'special') this.moves.special(s, e, key);
    else if (e.type === 'sig') this.moves.sig(s, e, key);
    else if (e.type === 'shout') this.moves.shout(s, e, key);
    else if (e.type === 'act') this.moves.act(s, e, key);
    else if (e.type === 'effect') this.moves.effect(s, e, key);
    else if (e.type === 'tell') this.moves.tell(s, e, key);
    else this.finish.on(e, s, key);
    this.sound.key = '';
  }
  /** the breath before sudden death: everything goes, and only the dark, the edge and two heartbeats are left. The rest is night.js */
  sudden() {
    this.wipe();
    this.moves.over();
    this.faces.leave();
    this.sound.sudden();
  }
  // ---------- every frame
  look(session) {
    const b = (this.battle = session?.battle || session || null);
    if (b?.land && b.land !== this.land) {
      setLand((this.land = b.land));
      this.night.land(b.land.id);
    }
    this.stop = b?.freeze || 0;
    this.stopBy = this.stop ? b.freezeBy || 0 : 0;
    for (let i = 0; i < 2; i++) {
      const n = this.now[i],
        s = b?.rippers?.[i],
        v = session?.view?.(i) || s || this.rippers[i]?.root?.position;
      if (!v) continue;
      n.s = s || n.s;
      n.x = v.x;
      n.y = v.y;
      n.z = v.z;
      n.spin = v.spin ?? s?.spin ?? n.spin;
      n.angle = v.angle ?? s?.angle ?? 0;
      n.tilt = v.tilt ?? s?.tilt ?? 0;
      n.vx = s?.vx || 0;
      n.vz = s?.vz || 0;
      n.v = Math.sqrt(n.vx * n.vx + n.vz * n.vz);
      n.size = s?.size || 1;
      n.whole = v.whole ?? s?.whole ?? 1;
      n.alive = s ? s.alive !== 0 && s.alive !== false : true;
    }
  }
  camera() {
    this.bowl.updateWorldMatrix(true, false);
    this.cam.updateMatrixWorld();
    const e = M.copy(this.bowl.matrixWorld).invert().multiply(this.cam.matrixWorld).elements;
    this.axes.x.set(e[0], e[1], e[2]).normalize();
    this.axes.y.set(e[4], e[5], e[6]).normalize();
    this.back.set(e[8], e[9], e[10]).normalize();
    EYE.set(e[12], e[13], e[14]);
  }
  update(dt, session) {
    this.t += dt;
    this.W = innerWidth;
    this.H = innerHeight;
    this.s = Math.min(this.W, this.H * 1.6) / 1152;
    this.look(session);
    this.camera();
    this.take();
    const stop = this.stop > 0;
    this.held = stop ? this.held + 1 : 0;
    const bowl = stop ? 0 : dt;
    this.night.update(dt);
    this.entrance?.lights(dt);
    this.live.update(dt, bowl);
    this.trails.battle(this, bowl);
    this.clinch.update(dt, bowl);
    this.moves.update(dt, bowl);
    this.finish.update(dt, bowl);
    this.cuts.update(dt);
    this.faces.update(dt);
    // by the clock on the wall too: slowed down with the last flight, the letters would tumble in front of it
    this.letters.update(dt / clamp(session?.speed || 1, 0.2, 1));
    this.numbers.update(dt);
    // the strips are over the bowl: nothing in it trembles then
    let h = this.stopBy ? 0 : this.held,
      paint = bowl;
    // the hit that ended the round: its paint goes as soon as the held picture has, by the clock on the wall, so that the stop and the slow
    // flight after it belong to the two of them alone
    if ((this.ended || this.night.now === 3) && this.held !== 1 && !this.screen.on) {
      paint = dt / clamp(session?.speed || 1, 0.2, 1);
      h = 0;
    }
    this.floor.update(paint, this.axes, h);
    this.air.update(paint, this.axes, h);
    this.over.update(paint, this.axes, h);
    this.sway(dt, stop);
    this.sound.update(dt, this);
  }
  sway(dt, stop) {
    const k = this.k,
      s = this.shake,
      h = Math.min(dt, 1 / 30);
    // while the picture is held the camera shivers in place; the push comes out after it
    if (!stop) {
      for (const [p, v] of PAIRS) {
        k[v] += (-k[p] * 420 - k[v] * 21) * h;
        k[p] += k[v] * h;
      }
      k.z = damp(k.z, 0, 7, h);
    }
    // Let the vibration settle during long impacts while the push waits for release.
    k.buzz *= Math.exp(-h * 9);
    const n = Math.floor(this.t * 60) % 2 ? 1 : -1,
      z = this.stopBy ? 0 : k.buzz;
    s.x = k.x + z * n * 0.7;
    s.y = k.y + z * (Math.floor(this.t * 30) % 2 ? 0.6 : -0.6);
    s.roll = k.r;
    s.zoom = k.z;
  }
  /** builds what is left to build while the screen is still covered. rest: false without what cuts in, where nothing does (maker/clip.js) */
  async warm(rest = true) {
    const r = this.R.r,
      was = r.getRenderTarget();
    this.camera();
    this.raise();
    this.night.sheet.visible = this.night.edge.visible = true;
    const all = [this.floor, this.trails.marks, this.air, this.over];
    if (this.entrance) all.push(this.entrance.ring);
    for (const m of all) (m.mesh.visible = true), (m.mesh.geometry.instanceCount = 0);
    this.live.ribbons.mesh.visible = true;
    this.live.walls.show(true);
    this.live.fields.show(true);
    r.setRenderTarget(this.R.rt);
    const a = r.compileAsync(this.group, this.cam, this.R.scene);
    r.setRenderTarget(was);
    await a;
    // and drawn once, see screen.warm
    const auto = r.autoClear;
    for (const m of all) m.show(true);
    r.setRenderTarget(this.R.rt);
    r.autoClear = false;
    r.render(this.group, this.cam);
    r.setRenderTarget(was);
    r.autoClear = auto;
    for (const m of all) m.show(false);
    this.live.ribbons.mesh.visible = false;
    this.live.walls.show(false);
    this.live.fields.show(false);
    this.night.sheet.visible = this.night.edge.visible = false;
    if (rest) {
      await Promise.all([this.screen.warm(), this.cuts.warm(), this.letters.warm()]);
      await this.faces.warm();
    }
    // the pictures go over to the graphics card now, not at the first hit
    r.initTexture(this.air.mesh.material.uniforms.tG.value);
    r.initTexture(this.air.mesh.material.uniforms.tN.value);
    this.sound.warm();
  }
  /** between rounds: nothing of the last one stays */
  clear() {
    this.floor.clear();
    this.air.clear();
    this.over.clear();
    this.trails.clear();
    this.numbers.clear();
    this.ended = '';
    this.night.clear();
    this.raise();
    this.live.clear();
    this.clinch.clear();
    this.faces.round();
    this.moves.clear();
  }
  dispose() {
    this.sound.stop();
    this.entrance?.dispose();
    this.letters.dispose();
    this.cuts.dispose();
    this.faces.dispose();
    this.live.dispose();
    this.night.dispose();
    this.floor.dispose();
    this.air.dispose();
    this.over.dispose();
    this.trails.dispose();
    this.screen.dispose();
    this.group.removeFromParent();
  }
}
const PAIRS = [
  ['x', 'vx'],
  ['y', 'vy'],
  ['r', 'vr'],
];
export { seatColours };
