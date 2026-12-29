// Big words: the name of a move, RIP!, how a round ended. The letters are the ones we always shout with (ui/shout.js); every move
// brings them in its own way. They are moved by the battle's clock, not the browser's, so a word can be taken back and tests can hold it.
//
//   say(text, { x, y, size, colour | mood, enter, life, turn, key })      x, y: 0..1 of the screen, its middle. size: letter height, 0..1
//                                                                         of the screen's. enter: see ENTER. Returns the word
import { shout, lines, deep } from '../../ui/shout.js';
import { clamp } from '../../util.js';
const OUT = 0.13,
  HOME = 'translateY(var(--y)) rotate(var(--r)) scale(var(--k))',
  at = (o, offset, easing) => {
    const f =
      typeof o === 'string' ? { transform: `${o} ${HOME}` } : { ...o, transform: `${o.transform || ''} ${HOME}` };
    if (offset !== undefined) f.offset = offset;
    if (easing) f.easing = easing;
    return f;
  },
  gone = (transform) => ({ opacity: 1, transform }), // it is not there before its turn, and then all of it is
  here = (transform) => ({ opacity: 1, transform });
/** for letter i of n: [frames, seconds, delay, easing]. All home within half a second, so there is time left to read */
export const ENTER = {
  // from close to your nose, one after the other
  slam: (i) => [[at(gone('scale(3.4)')), at(here('scale(1.16,.8)'), 0.55), at('scale(.96,1.06)', 0.8), at('')], 0.24, i * 0.035, 'ease-in'], // prettier-ignore
  // all at once, like a rubber stamp
  stamp: () => [[at(gone('scale(2.6)')), at(here('scale(1.12,.84)'), 0.6), at('')], 0.17, 0, 'ease-in'],
  // ---- the creatures
  // cut in from above, each letter along its own claw
  claws: (i) => [[at(gone('translate(1.5em,-2.4em) skewX(-32deg) scaleY(2.4)')), at(here('translate(-.1em,.12em) skewX(8deg)'), 0.7), at('')], 0.15, (i % 4) * 0.055 + i * 0.008, 'ease-in'], // prettier-ignore
  // squeezed together from both ends, too tight, and let go
  crush: (i, n) => {
    const x = i - (n - 1) / 2;
    return [[at(gone(`translateX(${x * 1.5}em)`)), at(here(`translateX(${x * -0.28}em) scale(.62,1.34)`), 0.6), at(`translateX(${x * -0.24}em) scale(.66,1.3)`, 0.78), at('')], 0.42, 0, 'ease-in']; // prettier-ignore
  },
  // drops out of the air and is flat for a moment
  dive: (i, n) => [[at(gone('translateY(-5em) scaleY(2.2)')), at(here('translateY(.16em) scale(1.35,.45)'), 0.62), at('translateY(-.2em) scale(.9,1.15)', 0.8), at('')], 0.34, Math.abs(i - (n - 1) / 2) * 0.03, 'cubic-bezier(.6,0,.9,.6)'], // prettier-ignore
  // blown up, once, twice, bang
  bigpuff: (i, n) => [[at(gone('scale(.15)')), at(here('scale(.62)'), 0.28), at('scale(.52)', 0.4), at('scale(1.5)', 0.78), at('')], 0.46, Math.abs(i - (n - 1) / 2) * 0.012, 'ease-out'], // prettier-ignore
  // runs in head first and brakes on its nose
  headlong: (i, n) => [[at(gone('translateX(-9em) skewX(-28deg)')), at(here('translateX(.4em) skewX(-24deg)'), 0.6), at('translateX(.1em) skewX(14deg) scale(.9,1.1)', 0.8), at('')], 0.32, (n - 1 - i) * 0.018, 'cubic-bezier(.4,0,.9,.7)'], // prettier-ignore
  // goes on like lamps
  lamp: (i, n) => [[at(gone('translateY(.3em) scale(.8)')), at(here('translateY(.1em) scale(1.12)'), 0.3), at({ opacity: 0.25 }, 0.45), at({ opacity: 1 }, 0.55), at('')], 0.3, ((i * 3) % n) * 0.034, 'linear'], // prettier-ignore
  // licks up from below
  redhot: (i) => [[at(gone('translateY(1.6em) scale(.7,.2)')), at(here('translateY(-.5em) scale(.74,1.9)'), 0.5), at('translateY(.06em) scale(1.1,.9)', 0.78), at('')], 0.34, ((i * 5) % 7) * 0.022, 'ease-out'], // prettier-ignore
  // curls in, every letter from another side
  arms: (i, n) => {
    const a = (i / n) * 360 + 40;
    return [[at(gone(`rotate(${a}deg) translateX(3.4em) rotate(${-a - 200}deg) scale(.5)`)), at(here(`rotate(${a * 0.4}deg) translateX(.7em) rotate(${-a * 0.4 - 40}deg) scale(1.1)`), 0.68), at('')], 0.44, i * 0.006, 'ease-out']; // prettier-ignore
  },
  // ---- the people
  swap: (i, n) => {
    const x = (n - 1 - 2 * i) * 0.7;
    return [[at(`translateX(${x}em) scaleX(-1)`), at(`translate(${x / 2}em,${i % 2 ? 0.75 : -0.75}em) scale(.12,1.15)`, 0.55), at('')], 0.36, 0, 'ease-in-out']; // prettier-ignore
  },
  freeze: (i) => [[at(`translateX(${6 + i * 1.4}em) skewX(24deg)`), at('translateX(.05em) skewX(24deg)', 0.98), at('')], 0.16, 0, 'linear'], // prettier-ignore
  steer: (i) => [[at(gone('translate(-4.6em,1.1em) rotate(-55deg)')), at(here('translate(-3em,-.7em) rotate(-10deg)'), 0.35), at('translate(-1.2em,-.55em) rotate(32deg)', 0.68), at('')], 0.3, i * 0.028, 'linear'], // prettier-ignore
  giant: (i, n) => [[at(gone('scale(.1)')), at(here('translateY(-.1em) scale(1.55)'), 0.7), at('')], 0.38, Math.abs(i - (n - 1) / 2) * 0.025, 'cubic-bezier(.3,0,.3,1)'], // prettier-ignore
  rewind: (i, n) => [[at(gone('rotate(300deg) scale(1.9)')), at('')], 0.24, (n - 1 - i) * 0.03, 'ease-out'],
  volley: () => [[at(gone('translateY(2.2em) scale(.5,1.5)')), at(here('translateY(-.45em) scale(1.2)'), 0.5), at('translateY(.1em) scale(1.1,.86)', 0.76), at('')], 0.3, 0, 'ease-out'], // prettier-ignore
  ghost: (i) => [[at(gone(`translate(${i % 2 ? 0.7 : -0.7}em,${i % 2 ? -0.5 : 0.5}em) scale(1.5)`)), at({ opacity: 1 })], 0.4, 0, 'ease-out'], // prettier-ignore
  roller: (i) => [[at('translateX(-5em) rotate(-560deg)'), at('')], 0.36, i * 0.016, 'cubic-bezier(.2,.5,.3,1)'],
  pinball: (i) => [[at(gone('translateY(-2.2em)'), undefined, 'ease-in'), at('scale(1.2,.7)', 0.4, 'ease-out'), at('translateY(-.6em)', 0.62, 'ease-in'), at('scale(1.1,.85)', 0.82, 'ease-out'), at('')], 0.32, i * 0.02, 'linear'], // prettier-ignore
  zip: (i) => [[at('translateX(-9em) scaleX(3.4)'), at('translateX(.45em) scaleX(1.25)', 0.6), at('translateX(-.12em) scaleX(.9)', 0.82), at('')], 0.26, i * 0.022, 'linear'], // prettier-ignore
  bubble: (i) => [[at(gone(`translate(${((i * 7) % 5) * 0.1 - 0.2}em,1.5em) scale(.3)`)), at(here('translateY(-.18em) scale(1.18)'), 0.7), at('')], 0.36 + ((i * 3) % 4) * 0.03, 0, 'ease-out'], // prettier-ignore
  wall: (i) => [[at(gone('scale(3.2)')), at(here('scale(1.5,.42)'), 0.45), at('scale(.8,1.4)', 0.65), at('scale(1.12,.86)', 0.83), at('')], 0.38, i * 0.01, 'linear'], // prettier-ignore
  portal: (i, n) => {
    const x = (n - 1) / 2 - i;
    return [[at(gone(`translateX(${x * -0.8}em) rotate(${x * 40}deg) scale(1.3)`)), at(here(`translateX(${x * 0.62}em) rotate(${x * -90}deg) scale(.12)`), 0.5), at(`translateX(${x * -0.22}em) scale(1.3)`, 0.78), at('')], 0.4, 0, 'ease-in-out']; // prettier-ignore
  },
  anchor: (i) => [[at(gone('translateY(-3em) rotate(80deg) translateY(3em)')), at(here('translateY(-3em) rotate(-22deg) translateY(3em)'), 0.5), at('translateY(-3em) rotate(9deg) translateY(3em)', 0.78), at('')], 0.38, i * 0.012, 'ease-in-out'], // prettier-ignore
  // marches along one way, then turns a sharp corner into its place
  corner: (i) => [[at(gone('translate(-3.4em,-1.5em)')), at(here('translate(0,-1.5em)'), 0.55), at('')], 0.32, i * 0.022, 'linear'], // prettier-ignore
  // arrives, and comes again twice, fainter and larger
  echo: (i) => [[at(gone('scale(.6)')), at(here('scale(1)'), 0.22), at({ opacity: 0.2, transform: 'translateY(-.28em) scale(1.8)' }, 0.46), at(here('scale(.94)'), 0.52), at({ opacity: 0.4, transform: 'translateY(-.12em) scale(1.4)' }, 0.76), at(here(''))], 0.45, i * 0.008, 'linear'], // prettier-ignore
  // ---- how it ends
  // lies down, tired
  sink: (i) => [
    [at(gone('translateY(-.5em)')), at(here('translateY(.05em) rotate(7deg)'), 0.6), at('')],
    0.4,
    i * 0.04,
    'ease-out',
  ],
  // over the edge, far away, and back at you
  out: (i, n) => [[at(gone('translate(-3em,0) scale(.4)')), at(here('translate(-.7em,-1.1em) scale(.8)'), 0.55), at('scale(1.2,.8)', 0.8), at('')], 0.36, i * 0.022, 'ease-out'], // prettier-ignore
  // in pieces, put together again. Close by: what they are about is right behind them
  broke: (i) => [[at(gone(`translate(${(((i * 5) % 7) - 3) * 0.4}em,${(((i * 3) % 5) - 2.4) * 0.4}em) rotate(${i * 130}deg) scale(1.6)`)), at(here('scale(1.12)'), 0.7), at('')], 0.3, 0, 'ease-in'], // prettier-ignore
};
// the World Tour's eight come in like one of the others
Object.assign(ENTER, { secondlife: ENTER.bubble, wings: ENTER.steer, swarm: ENTER.arms, stampede: ENTER.wall, balltrick: ENTER.pinball, splashdown: ENTER.dive, hundred: ENTER.anchor, herd: ENTER.headlong }); // prettier-ignore
// and so do the 30 after them, each like what it does
Object.assign(ENTER, {
  choir: ENTER.pinball, pincushion: ENTER.bigpuff, loot: ENTER.roller, express: ENTER.zip, lightsout: ENTER.lamp, avalanche: ENTER.roller,
  basket: ENTER.dive, fireworks: ENTER.volley, whistle: ENTER.freeze, picnic: ENTER.steer, roly: ENTER.roller, comeup: ENTER.giant,
  remember: ENTER.rewind, newskin: ENTER.bubble, shoal: ENTER.headlong, hands: ENTER.crush, wavewash: ENTER.volley, lanterns: ENTER.lamp,
  candles: ENTER.redhot, whiteout: ENTER.ghost, kelp: ENTER.volley, fetch: ENTER.swap, firstfrost: ENTER.freeze, goldrain: ENTER.dive,
  over: ENTER.arms, mistral: ENTER.zip, fog: ENTER.ghost, flood: ENTER.volley, meadow: ENTER.steer, pieces: ENTER.broke,
  tailspin: ENTER.roller, treeline: ENTER.giant, prowl: ENTER.ghost, doorbell: ENTER.volley,
}); // prettier-ignore
const CALM = () => [[{ opacity: 0 }, { opacity: 1 }], 0.1, 0, 'linear'];
class Word {
  constructor(host) {
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;display:none;will-change:transform,opacity;white-space:nowrap'; // prettier-ignore
    host.append(this.root);
    this.run = [];
    this.on = false;
    this.key = '';
  }
  off() {
    for (const a of this.run) a.cancel();
    this.run.length = 0;
    this.on = false;
    this.root.style.display = 'none';
    this.root.textContent = '';
  }
  end() {
    this.life = Math.min(this.life, this.t + OUT);
  }
}
export class Letters {
  constructor(fx) {
    this.fx = fx;
    this.host = document.createElement('div');
    this.host.className = 'ripwords';
    this.host.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:6';
    this.all = Array.from({ length: 4 }, () => new Word(this.host));
  }
  say(
    text,
    {
      x = 0.5,
      y = 0.5,
      size = 0.16,
      colour,
      mood = 'good',
      enter = 'slam',
      life = 0.9,
      turn = 0,
      key = '',
      most = 0.9,
      under,
      split,
      wait = 0,
      cut = false, // gone from one picture to the next
      find = null, // called with the word when it is about to be seen, sets its x and y: where there is room then
      quick = 1, // everything about its entrance takes so much of its usual time
    } = {},
  ) {
    const fx = this.fx;
    if (!this.host.isConnected) fx.app.ui.append(this.host);
    const w = this.all.find((q) => !q.on) || this.all.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b));
    w.off();
    w.on = true;
    w.t = -wait;
    w.life = life;
    w.cut = cut;
    w.key = key;
    // split: every word on a line of its own, as big as it goes
    const L = split ? text.split(' ') : lines(text),
      how = colour ? { color: colour, deep: under || deep(colour) } : mood;
    w.root.innerHTML = split ? L.map((q) => shout(q, how, { still: true })).join('') : shout(text, how, { still: true }); // prettier-ignore
    const long = Math.max(3, ...L.map((q) => q.length)) * 0.8,
      px = Math.min(innerHeight * size, (innerWidth * most) / long);
    for (const e of w.root.children) {
      e.style.fontSize = px.toFixed(1) + 'px';
      if (split) e.style.display = 'block';
    }
    w.root.style.display = 'block';
    w.x = x;
    w.y = y;
    w.find = find;
    w.turn = turn;
    const I = w.root.querySelectorAll('i');
    I.forEach((e, i) => {
      const [frames, secs, wait, easing] = (fx.calm ? CALM : ENTER[enter] || ENTER.slam)(i, I.length),
        a = e.animate(frames, { duration: secs * 1000 * quick, delay: wait * 1000 * quick, easing, fill: 'both' });
      a.pause();
      a.currentTime = 0;
      e.style.visibility = 'hidden';
      a.from = wait * 1000 * quick;
      a.of = e;
      w.run.push(a);
    });
    this.put(w);
    return w;
  }
  put(w) {
    const z = w.cut ? 1 : clamp((w.life - w.t) / OUT);
    for (const a of w.run) {
      a.currentTime = Math.max(0, w.t) * 1000;
      if (w.t * 1000 >= a.from) a.of.style.visibility = '';
    }
    w.root.style.opacity = w.t < 0 ? 0 : 1;
    // it breathes a little, so that it never looks stuck on
    const k = (1 + w.t * 0.035) * (z < 0.7 ? z / 0.7 : 1 + (1 - z) * 0.2); // swells, and is gone
    w.root.style.transform = `translate(${(w.x * innerWidth).toFixed(1)}px,${(w.y * innerHeight).toFixed(1)}px) rotate(${w.turn}deg) scale(${k.toFixed(4)}) translate(-50%,-50%)`; // prettier-ignore
  }
  drop(key) {
    for (const w of this.all) if (w.on && w.key === key) w.end();
  }
  hush() {
    for (const w of this.all) if (w.on) w.end();
  }
  update(dt) {
    for (const w of this.all) {
      if (!w.on) continue;
      w.t += dt;
      if (w.find && w.t >= 0) {
        w.find(w);
        w.find = null;
      }
      if (w.t >= w.life) w.off();
      else this.put(w);
    }
  }
  /** draws every letter there is once, so the font is not made at the first shout */
  async warm() {
    this.fx.app.ui.append(this.host);
    await document.fonts?.load('80px risky').catch(() => {});
  }
  dispose() {
    for (const w of this.all) w.off();
    this.host.remove();
  }
}
