// Playing with others: open a room or type a code, then the room itself. The room goes on while a battle, or the box, has the screen: it ends
// when somebody leaves it, not when this page closes.
//   app.go('online')     app.go('online', { code: 'BDKW' })  straight to that room
import { compassRose } from '../tour/compass.js';
import { el, from } from '../../ui/el.js';
import { shout } from '../../ui/shout.js';
import { codeEntry, pingBars } from '../../ui/lobby.js';
import { above, field as back } from './above.js';
import { shell } from '../ui/shell.js';
import { WORN, part, partThumb, play, save, statsOf, thumb } from '../ui/deps.js';
import { equal } from '../ui/strength.js';
import { pic, stats } from '../ui/parts.js';
import { faces } from '../ui/people.js';
import { personOf } from '../../cast/index.js';
import { SAMPLES, ARENAS, SLOTS, CORD } from '../words.js';
import * as catalogue from '../parts/catalogue.js';
import { cleanName } from '../parts/catalogue.js';
import { setOnlinePresence, clearOnlinePresence } from '../progress/steam.js';
import { reel, film, who } from '../cup/people.js';
import { ground } from '../cup/versus.js';
import { board, copy } from '../cup/board.js';
import { shell as leagueSign } from './leagues.js';
import { CUPS, ROUNDS, cupOf } from '../cup/cups.js';
import { seatOf, place } from '../cup/bracket.js';
import { trophy } from '../cup/trophy.js';
import { GEARS, MOST } from './room.js';
import { thumb as bowl } from '../arena/bowl.js';
import { NAMES } from '../arena/names.js';
import { server, openRoom, joinRoom, joinServer } from './connect.js';
import { putBout, EVERY } from './bout.js';
import { OUT } from './where.js';
import { HERE, invite } from './invite.js';
import { scan, scanButton } from '../ui/scan.js';
import { enter as befriend, goTo, wants } from './friends.js';
import { townOf } from '../folk/town.js';
import { wipe } from '../roam/wipe.js';
import { Turning } from '../roam/mine.js';
import { seen } from '../intro/film.js';
import { played, tutorial } from '../intro/first.js';
export { friends, onFriends, goTo, ask, asked, wants, watch } from './friends.js';
/** in a cup everybody is equally strong, so that is what the numbers say */
const FAIR = { fair: true };
const isDesktop = () => !!globalThis.window?.desktop?.isDesktop,
  isSteam = () => !!globalThis.window?.desktop?.isSteam,
  isSteamId64 = (id) => typeof id === 'string' && /^\d{17,20}$/.test(id.trim());
function syncSteamRoom(room) {
  if (!room?.code) {
    clearOnlinePresence();
    if (isSteam()) globalThis.window?.desktop?.leaveLobby?.()?.catch?.(() => {});
    return;
  }
  const count = room.doc?.people?.filter((p) => p.here).length || 1;
  setOnlinePresence(room.code, count);
  if (isSteam() && !room.shared) {
    globalThis.window?.desktop
      ?.syncLobby?.({ room: room.code, mode: room.doc?.mode || '', open: !room.playing && count < MOST, size: count })
      ?.catch?.(() => {});
  }
}
const KEEP = 'rip-room', // in this tab only: which room, and what proves that we are who we were
  ASKED = 'rip-asked', // in this tab only: the room of the link somebody came with, who has to make a Lil Ripper first
  btn = (cls, text, onclick, o = {}) => el('button' + cls, { type: 'button', onclick, ...o }, text),
  WHY = {
    server: 'Server unavailable',
    code: 'Room not found',
    busy: 'Too many tries. Wait a minute.',
    far: 'Could not reach them.',
    version: 'Update available. Reload.',
    older: 'Other player needs to reload.',
    broken: 'Connection failed',
    full: 'The room is full.',
    kicked: 'The host took you out.',
    lost: 'Connection lost.',
  },
  PHASE_TEXT = {
    server: 'Looking for a server…',
    world: 'Looking for an open world…',
    host: 'Starting your own world…',
    peer: 'Connecting to host…',
  },
  SAY = {
    joined: (n) => `${n} is here`,
    back: (n) => `${n} is back`,
    away: (n) => `${n} lost connection`,
    left: (n) => `${n} left`,
    kicked: (n) => `${n} is out`,
    bot: (n) => `A computer plays for ${n}`,
    hostgone: () => 'Changing host…',
    newhost: (n) => `${n} is the host now`,
    youhost: () => 'You are the host now',
    again: () => 'Resyncing…',
    version: () => 'Version mismatch',
    slow: () => 'You were away too long',
  },
  // what happens to a question. Nothing is said about our own: that can be read where we have pressed
  DARES = {
    ask: (n) => `${n} wants to battle`,
    yes: (n) => `${n} says yes`,
    wait: (n) => `${n} is busy`,
    late: (n) => `No answer from ${n}`,
    no: (n) => `${n} declined`,
    cup: () => 'Cup in progress',
  },
  // screens of the game, as the others read them
  DOES = { shop: 'shop', box: 'box', bench: 'bench', online: 'online', cup: 'cup' },
  NOFIT = { late: 'Time’s up. Gear unchanged.', out: 'Eliminated', part: 'That does not fit there', owned: 'That part is not yours', busy: 'One at a time' }, // prettier-ignore
  WORD = Object.fromEntries([...SLOTS, CORD].map((s) => [s.id, s.name]));
// ---------- the room we are in. It outlives the page ----------
let on = null; // { room, app, said, saidAt, page, over }
let heard = null; // who else wants to be told what is going on in the room: roam, while we walk
/** a clock that also runs while nobody looks at this tab */
let beat = null,
  lastRafAt = performance.now(),
  rafHandle = 0;
