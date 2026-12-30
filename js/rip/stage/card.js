// After the battle: what happened, what it brought, and what now. "Again" comes first.
//   const c = new Card({ result, rewards, seats, me, again, done, next, sound });  app.ui.append(c.root);  c.start();  c.update(dt)
import { BOND, FINISH } from '../words.js';
import { whole } from './who.js';
import { el, from } from '../../ui/el.js';
import { coin, capsule } from '../../ui/shapes.js';
import { shout } from '../../ui/shout.js';
import { move } from '../../ui/nav.js';
import { SLOTS, CORD } from '../words.js';
import { might, rise } from '../ui/wheel.js';
import { padPressed } from '../ui/pad.js';
/** what a thing is called by its kind: a part, the cord, or how a Lil Ripper looks */
const LOOKS = { pattern: 'Pattern', sticker: 'Sticker', finish: 'Finish', trail: 'Trail', topper: 'Topper' };
const slotName = (id) => [...SLOTS, CORD].find((s) => s.id === id)?.name || LOOKS[id] || '';
/** how each round ended: its number in the colour of who got it, and the word */
const run = (result, colours) =>
  el(
    'ol.run',
    {},
    result.finishes.map((f, i) =>
      el('li', { style: { '--c': colours[f.seat] } }, el('i', {}, i + 1), el('b', {}, FINISH[f.how]?.name || '')),
    ),
  );
