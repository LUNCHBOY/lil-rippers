// The first time at home: what the house is for, where the journey goes, and the journal one fills in on the way. Three short pages on a sheet at the
// left, so that the room stays in the picture. It lies over the running screen, with the same rules as openMenu (menu.js):
//   const m = openWelcome(app, { onClose })     m.open   m.close()
// The last page leads into the real journal, which explains itself (tour/guide.js). It is told once: settings.learned.house
import { el, btn, from, pic } from './parts.js';
import { shell } from './shell.js';
import { play, save, thumb } from './deps.js';
import { journal } from './menu.js';
import { card } from '../tour/cards.js';
import { BOOK } from '../tour/map.js';
export function openWelcome(app, { onClose } = {}) {
  const m = { open: true, close },
    S = save(),
    P = shell(app, 'hello', { over: true, back: done }),
    node = el('div.sheet.hello', { role: 'dialog', 'aria-label': 'Welcome' });
  function close() {
    if (!m.open) return;
    m.open = false;
    P.leave();
    app.keys.clear(); // or the key that closed it would press something in the house
    onClose?.();
  }
  /** read, or not wanted. If the screen goes for another reason it is told next time */
  function told() {
    (S.data.settings.learned ||= {}).house = 1;
    S.touch();
  }
  function done() {
    told();
    close();
  }
  const mine = S.active?.(),
    PAGES = [
      {
        art: () => (mine ? pic(thumb(app.R, mine, 320)) : ''),
        name: 'Welcome home',
        text: 'This is your house. Hang out here and practice battling whenever you want.',
      },
      {
        art: () => ['mexico', 'malibu', 'leshan'].map((id) => el('span.post', {}, from(card(id)))),
        name: 'World tour',
        text: 'Battle people in cities all over the world and become a champion ripper.',
      },
      {
        art: () => el('span.book', {}, from(BOOK)),
        name: 'Your journal',
        text: 'It keeps track of who you’ve beaten and what you’ve found.',
      },
    ];
  function show(i) {
    const p = PAGES[i],
      last = i === PAGES.length - 1,
      next = last
        ? btn('Open journal', () => (play('pick'), told(), journal(app, { page: 'alley', guide: true })), '.hot.big')
        : btn('Next', () => (play('tick'), show(i + 1)), '.hot.big');
    node.replaceChildren(
      el('div.art', { 'aria-hidden': 'true' }, p.art()),
      el('h2', {}, p.name),
      el('p', {}, p.text),
      el('div.go', {}, next, btn(last ? 'Later' : 'Skip', () => (play('back'), done()), '.txt')),
      el('div.steps', { 'aria-label': `${i + 1} of ${PAGES.length}` }, PAGES.map((_, k) => el(k === i ? 'i.on' : 'i'))),
    );
    P.focus(next);
  }
  P.open(node, { back: done });
  show(0);
  play('open');
  return m;
}
