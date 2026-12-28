// A Riplord comes to the bowl. The strongest entrance of the game, under three seconds, and any button ends it.
//
//   lights   the room goes dark round the bowl, its edge takes the colour of the region, and small lights of that place come on all round it
//   person   one broad stroke right across the picture: their laughing face, "Riplord", their name, their region
//   ripper   the paper tears open, their creature jumps through it with the name of their Lil Ripper, and there is the bowl
//
// The edge and the small lights stay for the whole battle. Nothing of this knows the simulation: whoever has the battle lets it wait while
// `on` is true, and calls update(dt, skip) before the effects. again: a second battle in a row gets only the person, one second long.
//
//   new BattleFX(app, { .., riplord: { place, region, name, colour, person }, again })     fx.entrance is null without a Riplord
import { clamp, lerp } from '../../util.js';
import { P, flat } from '../../throwfx/ink.js';
import { BOWL } from '../words.js';
import { part } from '../parts/catalogue.js';
import { Marks, K, BEHIND, floorAt } from './marks.js';
import { cell } from './booth.js';
import { mix } from './colours.js';
import { out } from './motion.js';
const TAU = Math.PI * 2,
  // seconds: the person comes, the creature comes, all of it is over
  FULL = { person: 0.36, ripper: 1.66, end: 2.95 },
  SHORT = { person: 0.12, ripper: 9, end: 1.15 },
  HALF = 0.3, // half of how high the strips are, in heights of the picture: a signature has 0.235
  // heights of the picture: under "Riplord" and under the name (whose shadow falls into it), and all three together at most
  AIR = [0.038, 0.054],
  TALL = 0.47,
  LIGHTS = 14,
  SKIP = 0.2; // the button that began the battle does not end this
