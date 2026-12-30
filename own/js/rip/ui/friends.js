// The friends in our room: who they are, where they are, what they do. Go to them, or ask them for a battle. It lies over the running screen,
// with the same rules as openMenu (menu.js):   const m = openFriends(app, { onClose })     m.open   m.close()
//   openFriends(app, { P })     as a sheet on a menu that is already there
// Who is there and what can be asked comes from net/screen.js: friends() onFriends(f) goTo(id) ask(id) asked(id) wants(id) watch(id) current()
import { equal } from './strength.js';
import { el, btn, pic } from './parts.js';
import { shell } from './shell.js';
import { faces } from './people.js';
import { play, thumb } from './deps.js';
import { placeName } from './logic.js';
import { personOf } from '../../cast/index.js';
import * as room from '../net/screen.js';
import { invite } from '../net/invite.js';
import { scan } from './scan.js';
const PLACE = (id) => (id === 'home' ? 'the house' : id === 'alley' ? 'the alley' : placeName(id));
const isSteam = () => !!globalThis.window?.desktop?.isSteam;
const isSteamId64 = (id) => typeof id === 'string' && /^\d{17,20}$/.test(id.trim());
/** what somebody does, in one line */
export function doing({ doing: d, place, with: other, away }) {
  const at = PLACE(place);
  if (away) return 'Lost connection';
  if (d === 'battle') return `Battle${other ? ` with ${other}` : ''}${at ? `, ${at}` : ''}`;
  const say = { shop: 'At Top Shelf', bench: 'At the bench', box: 'Box', tour: 'Map', cup: 'At the cup', menu: 'Paused', online: 'Lobby', watch: `Spectating${at ? `, ${at}` : ''}`, ride: `On a ride${at ? `, ${at}` : ''}` }[d]; // prettier-ignore
  return say || (at ? `${at}` : 'Here');
}
export function openFriends(app, { onClose, P: under, net = room } = {}) {
  const m = { open: true, close },
    rows = new Map(), // id -> what is on its row
    stops = [];
  let P = under;
  function end() {
    if (!m.open) return false;
    m.open = false;
    stops.forEach((f) => f());
    clearInterval(tick);
    return true;
  }
  function close() {
    if (!end()) return;
    if (under) P.close();
    else {
      P.leave();
      app.keys.clear(); // or the key that closed it would open it again
    }
    onClose?.();
  }
  if (!P) P = shell(app, 'chums', { over: true, back: close });
  const code = net.current?.()?.code,
    list = el('ul.chum-list'),
    foot = el('div.go'),
    node = el('div.sheet.friends', {}, el('h2', {}, 'Friends'), equal(), list, foot);
  // whoever leaves the screen closes this with it, as with the menu. false: not now
  const go = (f) => () => play(f() === false ? 'deny' : 'pick');
  function row(f) {
    const face = el('span.pic.face'),
      top = el('span.pic.top'),
      name = el('b'),
      what = el('small'),
      to = btn(
        'Go to them',
        go(() => net.goTo(f.id)),
      ),
      ask = btn('', () => {
        play(net.ask(f.id) === false ? 'deny' : 'pick');
        draw();
      }),
      see = btn(
        'Watch',
        go(() => net.watch?.(f.id)),
      ),
      prof = btn(
        'Profile',
        go(() => globalThis.window?.desktop?.openProfile?.(f.steamId)),
      );
    prof.hidden = !(isSteam() && isSteamId64(f.steamId));
    const li = el('li', {}, face, el('span.who2', {}, name, what), top, el('span.do', {}, to, see, prof, ask)),
      r = { li, face, top, name, what, to, ask, see, prof, person: '', ripper: '' };
    rows.set(f.id, r);
    return r;
  }
  let drawn = false;
  const put = (e, t) => e.textContent !== t && (e.textContent = t);
  function draw() {
    if (!m.open) return;
    if (drawn && !node.isConnected) return void end(); // the screen has gone, and this with it
    const all = net.friends?.() || [];
    for (const [id, r] of rows) if (!all.some((f) => f.id === id)) r.li.remove(), rows.delete(id);
    all.forEach((f, i) => {
      const r = rows.get(f.id) || row(f),
        wants = !!net.wants?.(f.id),
        asked = !wants && !!net.asked?.(f.id),
        look = JSON.stringify([f.ripper?.core, f.ripper?.crown, f.ripper?.paint]);
      put(r.name, f.name || personOf(f.person)?.name || 'Friend');
      put(r.what, wants ? 'Wants to battle' : doing(f));
      r.li.classList.toggle('wants', wants);
      if (r.person !== f.person) {
        r.person = f.person;
        stops.push(faces(app, [personOf(f.person)], (p, c) => r.person === f.person && r.face.replaceChildren(...pic(c).childNodes))); // prettier-ignore
      }
      if (f.ripper && r.ripper !== look) {
        r.ripper = look;
        try {
          r.top.replaceChildren(...pic(thumb(app.R, f.ripper, 128)).childNodes);
        } catch (e) {
          console.warn('no picture:', e.message);
        }
      }
      put(r.ask, wants ? 'Accept' : asked ? 'Sent' : 'Challenge');
      r.ask.setAttribute('aria-pressed', String(asked));
      r.ask.classList.toggle('hot', !asked);
      r.see.hidden = !f.watch;
      r.to.hidden = !!f.watch || !!f.here;
      r.prof.hidden = !(isSteam() && isSteamId64(f.steamId));
      r.li.classList.toggle('gone', !!f.away);
      r.to.disabled = !!f.away || f.locked;
      r.to.textContent = f.locked ? 'City locked' : 'Go to them';
      r.ask.disabled = !!f.away;
      if (list.children[i] !== r.li) list.insertBefore(r.li, list.children[i] || null);
    });
    const none = all.length === 0;
    node.classList.toggle('none', none);
    if (none)
      list.replaceChildren(el('li.alone', {}, code ? 'Room empty' : 'Join Open World or enter a code.')); // prettier-ignore
    else list.querySelector('.alone')?.remove();
  }
  const online = btn(code ? `Room ${code}` : 'Play online', go(() => app.go('online')), code ? '' : '.hot'); // prettier-ignore
  // everybody who opens the game meets on the server, so its address is the invitation. A room shows its own code and picture on its page
  const more = net.current?.()?.shared && btn('Invite friends', () => (play('pick'), P.open(scan(invite('')))));
  const steamBtns = isSteam()
    ? [
        btn('Invite Steam Friends', () => (play('pick'), globalThis.window?.desktop?.inviteFriends?.())),
        btn('Steam Friends', () => (play('pick'), globalThis.window?.desktop?.openOverlay?.('friends'))),
        btn('Recent Players', () => (play('pick'), globalThis.window?.desktop?.openOverlay?.('players'))),
      ]
    : [];
  foot.append(online, more || '', ...steamBtns);
  draw();
  const off = net.onFriends?.(draw);
  if (off) stops.push(off);
  const tick = setInterval(draw, 1000); // a question that nobody answers ends by itself
  drawn = true;
  P.open(node, { back: close, focus: list.querySelector('button:not([hidden])') || online });
  return m;
}
