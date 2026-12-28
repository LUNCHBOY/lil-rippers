// The same for thumbs. Lower left a stick: it is where the thumb comes down, and rests in the corner until then. Lower right Dash, large, Guard
// beside it, above them the moves that are open. Dim: not now. It fills up: it has to wait, or it still needs heat. Bright: ready. Yellow: pressed.
// These are pictures: input.js asks hit() what a finger has touched, so a finger can slide from Dash to Guard and none is lost to the page.
//   const t = new Thumbs(me, bond level, own);   own: what this person's own move is called  t.root;  t.update(battle, hands)
//   t.hit(x, y)     the verb under a finger, '' next to all of them
//   t.side          how much of the width they take on each side, in pixels. 0 while they are not there
import { PHASE } from '../words.js';
import { el } from '../../ui/el.js';
import { draw } from '../../ui/glyphs.js';
import { T } from '../../tuning.js';
import { can } from './keys.js';
import { Heat, SMALL } from './heat.js';
const WORD = { main: 'Dash', guard: 'Block', special: 'Special', shout: '' },
  NEAR = 12; // a finger may miss by so much, px
let kept = false; // there is a page of ours to go back to
/** While somebody battles: who swipes back gets back() and not the page before. Returns what ends it. That the page does not scroll or zoom, and
 *  always lies sideways, is ui's: base.css, frame.js */
