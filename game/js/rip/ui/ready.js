// Before a battle: against whom, on what ground, and which tip for it. A sheet over the hub, or over the menu while you walk about.
//   openReady(app, P, o)      P: a page of shell.js. o goes on to the battle: at, spot, onEnd, onLeave
import { el, btn, pic } from './parts.js';
import { PARTS, part, partThumb, play, rivals, save, strengthOf, thumb } from './deps.js';
import { against, might } from './strength.js';
import { from } from '../../ui/el.js';
import { shout } from '../../ui/shout.js';
import { ARENAS } from '../words.js';
import { NAMES } from '../arena/names.js';
import { thumb as ground } from '../arena/bowl.js';
import { rival, toBattle } from './menu.js';

let plan = null; // { arena, seat }: stays while you are at the bench, until you battle
/** the first few battles are in the plain bowl, the next few there or on the hill, then in any other than the last one */
const pick = (d) => {
  const n = d.stats.battles || 0;
  if (n < 3) return 'round';
  const l = (n < 8 ? ['round', 'hill'] : ARENAS).filter((a) => a !== plan?.arena);
  return l[Math.floor(Math.random() * l.length)];
};
export function openReady(app, P, o = {}) {
  const S = save(),
    r = S.active();
  plan ||= { arena: pick(S.data), seat: rival(S.data.who) };
  const land = el('div.land'),
    tip = el('p.what2', { role: 'status' }),
    tips = el('div.rack', { role: 'radiogroup', 'aria-label': 'Tip' }),
    show = () => {
      const n = NAMES[plan.arena];
      land.replaceChildren(pic(ground(app.R, plan.arena, 512)), el('h2', {}, n.name), el('p', {}, n.line));
    },
    flip = (n) => {
      plan.arena = ARENAS[(ARENAS.indexOf(plan.arena) + n + ARENAS.length) % ARENAS.length];
      play('tick');
      show();
      return true;
    },
    words = (id) => {
      const p = part('tip', id);
      tip.replaceChildren(el('b', {}, p.name), ' ', p.line);
    },
    // only what is free: taking one from another Lil Ripper is for the bench
    all = PARTS.tip.filter((p) => p.id === r.tip || S.free('tip', p.id) > 0).map((p) => {
        const b = el('button.part.bare', { type: 'button', role: 'radio', 'aria-label': p.name, 'aria-checked': String(p.id === r.tip) }, pic(partThumb(app.R, 'tip', p.id, 120, { paint: r.paint }))); // prettier-ignore
        b.onclick = () => {
          if (r.tip === p.id) return;
          if (!S.fit(r.id, 'tip', p.id).ok) return play('deny');
          play('equip');
          all.forEach((q) => q.setAttribute('aria-checked', String(q === b)));
          words(p.id);
        };
        return b;
      }); // prettier-ignore
  tips.append(...all);
  const start = btn('Battle', () => {
    const { arena, seat } = plan;
    plan = null;
    play('pick');
    toBattle(app, { arena, rival: rivals.dressed(seat, arena), ...o });
  }, '.hot'); // prettier-ignore
  const s = plan.seat,
    theirs = strengthOf(s.ripper, s),
    how = against(strengthOf(r), theirs),
    node = el(
      'div.sheet.ready',
      { role: 'dialog', 'aria-label': 'Battle' },
      el(
        'div.vs',
        {},
        el('div.one', {}, pic(thumb(app.R, r, 256)), might(strengthOf(r)), el('b', {}, r.name)),
        from(`<div class="mid">${shout('VS')}</div>`),
        el(
          'div.one.two',
          {},
          pic(thumb(app.R, s.ripper, 256)),
          might(theirs, how.cls),
          el('b', {}, s.ripper.name),
          el('small', {}, s.name),
        ),
        how.word ? el('p.over', {}, how.word) : '',
      ),
      el('div.where', {}, btn('‹', () => flip(-1), '', { 'aria-label': 'Before' }), land, btn('›', () => flip(1), '', { 'aria-label': 'Next' })), // prettier-ignore
      tips,
      tip,
      el('div.go', {}, start, btn('Bench', () => (play('pick'), app.go('bench', { id: r.id, slot: 'tip' }))), btn('Back', () => P.back())), // prettier-ignore
    );
  show();
  words(r.tip);
  P.open(node, { focus: start, on: { page: flip } });
}