function trackRaf() {
  if (rafHandle || typeof requestAnimationFrame !== 'function') return;
  const step = () => {
    if (!beat) {
      rafHandle = 0;
      return;
    }
    lastRafAt = performance.now();
    rafHandle = requestAnimationFrame(step);
  };
  rafHandle = requestAnimationFrame(step);
}
function stopClock() {
  if (beat) {
    beat.terminate();
    beat = null;
  }
  if (rafHandle && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafHandle);
    rafHandle = 0;
  }
}
function clock() {
  if (beat) return;
  const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }));
  beat = new Worker(url);
  URL.revokeObjectURL(url);
  lastRafAt = performance.now();
  trackRaf();
  let was = performance.now();
  beat.onmessage = () => {
    const t = performance.now(),
      dt = Math.min(0.25, (t - was) / 1000),
      room = on?.room;
    was = t;
    if (!room) return;
    // Hidden or overlay-throttled: advance BOTH fighters and spectators so matches never freeze
    const throttled = document.hidden || t - lastRafAt > 65;
    if (throttled && room.game && !on.app.hold) room.game.session.advance(dt, []);
    whereNow(on.app, room);
    show(on.app, room, dt);
    room.tick();
  };
}
// ---------- where we are, for the others ----------
let hereWas = '';
/** twenty times a second somebody looks whether it is still true. Only what is new goes out (room.js) */
function whereNow(app, room) {
  const { name, screen } = app,
    me = name === 'roam' || name === 'hub' ? screen?.me : null,
    now = name === 'battle' ? screen?.now : null;
  // on the way from one to the next: what was said last is true until we are there
  if (name === 'roam' || name === 'hub' ? !me : name === 'battle' && !now && !room.game) return;
  const key = `${name} ${app.place?.name} ${me?.ride || ''} ${me?.seat || 0} ${room.game?.match || ''} ${!!now} ${room.id}`;
  if (key === hereWas) return;
  hereWas = key;
  const w = { at: app.place?.name || '', do: DOES[name] || 'menu' };
  if (me?.ride) Object.assign(w, { do: 'ride', ride: me.ride, seat: me.seat || 0 });
  else if (me) w.do = 'walk';
  else if (name === 'battle') {
    w.do = (room.game ? room.game.seat : (now?.me ?? 0)) < 0 ? 'watch' : 'battle';
    const s = !room.game && now && !now.session.online && now.me >= 0 && now.seats[1 - now.me];
    if (s) w.foe = { id: s.person?.id || s.person, name: s.name, ripper: s.ripper };
  }
  room.whereabouts(w);
  // the bench or the shop may have changed what we play with
  if (name !== 'battle' && name !== 'online' && room.id) renew(app, room);
}
function renew(app, room) {
  const me = self(app),
    as = (q) => JSON.stringify([q.name, q.person, q.cord, q.ripper]);
  if (as(me) !== as(room.me)) room.set(me);
}
let shownAt = 0;
/** the two in our bowl, for friends who stand near it. Of two who battle each other only one sends it */
function show(app, room, dt) {
  if ((shownAt += dt) < EVERY) return;
  shownAt = Math.min(shownAt - EVERY, EVERY / 2);
  if (room.where(room.id)?.do !== 'battle' || !room.doc.people.some((p) => p.id !== room.id && p.here && room.where(p.id) && room.near(p.id))) return; // prettier-ignore
  const G = room.game,
    s = G ? G.session : app.screen?.now?.session;
  if (!s || (G && room.match(G.match)?.seats.find((q) => !q.bot && room.who(q.who)?.here)?.who !== room.id)) return;
  room.show(putBout(app.place.name, s.battle, (i) => s.view(i), performance.now()));
}
/** nothing we do now may be interrupted by a battle: it began in this very moment, before the others could know */
const busy = (app) => !(app.name === 'online' || ((app.name === 'roam' || app.name === 'hub') && !wipe.on && app.screen?.me && !app.screen.me.ride)); // prettier-ignore
/** where we stand, for a friend who comes to us */
const spot = (app) => {
  const me = (app.name === 'roam' || app.name === 'hub') && !app.screen?.me?.ride && app.screen?.me;
  return me && !me.move ? { at: app.place.name, x: me.x, y: me.y, z: me.z, yaw: me.yaw } : null;
};
/** the address says which room, for whoever came by a link: loading the page again leads back. null: we left it */
const address = (code) => {
  const u = new URL(location.href);
  if (!u.searchParams.has('room') || u.searchParams.get('room') === code) return;
  code ? u.searchParams.set('room', code) : u.searchParams.delete('room');
  history.replaceState(null, '', u);
};
const asked = (code) => {
  try {
    if (code) return sessionStorage.setItem(ASKED, code);
    code = sessionStorage.getItem(ASKED);
    sessionStorage.removeItem(ASKED);
  } catch {}
  return /^[A-Z]{4,5}$/.test(code || '') ? code : '';
};
const keep = (r) => {
  if (r?.code) address(r.code);
  try {
    if (r) sessionStorage.setItem(KEEP, JSON.stringify({ code: r.code, token: r.token, shared: !!r.shared }));
    else sessionStorage.removeItem(KEEP);
  } catch {}
};
const kept = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEEP));
  } catch {
    return null;
  }
};
/** what the cup says we have on goes into our own box too, as it does from the bench */
function dress(app, room) {
  const S = save(app),
    g = room.doc.swap?.parts[room.id],
    r = g && S.of?.(room.doc.cup?.humans.find((h) => h.id === room.id)?.ripper.id);
  if (r) for (const s of GEARS) if ((s === 'cord' ? S.data.cord : r[s]) !== g[s]) S.fit(r.id, s, g[s], { swap: true });
}
/** us, as the others get to see us */
export function self(app) {
  const S = save(app),
    d = S.data,
    person = d.who || 'p01',
    steamName = cleanName(globalThis.window?.desktop?.steamName || app?.steamName || ''),
    steamId = String(globalThis.window?.desktop?.steamId || app?.steamId || '').trim(),
    bag = Object.fromEntries(GEARS.map((s) => [s, WORN[s].filter((p) => S.owned?.(s, p.id)).map((p) => p.id)]));
  return { bag, name: cleanName(d.settings.netName || '') || steamName || personOf(person).name, person, ripper: S.active?.() || SAMPLES[0], cord: d.cord || 'string', ...(isSteamId64(steamId) ? { steamId } : {}) }; // prettier-ignore
}
function live(app, room) {
  on = { room, app, said: '', saidAt: -1e9, page: null };
  hereWas = '';
  room.o.busy = () => busy(app);
  room.o.spot = () => spot(app);
  befriend(room, app);
  keep(room);
  syncSteamRoom(room);
  clock();
  room.on((what, d) => {
    if (on?.room !== room) return;
    if (what === 'note' && d.what === 'nofit') return on.page?.nofit(NOFIT[d.why] || NOFIT.part);
    if (what === 'change') {
      dress(app, room);
      syncSteamRoom(room);
    }
    if (what === 'note') return say(d.what === 'bot' && d.id === room.id ? 'slow' : d.what, d.name);
    if (what === 'where') return;
    if (what === 'dare') return dared(room, d);
    if (what === 'battle') return void battle(app, room, d);
    // our battle is gone, unless the next one starts in the same moment
    if (what === 'quiet') return queueMicrotask(() => on?.room === room && !room.game && app.name === 'battle' && home(app)); // prettier-ignore
    if (what === 'end') {
      on = null;
      stopClock();
      befriend(null);
      keep(null);
      syncSteamRoom(null);
      heard?.('The room is closed');
      if (app.name === 'battle' || app.name === 'online') app.go('online', { why: d.why || 'lost' });
      return;
    }
    if (what !== 'pings') keep(room);
    on.page?.draw(what);
  });
}
function say(what, name = '') {
  if (!SAY[what] || !on) return;
  on.said = SAY[what](name);
  on.saidAt = performance.now();
  on.page?.draw('note');
  on.over?.(on.said, what);
  heard?.(on.said, what);
}
/** a question, or what has become of ours. Never over a battle: the host waits until we are out of it (room.js, askTick) */
function dared(room, { id, how, mine }) {
  const p = room.who(id);
  // that theirs is off is nothing to talk about, the words over them are gone
  if (DARES[how] && p && (mine || how === 'ask' || how === 'yes')) {
    const text = DARES[how](p.name || who(p.person).name);
    if (how === 'ask' || how === 'yes') play('open');
    if (on.page) (on.said = text), (on.saidAt = performance.now());
    heard?.(text, 'dare');
  }
  on.page?.draw('dare');
}
// ---------- the battle ----------
/** after a battle: back to the room's page, or to where we stood when it began */
const home = (app) => (on?.walked ? app.go('roam') : app.go('online'));
/** at which bowl: where the two have agreed on it, or whoever we watch is. Both of them, and everybody who watches, are at the same one */
async function bowlAt(app, room, m, walks) {
  const there = m.at || (walks && (m.seats.map((s) => room.where(s.who)).find((w) => w?.do === 'battle')?.at || app.place.name)); // prettier-ignore
  if (!there) return {};
  for (const at of [there, 'alley'])
    try {
      const p = await app.prepare(at);
      return { at, spot: townOf(p, room.me.person)?.spot || 'main' };
    } catch (e) {
      console.warn(`net, ${at}:`, e.message);
    }
  return {};
}
async function battle(app, room, d) {
  const walks = app.name === 'roam' || app.name === 'hub';
  if (on) on.walked = walks;
  if (walks) {
    await wipe.shut(app, '#f2552c');
    if (room.game?.session !== d.session) return void wipe.open(app);
  }
  const at = await bowlAt(app, room, d.match, walks);
  if (room.game?.session !== d.session) return void (walks && wipe.open(app));
  const m = d.match,
    c = room.doc.cup,
    round = m.cup ? +m.cup[1] : 0,
    back = () => {
      // it is over, or we leave in the middle: then a computer player goes on for us
      if (room.game?.session.over) room.stop();
      else room.quit();
      home(app);
    };
  await app.go('battle', {
    session: d.session,
    seats: d.seats.map((s) => ({ ...s, name: s.name || who(s.person).name })),
    me: d.me,
    watchers: room.doc.people.filter((p) => p.here && !m.seats.some((s) => s.who === p.id)).map((p) => p.person),
    arena: m.arena,
    title: m.cup ? `${cupOf(c.id).name} · ${ROUNDS[round]}` : '',
    ...(m.cup && d.me >= 0 ? { cup: { id: c.id, round } } : {}),
    ...at,
    ...(walks ? {} : { next: 'Room' }),
    onEnd: back,
    onLeave: back,
  });
  if (walks) wipe.open(app);
  if (app.name !== 'battle' || room.game?.session !== d.session) return;
  const note = above(app, d);
  if (on) on.over = (say, what) => ['bot', 'hostgone', 'youhost', 'newhost'].includes(what) && note(say);
}
// ---------- the page ----------
let leads = ''; // where Back goes from the first page: 'title', otherwise to walking about. Out here because every visit makes the page anew
export default (app) => {
  let P,
    B = null, // the board of a cup
    stops = [],
    dead = false,
    sig = '',
    stopTime = null,
    stopJoin = null,
    t = 0;
  const tidy = () => {
    B?.dispose();
    B = null;
    for (const f of stops.splice(0)) f();
  };
  const focus = (e) => e && P.node === P.root && P.start(e);
  /** the focus stays where it was, by name. When that one cannot be pressed now it goes elsewhere, and comes back once it can */
  let left = null; // { from, to }
  const fill = (node, ...first) => {
    const k = document.activeElement?.dataset?.k,
      by = (n) => n && node.querySelector(`[data-k="${n}"]:not(:disabled,[hidden])`);
    P.root.replaceChildren(node);
    const want = left && left.to === k ? left.from : k,
      e = by(want) || by(k) || first.map(by).find(Boolean);
    if (e) left = want && e.dataset.k !== want ? { from: want, to: e.dataset.k } : null;
    focus(e);
  };
  const paper = () => from(`<svg class="npaper" viewBox="0 0 1600 340" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 34L420 22L980 36L1610 8V340H-10Z" fill="#f2552c"/><path d="M-10 52L520 38L1010 52L1610 26V340H-10Z" fill="#fff1d6"/><path d="M900 340L1060 120L1610 84V340Z" fill="#fbe3cc"/></svg>`); // prettier-ignore
  const portrait = (person, i) => film(reel(app.R, who(person), { n: 1, w: 560, h: 634, mid: 0.72, tall: 0.62, turn: i ? -0.42 : 0.42, start: 0.8 }), 'nman'); // prettier-ignore
  const top = (ripper, n, cls) => Object.assign(thumb(app.R, ripper, n), { className: cls });
  let selfArt = null; // { key, reel, man, top, drawn }
  const myArt = (me) => {
    const key = `${me.person}\0${JSON.stringify(me.ripper)}`;
    if (selfArt?.key === key) {
      if (selfArt.reel.done && !selfArt.drawn) {
        const x = selfArt.man.getContext('2d');
        x.clearRect(0, 0, selfArt.reel.w, selfArt.reel.h);
        x.drawImage(selfArt.reel.canvas, 0, 0, selfArt.reel.w, selfArt.reel.h, 0, 0, selfArt.reel.w, selfArt.reel.h);
        selfArt.drawn = true;
      }
      return selfArt;
    }
    selfArt?.man?.stop?.();
    const r = reel(app.R, who(me.person), { n: 1, w: 560, h: 634, mid: 0.72, tall: 0.62, turn: 0.42, start: 0.8 });
    const man = film(r, 'nman');
    const art = { key, reel: r, man, top: top(me.ripper, 512, 'ntop'), drawn: false };
    r.ready.then(() => {
      if (selfArt === art && r.done && !art.drawn) {
        const x = man.getContext('2d');
        x.clearRect(0, 0, r.w, r.h);
        x.drawImage(r.canvas, 0, 0, r.w, r.h, 0, 0, r.w, r.h);
        art.drawn = true;
      }
    });
    return (selfArt = art);
  };
  // ---- the door
  let busy = '',
    phase = '',
    connectAbort = null,
    offlineFallback = false,
    enteredShared = false,
    came = false, // straight here by a friend's link, without typing anything
    why = '',
    typed = '',
    letters = location.protocol === 'https:' ? 5 : 4; // in a code of this server: more where strangers can reach it. It says so itself in a moment
  function playOffline() {
    play('pick');
    offlineFallback = false;
    enteredShared = false;
    const S = save(app);
    if (!S.data.rippers.length) return app.go('start');
    if (!seen(S.data)) return app.go('opening');
    if (played(S.data)) return app.go('hub');
    wipe.cover('#fff6e0');
    return tutorial(app);
  }
  function cancelConnect() {
    const ac = connectAbort;
    connectAbort = null;
    busy = '';
    phase = '';
    offlineFallback = false;
    why = '';
    ac?.abort();
    play('back');
    if (enteredShared) {
      enteredShared = false;
      return app.go(!leads || leads === 'title' ? 'title' : 'hub', { door: 'online' });
    }
    door();
  }
  function spinningTop(ripper) {
    const box = el('div.nturn', { 'aria-hidden': 'true' });
    const turn = Turning.of(app, ripper);
    const mountStrip = () => {
      const c = document.createElement('canvas');
      c.width = turn.strip.width;
      c.height = turn.strip.height;
      c.getContext('2d').drawImage(turn.strip, 0, 0);
      c.className = 'nturn-strip';
      box.replaceChildren(c);
    };
    if (turn.done) {
      mountStrip();
    } else {
      const rock = thumb(app.R, ripper, 224);
      rock.className = 'nturn-rock';
      box.append(rock);
      let off = null;
      const stop = () => {
        off?.();
        off = null;
      };
      off = app.each(() => {
        if (dead) return stop();
        for (let i = 0; i < 2 && !turn.done; i++) turn.more();
        if (turn.done) {
          mountStrip();
          stop();
        }
      });
      stops.push(stop);
    }
    return box;
  }
  function connecting() {
    tidy();
    sig = '';
    const me = self(app),
      art = myArt(me);
    let inner;
    if (busy) {
      const heading = busy === 'server' ? 'Joining world' : busy === 'join' ? 'Joining room' : 'Opening room';
      const extra =
        busy === 'server'
          ? el('p.nwait-sub', {}, 'If none is open, you will start your own.')
          : busy === 'join' && typed
            ? el(
                'div.ntype.seek.nwait-code',
                {},
                el('span.code', { role: 'img', 'aria-label': 'Room code ' + typed }, [...typed].map((c) => el('i.on', {}, c))),
              )
            : null;
      inner = [
        spinningTop(me.ripper),
        el('div.nhead', {}, el('h2', {}, heading)),
        el('p.nwait-say', { role: 'status', 'aria-live': 'polite' }, PHASE_TEXT[phase] || 'Connecting…'),
        extra,
        el('div.nwait-go', {}, btn('.txt', 'Cancel', cancelConnect, { data: { k: 'cancel' } })),
      ];
    } else {
      inner = [
        el('div.nhead', {}, el('h2', {}, 'No server found')),
        el('p.nwait-sub', {}, 'Play offline on this device, or try again.'),
        el(
          'div.nwait-go',
          {},
          btn('.hot.big', 'Play offline', playOffline, { data: { k: 'offline' } }),
          btn('.txt', 'Try again', () => ((offlineFallback = false), shared()), { data: { k: 'retry' } }),
          btn('.txt', 'Rooms', () => ((offlineFallback = false), (enteredShared = false), (why = ''), door()), { data: { k: 'rooms' } }),
          btn('.txt', 'Back', () => app.go(leads === 'title' ? 'title' : 'hub', { door: 'online' }), { data: { k: 'back' } }),
        ),
      ];
    }
    const box = el('div.nbox', {}, el('div.nyou', {}, art.man), el('i.nsheet'), el('div.ndoor.nwait', {}, inner));
    fill(el('section.nroom.at-door.at-wait', {}, back(ground(who(me.person)), ''), box), busy ? 'cancel' : 'offline', 'retry');
  }
  function door() {
    tidy();
    sig = '';
    let ready = false; // putting back what was typed must not send it off again
    const me = self(app),
      art = myArt(me),
      S = save(app),
      nameAlert = el('p.trouble', { role: 'alert', hidden: true }),
      code = codeEntry({
        len: letters,
        onchange: (v) => ready && (typed = v),
        onfull: (v) => ready && join(v),
      }),
      name = el('input', { type: 'text', maxLength: 16, value: me.name, 'aria-label': 'Your name', autocomplete: 'off', spellcheck: false, data: { k: 'name' } }); // prettier-ignore
    code.input.dataset.k = 'code';
    code.input.value = typed;
    code.input.dispatchEvent(new Event('input'));
    ready = true;
    code.input.disabled = name.disabled = !!busy;
    name.onchange = () => {
      const raw = name.value.trim();
      if (raw && catalogue.isOffensiveName?.(raw)) {
        nameAlert.textContent = 'Pick another name.';
        nameAlert.hidden = false;
        play('deny');
        name.value = self(app).name;
        return;
      }
      nameAlert.textContent = '';
      nameAlert.hidden = true;
      S.data.settings.netName = cleanName(raw);
      S.touch?.();
      name.value = self(app).name;
    };
    const option = (mode, title, line, key, go = () => open(mode)) =>
      btn('.nchoice.' + mode, [
        mode === 'ranked'
          ? el('span.nsign', { 'aria-hidden': 'true' }, leagueSign(app.R, 4, 192))
          : el('span.nsign', { 'aria-hidden': 'true', html: mode === 'world' ? compassRose() : mode === 'cup' ? trophy('alley') : shout('VS', 'good', { still: true }) }),
        el('span', {}, el('b', {}, busy === mode ? 'Opening…' : title), el('small', {}, line)),
        el('i', { 'aria-hidden': 'true' }, '›'),
      ], go, { disabled: !!busy, data: { k: key }, 'aria-label': title });
    const whyText =
      why === 'version' && isDesktop()
        ? 'Update available. Quit to update.'
        : why === 'older' && isDesktop()
          ? 'Other player needs to update.'
          : WHY[why] || WHY.lost;
    const steamFriendsBtn = isSteam()
      ? btn('.txt', 'Steam Friends', () => (play('pick'), window.desktop?.openOverlay?.('friends')), { data: { k: 'sfriends' } })
      : null;
    const box = el(
      'div.nbox',
      {},
      el('div.nyou', {}, art.man, art.top),
      el('i.nsheet'),
      el('label.nname', {}, 'Your name', name),
      nameAlert,
      el(
        'div.ndoor',
        {},
        el('div.nhead', {}, el('h2', {}, 'Ranked & rooms'), steamFriendsBtn),
        why === 'version'
          ? btn('.hot.big', isDesktop() ? 'Quit to update' : 'Load again', isDesktop() ? () => window.desktop?.quit?.() : again, { data: { k: 'again' } })
          : el('div.nchoices', { role: 'group', 'aria-label': 'What to play' },
              option('world', 'Open World', 'Free roam', 'world'),
              option('ranked', 'Ranked', 'New season every week', 'ranked', () => (play('pick'), app.go('ranked', { from: 'online' }))),
              option('cup', 'Tournament', '8 players', 'tournament'),
              option('duel', 'Duel', '1 vs 1', 'open')),
        el('div.njoin', {},
          el('h3', { role: 'status' }, busy === 'join' || busy === 'server' ? 'Joining…' : 'Join by code'),
          el('div.ntype' + (busy === 'join' ? '.seek' : ''), {}, code)),
        why ? el('p.nwhy', { role: 'alert' }, whyText) : null,
      ),
    );
    fill(el('section.nroom.at-door', {}, back(ground(who(me.person)), ''), box),
      why === 'version' ? 'again' : why ? 'code' : 'world');
  }
  /** the new page goes on to the room that was typed */
  const again = () => {
    const u = new URL(location.href);
    if (/^[A-Z]{4,5}$/.test(typed)) u.searchParams.set('room', typed);
    if (u.href === location.href) location.reload();
    else location.replace(u);
  };
  async function enter(kind, f) {
    if (busy) return;
    const ac = new AbortController();
    connectAbort = ac;
    busy = kind;
    phase = 'server';
    why = '';
    offlineFallback = false;
    connecting();
    const onPhase = (nextPhase) => {
      if (dead || connectAbort !== ac || ac.signal.aborted) return;
      phase = nextPhase || '';
      const sayEl = P.root.querySelector('.nwait-say');
      if (sayEl) sayEl.textContent = PHASE_TEXT[phase] || 'Connecting…';
      else connecting();
    };
    try {
      const room = await f({ signal: ac.signal, onPhase });
      if (connectAbort === ac) connectAbort = null;
      if (dead || ac.signal.aborted) return room.leave(); // they went away or cancelled meanwhile
      busy = phase = typed = '';
      enteredShared = false;
      if (kind !== 'join' && !room.shared) room.choose({ mode: kind });
      live(app, room);
      on.page = page;
      play('open');
      draw();
      if (room.shared && room.hosting) walk();
      else if (!room.hosting) meet(room);
    } catch (e) {
      if (connectAbort === ac) connectAbort = null;
      if (dead || ac.signal.aborted || e?.why === 'cancelled') return;
      busy = '';
      phase = '';
      if (!e?.why) console.warn('net:', e);
      why = e?.why || 'lost';
      keep(null);
      if (kind === 'server' && why === 'server') {
        offlineFallback = true;
        play('deny');
        return connecting();
      }
      if (came && why === 'code') {
        // by a link or a QR code, and that room is over: they never saw this page, so it is no place to leave them
        address('');
        return app.go('title', { said: 'That room is closed by now. Ask your friend for a new code, or just play.' });
      }
      came = false;
      play('deny');
      door();
    }
  }
  /** Welcome assigns our id. The room list with the actual mode can arrive
   * in a later packet, after the host's location. Wait for that list. */
  function meet(room) {
    let timer;
    const stop = () => { off(); clearTimeout(timer); },
      look = () => {
        if (dead || on?.room !== room || app.name !== 'online' || room.game) return stop();
        if (!room.who(room.id)) return;
        if (room.doc.mode !== 'world') return stop();
        const out = room.doc.people.find(p => p.id !== room.id && p.here && OUT.has(room.where(p.id)?.do));
        if (out && goTo(out.id)) return stop();
        // The host may still be sharing the invitation.
        if (room.where(room.doc.host)?.at && goTo(room.doc.host)) return stop();
        timer ??= setTimeout(() => {
          stop();
          if (!dead && on?.room === room && room.doc.mode === 'world' && !room.game && app.name === 'online') walk();
        }, 1500);
      },
      off = room.on(what => (what === 'where' || what === 'change') && look());
    stopJoin = stop;
    look();
  }
  const walk = (o) => (play('pick'), on.room.set({ ready: false }), app.go('roam', o));
  const shared = () => (play('pick'), enter('server', (o) => joinServer(self(app), kept(), o)));
  const open = (mode) => (play('pick'), enter(mode, (o) => openRoom(self(app), o))),
    join = (code, token) => (play('pick'), (typed = code), enter('join', (o) => joinRoom(code, self(app), token, o)));
  // ---- the room
  const page = {
      draw: (what) => (what === 'pings' ? pings() : draw()),
      nofit(text) {
        play('deny');
        if (bench) bench.say(text);
        else (on.said = text), (on.saidAt = performance.now()), draw();
      },
    },
    nameOf = (p) => p.name || who(p.person).name;
  function pings() {
    const { room } = on;
    for (const e of P.root.querySelectorAll('[data-ping]')) {
      const id = +e.dataset.ping;
      e.replaceChildren(id === room.doc.host ? '' : pingBars(room.pings[id], !room.who(id)?.here));
    }
  }
  const yes = (room, k = 'go') => {
    const r = !!room.who(room.id)?.ready;
    return btn('.big' + (r ? '.nis' : '.hot'), r ? 'Ready!' : 'Ready', () => (play(r ? 'back' : 'pick'), room.set({ ready: !r })), { 'aria-pressed': String(r), data: { k } }); // prettier-ignore
  };
  /** the seconds that are left, wherever they are shown */
  function time() {
    const s = on?.room.swap;
    for (const e of app.ui.querySelectorAll('[data-left]')) {
      const n = s ? String(Math.ceil(s.left)) : '';
      if (e.textContent === n) continue;
      e.textContent = n;
      e.classList.toggle('soon', !!s && s.left <= 5);
      if (s?.go && s.left <= 5 && e.closest('.nfoot')) play('tick');
    }
  }
  /** what there is to do for you now */
  function buttons() {
    const { room } = on,
      d = room.doc,
      l = [],
      cup = d.mode === 'cup' && d.cup,
      won = cup && room.cup?.champion != null,
      hint = (s) => l.push(el('p.nhint', {}, s));
    for (const p of d.people) if (wants(p.id)) l.push(btn('.hot.big', `Yes, battle ${nameOf(p)}`, () => (play('pick'), room.dare(p.id)), { data: { k: 'yes' + p.id } })); // prettier-ignore
    if (room.playing) {
      const see = room.watchable;
      for (const m of see)
        l.push(btn('.hot.big', see.length > 1 ? `Watch ${nameOf(m.seats[0])}` : 'Watch', () => (play('pick'), room.watch(m.id)), { data: { k: 'watch' + m.id } })); // prettier-ignore
      if (!l.length) hint('They are battling');
    } else if (room.swap) {
      // between two rounds: everybody is ready, or the time is up
      l.push(el('b.ntime', { role: 'timer', data: { left: '' } }));
      if (room.upNext.includes(room.id)) l.push(yes(room), btn('.txt', 'Parts', parts, { data: { k: 'parts' } }));
      else hint('Next round soon');
    } else if (room.isCreator) {
      const w = room.hosting ? room.wait : '',
        late = room.upNext.map((i) => room.who(i)).find((p) => p && p.id !== room.id && p.here && !p.ready);
      l.push(btn('.hot.big', won ? 'New cup' : cup ? 'Next round' : d.mode === 'cup' ? 'Start cup' : 'Start', () => (play('pick'), room.start() || play('deny')), { disabled: !!w, data: { k: 'go' } })); // prettier-ignore
      if (w === 'ready' && late) hint(`Waiting for ${nameOf(late)}`);
    } else if (room.upNext.includes(room.id)) {
      l.push(yes(room));
    } else hint(cup ? 'Eliminated' : 'Queued');
    return l;
  }
  const later = () => {
    clearTimeout(t);
    t = setTimeout(() => on && !dead && draw(), 4100);
  };
  // This room is for free roaming. No ready check, CPU opponent or arena.
  function world(room, said) {
    const { doc: d } = room, me = room.who(room.id);
    const now = JSON.stringify(['world', d.people, d.host, room.code, said, room.playing, d.people.map(p => wants(p.id))]);
    if (sig === now) return;
    sig = now;
    tidy();
    const art = myArt(me);
    const here = d.people.filter(p => p.here);
    const people = d.people.map(p => {
      const asks = wants(p.id), self = p.id === room.id;
      const name = self ? 'You' : nameOf(p);
      const label = [el('i', { style: { background: who(p.person).colour } }), el('span', {}, name),
        asks ? el('b', {}, 'Battle?') : p.id === d.host && el('b', {}, 'Host')];
      return el('li' + (p.here ? '' : '.away'), {},
        asks || (room.hosting && !self)
          ? btn('.nplayer', label, () => asks ? room.dare(p.id) : choose(p), { data: { k: 'p' + p.id } })
          : el('div.nplayer', {}, label));
    });
    const steamInvite = isSteam() && !room.shared && room.code
      ? btn('.nlink', 'Invite Steam Friends', () => (play('pick'), window.desktop?.inviteFriends?.()), { data: { k: 'sinvite' } })
      : null;
    const code = el('div.ncode', {},
      el('span.code', { role: 'img', 'aria-label': 'Room code ' + room.code },
        [...(room.code || '')].map(c => el('i.on', {}, c))),
      btn('.nlink', isDesktop() ? 'Copy code' : 'Copy link', link, { data: { k: 'link' }, disabled: !room.code }),
      steamInvite);
    const picture = room.shared || !room.code ? null : scanButton(large);
    const enter = () => {
      const out = here.find(p => p.id !== room.id && OUT.has(room.where(p.id)?.do));
      if (!out || !goTo(out.id)) walk();
    };
    const panel = el('div.ndoor.nworld', {},
      el('div.nhead', {}, el('h2', {}, 'Open World'), btn('.txt', 'Leave', () => P.back(), { data: { k: 'leave' } })),
      room.shared ? el('div.ninvite', {}, el('h3', {}, 'Server lobby'),
        el('p', { role: 'status' }, said || 'Anyone who presses Play can play here.')) :
      el('div.ninvite', {}, el('h3', {}, 'Invite friends'), code,
        el('p', { role: 'status' }, said || '')),
      btn('.hot.big.nenter', 'Enter World', enter, { data: { k: 'walk' } }),
      !room.shared && room.hosting && el('div.nswitch', {}, 'Switch to',
        ['cup', 'duel'].map(mode => btn('.txt', mode === 'cup' ? 'Tournament' : 'Duel',
          () => room.choose({ mode }), { disabled: room.playing, data: { k: 'c' + mode } }))));
    if (picture) panel.querySelector('.ninvite').append(picture);
    fill(el('section.nroom.at-door.at-world', {}, back(ground(who(me.person)), ''),
      el('div.nbox', {},
        el('div.nyou', {}, art.man, art.top), el('i.nsheet'),
        el('div.nparty', {}, el('h3', {}, 'Players  ' + here.length + ' / ' + MOST), el('ul' + (people.length > 8 ? '.many' : ''), {}, people)), panel)),
      'walk', 'link');
    paint(picture);
    if (isDesktop() && !room.shared && room.code) {
      server().then((s) => {
        const b = panel.querySelector('[data-k="link"]');
        if (!b) return;
        const remote = invite(room.code, s);
        b.textContent = /^https:\/\//i.test(remote || '') ? 'Copy link' : 'Copy code';
      });
    }
    if (said) later();
  }
  function draw() {
    if (dead) return;
    if (!on) return busy || offlineFallback ? connecting() : door();
    const { room } = on,
      d = room.doc,
      said = performance.now() - on.saidAt < 4000 ? on.said : '';
    if (scanned && scanned.code !== room.code) scanned.shut(); // the room has a new code: the old one leads nowhere
    if (!room.who(room.id)) return;
    if (d.mode === 'world') return world(room, said);
    if (d.mode === 'cup' && d.cup && room.cup) return cup(said);
    const k = document.activeElement?.dataset?.k,
      now = JSON.stringify([d.people, d.line, d.mode, d.duel, d.pick, d.cupId, d.host, room.arena, d.arena, d.matches.map((m) => m.on), room.code, room.wait, said, d.people.map((p) => wants(p.id))]); // prettier-ignore
    if (now === sig) return;
    sig = now;
    tidy();
    const next = room.upNext,
      duel = d.mode === 'duel',
      two = duel ? [0, 1].map((i) => room.who(next[i])) : [room.who(d.host), d.people.find((p) => p.id !== d.host)],
      A = two[0] ? ground(who(two[0].person)) : '#3b3186',
      Z = two[1] ? ground(who(two[1].person), A) : '#3b3186';
    const side = (p, i) => {
      const cls = 'div.nside' + (i ? '.right' : '');
      if (!p) return el(cls + '.none', {}, el('i.nhole', {}, '?'), el('p.nlab', {}, el('b.slab', {}, duel ? 'Computer' : '8 max'))); // prettier-ignore
      return el(cls + (p.here ? '' : '.away'), {}, portrait(p.person, i), top(p.ripper, 512, 'ntop'), el('p.nlab', {}, el('b.slab', {}, p.ripper.name), el('span.slab', {}, nameOf(p)))); // prettier-ignore
    };
    const line = d.line.map((i) => room.who(i)).filter(Boolean),
      row = [...line, ...d.people.filter((p) => !line.includes(p))],
      spots = new Map();
    const tile = (p) => {
      const c = who(p.person),
        set = p.ready || p.id === d.host,
        face = el('span.nface', { style: { '--c': c.colour } }, el('b', {}, c.name[0])),
        inside = [
          face,
          top(p.ripper, 192, 'nmini'),
          el('span.ncap' + (set ? '.on' : ''), { role: 'img', 'aria-label': set ? 'Ready' : 'Not ready' }),
          el('b.nn', {}, p.id === room.id ? 'You' : nameOf(p)),
          el('span.np', { data: { ping: p.id } }),
          p.wins ? el('small.nwins', { 'aria-label': `${p.wins} won` }, p.wins) : null,
        ],
        cls = '.nt' + (duel && next.includes(p.id) ? '.next' : '') + (p.here ? '' : '.away');
      spots.set(c.id, [...(spots.get(c.id) || []), face]);
      // the host can press somebody: to put them in the next battle, or out of the room
      return el('li', {}, room.hosting && d.people.length > 1 ? btn(cls + '.npress', inside, () => choose(p), { data: { k: 'p' + p.id }, 'aria-label': nameOf(p) }) : el('div' + cls, {}, inside)); // prettier-ignore
    };
    const chips = (name, list, is, f) =>
      el('div.nchips', { role: 'group', 'aria-label': name }, list.map(([id, t, shut]) => btn('.nchip', t, () => (play('tick'), f(id)), { 'aria-pressed': String(id === is), disabled: shut || room.playing, data: { k: 'c' + id } }))); // prettier-ignore
    const S = save(app);
    const how = !room.hosting
      ? el('p.nmode', {}, duel ? (d.duel === 'stay' ? 'Winner stays' : 'Duel') : cupOf(d.cupId).name)
      : [
          chips('Mode', [['world', 'Open World'], ['cup', 'Tournament'], ['duel', 'Duel']], d.mode, (mode) => room.choose({ mode })),
          duel
            ? chips('Players', [['stay', 'Winner stays'], ['pick', 'Pick two']], d.duel, (q) => room.choose({ duel: q, pick: room.upNext })) // prettier-ignore
            : chips('Cup', CUPS.map((c) => [c.id, c.name, S.cupOpen ? !S.cupOpen(c.id) : false]), d.cupId, (q) => room.choose({ cup: q })), // prettier-ignore
        ]; // prettier-ignore
    const free = Array.from({ length: Math.max(0, 8 - row.length) }, () => el('li', {}, el('div.nt.free', {}, el('span.nface')))); // prettier-ignore
    // what the next battle is on, for everybody to see before it starts. The host can press it
    const g = NAMES[room.arena],
      land = [copy(bowl(app.R, room.arena, 320)), el('b', {}, g.name)],
      pick = room.hosting && duel && !room.playing;
    const picture = room.code ? scanButton(large) : null;
    const steamInvite = isSteam() && !room.shared && room.code
      ? btn('.nlink', 'Invite Steam Friends', () => (play('pick'), window.desktop?.inviteFriends?.()), { data: { k: 'sinvite' } })
      : null;
    const box = el(
      'div.nbox',
      {},
      duel ? el('div.nvs', { html: shout('VS') }) : el('div.ntrophy', {}, from(trophy(d.cupId))),
      pick ? btn('.nland', land, grounds, { data: { k: 'land' }, 'aria-label': `Change arena · ${g.name}` }) : el('div.nland', {}, land), // prettier-ignore
      el('div.ncode', {}, el('span.code', { role: 'img', 'aria-label': `Code ${room.code}` }, [...(room.code || '')].map((c) => el('i.on', {}, c))), el('p.naddr'), btn('.nlink', isDesktop() ? 'Copy code' : 'Copy link', link, { hidden: !isDesktop(), data: { k: 'link' } }), steamInvite), // prettier-ignore
      picture,
      said ? el('p.nsaid.slab', { role: 'status' }, said) : null,
      el('ul.nline' + (row.length > 8 ? '.many' : ''), {}, row.map(tile), free),
      el('div.nset', {}, how),
      equal(),
      el('div.ngo', {}, buttons()),
      el('div.nout', {}, btn('.txt', 'Box', toBox, { data: { k: 'box' } }), btn('.txt', 'Leave', () => P.back(), { data: { k: 'leave' } })), // prettier-ignore
    );
    fill(
      el('section.nroom', {}, back(A, Z), el('div.nbox', {}, side(two[0], 0), side(two[1], 1)), paper(), box),
      'go',
      'box',
    );
    stops.push(faces(app, [...new Set(row.map((p) => who(p.person)))], (p, pic) => (spots.get(p.id) || []).forEach((e) => e.replaceChildren(copy(pic))))); // prettier-ignore
    pings();
    // somebody stands on the right: the picture goes small beside the code, or it would lie on their face
    if (picture && two[1]) box.querySelector('.ncode').append(picture);
    paint(picture);
    server().then((s) => {
      const e = box.querySelector('[data-k="link"]');
      if (s?.lan?.length) box.querySelector('.naddr').textContent = s.lan[0].replace('http://', '');
      const remoteUrl = invite(room.code, s);
      const hasRemoteHttps = /^https:\/\//i.test(remoteUrl || '');
      if (isDesktop()) {
        e.textContent = hasRemoteHttps ? 'Copy link' : 'Copy code';
        e.hidden = !room.code;
      } else {
        // a link to this computer alone is of no use to anybody else
        e.hidden = !s || (!s.relay && !s.at && !s.lan?.length && HERE.test(location.hostname));
      }
      if (k === 'link' && !e.hidden) focus(e);
    });
    if (said) later();
  }
  /** the way into this room, for a friend. When the browser does not copy, it stands there to be copied by hand */
  async function link() {
    const s = await server(),
      { room } = on,
      remoteUrl = invite(room.code, s),
      codeOnly = isDesktop() && !/^https:\/\//i.test(remoteUrl || ''),
      url = codeOnly ? room.code : remoteUrl || `${location.origin}/?room=${room.code}`;
    if (!room.code) return play('deny');
    play('pick');
    try {
      await navigator.clipboard.writeText(url);
      on.said = codeOnly ? 'Code copied' : HERE.test(new URL(url).hostname) ? 'This device only' : 'Copied';
      on.saidAt = performance.now();
      return draw();
    } catch {}
    const i = el('input.nurl', { type: 'text', readOnly: true, value: url, 'aria-label': codeOnly ? 'Room code' : 'Link to this room' }),
      n = el('div.nask', { role: 'dialog', 'aria-label': codeOnly ? 'Room code' : 'Link to this room' }, el('h3', {}, codeOnly ? 'Copy this code' : 'Copy this link'), i, btn('.txt', 'Close', () => shut())), // prettier-ignore
      shut = sheet(n, i);
    i.onfocus = i.onclick = () => i.select();
    i.select();
  }
  /** the same link as a QR code beside the code. When only this computer could open it, there is none */
  function paint(b) {
    if (!b) return;
    server().then((s) => {
      const url = b.isConnected && on && invite(on.room.code, s);
      if (!url) return;
      b.show(url);
      // the page was drawn again while it had the focus, and it was not there yet for fill() to give it back
      if (left?.from === 'scan' && document.activeElement?.dataset?.k === left.to) (left = null), focus(b);
    });
  }
  let scanned = null; // the large one is open: { code, shut }
  function large(url) {
    const code = on.room.code,
      node = scan(url, { code }),
      k = document.activeElement?.dataset?.k;
    play('pick');
    scanned = {
      code,
      shut() {
        scanned = null;
        P.close();
        if (P.node === P.root && !P.root.contains(document.activeElement)) focus(P.root.querySelector(`[data-k="${k}"]:not(:disabled)`));
      },
    };
    P.open(node, { back: scanned.shut, word: 'Back' });
  }
  const toBox = () => {
    play('pick');
    on.room.set({ ready: false });
    app.go('box', { back: ['online', { at: app.place?.name }] });
  };
  // ---- a cup that is on: the painted board
  let foot = null,
    shown = '',
    cupIs = '',
    paid = null;
  function cup(said) {
    const { room } = on,
      c = room.doc.cup,
      is = c.id + c.seed + '.' + c.acts.filter((a) => a.type === 'change').length;
    if (bench) room.swap ? bench.draw() : bench.shut();
    sig = '';
    if (!B || cupIs !== is) {
      tidy();
      if (cupIs.split('.')[0] !== is.split('.')[0]) paid = null;
      cupIs = is;
      shown = '';
      foot = el('div.cbtns.nfoot');
      B = board(app, room.cup, { me: room.inCup(room.id) ? room.id : null, foot });
      fill(el('section.nroom.at-cup', {}, B.root, el('p.nsaid.slab', { role: 'status', hidden: true })));
    }
    const s = P.root.querySelector('.nsaid');
    s.hidden = !said;
    s.textContent = said;
    if (said) later();
    if (room.settled) B.show(room.cup);
    B.busy(room.doc.matches.filter((m) => m.on).map((m) => m.cup));
    const won = room.cup.champion != null && room.settled;
    if (won) pay();
    const now = JSON.stringify([room.doc.people.map((p) => [p.id, p.ready, p.here]), room.hosting, room.wait, room.playing, room.watchable.length, won, room.upNext, !!room.swap]); // prettier-ignore
    if (now === shown) return;
    shown = now;
    // the time to change has begun: there is something to do now, so the focus goes there
    const k = !!room.swap === foot.classList.contains('nswap') && document.activeElement?.dataset?.k;
    foot.classList.toggle('nswap', !!room.swap);
    foot.replaceChildren(
      ...(won && paid?.coins ? [el('span.pay.slab', {}, `+${paid.total ?? paid.coins}`)] : []),
      ...buttons(),
      ...(won && room.hosting
        ? [btn('.txt', 'Room', () => room.choose({ newCup: true }), { data: { k: 'room' } })]
        : []),
      btn('.txt', 'Leave', () => P.back(), { data: { k: 'leave' } }),
    );
    time();
    focus((k && foot.querySelector(`[data-k="${k}"]:not(:disabled)`)) || foot.querySelector('button:not(:disabled)'));
  }
  /** once for each cup, and only to somebody who played it themselves to the end */
  function pay() {
    const { room } = on,
      c = room.doc.cup,
      S = save(app),
      key = c.id + c.seed;
    if (!room.inCup(room.id) || room.leftCup(room.id) || S.data.settings.netCup === key) return;
    const at = place(room.cup, seatOf(room.cup, room.id));
    if (at === null) return;
    S.data.settings.netCup = key;
    paid = S.cup?.(c.id, at, c.humans.find((h) => h.id === room.id).ripper.id) || null;
    S.touch?.();
    play('coin');
  }
  /** a sheet on top. Gives what closes it: the focus goes back to where it was, also when the page was drawn again meanwhile */
  function sheet(n, e, gone, on) {
    const k = document.activeElement?.dataset?.k,
      shut = () => {
        gone?.();
        P.close();
        if (P.node === P.root && !P.root.contains(document.activeElement))
          focus(k && P.root.querySelector(`[data-k="${k}"]:not(:disabled)`));
      };
    P.open(el('div.nveil', {}, n), { focus: e, back: shut, on });
    return shut;
  }
  /** a small sheet with a question */
  function ask(title, list) {
    const n = el('div.nask', { role: 'dialog', 'aria-label': title }, el('h3', {}, title), list.map(([text, f, cls = '']) => btn(cls, text, () => (shut(), f?.())))); // prettier-ignore
    const shut = sheet(n, n.querySelector('button'));
  }
  // ---- other parts for the next round: what the bench has for it, on a sheet, with the time that is left
  let bench = null, // { draw, say, shut }
    slot = 'tip';
  function parts() {
    const { room } = on,
      S = save(app),
      me = room.cup.seats[seatOf(room.cup, room.id)].ripper,
      face = (s, id) => pic(partThumb(app.R, s, id, 120, { paint: s === 'cord' ? undefined : me.paint })),
      g = NAMES[room.arena],
      words = el('p.what2', { role: 'status' }),
      info = el('div.info'),
      rack = el('div.rack', { role: 'radiogroup' }),
      go = el('div.go'),
      n = el('div.nask.nfit', { role: 'dialog', 'aria-label': 'Parts' }),
      own = (s) => WORN[s].filter((p) => S.owned?.(s, p.id) || p.id === room.wear(room.id)[s]);
    let look = '',
      cards = [],
      worn = null;
    play('pick');
    if (room.who(room.id)?.ready) room.set({ ready: false });
    const heads = GEARS.map((s) => {
      const b = el('button.slot.bare', { type: 'button', role: 'radio', onclick: () => (play('tick'), open(s)) }, el('span'), el('span', {}, WORD[s])); // prettier-ignore
      b.onfocus = () => document.body.matches('.keys,.pad') && slot !== s && open(s);
      return b;
    });
    function open(s) {
      slot = s;
      look = room.wear(room.id)[s];
      rack.setAttribute('aria-label', WORD[s]);
      cards = own(s).map((p) => {
        const b = el('button.part.bare', { type: 'button', role: 'radio', 'aria-label': p.name, data: { id: p.id } }, face(s, p.id)); // prettier-ignore
        b.onfocus = b.onpointerenter = () => ((look = p.id), draw());
        b.onclick = () => ((look = p.id), room.wear(room.id)[s] === p.id ? draw() : room.fit(s, p.id));
        return b;
      });
      rack.replaceChildren(...cards);
      draw();
    }
    function draw() {
      if (!room.swap) return;
      const w = room.wear(room.id),
        p = part(slot, look);
      if (worn && GEARS.some((s) => worn[s] !== w[s])) play('equip');
      heads.forEach((b, i) => {
        const s = GEARS[i];
        b.setAttribute('aria-checked', String(s === slot));
        if (worn?.[s] !== w[s]) b.firstChild.replaceWith(face(s, w[s]));
      });
      worn = w;
      cards.forEach((c) => {
        c.classList.toggle('worn', c.dataset.id === w[slot]);
        c.setAttribute('aria-checked', String(c.dataset.id === w[slot]));
      });
      words.replaceChildren(el('b', {}, p.name), ' ', p.line || '');
      const r = { ...me, ...w };
      info.replaceChildren(slot === 'cord' ? '' : stats(statsOf(S.wear(r, slot, look), FAIR), look === w[slot] ? null : statsOf(r, FAIR))); // prettier-ignore
    }
    n.append(
      el('div.nwhere', {}, copy(bowl(app.R, room.arena, 320)), el('span', {}, el('b', {}, g.name)), el('b.ntime', { role: 'timer', data: { left: '' } })), // prettier-ignore
      el('div.slots', { role: 'radiogroup', 'aria-label': 'Part' }, heads),
      rack,
      words,
      info,
      go,
    );
    // down from a slot: to what is on. Left and right stay among the parts. The shoulder buttons go from slot to slot, as at the bench
    const to = (e) => (e && e !== document.activeElement && (P.focus(e), play('tick')), true),
      move = (dx, dy) => {
        const a = document.activeElement,
          i = cards.indexOf(a);
        if (heads.includes(a) && dy > 0) return to(cards.find((c) => c.classList.contains('worn')) || cards[0]);
        if (i >= 0 && dx) return to(cards[i + dx]);
        return i >= 0 && dy < 0 && to(heads[GEARS.indexOf(slot)]);
      },
      page = (k) => {
        open(GEARS[(GEARS.indexOf(slot) + k + 4) % 4]);
        return to(heads[GEARS.indexOf(slot)]);
      };
    const shut = sheet(n, heads[GEARS.indexOf(slot)], () => (bench = null), { move, page });
    go.append(btn('.hot', 'Ready', () => (play('pick'), shut(), focus(foot.querySelector('[data-k=go]')), room.set({ ready: true }))), btn('.txt', 'Close', () => shut())); // prettier-ignore
    n.parentNode.classList.add('pg');
    bench = { draw, shut, say: (text) => words.replaceChildren(el('i', {}, text)) };
    open(slot);
    time();
  }
  /** the host picks what to battle on, or leaves it to chance */
  function grounds() {
    const { room } = on,
      is = room.doc.arena,
      one = (id, pic, name, text) =>
        btn('.nground', [pic, el('b', {}, name), el('small', {}, text)], () => (shut(), room.choose({ arena: id }) || play('deny')), { 'aria-pressed': String(id === is), 'aria-label': name }); // prettier-ignore
    play('pick');
    const n = el(
      'div.nask.ngrounds',
      { role: 'dialog', 'aria-label': 'Battle on' },
      el('h3', {}, 'Battle on'),
      one('', el('i.nany', {}, '?'), 'By chance', 'Another one every time'),
      ARENAS.map((id) => one(id, copy(bowl(app.R, id, 320)), NAMES[id].name, NAMES[id].line)),
      btn('.txt', 'Close', () => shut()),
    );
    const shut = sheet(n, n.querySelector('[aria-pressed=true]'));
  }
  function choose(p) {
    const { room } = on,
      l = [];
    play('pick');
    if (room.doc.mode === 'duel' && !room.playing && p.here) {
      const now = [...room.upNext];
      for (const i of [0, 1])
        if (now[i] !== p.id)
          l.push([i ? 'Right' : 'Left', () => room.choose({ duel: 'pick', pick: now[1 - i] === p.id ? [now[1], now[0]] : now.map((q, k) => (k === i ? p.id : q)) })]); // prettier-ignore
    }
    if (isSteam() && isSteamId64(p?.steamId)) l.push(['Steam Profile', () => window.desktop?.openProfile?.(p.steamId)]);
    if (p.id !== room.id) l.push(['Remove', () => room.kick(p.id)]);
    l.push(['Close', null, '.txt']);
    ask(nameOf(p), l);
  }
  function away() {
    if (busy) return cancelConnect();
    if (offlineFallback) {
      offlineFallback = false;
      enteredShared = false;
      return app.go(leads === 'title' ? 'title' : 'hub', { door: 'online' });
    }
    if (!on) return app.go(leads === 'title' ? 'title' : 'hub', { door: 'online' });
      const bye = () => {
        const room = on?.room;
        on = null;
        stopClock();
        befriend(null);
        keep(null);
        syncSteamRoom(null);
        address('');
        room?.leave();
        app.go('hub', { door: 'online' });
      };
    ask('Leave the room?', [['Stay', null, '.hot'], ['Leave', bye]]); // prettier-ignore
  }
  return {
    enter(o = {}) {
      // a friend's link, and nothing to battle with yet: first make one, then on into that room
      if (!on && !save(app).data.rippers.length) {
        if (/^[a-z]{4,5}$/i.test(o.code || '')) asked(o.code.toUpperCase());
        return app.go('start', { next: o.shared ? 'server' : 'online' });
      }
      P = shell(app, 'online', { back: away, word: () => (on ? '' : 'Back'), inner: '' });
      P.eye.to([0, 1.5, 3.4], [0, 0.8, 0], 40, true);
      stopTime = app.each(time);
      why = o.why || '';
      if (o.door !== 'ranked') leads = o.from || ''; // coming back from Ranked does not change it
      if (on) {
        on.page = page;
        on.over = null;
        renew(app, on.room); // a battle, or the box, may have changed it
        return draw();
      }
      const was = kept(),
        code = typeof o.code === 'string' && /^[a-z]{4,5}$/i.test(o.code) ? o.code.toUpperCase() : why ? '' : asked();
      came = !!code && !o.shared;
      server().then((s) => {
        if (dead || !(s?.letters > 0) || s.letters === letters) return;
        letters = Math.min(5, s.letters);
        if (!on && !busy && !offlineFallback) door();
      });
      if (o.shared || (!code && !why && was?.shared)) {
        enteredShared = true;
        return void shared();
      }
      if (code) return void join(code, was?.code === code ? was.token : undefined);
      if (was?.code && was.token && !why) return void join(was.code, was.token);
      door();
    },
    leave() {
      dead = true;
      connectAbort?.abort();
      connectAbort = null;
      busy = '';
      phase = '';
      offlineFallback = false;
      selfArt?.man?.stop?.();
      selfArt = null;
      bench = null;
      stopTime?.();
      stopJoin?.();
      clearTimeout(t);
      tidy();
      if (on?.page === page) on.page = null;
      P?.leave();
    },
  };
};
/** for the scenes and the tests: the room we are in */
export const current = () => on?.room || null;
/** f(text, what): what happens in the room, in words. null: nobody listens any more */
export const onsay = (f) => (heard = f);
