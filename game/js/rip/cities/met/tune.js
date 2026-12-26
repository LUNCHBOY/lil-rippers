// Play the bars directly by number or touch. The gold player extends a
// pattern, then changes it. A mistake echoes just the part still to play.
import { numberKeys, tapPlane } from '../../roam/secrets/tap.js';
// Four calls with a shorter beat each round. The third mistake ends the round. What counts is the bar the head is seen to fall on: `struck` is written once,
// the picture and the count both read it. The first half is plain (tests/met-secrets.test.mjs plays it), game(L) draws it.
import { tone } from '../kit/draw.js';
import { U } from './plan.js';
import { W, mot } from './clay.js';
const { abs, min, max, sin, PI, floor } = Math;
export const BARS = 6,
  LONG = [3, 4, 5, 6], // notes of the four tunes
  SLIPS = 3,
  BEAT = 0.56, // seconds from one shown note to the next
  FIRST = 0.32, // held to one side: so long until the second step, then every EACH
  EACH = 0.16,
  GLIDE = 16; // bars a second
export class Tune {
  constructor(luck = Math.random) {
    this.luck = luck;
    this.phrase();
    Object.assign(this, { round: 0, slips: 0, right: 0, points: 0, x: 2, to: 2, side: 0, hold: 0, struck: null, over: false, won: false, t: 0, shown: 0, remaining: 0, state: 'show', wait: 1.5 });
  }
  phrase() {
    const luck = this.luck;
    this.notes = [1 + floor(luck() * 4)];
    while (this.notes.length < LONG.at(-1)) {
      const l = this.notes, a = l.at(-1), can = [-2, -1, 1, 2].map((d) => a + d).filter((n) => n >= 0 && n < BARS && !(n === l.at(-2) && n === l.at(-4))); // prettier-ignore
      l.push(can[floor(luck() * can.length)]);
    }
  }
  get long() {
    return LONG[this.round];
  }
  /** hands: { mx, hit }. Gives what happened: [{ what: 'show' | 'right' | 'wrong' | 'round' | 'again' | 'won' | 'lost' | 'early', bar }] */
  step(dt, { mx = 0, hit = false, bar: direct, dx = 0 }) {
    const out = [];
    this.t += dt;
    // the head goes to the bar one has chosen
    const s = mx > 0.5 ? 1 : mx < -0.5 ? -1 : 0;
    if (s !== this.side) (this.side = s), (this.hold = FIRST), s && (this.to = min(BARS - 1, max(0, this.to + s)));
    else if (s && (this.hold -= dt) <= 0) (this.hold += EACH), (this.to = min(BARS - 1, max(0, this.to + s)));
    if (dx) {
      this.mouse = (this.mouse || 0) + dx * 7;
      const step = Math.trunc(this.mouse);
      this.mouse -= step;
      this.to = min(BARS - 1, max(0, this.to + step));
    }
    const d = this.to - this.x;
    this.x += min(abs(d), GLIDE * dt) * Math.sign(d);
    if (this.over) return out;
    if (this.state === 'show') {
      if (hit) out.push({ what: 'early' });
      this.wait -= dt;
      if (this.wait > 0) return out;
      if (this.shown === this.long) {
        this.state = 'play';
        this.remaining = 2 + 1.18 * (this.long - this.right);
        this.side = 0;
      } else {
        out.push({ what: 'show', bar: this.notes[this.shown++] });
        this.wait += BEAT - 0.045 * this.round;
      }
      return out;
    }
    this.remaining -= dt;
    if (this.remaining <= 0) {
      out.push({ what: 'timeout' });
      return this.retry(out);
    }
    if (Number.isInteger(direct) && direct >= 0 && direct < BARS) {
      this.to = direct;
      this.mouse = 0;
      hit = true;
    }
    if (!hit) return out;
    // it falls on the bar one has chosen, also when it was still on its way there
    const bar = this.to;
    this.x = bar;
    this.struck = { bar, t: this.t };
    if (bar === this.notes[this.right]) {
      this.right++;
      // Replaying a missed phrase cannot farm extra points.
      this.points = Math.max(this.points, LONG.slice(0, this.round).reduce((a, b) => a + b, 0) + this.right);
      out.push({ what: 'right', bar });
      if (this.right < this.long) return out;
      if (this.round === LONG.length - 1) return (this.over = this.won = true), out.push({ what: 'won' }), out;
      this.round++;
      if (this.round === 2) this.phrase();
      this.right = 0;
      out.push({ what: 'round' });
      this.wait = 0.88;
    } else {
      out.push({ what: 'wrong', bar });
      return this.retry(out);
    }
    this.state = 'show';
    this.shown = 0;
    return out;
  }
  retry(out) {
    if (++this.slips >= SLIPS) {
      this.over = true;
      out.push({ what: 'lost' });
      return out;
    }
    out.push({ what: 'again' });
    this.wait = 0.84;
    this.state = 'show';
    this.shown = this.right;
    return out;
  }
}
// ---------- the picture
export const PLACE = { x: 5.6, y: U + 0.14, z: -27.6 },
  COL = ['#e8443f', '#ff9a3c', '#ffd34f', '#3fae7a', '#3f8fd8', '#9a62c8'],
  WHO = ['cat', 'goose', 'top', 'owl', 'fish', 'horse'],
  STEP = 0.33,
  NOTE = [1, 1.125, 1.25, 1.5, 1.667, 2];