/** health dealt against health lost, in points, and the reason that counted most */
const sum = ({ health, why }, colours, me) => {
  const n = [health.dealt, health.lost].map((v) => Math.round(v)),
    most = Math.max(...n, 1);
  return el(
    'div.hits',
    {},
    ['Damage', 'Taken'].map(
      (t, i) =>
      el('p', { style: { '--c': colours[i ? 1 - me : me] } }, el('span', {}, t), el('b', {}, n[i]), el('u', {}, el('i', { style: { width: (100 * n[i]) / most + '%' } }))), // prettier-ignore
    ),
    why && el('p.why', {}, why.line),
  );
};
export class Card {
  constructor({ result, rewards, seats, me, colours, again, done, next, sound = () => {} }) {
    this.t = 0;
    this.sound = sound;
    this.done = done;
    this.jobs = [];
    this.was = [];
    this.seeded = false;
    this.hold = {};
    const watch = me < 0,
      won = result.won,
      a = watch ? 0 : me,
      name = (i) => seats[i].ripper.name,
      p = result.points,
      W = result.winner;
    const head = watch ? name(W) : won ? 'Won' : 'Lost',
      line = watch ? `${whole(seats[W].person).name} wins` : `${name(a)} against ${name(1 - a)}`;
    const go = el('div.go', {}, again && el('button.hot.big', { onclick: () => this.pick(again) }, 'Again'), el('button' + (again ? '' : '.hot.big'), { onclick: () => this.pick(done) }, next || 'Done')); // prettier-ignore
    this.body = el('div.got');
    this.root = el(
      'div.bt-card' + (won || watch ? '.won' : '.lost'),
      { role: 'dialog', 'aria-label': head },
      from(shout(head, won || watch ? 'good' : 'bad')),
      el('p.score', {}, el('b', {}, `${p[a]} : ${p[1 - a]}`), el('span', {}, line)),
      run(result, colours),
      !watch && result.health && sum(result, colours, a),
      this.body,
      go,
    );
    if (rewards) this.rewards(rewards);
    this.key = (e) => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code]; // prettier-ignore
      if (d) {
        e.preventDefault();
        this.step(...d);
      } else if (/Enter|Space/.test(e.code) && this.t < 0.6)
        e.preventDefault(); // still mashing dash
      else if (e.code === 'Escape') this.pick(done);
    };
    addEventListener('keydown', this.key);
  }
  /** the share of the window it leaves free, from the top left corner: { w, h }. Also before anybody sees it. ui: where it is going to be */
  free(ui) {
    const was = this.root.isConnected;
    if (!was) ui.append(this.root);
    const r = this.root.getBoundingClientRect(),
      low = r.width > innerWidth * 0.97; // a tall window: it lies at the bottom, the paper two thirds high (stage.css)
    if (!was) this.root.remove();
    return low
      ? { w: 1, h: Math.max(0.2, Math.min(r.top / innerHeight, 0.34)) }
      : { w: Math.max(0.25, r.left / innerWidth), h: 1 };
  }
  step(dx, dy) {
    const was = document.activeElement;
    if (move(this.root, dx, dy) !== was) this.sound('tick');
  }
  pick(f) {
    if (this.t < 0.5 || this.gone) return;
    this.gone = true;
    this.sound('pick');
    f();
  }
  start() {
    this.root.querySelector('button').focus({ preventScroll: true });
  }
  /** at: seconds. from..to over `secs` */
  count(at, secs, from_, to, show, tick) {
    this.jobs.push({ at, secs, from: from_, to, show, tick, last: null });
  }
  rewards(r) {
    const n = el('b.n', {}, '0'),
      // what brought the most, besides the battle itself
      extra = (r.lines || []).slice(1).sort((a, b) => b.coins - a.coins).slice(0, 2),
      coins = el('div.line.coins', {}, from(coin()), n, extra.length > 0 && el('small', {}, ...extra.map((l) => el('span', {}, `${l.name} +${l.coins}`)))); // prettier-ignore
    this.body.append(coins);
    this.count(0.7, 0.8, 0, r.total ?? r.coins, (v) => (n.textContent = Math.round(v)), 'coin');
    let at = 1.5;
    if (r.bond && r.bond.to !== undefined) {
      const { from: f, to } = r.bond,
        // a new bond level makes it stronger: the number goes up when the bar arrives
        s = r.strength,
        up = s && s.to > s.from,
        wheel = up && might(s.from),
        lv = (v) => BOND.reduce((a, l, i) => (v >= l.at ? i : a), 0),
        bar = el('i'),
        name = el('b', {}, BOND[lv(f)].name),
        add = el('em', {}, to > f ? '+' + (to - f) : ''),
        row = el(
          'div.line.bond',
          {},
          from(capsule('pink', { open: lv(to) < 1 })),
          el('div', {}, el('span', {}, name, add), el('span.bar', {}, bar)),
          up && wheel,
        ),
        show = (v) => {
          const l = lv(v),
            a = BOND[l].at,
            b = BOND[l + 1]?.at ?? a + 1;
          bar.style.transform = `scaleX(${Math.min(1, (v - a) / (b - a) || (BOND[l + 1] ? 0 : 1))})`;
          if (name.textContent !== BOND[l].name) {
            name.textContent = BOND[l].name;
            row.classList.add('up');
            this.sound('open');
          }
        };
      show(f);
      this.body.append(row);
      this.count(at, 0.7, f, to, show);
      at += 0.8;
      if (up) this.jobs.push({ at, secs: 0.01, from: 0, to: 1, show: () => rise(wheel, s.from, s.to), once: 'equip' });
      const W = {
        special: 'Special',
        trait: 'Trait',
        signature: 'Full special',
        'signature+': 'Stronger full special',
      };
      for (const o of [].concat(r.bond.opened || [])) at = this.news(at, 'mint', W[o] || String(o.name || o), 'Bond');
    }
    if (r.dream) at = this.news(at, 'lilac', r.dream.line || 'Dream', 'Dream come true', r.dream.reward);
    if (r.told) at = this.news(at, 'lilac', r.told.line, r.told.last ? 'Make this dream come true and you’re family' : 'It told you its dream');
    for (const q of r.achievements || []) at = this.news(at, 'butter', q.name, q.line, q.reward);
    for (const q of r.unlocked || [])
      at = this.news(at, 'cobalt', q.name, [slotName(q.slot), 'Shop'].filter(Boolean).join('. '));
  }
  /** something opened: a slab that slams in. More than four become a number */
  news(at, role, name, line, money) {
    this.n = (this.n || 0) + 1;
    if (this.n > 4) {
      this.more ||= this.body.appendChild(el('p.more'));
      this.more.textContent = `+${this.n - 4} more`;
      return at;
    }
    const c = el('div.line.news', { style: { '--s': `var(--slab-${role})` } }, el('b', {}, name), el('small', {}, line || ''), typeof money === 'number' && el('span.money', {}, from(coin()), String(money))); // prettier-ignore
    if (role === 'cobalt') c.classList.add('pale');
    this.body.append(c);
    this.jobs.push({ at, secs: 0.01, from: 0, to: 1, show: () => c.classList.add('in'), once: 'open' });
    return at + 0.35;
  }
  update(dt, pads) {
    this.t += dt;
    for (const j of this.jobs) {
      if (this.t < j.at || j.done) continue;
      const k = Math.min(1, (this.t - j.at) / j.secs),
        v = j.from + (j.to - j.from) * (1 - (1 - k) ** 2);
      j.show(v);
      if (j.once) this.sound(j.once);
      if (j.tick && Math.round(v) !== j.last && this.t - (this.beep || 0) > 0.06) {
        j.last = Math.round(v);
        this.beep = this.t;
        this.sound(j.tick, { k });
      }
      if (k >= 1) j.done = true;
    }
    for (const g of pads) {
      const b = g.buttons.map((_, i) => padPressed(g, i));
      if (!this.seeded) {
        this.seeded = true;
        this.was = b;
        break;
      }
      const hit = (i) => b[i] && !this.was[i],
        [x = 0, y = 0] = g.axes,
        d = b[13] || y > 0.55 ? 1 : b[12] || y < -0.55 ? -1 : 0,
        e = b[15] || x > 0.55 ? 1 : b[14] || x < -0.55 ? -1 : 0;
      if ((d || e) && !this.pushed) this.step(d ? 0 : e, d);
      this.pushed = d || e;
      if (hit(0)) document.activeElement?.click?.();
      else if (hit(1)) this.pick(this.done);
      this.was = b;
      break;
    }
  }
  dispose() {
    removeEventListener('keydown', this.key);
    this.root.remove();
  }
}
