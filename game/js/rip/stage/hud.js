// What you read during a battle. Health in the lower corners, large, yours always on the left. In the top left corner the keys (keys.js). A hint
// Under it the spin that is left: it flashes before it runs out. A hint
// at the bottom only where a key alone does not explain it: the rip, and what comes next before a fight.
//
//   const h = new Hud({ seats, left, colours, me, learned });  app.ui.append(h.root)
//   h.update(battle, hands, busy, dt)     every frame. It only touches what has changed
//   h.health(seat, out)          { now, was }: what is left, and where the white rest of the last hit ends. The rings on the floor show the same
//   h.used(verb)                 you have done it: its hint goes after a few times
//   h.show(on)                   out of the way during close-ups
//   h.why(line, won)             after a round: the reason, one line. '' takes it away
//   h.teach(lesson, battle, x, y)     the lesson (lesson.js), every frame. x, y: the way from yours to the other one, on the glass, one long
import { PHASE, TO_WIN, bondLevel } from '../words.js';
import { whole, moveOf } from './who.js';
import { part } from '../parts/catalogue.js';
import { el } from '../../ui/el.js';
import { draw } from '../../ui/glyphs.js';
import { SHOW } from './input.js';
import { Keys } from './keys.js';
import { Heat, SMALL, FULL } from './heat.js';
import { Thumbs } from './thumbs.js';
import { STEPS } from './lesson.js';
import { left as points } from '../fx/numbers.js';
import { T, define } from '../../tuning.js';
define('ripHud', 'Health on the screen', {
  wait: [0.45, 0, 2, 'What was lost stays white for', 's'],
  run: [1.5, 0.2, 6, 'Then it runs out', '/s'],
  low: [0.3, 0, 1, 'Blinks below'],
  tired: [0.42, 0, 1, 'The spin under it flashes below'],
}); // prettier-ignore
const HEART =
  '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 2.6 11.6A5.9 5.9 0 0 1 11 3.3L12 4.4 13 3.3A5.9 5.9 0 0 1 21.4 11.6Z"/></svg>';
const SPIN =
  '<svg viewBox="0 0 24 22" aria-hidden="true"><g class="o"><path d="M19 7A8.5 8 0 1 0 20 14" fill="none"/><path d="M22.5 2.5 21 10 14.5 6.5Z"/></g><path d="M19 7A8.5 8 0 1 0 20 14" fill="none"/><path d="M22.5 2.5 21 10 14.5 6.5Z" stroke-width="1"/></svg>';
