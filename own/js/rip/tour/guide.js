// How the journal works, told on the journal itself: one part of the open page after the other is lit, with a line beside it. Once, the first time
// a region is open in it, and after the welcome in the house (ui/welcome.js).
//
//   explain(app, P, B, { now, never })     P: the shell the book lies in. B: passport(). now: also when it was told before. never: a stamp comes down
// Esc and Skip end it, the journal stays open. What was told is kept in settings.learned.journal
// Everything is measured in the book's own em, so it fits every size of picture and stays right when that changes.
import { el, from } from '../../ui/el.js';
import { draw } from '../../ui/glyphs.js';
import { hands } from '../ui/shell.js';
import { play, save } from '../ui/deps.js';
import { isRegion } from './cities.js';
import { tour } from './index.js';
/** where the menu is, for what is in your hands */
const menu = () => (hands === 'touch' ? '<b>II</b>' : draw(`<kbd>${hands === 'pad' ? '+' : 'Esc'}</kbd>`, hands === 'pad' ? 'pad' : 'keys'));
//        what is lit, on which side the note lies, its height in em, what it says
const STEPS = [
  ['.six', 'right', 14, 'People', 'Talk to everyone here. If they have a top next to their face, beat them in a battle.'],
  ['.secs', 'left', 9, 'Secrets', 'Each secret you find unlocks something new in the shop.'],
  ['.lord', 'left', 20, 'Riplord', 'Finish everything else on this page to battle the Riplord. Win to get a ticket to a new city, and their Lil Ripper comes to the shop.'],
  ['.ttabs', 'left', 14, 'Other places', () => `Each place has its own page. Start with the alley outside your house. Press ${menu()} and pick Journal to open this again.`], // prettier-ignore
];
function guide(P, book, done) {
  const steps = STEPS.filter(([q]) => book.querySelector(q)?.childElementCount),
    lit = el('i.lit'),
    note = el('div.gnote', { role: 'status' }),
    node = el('section.pg.tpass.tguide', { role: 'dialog', 'aria-label': 'How the journal works' }, el('div.gbook', {}, lit, note));
  /** where a part of the book lies in it. Not by its rectangle: the book may still be on its way up */
  function place(e) {
    const em = parseFloat(getComputedStyle(book).fontSize) || 1;
    let x = 0,
      y = 0;
    for (let n = e; n && n !== book; n = n.offsetParent) (x += n.offsetLeft), (y += n.offsetTop);
    // on a wide picture the tabs reach further down than one can see
    return { x: x / em, y: y / em, w: e.offsetWidth / em, h: Math.min(e.offsetHeight / em, 47.2 - y / em) };
  }
  function end() {
    P.close();
    done();
  }
  function show(i) {
    const [q, side, top, name, text] = steps[i],
      last = i === steps.length - 1,
      r = place(book.querySelector(q)),
      next = el('button.hot', { type: 'button', onclick: () => (last ? (play('pick'), end()) : (play('tick'), show(i + 1))) }, last ? 'Got it' : 'Next'); // prettier-ignore
    for (const [k, v] of Object.entries({ left: r.x - 0.7, top: r.y - 0.5, width: r.w + 1.4, height: r.h + 1 })) lit.style[k] = `${v.toFixed(2)}em`;
    note.className = 'gnote ' + side;
    note.style.top = `${top}em`;
    note.replaceChildren(
      el('b.nm', {}, name),
      el('p', { html: typeof text === 'function' ? text() : text }),
      el('div.go', {}, next, last ? '' : el('button.txt', { type: 'button', onclick: () => (play('back'), end()) }, 'Skip')),
    );
    P.focus(next);
  }
  if (!steps.length) return;
  P.open(node, { back: end, word: '' });
  show(0);
}
/** the first page of a region that is ever open explains itself: this one, or the one a tab leads to. Scenes hold the clock: there only with `now` */
export function explain(app, P, B, { now = false, never = false } = {}) {
  const S = save(),
    learned = (S.data.settings.learned ||= {}),
    book = P.node.querySelector('.tbk');
  if (!book || never) return;
  const tell = () => {
    if (!isRegion(B.page) || tour(app).page(B.page).soon || !(now || (!learned.journal && !app.hold))) return;
    now = false;
    guide(P, book, () => ((learned.journal = 1), S.touch()));
  };
  // the tab has turned the page by then: its own handler comes first
  book.querySelector('.ttabs').addEventListener('click', tell);
  tell();
}
