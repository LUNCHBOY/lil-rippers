// What you can do next. It lies over the running screen while you walk about:
//   const m = openMenu(app, { door, onClose })     m.open: true while it is there. Until then the screen below must not read keys or controller
//   m.close()                                      Esc, B and Back do the same, and then call onClose
// Whatever is chosen leaves the screen with app.go, as always.
import { el, btn, bond, purse } from './parts.js';
import { shell } from './shell.js';
import { openSettings } from './settings.js';
import { openReady } from './ready.js';
import { openFriends } from './friends.js';
import { confirmQuit } from './title.js';
import { current } from '../net/screen.js';
import { play, save, rivals } from './deps.js';
import { CAST, personOf, others } from '../../cast/index.js';
import { SAMPLES } from '../words.js';

/** somebody to battle: the cup's people, as they are in the first cup until you have won it */
export function rival(me) {
  const p = others(me, CAST.length - 1)[Math.floor(Math.random() * (CAST.length - 1))],
    cups = save().data.cups || {},
    cup = !cups.alley?.wins ? 'alley' : !cups.harbour?.wins ? 'harbour' : 'summit',
    r = rivals.rivalOf(p.id) && rivals.rival(p.id, cup);
  return { person: p.id, ripper: SAMPLES[1 + (CAST.indexOf(p) % 2)], cord: 'string', ...r, name: p.name };
}
/** off to a battle against somebody, and back here */
export function toBattle(app, { rival: other, ...o } = {}) {
  const S = save(),
    d = S.data,
    me = { person: d.who, ripper: S.active(), cord: d.cord || 'string', name: personOf(d.who).name };
  return app.go('battle', { seats: [me, other || rival(d.who)], me: 0, onEnd: () => app.go('hub'), ...o });
}
/** the journal, open at the place you are in, and back to where you stand. The first time it opens at a page it can be explained on */
export function journal(app, { page: want, guide } = {}) {
  const at = app.place?.name,
    me = app.screen?.body?.me,
    page = want || (at && at !== 'home' ? at : save().data.settings.learned?.journal ? 'me' : 'alley');
  return app.go('tour', { page, guide, back: at && { at, ...(me && { stand: { x: me.x, y: me.y, z: me.z, yaw: me.yaw } }) } });
}
/** fills the page P. look(id): one of them has the focus. Returns the buttons by id */
export function choices(app, P, { look, battle } = {}) {
  const S = save(),
    mine = S.active(),
    nav = el('nav.menu'),
    all = {};
  for (const [id, name, go, cls = ''] of [
    ['battle', 'Battle', () => openReady(app, P, battle), '.hot.big'],
    ['cup', 'Cup', () => app.go('cup')],
    ['tour', 'Map', () => app.go('tour')],
    ['journal', 'Journal', () => journal(app)],
    ['box', 'Box', () => app.go('box')],
    ['shop', 'Shop', () => app.go('shop')],
    // in a room: who is there, and the room itself. Without one there is nobody to list: straight to where one gets in
    ['online', current?.() ? 'Friends' : 'Ranked & rooms', () => (current?.() ? openFriends(app, { P }) : app.go('online'))],
    ['settings', 'Settings', () => openSettings(P)],
    ['title', 'Title', () => app.go('title')],
    ...(window.desktop?.isDesktop ? [['quit', 'Quit', () => confirmQuit(P, { leaveRoom: true })]] : []),
  ]) {
    const b = (all[id] = btn(name, () => (play('pick'), go()), cls, { data: { id } }));
    b.onfocus = b.onpointerenter = () => look?.(id);
    nav.append(b);
  }
  P.root.append(
    nav,
    purse(S.data.coins),
    // who is with you. Only to read: it goes to the bench from the box, or before a battle
    el('div.mine.slab', {}, el('b.nm', {}, mine.name), bond(mine.bond, false)),
  );
  return all;
}
export function openMenu(app, { door = 'battle', onClose } = {}) {
  const m = { open: true, close };
  function close() {
    if (!m.open) return;
    m.open = false;
    P.leave();
    app.keys.clear(); // or the Esc that closed it would open it again
    onClose?.();
  }
  const P = shell(app, 'hub', { over: true, back: close });
  P.root.classList.add('over');
  const from = app.name,
    home = () => app.go(from), // after a battle you are back where you stood
    battle = { onEnd: home, onLeave: home };
  const all = choices(app, P, { battle });
  P.start(all[door] || all.battle);
  return m;
}
