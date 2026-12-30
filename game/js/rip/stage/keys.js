// The keys, in the top left corner, for as long as the battle lasts: what there is to do and which key does it. Dim: not now. Bright: ready.
// While dash or guard have to wait their key fills up again. It answers when it is pressed. Before the rip there are only two: aim and pull.
// Special carries two chunks of heat (heat.js): one full, the small one is ready, both, the full one. own: what this person's own move is called.
//   const k = new Keys(me, bond level, own);  k.root;  k.update(battle, hands)
//   k.edge     where it ends, in pixels from the top. 0 while it is not there (fingers have no keys)
import { PHASE } from '../words.js';
import { el } from '../../ui/el.js';
import { draw } from '../../ui/glyphs.js';
import { T } from '../../tuning.js';
import { SHOW } from './input.js';
import { currentPadKind } from '../ui/pad.js';
import { Heat, LOCK, SMALL } from './heat.js';
const WORD = { aim: 'Aim', main: 'Pull', lean: 'Steer', dash: 'Dash', guard: 'Block', special: 'Special' }, // prettier-ignore
  BEFORE = ['aim', 'main'],
  FIGHT = ['lean', 'dash', 'guard', 'special', 'shout'];
/** can seat `me` do that now? */
export function can(b, me, verb) {
  const r = b.rippers[me];
  if (b.phase !== PHASE.FIGHT || !r.alive) return false;
  if (b.bag.lock) return verb === 'dash';
  // dazed, held by the other one, blocking, or helpless after a block that met nothing: no hands. While it dashes the stick only does less
  const steers = r.stun < 4 && !r.hold && !r.stuck && !r.tuck && !r.guardT && r.open < 4,
    free = steers && !r.rush && !r.float;
  if (verb === 'lean') return steers;
  if (verb === 'dash') return free && !r.dashCd;
  if (verb === 'guard') return free && !r.guardCd;
  return b.can(me, verb === 'special' ? 1 : verb === 'full' ? 2 : 3);
}
/** a mouse has no keys for these: its own picture, the button that counts painted */
const mouse = (verb) =>
  verb === 'aim' || verb === 'lean'
    ? '<kbd class="k">Mouse</kbd>'
    : verb === 'guard'
      ? `<span class="flip">${draw('<kbd>Click</kbd>')}</span>`
      : verb === 'main' || verb === 'dash'
        ? draw('<kbd>Click</kbd>')
        : '';
export const glyph = (verb, device) =>
  (device === 'mouse' && mouse(verb)) ||
  draw(`<kbd>${SHOW[verb === 'dash' ? 'main' : verb][+(device === 'pad')]}</kbd>`, device === 'pad' ? 'pad' : 'keys');
export class Keys {
  constructor(me, bond, own) {
    this.me = me;
    this.edge = 0;
    const make = (list) =>
      list.map((verb) => {
        const k = el('span.k'),
          shut = verb === 'special' && bond < SMALL,
          heat = verb === 'special' && !shut ? (this.heat = new Heat(bond)) : null,
          node = el('li.k-' + verb, {}, heat?.root, k, el('b', {}, verb === 'shout' ? own : WORD[verb], shut && el('i', { html: LOCK }))); // prettier-ignore
        return { verb, k, node, shut, on: false, down: false, big: false, spent: false };
      });
    this.before = make(BEFORE);
    this.fight = make(FIGHT);
    this.all = [...this.before, ...this.fight];
    this.steer = this.fight[0].node;
    this.lists = [
      el('ul.pre', {}, this.before.map((q) => q.node)), // prettier-ignore
      el('ul', {}, this.fight.map((q) => q.node)), // prettier-ignore
    ];
    this.root = el('div.keys', { role: 'group', 'aria-label': 'Controls' }, this.lists);
    this.resize = () => (this.stale = true);
    addEventListener('resize', this.resize);
  }
  update(b, hands) {
    const { device } = hands,
      padKind = device === 'pad' ? currentPadKind() : '',
      touch = device === 'touch',
      early = b.phase <= PHASE.RIP && !b.rippers[this.me].ripped,
      r = b.rippers[this.me];
    if (device !== this.device || padKind !== this.padKind) {
      this.device = device;
      this.padKind = padKind;
      if (!touch) for (const q of this.all) q.k.innerHTML = glyph(q.verb, device);
      this.root.hidden = touch;
      this.root.className = 'keys ' + device;
      this.stale = true;
    }
    if (early !== this.early) {
      this.early = early;
      this.lists[0].hidden = !early;
      this.lists[1].hidden = early;
      this.stale = true;
    }
    if (touch) return void (this.edge = 0);
    // measured only when something about it has changed. It is in the document from the second picture on
    if (this.stale && this.root.isConnected) {
      this.stale = false;
      this.edge = Math.round(this.root.offsetTop + this.root.offsetHeight);
    }
    if (!early) this.heat?.update(r.heat);
    // no hands: all of it steps back
    const off = b.phase === PHASE.FIGHT && (r.guardT > 0 || r.open > 3 || r.stun > 3);
    if (off !== this.off) this.lists[1].classList.toggle('none', (this.off = off));
    for (const q of early ? this.before : this.fight) {
      const down = hands.shows(q.verb === 'aim' ? 'lean' : q.verb === 'dash' ? 'main' : q.verb),
        // while time stands still nothing changes
        on = b.freeze && b.phase === PHASE.FIGHT ? q.on : !q.shut && (early ? !r.ripped : can(b, this.me, q.verb));
      const cd =
          q.verb === 'dash' ? r.dashCd / T.ripVerb.dashCd : q.verb === 'guard' ? r.guardCd / T.ripVerb.guardCd : 0,
        wait = early || b.phase !== PHASE.FIGHT ? 0 : Math.ceil(Math.min(1, cd) * 24) / 24;
      if (wait !== q.wait) q.k.style.setProperty('--w', (q.wait = wait));
      if (on !== q.on) q.node.classList.toggle('on', (q.on = on));
      if (down !== q.down) q.node.classList.toggle('down', (q.down = down));
      if (q.verb === 'special') {
        const big = b.freeze && b.phase === PHASE.FIGHT ? q.big : can(b, this.me, 'full');
        if (big !== q.big) q.node.classList.toggle('big', (q.big = big));
      } else if (q.verb === 'shout' && !!r.shouted !== q.spent)
        q.node.classList.toggle('spent', (q.spent = !!r.shouted));
    }
  }
  /** the lesson points at one of them. '' none */
  glow(verb) {
    if (verb === this.lit) return;
    this.lit = verb;
    for (const q of this.all) q.node.classList.toggle('glow', q.verb === verb);
  }
  dispose() {
    removeEventListener('resize', this.resize);
  }
}
