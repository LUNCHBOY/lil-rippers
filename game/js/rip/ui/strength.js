// How strong a Lil Ripper is: one number on one shape, a toothed wheel seen from above, the same wherever it is shown.
//
//   might(n, 'mine')         the wheel. mine: warm, yours. other: dark, the darker the stronger. even: mint, cups and friends, where everybody has the same
//   against(mine, theirs)    { cls, word }: how the number of somebody else is painted beside yours, and what is said about it, or ''
//   gauge(r, was)            the four bars of a Lil Ripper with its wheel beside them, against what it is now
//   own(app, r)              yours with the face of your Lil Ripper, for beside somebody else's
//   beside(app, seat)        both, for the hint while you walk about
//   equal()                  the one line for cups and friends: everybody is equally strong here
//   pips(level, of, open)    open: how far it can go today.        how good a part is, as gold studs. The same number of studs sits on the part itself (studs.js)
//   rise(node, from, to)     the number on a wheel counts up and the wheel hops. It may be called again before it has finished
// The numbers all come from parts/ and progress/, nothing is reckoned here.
import { el, from } from '../../ui/el.js';
import { pic, stats } from './parts.js';
import { partThumb } from './deps.js';
import { statsOf, strengthOf } from '../parts/catalogue.js';
import { FAR, OVER } from '../parts/strength.js';
const n1 = (v) => Math.round(v * 10) / 10,
  /** ten teeth that lean the way it turns */
  WHEEL = (() => {
    const at = (a, r) => `${n1(50 + Math.sin(a) * r)} ${n1(50 - Math.cos(a) * r)}`,
      w = (Math.PI * 2) / 10;
    let d = '';
    for (let i = 0; i < 10; i++)
      d += `${i ? 'L' : 'M'}${at(i * w, 40)}L${at(i * w + 0.1, 49.5)}Q${at(i * w + w * 0.62, 47)} ${at((i + 1) * w, 40)}`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="t" d="${d}Z"/><circle cx="48.5" cy="47.500" r="37"/></svg>`;
  })();
export const might = (n, cls = 'mine') =>
  from(`<span class="might ${cls}" role="img" aria-label="Strength ${Math.round(n)}">${WHEEL}<b>${Math.round(n)}</b></span>`); // prettier-ignore
/** one region further is OVER, three are FAR (parts/strength.js) */
const WORDS = ['', 'Stronger than you', 'Far stronger than you'];
export function against(mine, theirs) {
  const d = theirs - mine,
    k = d >= FAR ? 2 : d >= OVER ? 1 : 0;
  return { cls: ['other', 'other hard', 'other hard vast'][k], word: WORDS[k] };
}
export const pips = (level, of, open = of) =>
  of ? el('span.pips', { role: 'img', 'aria-label': `Level ${level} of ${of}` }, [...Array(of)].map((_, i) => el(i < level ? 'i.on' : i < open ? 'i.may' : 'i'))) : ''; // prettier-ignore
/** the four bars of a Lil Ripper and its wheel beside them. was: as it is now, when r is only an idea */
export const gauge = (r, was, how) => {
  const n = strengthOf(r, how),
    d = was ? Math.round(n) - Math.round(strengthOf(was, how)) : 0;
  return el('div.gauge', {}, stats(statsOf(r, how), was ? statsOf(was, how) : null), el('div.sum', {}, might(n, how?.fair ? 'even' : 'mine'), was ? el('small' + (d > 0 ? '.more' : d < 0 ? '.fewer' : ''), {}, d ? (d > 0 ? '+' : '−') + Math.abs(d) : '') : '')); // prettier-ignore
};
/** yours, wherever it stands beside somebody else's: with the face of your Lil Ripper on it, so that nobody has to think whose it is */
export const own = (app, r = app.save.active()) =>
  el('span.own', {}, pic(partThumb(app.R, 'core', r.core, 120, { paint: r.paint }), 'mug'), might(strengthOf(r)));
/** beside the hint, when somebody may be battled: how strong they are and how strong you are. '' for whoever does not battle */
export function beside(app, seat) {
  if (!seat?.ripper) return '';
  const mine = strengthOf(app.save.active()),
    theirs = strengthOf(seat.ripper, seat);
  return el('span.foe', {}, might(theirs, against(mine, theirs).cls), own(app));
}
/** in cups and against friends: everybody is brought to the same strength. The one line that says so */
export const equal = () =>
  el('p.equal', {}, might(strengthOf(null, { fair: true }), 'even'), 'Everybody is equally strong here');
const runs = new WeakMap();
export function rise(node, a, b, ms = 420) {
  const n = node.querySelector('b'),
    t0 = performance.now(),
    id = {};
  runs.set(node, id);
  node.classList.remove('up');
  void node.offsetWidth;
  if (b > a) node.classList.add('up');
  node.setAttribute('aria-label', `Strength ${Math.round(b)}`);
  const go = () => {
    if (runs.get(node) !== id) return;
    const k = Math.min(1, (performance.now() - t0) / ms);
    n.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 2));
    if (k < 1) requestAnimationFrame(go);
  };
  go();
}
