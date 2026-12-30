// The strips that cut in. A signature belongs to the creature: paper tears open across the whole picture and it lunges out of it. A shout
// belongs to the Big Ripper: one wet stroke with their own face in it, shouting for joy. Both last as long as the simulation stands still for them.
import { THREE, G } from '../../render.js';
import { clamp, lerp } from '../../util.js';
import { P, flat } from '../../throwfx/ink.js';
import { cell } from './booth.js';
import { part } from '../parts/catalogue.js';
import { personOf, SIGS } from '../../cast/index.js';
import { strip } from './strip.js';
import { Marks } from './marks.js';
import { STRIKE, CUT } from './strike.js';
import { mix, apart } from './colours.js';
const HIT = 0.61, // when a creature strikes, and
  SNAP = 0.32, // when a person's eyes open, as a share of how long the simulation stands still for them
  STROKE = 0.2, // half of how high the stroke of a shout is, in heights of the picture
  HIGH = 340, // metres up, where nothing throws a shadow on it
  PX = 640,
  model = import('../model/ripper.js').catch(() => null);
const AT = new THREE.Vector3(),
  COL = new THREE.Color();
/** the name of a shout, by its word */
const NAME = (id) => SIGS?.[id]?.name || SIGS?.[id] || id;
/** a creature in front of a white sheet, lit like the one in the bowl */
class Studio {
  constructor(R) {
    this.R = R;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(16, 1, 0.1, 20);
    this.mask = new THREE.MeshBasicMaterial({ color: '#fff' });
    const rt = (type) => new THREE.WebGLRenderTarget(PX, PX, { type, samples: 4 });
    this.col = rt(THREE.HalfFloatType);
    this.on = rt(THREE.UnsignedByteType);
    this.reset();
  }
  reset() {
    this.lastC = null;
    this.lastTurn = this.lastRoll = this.lastPitch = this.lastStep = NaN;
  }
  /** turn: radians away from us, up: metres it has jumped, roll */
  shoot(c, turn, roll, pitch, stepKey = NaN) {
    if (
      !Number.isNaN(stepKey) &&
      c === this.lastC &&
      stepKey === this.lastStep &&
      Math.abs(turn - this.lastTurn) < 1e-4 &&
      Math.abs(roll - this.lastRoll) < 1e-4 &&
      Math.abs(pitch - this.lastPitch) < 1e-4
    )
      return;
    this.lastC = c;
    this.lastTurn = turn;
    this.lastRoll = roll;
    this.lastPitch = pitch;
    this.lastStep = stepKey;
    const r = this.R.r,
      oldTarget = r.getRenderTarget(),
      oldAlpha = r.getClearAlpha(),
      oldShadows = r.shadowMap.needsUpdate,
      oldAuto = r.autoClear,
      was = r.getClearColor(COL).getHex(),
      from = Math.atan2(G.sun.value.x, G.sun.value.z) + 0.6,
      far = 1.55;
    this.scene.add(c.root);
    c.root.position.set(0, HIGH, 0);
    c.root.rotation.set(pitch, from - turn, roll, 'YXZ');
    AT.set(0, HIGH + 0.18, 0);
    this.cam.position.set(Math.sin(from) * far, HIGH + 0.24, Math.cos(from) * far);
    this.cam.lookAt(AT);
    r.setClearColor(0, 0);
    r.shadowMap.needsUpdate = false;
    r.autoClear = false;
    this.scene.overrideMaterial = null;
    r.setRenderTarget(this.col);
    r.clear();
    r.render(this.scene, this.cam);
    this.scene.overrideMaterial = this.mask;
    r.setRenderTarget(this.on);
    r.clear();
    r.render(this.scene, this.cam);
    this.scene.overrideMaterial = null;
    c.root.removeFromParent();
    r.setRenderTarget(oldTarget);
    r.setClearColor(was, oldAlpha);
    r.shadowMap.needsUpdate = oldShadows;
    r.autoClear = oldAuto;
  }
  dispose() {
    this.col.dispose();
    this.on.dispose();
    this.mask.dispose();
  }
}
export class Cuts {
  constructor(fx) {
    this.fx = fx;
    const top = fx.screen.top;
    this.torn = strip(fx.R, 'torn');
    this.stroke = strip(fx.R, 'stroke');
    // what it strikes with: drawn over the paper, in pixels
    this.over = new Marks({ cap: 24, now: 4, flat: true, order: 3 });
    top.add(this.torn, this.stroke, this.over.mesh);
    this.studio = new Studio(fx.R);
    this.torn.u.tC.value = this.studio.col.texture;
    this.torn.u.tM.value = this.studio.on.texture;
    this.beasts = [null, null];
    this.people = fx.seats.map((s) => (typeof s?.person === 'string' ? personOf(s.person) : s?.person) || null);
    this.a = null; // the strip that runs now
    this.seed = 0.2;
  }
  begin(what, s, key, life, side = this.fx.finish.side(s)) {
    const fx = this.fx,
      m = what === 'sig' ? this.torn : this.stroke;
    this.stop();
    const f = m.u;
    // the room's own contrast and depth, not the mood that is about to begin
    m.con = fx.R.u.uCon.value;
    m.lift = fx.R.u.uLift.value;
    f.uSeed.value = this.seed = (this.seed + 0.37) % 1;
    f.uSide.value = -side;
    this.a = { what, s, key, t: 0, life, m, side, end: 0, hit: life * HIT, snap: life * SNAP };
    fx.faces.leave();
    this.a.mood = fx.R.setGrade({ exposure: what === 'sig' ? 0.34 : 0.62, sat: 0.9, vignette: 0.9, in: 0.05, hold: life, out: 0.16 }); // prettier-ignore
    fx.letters.hush();
    return this.a;
  }
  /** how long the bowl will stand still for this, seconds. usual: ticks, if we cannot see it */
  time(by, usual) {
    const fx = this.fx;
    return Math.max(0.5, (fx.stopBy === by && fx.stop > 20 ? fx.stop : usual) / 60);
  }
  signature(s, e, key) {
    const fx = this.fx,
      id = fx.seats[s]?.ripper?.core || e.core,
      c = fx.col[s],
      a = this.begin('sig', s, key, this.time(2, 64)),
      f = a.m.u,
      rich = (e.level ?? 0) >= 4,
      tilt = 0.13;
    a.rich = rich;
    // it jumps in laughing, not on the way there
    const pet = this.beasts[s];
    pet?.act?.('happy');
    for (let i = 0; i < 20; i++) pet?.update(1 / 60);
    this.studio.reset();
    a.id = id;
    f.uRich.value = rich ? 1 : 0;
    f.uA.value = flat(c.main);
    f.uB.value = flat(c.deep);
    f.uE.value = flat(c.pale);
    f.uDir.value.set(Math.cos(tilt), Math.sin(tilt));
    a.tilt = tilt;
    fx.letters.say(part('core', id)?.signature?.name || 'Rip', {
      x: 0.5 - a.side * 0.17,
      y: 0.535 + a.side * 0.03,
      size: 0.185,
      most: 0.5,
      colour: rich ? P.butter : P.white,
      under: P.ink,
      split: true,
      enter: e.id,
      life: a.hit - 0.08,
      cut: true,
      wait: 0.08,
      quick: Math.min(1, a.hit / 0.62),
      turn: -7.5,
      key,
    });
  }
  shout(s, e, key) {
    const fx = this.fx,
      p = this.people[s],
      // yours always from the left, like your name
      a = this.begin('shout', s, key, this.time(3, 56), s === fx.faces.left ? -1 : 1),
      f = a.m.u,
      c = p?.colour && apart(p.colour, fx.col[1 - s].main) ? p.colour : fx.col[s].main;
    f.uA.value = flat(c);
    f.uB.value = flat(mix(c, P.ink, 0.42));
    f.uE.value = flat(mix(c, P.white, 0.8));
    f.uDir.value.set(1, 0);
    a.tilt = 0;
    a.y = this.above();
    // the same pictures as the small strips
    f.tV.value = fx.faces.booth.sheet(p?.look, -a.side);
    // the word has the part that the face leaves, also on a narrow screen: it never lies over the face
    const free = 1 - 0.88 / (innerWidth / innerHeight);
    fx.letters.say(NAME(e.id), { x: 0.5 - a.side * (0.5 - Math.min(0.3, free / 2)), y: 1.01 - a.y, size: 0.18, most: Math.min(0.5, free - 0.04), colour: c, enter: e.id, life: a.life - a.snap + 0.16, quick: Math.min(1, a.life / 0.9), wait: a.snap, turn: -3, key }); // prettier-ignore
  }
  /** the middle of the stroke, 0..1 from the bottom: over the heads of the two in the bowl, wherever the camera is */
  above() {
    const fx = this.fx;
    let y = 0.55;
    for (let i = 0; i < 2; i++)
      if (fx.now[i].alive) y = Math.max(y, 1 - fx.spot(fx.pos(i, AT), AT).y + fx.faces.big(i) + STROKE + 0.02);
    return Math.min(y, 0.79);
  }
  stop() {
    const a = this.a;
    if (!a) return;
    a.m.visible = false;
    a.m.u.uFree.value = a.m.u.uSplit.value = 0;
    a.mood?.stop?.();
    this.a = null;
  }
  drop(key) {
    this.over.drop(key);
    if (this.a?.key === key) this.stop();
  }
  update(dt) {
    const fx = this.fx,
      a = this.a;
    if (a) {
      a.t += dt;
      if (a.t >= a.life || !fx.T.cuts) this.stop();
      else {
        a.m.visible = true;
        a.m.look();
        a.m.u.uT.value = fx.calm ? 0 : a.t;
        if (a.step) a.step(a, dt);
        else if (a.what === 'sig') this.tear(a, dt);
        else this.call(a);
      }
    }
    this.over.update(dt, fx.axes, 0);
  }
  /** it is torn open, the creature draws back, and strikes: paper, name and all go in two, and there is the bowl again */
  tear(a, dt) {
    const fx = this.fx,
      f = a.m.u,
      W = innerWidth,
      H = innerHeight,
      L = W / H,
      t = a.t,
      still = fx.calm,
      o = t < 0.05 ? 0.03 : still ? 1 : lerp(0.03, 1, back(clamp((t - 0.05) / 0.12))),
      wind = clamp((t - 0.07) / 0.14), // comes in
      low = clamp((t - 0.2) / (a.hit - 0.24)), // draws back, slower and slower
      hit = clamp((t - a.hit) / 0.09), // and out
      off = clamp((t - a.hit - 0.1) / (a.life - a.hit - 0.12));
    f.uC.value.set(W * 0.5, H * 0.48);
    f.uHalf.value = 0.235;
    f.uOpen.value = o * (1 + 0.12 * hit);
    f.uIn.value = lerp(-L * 0.6, L * 0.75, clamp(t / 0.055));
    f.uFlash.value = fx.bright && t < 0.075 ? 1 : 0;
    f.uFocus.value.set(-L * 0.24, 0.05);
    f.uCut.value = CUT[a.id] ?? -0.5;
    f.uSplit.value = still ? 0 : off * off * 1.1 + (off > 0 ? 0.012 : 0);
    if (still) f.uOpen.value *= 1 - off;
    // while it draws back the paint behind it is sucked in; then it flies
    f.uT.value = still ? 0 : -0.25 * low + 2.6 * clamp(t - a.hit);
    if (!a.struck && t >= a.hit) {
      a.struck = true;
      if (!still) STRIKE[a.id]?.(this.over, { W, H, x: W * (0.5 - a.side * 0.1), y: H * 0.5, d: -a.side, c: fx.col[a.s], key: a.key, rich: a.rich }); // prettier-ignore
      fx.sound.strike();
    }
    if (!a.lit && off > 0) {
      a.lit = true;
      a.mood?.stop?.();
    }
    const c = this.beasts[a.s];
    if (!c) return void (f.uBox.value.z = 0);
    const h2 = hit * hit,
      // painted fourteen times a second, like a film; only coming in and striking are smooth
      beat = Math.floor(low * 5) / 5,
      shiver = beat > 0.5 && !hit ? (Math.floor(t * 28) % 2 ? 0.02 : -0.02) : 0;
    c.update(dt);
    if (wind > 0 && off < 1) {
      const smooth = (wind > 0 && wind < 1) || (hit > 0 && hit < 1),
        stepKey = smooth ? Math.floor(t * 30) : Math.floor(t * 14);
      this.studio.shoot(
        c,
        lerp(-0.35, -0.95, beat) + 0.95 * h2,
        lerp(0.3, 0.14, wind) + 0.2 * beat - 0.62 * h2 + shiver,
        lerp(0, -0.42, beat) + 0.95 * h2,
        stepKey,
      );
    }
    const z = H * lerp(0.35, 0.55, back(wind)) * (1 - 0.12 * beat) * (1 + 0.95 * h2),
      x = 0.5 + a.side * (lerp(0.66, 0.235, back(wind)) + 0.03 * beat - 0.17 * h2 - 0.95 * off * off);
    f.uBox.value.set(W * x, H * (0.55 - 0.045 * beat + 0.03 * h2 + 0.1 * off), wind > 0 && off < 1 ? z : 0);
    f.uFree.value = hit;
    f.uGhost.value.set(a.side * H * (0.045 + 0.1 * h2), -H * 0.012, a.rich ? 1 : 0);
  }
  /** eyes shut, all of them pulled together; then they open, the word is out, and the stroke is wiped away */
  call(a) {
    const fx = this.fx,
      f = a.m.u,
      W = innerWidth,
      H = innerHeight,
      L = W / H,
      t = a.t,
      still = fx.calm,
      inn = clamp(t / 0.14),
      snap = still ? 1 : back(clamp((t - a.snap) / 0.09)),
      on = t >= a.snap,
      gone = clamp((t - a.life + 0.17) / 0.16);
    f.uC.value.set(W * 0.5, H * a.y);
    f.uHalf.value = STROKE;
    // narrower and narrower, then wide
    f.uOpen.value = (on ? 0.62 + 0.4 * snap : 0.82 - 0.2 * clamp(t / a.snap)) * (still ? 1 - gone : 1);
    f.uIn.value = lerp(-L * 0.55, L * 0.85, 1 - (1 - inn) ** 2);
    f.uOut.value = still ? -9 : lerp(-L * 0.75, L * 0.75, gone * gone);
    f.uFlash.value = fx.bright && t < 0.034 ? 1 : 0;
    f.uT.value = still ? 0 : on ? 0.1 + (t - a.snap) * 2.4 : t * 0.35;
    f.uCell.value.set(...cell('call', on || still ? 1 : 0));
    f.uNear.value = on ? 1.34 + 0.24 * snap + 0.06 * (t - a.snap) : 1.3 + 0.08 * clamp(t / a.snap);
    f.uFocus.value.set(-L * 0.5 + 0.62 + (on ? 0.05 * snap : -0.03 * clamp(t / a.snap)), 0);
    f.uPan.value.set(!still && !on && Math.floor(t * 30) % 2 ? 0.014 : 0, -0.02);
    if (on && !a.struck) {
      a.struck = true;
      fx.kick(fx.axes.x, 0.03, 0.4, 0.02);
    }
  }
  /** builds the paint, one creature for each side and everybody's faces */
  async warm() {
    const fx = this.fx,
      M = await model;
    if (M?.creature)
      for (let i = 0; i < 2; i++)
        try {
          this.beasts[i] ||= M.creature(fx.R, fx.seats[i]?.ripper?.core || 'cat');
          this.studio.shoot(this.beasts[i], 0, 0, 0);
        } catch (e) {
          console.error(e);
        }
    this.studio.reset();
  }
  dispose() {
    this.stop();
    this.over.dispose();
    for (const c of this.beasts) c?.dispose?.();
    this.studio.dispose();
    for (const m of [this.torn, this.stroke]) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
/** past where it belongs, and back */
const back = (a) => 1 + 2.4 * (a - 1) ** 3 + 1.4 * (a - 1) ** 2;