const TELL = ['lean', 'dash'];
// the lesson: what to do, what is said when it was done, and for the hold what is said in between
const DO = {
  push: ['lean', 'Steer into them', 'Good hit'],
  hold: ['lean', 'Now hold it in', 'Scraping slows you down', 'It scrapes: let go'],
  guard: ['guard', 'Block when they dash at you', 'Blocked'],
  dash: ['dash', 'Dash into them', 'Now for real'],
};
const ENOUGH = { aim: 3, lean: 3, main: 3, dash: 4, guard: 4, special: 2, sig: 1, shout: 1 };
const key = (verb, device, hold) => {
  const pad = device === 'pad',
    k = device === 'mouse' && verb === 'main' ? 'Click' : SHOW[verb === 'sig' ? 'special' : verb][+pad];
  // a finger that stays down is drawn differently, and that takes the word behind it
  if (hold && device === 'touch') return draw(`<kbd>${k}</kbd>Hold`, device).replace(/Hold$/, '');
  return draw(`<kbd>${k}</kbd>`, pad || device === 'touch' ? device : 'keys');
};
class Side {
  constructor(seat, i, colour, right, mine, own) {
    this.i = i;
    this.mine = mine;
    this.right = right;
    const r = seat.ripper,
      who = whole(seat.person),
      core = part('core', r.core),
      lv = bondLevel(r.bond);
    this.moves = [
      ['special', lv >= SMALL && core?.special?.name],
      ['sig', lv >= FULL && core?.signature?.name],
      ['shout', own],
    ]
      .filter((m) => m[1])
      .map(([id, name]) => {
        const k = el('span.key'),
          node = el('li.m-' + id, {}, k, el('b', {}, name));
        return { id, name, node, k, on: null };
      });
    this.pips = Array.from({ length: TO_WIN }, () => el('i'));
    this.fill = el('i');
    this.lost = el('u');
    this.num = el('b');
    this.rest = el('i');
    this.heat = new Heat(lv);
    this.root = el(
      'section.sd' + (right ? '.r' : '.l'),
      { style: { '--c': colour }, 'aria-label': `${r.name}, ${seat.name || who.name}` },
      el('div.who', {}, el('b.nm', {}, r.name), el('small', {}, seat.name || who.name), el('span.pips', {}, this.pips)),
      (this.bar = el('div.hp', {}, this.lost, this.fill, el('span', {}, el('s', { html: HEART }), this.num))),
      // how fast it still spins. Empty: it falls over
      el('div.sp', {}, this.rest, el('s', { html: SPIN })),
      this.heat.root,
      el(
        'ul.mv',
        {},
        this.moves.map((m) => m.node),
      ),
    );
    this.v = {};
    this.now = this.was = 1;
    this.wait = 0;
  }
  set(k, v, f) {
    if (this.v[k] === v) return;
    this.v[k] = v;
    f(v);
  }
  /** keyless: the keys are shown somewhere else */
  update(b, device, keyless, dt) {
    const r = b.rippers[this.i],
      off = b.phase < PHASE.FIGHT && !r.ripped,
      s = off ? 1 : Math.max(0, r.whole),
      Q = T.ripHud;
    // a hit takes its piece at once. The piece stays white for a moment, then it runs out
    if (s < this.now - 0.004) {
      this.wait = Q.wait;
      if (this.now - s > 0.03) this.jolt(this.now - s);
    }
    this.now = s;
    if (off || s >= this.was) this.was = s;
    else if (!b.freeze && (this.wait -= dt) <= 0) this.was = Math.max(s, this.was - Q.run * dt);
    this.set('hp', Math.round(s * 400) / 400, (v) => (this.fill.style.transform = `scaleX(${v})`));
    this.set('was', Math.round(this.was * 400) / 400, (v) => (this.lost.style.transform = `scaleX(${v})`));
    // in points. A heavy one has more of them, and a longer bar
    const max = b.kits[this.i].hp;
    this.set('max', max, (v) => this.bar.style.setProperty('--hp', v / 100));
    this.set('num', points(s * max), (v) => (this.num.textContent = v));
    // empty until it is let go: a good rip is seen here first
    const spin = off ? 0 : Math.max(0, r.spin);
    this.set('spin', Math.round(spin * 200) / 200, (v) => (this.rest.style.transform = `scaleX(${v})`));
    this.set('tired', !off && r.alive && b.phase === PHASE.FIGHT && spin < Q.tired, (v) => this.root.classList.toggle('tired', v));
    this.heat.update(r.heat);
    const low = !off && s < Q.low && s > 0 && b.phase === PHASE.FIGHT;
    this.set('low', low, (v) => this.root.classList.toggle('low', v));
    const p = b.points[this.i];
    this.set('p', p, (v) => this.pips.forEach((q, i) => q.classList.toggle('on', i < v)));
    if (this.mine) {
      // over the button, or in the list of keys, is where yours is read
      this.set('told', keyless, (v) => this.root.classList.toggle('told', v));
      this.set('device', keyless ? '' : device, (d) => this.moves.forEach((m) => (m.k.innerHTML = d && key(m.id, d))));
    }
    const live = b.phase === PHASE.FIGHT;
    for (const m of this.moves) {
      // one button: the full one, or the small one
      const on = live && (m.id === 'shout' ? b.can(this.i, 3) : m.id === 'sig' ? b.can(this.i, 2) : b.can(this.i, 1) && !b.can(this.i, 2)); // prettier-ignore
      if (on !== m.on) m.node.classList.toggle('on', (m.on = on));
      if (m.id === 'shout') this.set('spent', !!r.shouted, (v) => m.node.classList.toggle('spent', v));
    }
  }
  /** the bar feels it too */
  jolt(k) {
    if (this.calm) return;
    const d = (this.right ? 1 : -1) * Math.min(1, k / 0.3);
    this.bar.animate?.([{ transform: `translate(${d * 0.5}rem,${Math.abs(d) * 0.35}rem) rotate(${d * 0.8}deg)` }, { transform: `translate(${d * -0.22}rem,0)`, offset: 0.45 }, { transform: 'none' }], { duration: 170 + 130 * Math.abs(d), easing: 'ease-out' }); // prettier-ignore
  }
}
export class Hud {
  constructor({
    seats,
    left = 0,
    colours,
    me,
    learned = {},
    title = '',
    ground = null,
    keys = true,
    calm = false,
    pause,
    lesson = null,
    skip,
    own = [], // what each one's own move is called
  }) {
    this.me = me;
    this.known = learned;
    this.did = new Set(); // in this round
    const right = 1 - left,
      bond = me >= 0 ? bondLevel(seats[me].ripper.bond) : 0,
      name = (i) => own[i] || moveOf(seats[i].person);
    this.own = me >= 0 ? name(me) : '';
    this.sides = [
      new Side(seats[left], left, colours[left], false, me === left, name(left)),
      new Side(seats[right], right, colours[right], true, me === right, name(right)),
    ];
    for (const s of this.sides) s.calm = calm;
    this.bySeat = left ? [this.sides[1], this.sides[0]] : this.sides;
    this.keys = me >= 0 && keys ? new Keys(me, bond, this.own) : null;
    this.thumbs = me >= 0 ? new Thumbs(me, bond, this.own) : null;
    // whoever has no Escape key
    this.stop = el('button.stop', { 'aria-label': 'Pause', onclick: () => pause?.() });
    this.hint = el('p.hint', { 'aria-live': 'polite' });
    this.told = el('p.why', { 'aria-live': 'polite' });
    this.lesson = lesson;
    if (lesson)
      this.les = el(
        'div.les',
        { 'aria-live': 'polite' },
        (this.lesK = el('span.k')),
        (this.lesT = el('b')),
        el('span.dots', {}, (this.dots = STEPS.map(() => el('i')))),
      );
    // beside the pause, where a thumb does not come by itself
    if (lesson) this.skip = el('button.skip', { onclick: () => skip?.() }, 'Skip');
    this.root = el(
      'div.bt' + (lesson ? '.lesson' : ''),
      {},
      this.sides.map((s) => s.root),
      this.keys?.root,
      this.thumbs?.root,
      this.stop,
      me >= 0 && this.hint,
      me >= 0 && this.told,
      this.les,
      this.skip,
    );
    if (title) this.root.append((this.title = el('p.ttl', {}, title)));
    // where they battle, once, before the first rip: its name and what the ground does
    if (ground)
      this.root.append((this.ground = el('p.gnd', {}, el('b', {}, ground.name), el('span', {}, ground.line))));
    this.look = 0;
    this.said = '';
    this.shown = 0; // for how many pictures there was one in this fight
  }
  dispose() {
    this.keys?.dispose();
    this.thumbs?.dispose();
  }
  /** where the keys end, for whoever draws below them: --ctl, in pixels from the top. 0: no keys there */
  set(edge) {
    if (edge === this.edge) return;
    this.edge = edge;
    this.root.style.setProperty('--ctl', edge + 'px');
  }
  used(verb) {
    this.did.add(verb);
    this.known[verb] = (this.known[verb] || 0) + 1;
    if (verb === this.said) this.gone = true;
  }
  needs(verb) {
    return !!this.lesson || (this.known[verb] || 0) < ENOUGH[verb];
  }
  show(on) {
    this.root.classList.toggle('off', !on);
  }
  why(line, won) {
    if (line === (this.reason || '')) return;
    this.reason = line;
    if (line) (this.told.textContent = line), this.told.classList.toggle('won', !!won);
    this.told.classList.toggle('on', !!line);
  }
  teach(l, b, device, x, y) {
    const on = !!l.step && l.step !== 'done' && b.phase === PHASE.FIGHT && !(l.said && b.freeze > 0), // a hit close up has the picture
      q = DO[l.step],
      hot = l.step === 'hold' && l.now,
      id = on ? l.step + !!l.said + hot + device : '';
    if (id !== this.lesId) {
      this.lesId = id;
      this.les.classList.toggle('on', on);
      if (on) {
        this.les.classList.toggle('good', !!l.said);
        this.les.classList.toggle('hot', hot);
        // fingers see the button itself glow, and a finger on the stick
        this.lesK.innerHTML = l.said || hot || device === 'touch' ? '' : key(q[0] === 'dash' ? 'main' : q[0], device);
        this.lesT.textContent = q[l.said ? 2 : hot ? 3 : 1];
        this.dots.forEach((d, i) => d.classList.toggle('on', i < l.n + (l.said ? 1 : 0)));
      }
    }
    if (l.now !== this.lesNow) this.les.classList.toggle('now', (this.lesNow = l.now));
    // what has its moment glows when it is there, the others until it was done
    const verb = !on || l.said || hot || ((l.step === 'guard' || l.step === 'push') && !l.now) ? '' : q[0];
    this.keys?.glow(verb);
    this.thumbs?.glow(verb, x, y);
  }
  /** discs: [.., { x, y, r, on }] in pixels, the first two are the Lil Rippers. After them the buttons nothing may lie on */
  keep(discs) {
    if (discs.length < 4 || this.kept !== innerWidth + this.touch) {
      this.kept = innerWidth + this.touch;
      discs.length = 2;
      for (const n of [this.stop, this.thumbs?.all.find((q) => q.verb === 'main')?.node]) {
        const r = n?.getBoundingClientRect();
        discs.push({
          x: r ? (r.left + r.right) / 2 : 0,
          y: r ? (r.top + r.bottom) / 2 : 0,
          r: r ? r.width / 2 + 4 : 0,
          on: !!r?.width,
        });
      }
    }
  }
  /** faces across the picture: nothing small lies on them. Thumbs keep the stick, Dash and Block */
  faced(on) {
    if (on !== this.face) this.root.classList.toggle('faced', (this.face = on));
  }
  /** the stick, in the colour of the arrow: 'best' (the hard edge is on them), 'hot' (it drags on the floor) or '' */
  feel(how) {
    if (how === this.felt) return;
    this.felt = how;
    for (const n of [this.thumbs?.stick, this.keys?.steer])
      for (const k of ['best', 'hot']) n?.classList.toggle(k, how === k);
  }
  health(seat, out) {
    const s = this.bySeat[seat];
    out.now = s.now;
    out.was = s.was;
    out.low = !!s.v.low;
    return out;
  }
  /** one thing at a time, and only what can be done now. told: the keys are on the screen anyway, so only what they cannot say */
  next(b, told) {
    if (this.me < 0) return '';
    const r = b.rippers[this.me];
    if (this.touch && b.phase <= PHASE.RIP) {
      // there is no key to look at: said until the first good one
      if (r.ripped || (this.known.main && !this.lesson)) return '';
      return r.pull > 0 ? 'drag' : 'touch';
    }
    if (b.phase <= PHASE.RIP && (this.needs('aim') || this.needs('main'))) {
      if (r.ripped) return '';
      if (r.pull > 0) return this.needs('main') ? 'let' : '';
      // aim first, but only while there is time left to pull the whole cord
      const cord = b.count / (b.kits[this.me].cord.rate * T.ripCord.count),
        time = b.phase < PHASE.RIP || b.phaseT < Math.max(15, b.beat - cord - 45);
      if (!told && time && this.needs('aim') && !this.did.has('aim')) return 'aim';
      return this.needs('main') ? 'hold' : '';
    }
    // a fight is over in ten seconds: what comes next is told before it, while there is time to read
    if (this.lesson) return '';
    if (b.phase < PHASE.FIGHT) return (!told && TELL.find((v) => this.needs(v))) || '';
    if (b.phase !== PHASE.FIGHT || b.freeze)
      return this.said && b.phase === PHASE.FIGHT ? this.said : '';
    if (!told) {
      if (this.needs('sig') && b.can(this.me, 2)) return 'sig';
      if (this.needs('special') && b.can(this.me, 1)) return 'special';
      if (this.needs('lean')) return 'lean';
      if (this.needs('dash')) return 'dash';
    }
    if (!told && this.needs('shout') && b.points[1 - this.me] > 0 && b.can(this.me, 3)) return 'shout';
    return '';
  }
  /** busy: a face or a strip is on. One big thing at a time */
  update(b, hands, busy, dt = 1 / 60) {
    const { device } = hands,
      touch = device === 'touch',
      told = !!this.keys || touch;
    if (touch !== this.touch) {
      this.root.classList.toggle('touch', (this.touch = touch));
      this.bars = 0;
    }
    if (this.keys) this.keys.update(b, hands);
    this.thumbs?.update(b, hands);
    // on a telephone the health is at the top, where the keys are otherwise: the faces hang below it
    if (touch && (!this.bars || this.wide !== innerWidth)) {
      this.wide = innerWidth;
      const q = this.sides[0].root;
      this.bars = Math.round(q.offsetTop + q.offsetHeight) || 0;
    }
    this.set(touch ? this.bars : this.keys ? this.keys.edge : 0);
    for (const s of this.sides) s.update(b, device, told, dt);
    const early = b.phase < PHASE.FIGHT;
    if (this.title) this.title.style.visibility = busy ? 'hidden' : '';
    if (this.title && early !== this.early) this.title.classList.toggle('on', (this.early = early));
    if (this.ground && this.look >= 0) {
      // gone well before anybody lets go, and at once, without fading, when something else wants the picture
      const on = b.phase < PHASE.RIP || (b.phase === PHASE.RIP && b.phaseT < b.beat * 0.55);
      if (++this.look === 6) this.ground.classList.add('on');
      if (busy || b.phase > PHASE.RIP) this.ground.remove(), (this.look = -1);
      else if (!on) this.ground.classList.remove('on');
    }
    if (this.me < 0) return;
    // one at a time, and long enough to be read. Only the cord does not wait
    this.age = (this.age || 0) + 1;
    // nobody reads in sudden death, and never two lines at a time
    let n = b.bag.sudden || b.bag.lock || this.reason || (this.lesson && b.phase >= PHASE.FIGHT) ? '' : this.next(b, told);
    if (
      n !== this.said &&
      this.said &&
      this.age < 100 &&
      b.phase === PHASE.FIGHT &&
      !this.gone &&
      !b.bag.sudden
    )
      n = this.said;
    if (n !== this.said)
      (this.age = 0), (this.gone = false);
    // one a fight, for as long as it takes to read, and then it is quiet
    if (b.phase < PHASE.FIGHT) this.shown = 0;
    else if (n && b.phase === PHASE.FIGHT && ++this.shown > 150) n = '';
    const id = n && n + device;
    if (n === this.said && id === this.id) return;
    this.said = n;
    this.id = id;
    const W = { touch: ['main', 'Hold anywhere'], drag: ['main', 'Drag to aim, let go when the rings meet'], aim: ['aim', 'Aim'], hold: ['main', 'Hold'], let: ['main', 'Let go when the rings meet'], lean: ['lean', 'Steer into them'], dash: ['main', 'Dash'], special: ['special', 'Special'], sig: ['sig', 'Full special'], shout: ['shout', this.own + ', once a match'] }; // prettier-ignore
    this.hint.classList.toggle('on', !!n);
    // a mouse aims by being moved: there is no button to show
    this.hint.classList.toggle('drag', n === 'drag');
    if (n) this.hint.innerHTML = n === 'aim' && device === 'mouse' ? '<span>Aim with the mouse</span>' : key(W[n][0], device, n === 'hold' || n === 'let' || n === 'touch' || n === 'drag') + `<span>${W[n][1]}</span>`; // prettier-ignore
  }
}