/** what shines round the bowl, by place: [drawing, light, shade] */
const ROUND = {
  sailport: ['lantern', P.butter, P.pink],
  alley: ['lantern', P.butter, P.vermilion],
  mexico: ['candle', P.butter, P.pink],
  orem: ['snow', P.white, P.sky],
  malibu: ['bubble', P.white, P.sky],
  anatolia: ['lamp', P.butter, P.orange],
  timp: ['snow', P.white, P.sky],
  leshan: ['petal', P.white, P.pink],
  cuando: ['firefly', P.butter, P.orange],
  marseille: ['glint', P.white, P.butter],
  seattle: ['leaf', P.butter, P.orange],
  cincinnati: ['petal', P.orange, P.butter],
  met: ['glint', P.butter, P.orange],
};
export class Entrance {
  constructor(fx, o, { again = false, seat = 1 } = {}) {
    this.fx = fx;
    this.o = o;
    this.seat = seat;
    this.at = again ? SHORT : FULL;
    this.on = true;
    this.t = this.step = 0;
    this.lit = again ? 1 : 0; // how many of the small lights are on, 0..1
    this.colour = o.colour || fx.col[seat].main;
    this.ink = fx.R.ink(this.colour); // of the edge
    this.what = ROUND[o.place] || ROUND.marseille;
    this.ring = new Marks({ cap: 1, now: LIGHTS, behind: true, order: BEHIND - 0.4 });
  }
  /** before the effects of this picture. skip: somebody has pressed something */
  update(dt, skip) {
    if (!this.on) return;
    const { at, fx } = this;
    this.t += dt;
    if (!this.step) {
      this.step = 1;
      fx.sound.key = 'riplord';
      fx.sound.lord(0);
      fx.sound.key = '';
    }
    if (this.step < 2 && this.t >= at.person) (this.step = 2), this.person();
    if (this.step < 3 && this.t >= at.ripper) (this.step = 3), this.ripper();
    if (this.t >= at.end || (skip && this.t > SKIP)) this.end();
  }
  end() {
    const { fx } = this;
    this.on = false;
    this.lit = 1;
    if (this.t >= this.at.end) return;
    fx.cuts.stop();
    fx.letters.drop('riplord');
    fx.sound.drop('riplord');
  }
  person() {
    const { fx, o, seat, at } = this,
      c = this.colour,
      side = seat === fx.faces.left ? -1 : 1,
      life = Math.min(at.ripper, at.end) - at.person + 0.02,
      a = fx.cuts.begin('person', seat, 'riplord', life, side),
      f = a.m.u,
      who = fx.cuts.people[seat],
      say = (text, y, size, more) => fx.letters.say(text, { x: 0.5 - side * 0.19, y, size, most: 0.5, turn: -2, key: 'riplord', ...more }); // prettier-ignore
    a.mood?.stop?.(); // the room is dark already
    a.step = (a) => this.stroke(a);
    f.uA.value = flat(c);
    f.uB.value = flat(mix(c, P.ink, 0.45));
    f.uE.value = flat(P.butter);
    f.uDir.value.set(1, 0);
    f.tV.value = fx.faces.booth.sheet(who?.look, -side);
    fx.sound.key = 'riplord';
    fx.sound.lord(1);
    fx.crowd(1);
    fx.sound.key = '';
    this.stack([
      say(o.place === 'sailport' ? 'Champion' : 'Riplord', 0.3, 0.078, { colour: P.butter, under: P.ink, enter: 'stamp', wait: 0.16, life: life - 0.26 }),
      say(o.name || who?.name || '', 0.5, 0.13, { colour: P.white, under: mix(c, P.ink, 0.6), wait: 0.3, life: life - 0.26, quick: 0.55 }), // prettier-ignore
      say(o.region || '', 0.7, 0.064, { colour: P.butter, under: P.ink, enter: 'stamp', wait: 0.42, life: life - 0.5 }),
    ]);
  }
  /** one below the other with clear air between them, however many lines a name needs, and never higher than the strip */
  stack(words) {
    const H = innerHeight,
      high = words.map((w) => w.root.offsetHeight / H),
      air = AIR.reduce((a, b) => a + b),
      k = Math.min(1, (TALL - air) / high.reduce((a, b) => a + b));
    let y = 0.492 - (high.reduce((a, b) => a + b) * k + air) / 2;
    words.forEach((w, i) => {
      if (k < 1) for (const e of w.root.children) e.style.fontSize = parseFloat(e.style.fontSize) * k + 'px';
      w.y = y + (high[i] * k) / 2;
      y += high[i] * k + (AIR[i] || 0);
    });
  }
  /** broad and slow for a brush: the face is what counts */
  stroke(a) {
    const fx = this.fx,
      f = a.m.u,
      W = innerWidth,
      H = innerHeight,
      L = W / H,
      { t, life } = a,
      still = fx.calm,
      gone = clamp((t - life + 0.14) / 0.14),
      last = this.at.ripper > this.at.end, // nothing comes after it: it is wiped away
      on = t > 0.2,
      snap = still ? 1 : back(clamp((t - 0.2) / 0.12));
    f.uC.value.set(W * 0.5, H * 0.51);
    f.uHalf.value = HALF;
    f.uOpen.value = (0.86 + 0.16 * snap) * (last && still ? 1 - gone : 1);
    f.uIn.value = still ? L : lerp(-L * 0.55, L * 0.85, out(clamp(t / 0.2)));
    f.uOut.value = last && !still ? lerp(-L * 0.75, L * 0.75, gone * gone) : -9;
    f.uT.value = still ? 0 : t * 0.55;
    f.uFlash.value = 0;
    f.uCell.value.set(...cell('dealt', on || still ? 1 : 0));
    f.uNear.value = 1.16 + 0.16 * snap + (still ? 0 : 0.05 * t);
    f.uFocus.value.set(-L * 0.5 + 0.56, 0);
    f.uPan.value.set(0, -0.02);
    if (on && !a.struck) {
      a.struck = true;
      fx.kick(fx.axes.x, 0.03, 0.3, 0.02);
    }
  }
  ripper() {
    const { fx, seat, at } = this,
      { cuts } = fx,
      rip = fx.seats[seat]?.ripper || {},
      id = rip.core,
      life = at.end - at.ripper,
      a = cuts.begin('sig', seat, 'riplord', life),
      f = a.m.u,
      tilt = 0.1;
    a.mood?.stop?.();
    a.rich = true;
    a.id = id;
    a.tilt = tilt;
    a.step = (a, dt) => {
      cuts.tear(a, dt);
      f.uHalf.value = HALF;
    };
    const pet = cuts.beasts[seat];
    pet?.act?.('happy');
    for (let i = 0; i < 20; i++) pet?.update(1 / 60);
    f.uRich.value = 1;
    f.uA.value = flat(this.colour);
    f.uB.value = flat(mix(this.colour, P.ink, 0.45));
    f.uE.value = flat(mix(this.colour, P.white, 0.75));
    f.uDir.value.set(Math.cos(tilt), Math.sin(tilt));
    fx.sound.key = 'riplord';
    fx.sound.signature(id, true);
    fx.sound.key = '';
    fx.letters.say(rip.name || '', { x: 0.5 - a.side * 0.18, y: 0.53 + a.side * 0.03, size: 0.19, most: 0.52, colour: P.butter, under: P.ink, split: true, enter: part('core', id)?.signature?.id, life: a.hit - 0.06, cut: true, wait: 0.06, quick: 0.6, turn: -5.7, key: 'riplord' }); // prettier-ignore
  }
  /** the small lights, every picture of the battle. One draw */
  lights(dt) {
    const { fx, ring } = this,
      [name, a, b] = this.what,
      R = BOWL.r * 1.045,
      y = floorAt(BOWL.r * 0.985, 0);
    if (this.t > 0 && this.lit < 1) this.lit = Math.min(1, this.lit + dt / 0.5);
    for (let i = 0; i < LIGHTS; i++) {
      const k = this.lit * LIGHTS * 0.5 - (i < LIGHTS / 2 ? i : LIGHTS - 1 - i);
      if (k <= 0) continue;
      const w = ((i + 0.5) / LIGHTS) * TAU,
        s = fx.calm ? 0 : Math.sin(fx.t * 1.6 + i * 2.4),
        m = ring.put(K.SHAPE).col(a, b, P.ink);
      m.cell = name;
      m.p.set(Math.sin(w) * R, y + 0.055 + 0.006 * s, Math.cos(w) * R);
      m.look(0.05 * back(clamp(k)), 0.12 * s);
    }
    ring.update(dt, fx.axes, 0);
  }
  dispose() {
    this.on = false;
    this.ring.dispose();
  }
}
/** past where it belongs, and back */
const back = (a) => 1 + 2.4 * (a - 1) ** 3 + 1.4 * (a - 1) ** 2;
