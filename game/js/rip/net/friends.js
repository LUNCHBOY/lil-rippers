// The friends in our room: who they are, where they are, what they do, how to get to them, and whether they want to battle. For the list of
// friends (ui/friends.js). Everything comes from the room and nothing is asked every picture. screen.js hands all of this on.
//
//   friends() -> [{ id, name, person, ripper, here, away, place, doing, busy, with, watch }]     everybody else in the room. place: an id of PLACES, or null
//                       here: out in the same place as we are, nobody has to go anywhere. away: their connection is lost, they may come back
//                       doing: walk ride battle watch shop box bench cup online menu. with: whom they battle. watch: watch(id) would show it
//   onFriends(f) -> off     something in that list has changed
//   goTo(id)                land beside them in a place you have opened
//   ask(id)                 do they want to battle? Asked again: never mind. When they have asked us: yes
//   asked(id)               ms until our question runs out, Infinity while it waits for them, 0: there is none
//   wants(id)               they have asked us, and it still counts           watch(id)     their battle, on our screen
// goTo, ask and watch give false when it cannot be now.
import { personOf } from '../../cast/index.js';
import { TEST, isCity } from '../tour/cities.js';
import { PLACES } from '../screens.js';
import { DARE } from './room.js';
import { free, OUT } from './where.js';
let at = null; // { room, app }
const ears = new Set(),
  who = (id) => (at && id !== at.room.id && at.room.who(id)) || null;
let told = false;
/** all that happens in one go is one piece of news */
const news = () => {
  if (told) return;
  told = true;
  queueMicrotask(() => {
    told = false;
    for (const f of [...ears])
      try {
        f();
      } catch (e) {
        console.error(e);
      }
  });
};
/** screen.js: we are in this room now, or (null) in none */
export function enter(room, app) {
  at = room && { room, app };
  room?.on((what) => at?.room === room && ['change', 'where', 'dare'].includes(what) && news());
  news();
}
export const onFriends = (f) => (ears.add(f), () => ears.delete(f));
export const nameOf = (p) => p?.name || personOf(p?.person).name;
const matchOf = (id) => at.room.doc.matches.find((m) => m.on && m.seats.some((s) => s.who === id && !s.bot));
const locked = (app, id) => isCity(id) && !TEST.all && !app.save.data.tour?.cities?.[id];
export function friends() {
  if (!at) return [];
  const { room } = at;
  return room.doc.people
    .filter((p) => p.id !== room.id)
    .map((p) => {
      const w = room.where(p.id),
        us = room.where(room.id),
        m = matchOf(p.id),
        doing = m ? 'battle' : w?.do || 'menu',
        other = m?.seats.find((s) => s.who !== p.id),
        out = { id: p.id, name: nameOf(p), person: p.person, ripper: p.ripper, here: p.here && !!w && w.at === us?.at && OUT.has(w.do) && OUT.has(us.do), away: !p.here, place: w?.at || null, doing, busy: !!m || !free(w), with: '', watch: false, ...(typeof p.steamId === 'string' && p.steamId ? { steamId: p.steamId } : {}) }; // prettier-ignore
      out.locked = locked(at.app, out.place);
      if (other) out.with = other.name || nameOf(other);
      else if (w?.foe) out.with = w.foe.name;
      out.watch = !!m && room.watchable.includes(m) && !room.game;
      return out;
    });
}
export function wants(id) {
  const q = who(id) && at.room.theirs.get(id);
  return !!q && at.room.clock() - q.at < DARE;
}
export function asked(id) {
  const q = who(id) && at.room.ours.get(id);
  return !q ? 0 : q.seen ? Math.max(0, DARE - (at.room.clock() - q.at)) : Infinity;
}
export function ask(id) {
  if (!who(id)?.here || at.room.cupOn) return false;
  if (at.room.ours.has(id) && !wants(id)) at.room.undare(id);
  else at.room.dare(id);
  return true;
}
export function watch(id) {
  const m = who(id) && matchOf(id);
  return !!m && !at.room.game && at.room.watch(m.id);
}
let going = 0;
/** no battle of ours may be on the screen, nor its beginning */
const loose = (app, room) => !room.over && !room.game && !room.mine() && app.name !== 'battle' && app.name !== 'start';
export function goTo(id) {
  const p = who(id),
    w = p?.here && at.room.where(id);
  if (!w || !PLACES[w.at] || locked(at.app, w.at) || !loose(at.app, at.room)) return false;
  travel(id, at).catch((e) => console.warn('net:', e.message));
  return true;
}
async function travel(id, { room, app }) {
  const n = ++going,
    from = app.screen,
    // where they stand right now. Whoever does not answer is looked for at the bowl, or at the door of where they are
    s = OUT.has(room.where(id)?.do) ? await room.find(id) : null;
  // meanwhile a battle may have begun, or we have gone somewhere else
  if (n !== going || at?.room !== room || app.screen !== from || !loose(app, room)) return;
  const w = room.where(id) || {},
    place = s?.at || w.at;
  if (!PLACES[place] || locked(app, place)) return;
  if (room.me.ready) room.set({ ready: false });
  const beside = s ? s : w.do === 'battle' || w.do === 'watch' ? { bowl: true } : null;
  await app.go('roam', { at: place, ...(beside && { beside }), ...(w.do === 'shop' && { door: 'shop' }) });
}