export function still(back) {
  const keep = () => {
      if (kept) return;
      kept = true;
      history.pushState(history.state, '');
    },
    down = (e) => e.pointerType !== 'mouse' && keep(),
    pop = () => {
      kept = false;
      keep();
      back();
    };
  addEventListener('pointerdown', down);
  addEventListener('popstate', pop);
  return () => {
    removeEventListener('pointerdown', down);
    removeEventListener('popstate', pop);
  };
}
// back once more, outside a battle: from then on there is none
globalThis.addEventListener?.('popstate', () => (kept = false));
export class Thumbs {
  constructor(me, bond, own) {
    this.me = me;
    this.side = 0;
    this.on = false;
    this.all = Object.keys(WORD)
      .filter((verb) => verb !== 'special' || bond >= SMALL)
      .map((verb) => {
        // the heat of the special stands over it, so it does not fill up itself
        const level = verb === 'special' ? null : el('i');
        return { verb, level, node: el('div.t-' + verb, {}, level, el('b', {}, WORD[verb] || own)), on: false, down: false, big: false, spent: false, w: -1, x: 0, y: 0, rx: 0, ry: 0 }; // prettier-ignore
      });
    this.heat = bond >= SMALL ? new Heat(bond) : null;
    this.base = el('u');
    this.nub = el('s');
    // the lesson: a finger that shows how
    this.show = el('em', { html: draw('<kbd>Space</kbd>Hold', 'touch').replace(/Hold$/, '') });
    this.stick = el('div.stick', {}, this.base, this.nub, this.show);
    const of = (v) => this.all.find((q) => q.verb === v)?.node;
    this.root = el('div.thumbs', { 'aria-hidden': 'true' }, this.stick, el('div.up', {}, of('shout'), this.heat?.root, of('special'), of('main')), of('guard')); // prettier-ignore
    this.stale = true;
    this.bx = this.by = this.nx = this.ny = NaN;
    this.gdx = this.gdy = '';
    this.resize = () => (this.stale = true);
    addEventListener('resize', this.resize);
  }
  /** where they are, only when that may have changed: a finger must not wait for the page to be laid out */
  measure() {
    if (!this.root.isConnected || !this.root.offsetWidth) return;
    this.stale = false;
    let left = innerWidth;
    for (const q of this.all) {
      const r = q.node.getBoundingClientRect();
      q.x = (r.left + r.right) / 2;
      q.y = (r.top + r.bottom) / 2;
      q.rx = r.width / 2;
      q.ry = r.height / 2;
      if (q.verb !== 'guard') left = Math.min(left, r.left);
    }
    const s = this.base.getBoundingClientRect();
    this.home = { x: (s.left + s.right) / 2, y: (s.top + s.bottom) / 2 };
    this.side = Math.max(innerWidth - left, s.right - 4);
  }
  hit(x, y) {
    let best = '',
      least = NEAR;
    for (const q of this.all) {
      const d = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.rx), Math.max(0, Math.abs(y - q.y) - q.ry));
      if (d < least) (least = d), (best = q.verb);
    }
    return best;
  }
  update(b, hands) {
    // after a round there is nothing to press: the place is for the reason (hud.js)
    const on =
      hands.device === 'touch' && b.phase >= PHASE.RIP && b.phase <= PHASE.FIGHT && !!b.rippers[this.me].ripped;
    if (on !== this.on) this.root.classList.toggle('on', (this.on = on));
    if (hands.device !== 'touch') return void (this.side = 0);
    if (this.stale) this.measure();
    const r = b.rippers[this.me],
      fight = b.phase === PHASE.FIGHT,
      off = fight && (r.guardT > 0 || r.open > 3 || r.stun > 3);
    // no hands: all of it steps back
    if (off !== this.off) this.root.classList.toggle('none', (this.off = off));
    this.heat?.update(r.heat);
    for (const q of this.all) {
      const v = q.verb,
        ready = b.freeze && fight ? q.on : can(b, this.me, v === 'main' ? 'dash' : v),
        down = hands.shows(v),
        full = !fight ? 1 : v === 'main' ? 1 - r.dashCd / T.ripVerb.dashCd : v === 'guard' ? 1 - r.guardCd / T.ripVerb.guardCd : 1, // prettier-ignore
        w = Math.floor(Math.max(0, Math.min(1, full)) * 32) / 32;
      if (ready !== q.on) q.node.classList.toggle('on', (q.on = ready));
      // it waits, and then it is ready: that is seen from the corner of an eye
      if (v === 'main' && fight && w < 1 !== q.wait) q.node.classList.toggle('wait', (q.wait = w < 1));
      if (down !== q.down) q.node.classList.toggle('down', (q.down = down));
      if (q.level && w !== q.w) q.level.style.transform = `scaleY(${(q.w = w)})`;
      if (v === 'special') {
        const big = b.freeze && fight ? q.big : can(b, this.me, 'full');
        if (big !== q.big) q.node.classList.toggle('big', (q.big = big));
      } else if (v === 'shout' && !!r.shouted !== q.spent) q.node.classList.toggle('spent', (q.spent = !!r.shouted));
    }
    const steers = can(b, this.me, 'lean');
    if (steers !== this.steers) this.stick.classList.toggle('on', (this.steers = steers));
    // the stick: under the thumb, or at home
    const f = hands.thumb;
    if (!this.home) return;
    if (!f) {
      if (this.held) {
        this.held = false;
        this.bx = this.by = this.nx = this.ny = NaN;
        this.base.style.transform = this.nub.style.transform = '';
        this.stick.classList.remove('down');
      }
      return;
    }
    if (!this.held) (this.held = true), this.stick.classList.add('down');
    const x = f.x - this.home.x,
      y = f.y - this.home.y,
      nx = x + f.dx,
      ny = y - f.dy;
    if (x !== this.bx || y !== this.by) {
      this.bx = x;
      this.by = y;
      this.base.style.transform = `translate(${x}px,${y}px)`;
    }
    if (nx !== this.nx || ny !== this.ny) {
      this.nx = nx;
      this.ny = ny;
      this.nub.style.transform = `translate(${nx}px,${ny}px)`;
    }
  }
  /** the lesson points at one of them, '' none. x, y: which way to push, on the glass */
  glow(verb, x = 0, y = 0) {
    if (verb !== this.lit) {
      this.lit = verb;
      for (const q of this.all) q.node.classList.toggle('glow', q.verb === (verb === 'dash' ? 'main' : verb));
      this.stick.classList.toggle('glow', verb === 'lean');
    }
    if (verb !== 'lean') return;
    const dx = (x * 38).toFixed(0) + 'px',
      dy = (y * 38).toFixed(0) + 'px';
    if (dx !== this.gdx) this.stick.style.setProperty('--dx', (this.gdx = dx));
    if (dy !== this.gdy) this.stick.style.setProperty('--dy', (this.gdy = dy));
  }
  dispose() {
    removeEventListener('resize', this.resize);
  }
}