/** seen from where one stands the first bar is on the left, that is +x */
const barX = (i) => PLACE.x + ((BARS - 1) / 2 - i) * STEP;
/** the bars: each its colour and its animal, every one a thing of its own, so that it can jump */
export function bars(L) {
  const { y: Y, z: Z } = PLACE, DARK = '#4a2a38', mine = (g) => (L.zones.things('music', g), g); // prettier-ignore
  return COL.map((c, i) => {
      const g = mine(L.put((o) => {
        const l = 0.42 - i * 0.022, w = 0.14;
        o.span([-w, 0, -l], [w, 0.045, l], W(tone(c, -0.15), { cap: c }));
        // two pale lines and the animal, upright for whoever plays
        const top = (P, col, y) => o.poly(P.map(([u, v]) => [-u, y, v]), { m: 'mark', c: col, s: null, two: 1 });
        for (const v of [-l + 0.05, l - 0.07]) top([[-w + 0.02, v], [w - 0.02, v], [w - 0.02, v + 0.02], [-w + 0.02, v + 0.02]], tone(c, 0.45), 0.047); // prettier-ignore
        const flatOut = { poly: (P, q) => o.poly(P.map(([u, v, z]) => [-u, 0.047 + z, v]), { ...q, two: 1 }) };
        mot(flatOut, WHO[i], 0, -0.13, 0.24, 0, ['#fff1d6', tone(c, 0.35), DARK]);
        // Painted key numbers stay on the bars, even as they bounce.
        const rows = ['010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111'];
        top([[-0.064,0.04],[0.064,0.04],[0.064,0.22],[-0.064,0.22]], DARK, 0.048);
        for (let j = 0; j < 15; j++) if (rows[i][j] === '1') {
          const x = (j % 3 - 1.5) * 0.028, z = 0.2 - floor(j / 3) * 0.028;
          top([[x,z],[x + 0.029,z],[x + 0.029,z - 0.029],[x,z - 0.029]], '#fff8de', 0.05);
        }
      }, [barX(i), Y + 0.69, Z])); // prettier-ignore
      return { g, a: 0, v: 0, no: 0 };
    });
}
export function game(L, luck) {
  const { x: X, y: Y, z: Z } = PLACE, mine = (g) => (L.zones.things('music', g), g); // prettier-ignore
  const list = bars(L),
    // light on a bar that sounds
    glow = COL.map((c, i) => mine(L.put((o) => { const w = 0.158, l = 0.44 - i * 0.022; for (const [a, b, u, v] of [[-w, -l, w, -l + 0.026], [-w, l - 0.026, w, l], [-w, -l, -w + 0.026, l], [w - 0.026, -l, w, l]]) o.span([a, 0.05, b], [u, 0.062, v], { m: 'glow', c: '#fff6c8', s: null }); }, [barX(i), Y + 0.69, Z]))), // prettier-ignore
    stick = (c, c2) => (o) => (o.ball([0, 0.05, 0], 0.058, W(c, { seg: 12, rings: 8 })), o.rod([0, 0.06, 0], [0, 0.2, -0.62], 0.014, W(c2, { seg: 6 }))), // prettier-ignore
    teacher = mine(L.put((o) => (o.ball([0, 0.05, 0], 0.062, { m: 'glow', c: '#ffcf4a', s: null, seg: 12, rings: 8 }), o.rod([0, 0.06, 0], [0, 0.3, 0.6], 0.014, W('#fff1d6', { seg: 6 }))), [X, Y + 1.1, Z + 0.2])), // prettier-ignore
    own = mine(L.put(stick('#e8443f', '#fff1d6'), [X, Y + 0.95, Z - 0.1])),
    // one lamp for every note of the tune, and three small hearts of felt for the slips
    lamp = Array.from({ length: LONG.at(-1) }, (_, i) => [0, 1].map((on) => mine(L.put((o) => { o.lathe([0, 0, 0], [[0.05, 0], [0.045, 0.03]], W('#c98a3a', { seg: 10 })); o.ball([0, 0.075, 0], 0.05, on ? { m: 'glow', c: '#ffe27a', s: null, seg: 10, rings: 7 } : W('#5a4a78', { seg: 10, rings: 7 })); }, [X, Y + 0.86, Z + 0.52])))), // prettier-ignore
    felt = Array.from({ length: SLIPS }, (_, i) => mine(L.put((o) => o.in(0, 0, 0, PI, (q) => q.prism([[0, -0.075], [0.07, 0.005], [0.062, 0.05], [0.03, 0.062], [0, 0.036], [-0.03, 0.062], [-0.062, 0.05], [-0.07, 0.005]], -0.015, 0.015, W('#f2607a'))), [X - 0.98 - i * 0.17, Y + 0.95, Z + 0.5]))); // prettier-ignore
  let T = null, hush = 0, teach = { bar: 2, t: 9 }, no = 0; // prettier-ignore
  const show = (g, on) => g.scale.setScalar(on ? 1 : 0.0001);
  const hide = () => {
    for (const g of [teacher, own, ...lamp.flat(), ...felt, ...glow]) show(g, false);
    list.forEach((b, i) => {
      b.a = b.v = b.lit = b.no = 0;
      b.g.position.set(barX(i), Y + 0.69, Z);
    });
  };
  hide();
  // one bar at a time is lit: the last one
  const ring = (i) => (list.forEach((b, k) => (b.lit = k === i ? 0.34 : 0)), (list[i].v = -1.5), L.play('bar' + i, [barX(i), Y + 0.7, Z], 16, 1));
  /** the picture of T, whatever it is. Reads only what the count reads */
  const draw = (dt) => {
    if (!T) return;
    for (const [i, b] of list.entries()) {
      L.swing(b, dt, 300, 9);
      b.lit = max(0, (b.lit || 0) - dt);
      b.no = max(0, b.no - dt);
      b.g.position.y = Y + 0.69 + b.a * 0.4;
      b.g.position.x = barX(i) + (b.no > 0 ? sin(b.no * 60) * 0.012 : 0);
      show(glow[i], b.lit > 0);
    }
    show(teacher, T.state === 'show' && hush <= 0);
    show(own, T.state === 'play' || T.t - T.struck?.t < 0.2);

    hush = max(0, hush - dt);
    teach.t += dt;
    // golden: hovers over the bar it is about to strike, falls, and leaves when it is your turn
    const next = T.state === 'show' ? T.notes[min(T.shown, T.long - 1)] : teach.bar, away = T.state === 'play' && teach.t > 0.3, k = 1 - Math.exp(-dt * 16); // prettier-ignore
    const near = T.state === 'show' && T.wait < 0.3 ? next : teach.bar, fall = max(0, 1 - abs(teach.t - 0.02) / 0.1); // prettier-ignore
    teacher.position.x += (barX(near) - teacher.position.x) * k;
    teacher.position.y += ((away || T.over ? Y + 1.45 : Y + 0.94) - fall * 0.24 - teacher.position.y) * (fall > 0 ? 0.8 : k);
    if (fall > 0.5) teacher.position.set(barX(teach.bar), Y + 0.7, teacher.position.z);
    teacher.position.z = Z + 0.2;
    // yours: over the bars when it is your turn, else it waits a hand's breadth nearer to you
    const mineNow = T.state === 'play', s = T.struck, q = s ? T.t - s.t : 9, down = q < 0.07 ? 1 : max(0, 1 - (q - 0.07) / 0.1); // prettier-ignore
    no = max(0, no - dt);
    own.position.x = barX(0) - T.x * STEP + (no > 0 ? sin(no * 50) * 0.015 : 0);
    own.position.z += ((mineNow || down > 0 ? Z - 0.12 : Z - 0.4) - own.position.z) * k;
    if (down === 1) own.position.z = Z - 0.12;
    own.position.y = Y + 0.735 + (1 - down) * (mineNow ? 0.17 : 0.1);
    lamp.forEach(([off, on], i) => {
      const there = i < T.long, lit = T.state === 'play' ? i < T.right : hush > 0 ? i < T.done : i < T.shown; // prettier-ignore
      for (const g of [off, on]) g.position.x = X + ((T.long - 1) / 2 - i) * 0.2;
      show(off, there && !lit), show(on, there && lit);
    });
    felt.forEach((g, i) => show(g, i < SLIPS - T.slips));
  };
  L.game('met.tune', {
    at: [X, Y + 0.8, Z - 0.75],
    r: 1.4,
    title: 'Play It Back',
    words: 'Play It Back · copy the lights',
    practice: true,
    show: [X, Y + 1.2, Z],
    start(api) {
      T = new Tune(luck);
      hush = no = 0;
      let message = '', last = '';
      for (const b of list) b.lit = b.no = 0;
      const strikes = [],
        keys = numberKeys(api, BARS, i => strikes.push(i)),
        tap = tapPlane(api, Y + 0.74, (x, z) => {
          const i = Math.round((barX(0) - x) / STEP);
          if (i < 0 || i >= BARS || abs(z - Z) > 0.48) return false;
          strikes.push(i);
          return true;
        });
      api.move('Choose bar', '1–6 or A / D');
      api.goal('Copy four patterns · 3 hearts', 'Watch the gold mallet');
      api.score(0, '0/18');
      teach = { bar: T.notes[0], t: 9 };
      api.say(null);
      api.camera([X, Y + 2.12, Z - 1.28], [X, Y + 0.72, Z + 0.1], 46, 0.6);
      return {
        step(dt) {
          if (api.over) return;
          const direct = strikes.shift();
          const events = T.step(dt, direct == null ? api.hands : { bar: direct });
          for (const e of events) {
            if (e.what === 'show') (teach = { bar: e.bar, t: 0 }), ring(e.bar);
            else if (e.what === 'right') {
              ring(e.bar);
              api.score(T.points, T.points + '/18');
            } else if (e.what === 'wrong') ring(e.bar), (list[e.bar].no = 0.5), api.sound('late');
            else if (e.what === 'timeout') api.sound('late');
            else if (e.what === 'early') no = 0.25;
            else if (e.what === 'round') {
              hush = 0.58;
              T.done = LONG[T.round - 1];
              message = T.round === 2 ? 'New pattern · 5 notes' : 'One more note';
              api.sound('piece', { n: T.round });
            } else if (e.what === 'again') {
              hush = 0.56;
              T.done = T.right;
              message = 'Listen from note ' + (T.right + 1);
            } else {
              const won = e.what === 'won';
              api.done(won, T.points, won ? (T.slips ? 'All four patterns!' : 'Perfect · all 18 notes!') : 'Out of hearts · ' + T.round + ' of 4 patterns');
              return;
            }
          }
          const play = T.state === 'play', hearts = SLIPS - T.slips;
          api.say(play ? 'Strike' : null);
          const tip = hush > 0 ? message : play
            ? 'Play · ' + Math.ceil(T.remaining) + 's · ' + T.right + '/' + T.long + ' · ' + WHO[T.to]
            : no > 0 ? 'Wait for the red mallet' : T.shown
              ? 'Watch · ' + T.shown + '/' + T.long + ' · ' + WHO[teach.bar]
              : 'Watch the gold mallet';
          if (tip !== last) {
            last = tip;
            api.goal('Echo ' + (T.round + 1) + '/4 · ' + hearts + (hearts === 1 ? ' heart' : ' hearts'), tip);
          }
        },
        end() { keys(); tap(); T = null; hide(); },
      };
    },
  });
  L.each(draw);
}
/** six sounds, one for every bar */
export const barSounds = (sample = 'knock', gain = 0.42) => Object.fromEntries(NOTE.map((n, i) => ['bar' + i, { play: (k) => (k.sample(sample, gain, 0.95 * n), k.sample('bell', 0.05, 0.9 * n)) }])); // prettier-ignore
