// Two sheets at the left of the house, so that the room stays in the picture. They lie over the running screen, with the same rules as openMenu (menu.js):
//   const m = openWelcome(app, { onClose })     m.open   m.close()
//     The first time at home: what the house is for, where the journey goes, and the journal one fills in on the way. Three short pages. The last one
//     leads into the real journal, which explains itself (tour/guide.js). It is told once: settings.learned.house
//   const m = openLeave(app, { onClose })
//     After that, back in the house: stay as long as you like, the journey begins at the front door. settings.learned.door is 0 while this is still to
//     be said, and 1 when it was, or when somebody has found the door by themselves (roam.js)
import { el, btn, from, pic } from './parts.js';
import { shell } from './shell.js';
import { play, save, thumb } from './deps.js';
import { journal } from './menu.js';
import { card } from '../tour/cards.js';
import { BOOK } from '../tour/map.js';
/** told(learned): what is written down when it was read, or not wanted. If the screen goes for another reason it is told next time */
function sheet(app, { onClose, told, name }) {
  const m = { open: true, close },
    S = save(),
    done = () => (tell(), close()),
    P = shell(app, 'hello', { over: true, back: done }),
    node = el('div.sheet.hello', { role: 'dialog', 'aria-label': name });
  function close() {
    if (!m.open) return;
    m.open = false;
    P.leave();
    app.keys.clear(); // or the key that closed it would press something in the house
    onClose?.();
  }
  function tell() {
    told((S.data.settings.learned ||= {}));
    S.touch();
  }
  function show({ art, name, text }, go, steps = '') {
    node.replaceChildren(
      el('div.art', { 'aria-hidden': 'true' }, art()),
      el('h2', {}, name),
      el('p', {}, text),
      el('div.go', {}, go),
      steps,
    );
    P.focus(go[0] || go);
  }
  P.open(node, { back: done, word: '' });
  return { m, S, tell, done, show };
}
export function openWelcome(app, { onClose } = {}) {
  const { m, S, tell, done, show } = sheet(app, {
    onClose,
    name: 'Welcome',
    told(l) {
      l.house = 1;
      l.door = 0;
    },
  });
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
  function page(i) {
    const last = i === PAGES.length - 1,
      next = last
        ? btn('Open journal', () => (play('pick'), tell(), journal(app, { page: 'alley', guide: true })), '.hot.big')
        : btn('Next', () => (play('tick'), page(i + 1)), '.hot.big');
    show(
      PAGES[i],
      [next, btn(last ? 'Later' : 'Skip', () => (play('back'), done()), '.txt')],
      el('div.steps', { 'aria-label': `${i + 1} of ${PAGES.length}` }, PAGES.map((_, k) => el(k === i ? 'i.on' : 'i'))),
    );
  }
  page(0);
  play('open');
  return m;
}
export function openLeave(app, { onClose } = {}) {
  const { m, done, show } = sheet(app, { onClose, name: 'Your journey', told: (l) => (l.door = 1) });
  show(
    {
      art: () => el('span.post', {}, from(card('home'))),
      name: 'Ready to go?',
      text: 'You may stay in the house and duel the family as you like. When you’re ready to begin your journey, go out the front door!',
    },
    [btn('Got it', () => (play('pick'), done()), '.hot.big')],
  );
  play('open');
  return m;
}
