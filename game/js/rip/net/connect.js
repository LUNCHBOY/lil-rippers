// How a room finds its people: a code of four letters, five when strangers can reach the server, at our own small server (rooms.mjs), then straight from computer to computer.
//
//   await server()                    { rooms, lan: [addresses], relay, stun, letters, at } or false: there is no server that knows about rooms
//   await openRoom(me)                a Room we host. room.code
//   await joinRoom(code, me, token)   a Room somebody else hosts. Throws an Error with a `why`: code · busy · far · or what the host said
//   between(seat, calm)               no room: only the way between two whom the server has brought together for a ranked battle (ladder.js)
//
// From GitHub Pages the server is a computer of ours somewhere else. When it is off, public relays introduce people (../../net/meet.js).
// With our own server nothing outside is asked. Friends in other houses need the owner of the server to allow it there (serve.mjs --friends, --relay, --stun):
// see docs/notes/net.md. With a relay the straight way gets a few seconds to itself, then both are tried, and the first that opens is taken. The
// straight way is tried again now and then, and once it opens everything goes there, without a break. When it breaks, back again (way.js).
import { RtcLink, Mail, hasRooms, canConnect, worsen, getDiscoveryEpoch } from '../../net/transport.js';
import { Relay } from '../../net/relay.js';
import { PHASE } from '../words.js';
import { Room, MOST } from './room.js';
import { Way } from './way.js';
import { written, print } from './print.js';
const WAIT = 12000,
  HEAD = 2500, // ms the straight way has for itself
  LATE = 540, // ticks into a round, nine seconds: from there on it may be decided any moment
  KNOWN_TTL = 5000,
  err = (why, more) => Object.assign(new Error(more || why), { why }),
  checkAbort = (signal) => {
    if (signal?.aborted) throw err('cancelled');
  },
  raceCancel = (promise, signal) => {
    if (!signal) return promise;
    if (signal.aborted) return Promise.reject(err('cancelled'));
    return new Promise((ok, no) => {
      const onAbort = () => no(err('cancelled'));
      signal.addEventListener('abort', onAbort, { once: true });
      promise.then(
        (v) => {
          signal.removeEventListener('abort', onAbort);
          ok(v);
        },
        (e) => {
          signal.removeEventListener('abort', onAbort);
          no(signal.aborted ? err('cancelled') : e);
        },
      );
    });
  };
let known = null,
  knownAt = 0,
  knownEpoch = -1;
const isKnownFresh = () => !!known && knownEpoch === getDiscoveryEpoch() && performance.now() - knownAt < KNOWN_TTL;
// A room can also work over the server relay without a direct peer connection.
export const server = (opts = {}) => {
  const { signal, force = false } = opts || {};
  if (signal?.aborted) return Promise.reject(err('cancelled'));
  if (!force && isKnownFresh()) return raceCancel(known, signal);
  const p = hasRooms({ signal, force }).then(
    (s) => {
      if (s && (canConnect() || (s.relay && typeof WebSocket === 'function'))) {
        known = Promise.resolve(s);
        knownAt = performance.now();
        knownEpoch = getDiscoveryEpoch();
        return s;
      }
      known = null;
      knownAt = 0;
      return false;
    },
    (e) => {
      if (signal?.aborted || e?.name === 'AbortError') throw err('cancelled');
      throw e;
    },
  );
  return raceCancel(p, signal);
};
/** the server hands out other rules by now than this page has: it has to be loaded again before it can play with anybody */
const stale = async (opts = {}) => {
  const { signal } = opts || {};
  checkAbort(signal);
  let s;
  if (isKnownFresh()) {
    s = await raceCancel(known, signal);
  } else {
    try {
      s = await hasRooms({ ...opts, force: true });
    } catch (e) {
      if (signal?.aborted || e?.name === 'AbortError') throw err('cancelled');
      throw e;
    }
    checkAbort(signal);
    if (s) {
      known = Promise.resolve(s); // from GitHub Pages our server may have come or gone since we last asked
      knownAt = performance.now();
      knownEpoch = getDiscoveryEpoch();
    }
  }
  checkAbort(signal);
  return !!written() && !!s?.rules && s.rules !== written();
};
/** a connection. Which addresses it may use is up to our server: none but our own unless its owner set one */
const link = async (signal) => {
  if (!canConnect()) throw err('far');
  const s = await server(),
    urls = (Array.isArray(s?.stun) ? s.stun : []).filter((u) => /^stuns?:[\w.-]+(:\d+)?$/.test(u)).slice(0, 3);
  return worsen(new RtcLink({ signal, servers: urls.length ? [{ urls }] : [] }));
};
const said = (e) => err(e.status === 404 ? 'code' : e.status === 429 || e.status === 503 ? 'busy' : 'lost', e.message);
/** nothing is changed while a round is about to be decided */
const calm = (room) => {
  const b = room?.game?.session.battle;
  return !b || b.phase !== PHASE.FIGHT || (b.bag?.allT ?? 0) < LATE;
};
/** host: answer everybody who writes to our letterbox, or comes through the server. Their seat (g12 -> 12) says who it is, whichever way they come */
function door(room, mail) {
  const ways = (room.ways = new Map());
  room.mail?.stop.abort();
  room.mail = mail;
  room.code = mail.code;
  const to = (n) => {
    let w = ways.get(n);
    if (w && !w.over) return w;
    w = new Way({ make: link, signal: (q) => mail.send('g' + n, q.m), calm: () => calm(room) });
    w.seat = n;
    ways.set(n, w);
    w.onopen = () => (room.over ? w.close() : room.link(w));
    return w;
  };
  mail.on = (from, m) => {
    const n = /^g(\d{1,5})$/.test(from) ? +from.slice(1) : 0,
      is = ways.get(n);
    if (!n || (!(is && !is.over) && (m?.type !== 'offer' || [...ways.values()].filter((w) => !w.open).length >= MOST)))
      return;
    to(n).hear({ a: 1, m }); // only the first try comes by letter
  };
  mail.onend = async () => {
    // the letterbox is gone (the server was started again). Whoever is here stays, new people need a new code
    if (room.over || !room.hosting || room.mail !== mail) return;
    try {
      door(room, await Mail.host());
      room.changed();
    } catch {
      room.code = '';
      room.say('change');
    }
  };
  const far = async () => {
    const s = await server();
    if (!s?.relay || room.over || room.mail !== mail) return;
    room.relay?.end();
    const R = (room.relay = new Relay(mail));
    R.onlink = (l) => to(l.n).add(l, true);
    // the line to the server broke: people must be able to come back this way. If the letterbox is gone too, mail.onend finds a new one
    R.onend = (code) => {
      if (code === 4009) return; // stale host term epoch: never reconnect into split-brain kick-war
      if (room.relay === R && !room.over) setTimeout(far, 1000);
    };
  };
  far();
}
/** a guest's way to the host of this code: { way, relay, end() }. Straight, or through the server if it offers that. Whichever opens first is
 *  taken, the other one stays there or is tried again (way.js). The line to the server also leads to the other guests */
async function reach(at, seat, opts = {}) {
  const { signal } = opts || {};
  checkAbort(signal);
  let mail;
  try {
    mail = seat || (await Mail.join(at.code, { signal }));
  } catch (e) {
    if (signal?.aborted || e?.name === 'AbortError') throw err('cancelled');
    throw said(e);
  }
  if (signal?.aborted) {
    mail.stop.abort();
    throw err('cancelled');
  }
  const isAuth = !!mail?.serverAuth;
  if (isAuth) mail.stop.abort();
  let s;
  try {
    s = await server({ signal });
  } catch (e) {
    mail.stop.abort();
    throw e;
  }
  if (signal?.aborted) {
    mail.stop.abort();
    throw err('cancelled');
  }
  const way = isAuth
      ? new Way({ first: false, make: () => Promise.reject(err('far')), signal: () => {}, calm: () => calm(at.room) })
      : new Way({ first: true, make: link, signal: (q) => mail.send('host', q.m), calm: () => calm(at.room) }),
    line = { way, relay: null, over: false, miss: 0, serverAuth: isAuth, mail };
  let retryTimer = 0,
    stopMailTimer = 0,
    soon = 0,
    lost = () => {},
    tried = isAuth;
  const dial = () => {
    if (line.over || line.relay || !s?.relay) return;
    const R = (line.relay = new Relay(mail));
    R.onlink = (l) => ((line.miss = 0), way.over ? l.close() : way.add(l, true));
    R.onend = (code) => {
      if (line.relay === R) line.relay = null;
      if (code === 4009) {
        line.over = true;
        if (!way.open) lost();
        return;
      }
      // the seat is ours as long as the table is there
      if (!line.over && ++line.miss < 8) retryTimer = setTimeout(dial, Math.min(20000, 500 * 2 ** line.miss));
      if (!way.open) lost();
    };
  };
  line.end = () => {
    line.over = true;
    clearTimeout(soon);
    clearTimeout(retryTimer);
    clearTimeout(stopMailTimer);
    mail.stop.abort();
    line.relay?.end();
  };
  if (!isAuth) mail.on = (_, m) => way.hear({ a: 1, m });
  const beat = setInterval(() => way.tick(), 50);
  try {
    await new Promise((ok, no) => {
      let settled = false;
      const onAbort = () => finish(no, err('cancelled'));
      const finish = (fn, arg) => {
        if (settled) return;
        settled = true;
        clearTimeout(t);
        signal?.removeEventListener('abort', onAbort);
        fn(arg);
      };
      const t = setTimeout(() => finish(no, err('far')), WAIT);
      if (signal?.aborted) return finish(no, err('cancelled'));
      signal?.addEventListener('abort', onAbort, { once: true });
      // no straight way: then only the other one is left. Neither: nothing
      lost = () => tried && !line.relay && finish(no, err('far'));
      way.onfail = () => ((tried = true), dial(), lost());
      way.onopen = () => finish(ok);
      if (!isAuth) mail.onend = () => way.open || finish(no, err('code'));
      if (isAuth) {
        if (!s?.relay) return finish(no, err('far'));
        dial();
      } else {
        soon = setTimeout(dial, canConnect() ? HEAD : 0);
      }
    });
  } catch (e) {
    clearTimeout(soon);
    line.end();
    way.close();
    throw e;
  } finally {
    clearInterval(beat);
  }
  // what is still on its way by letter belongs to the first try
  if (!isAuth) stopMailTimer = setTimeout(() => mail.stop.abort(), WAIT + 3000);
  return line;
}
function make(o, at) {
  const others = new Set(), // our ways to other guests
    room = new Room({
      ...o,
      wire(id, signal, first) {
        const w = new Way({
          first,
          make: link,
          signal,
          far: () => at.line?.relay?.guest(room.who(id)?.seat || 0) || null,
          calm: () => calm(room),
        });
        others.add(w);
        return w;
      },
      tick() {
        for (const w of [at.line?.way, ...others, ...(room.ways?.values() || [])]) w?.tick();
        for (const w of others) if (w.over) others.delete(w);
        for (const [n, w] of room.ways || []) if (w.over) room.ways.delete(n);
      },
      again: () => reach(at).then((l) => ((room.over ? l : at.line)?.end(), room.over ? null : ((at.line = l), l.way))),
      mail: () => (room.mail ? { code: room.mail.code, key: room.mail.key } : null),
      open(m) {
        // the one before us gave us the key to the letterbox. If not, or if it does not fit any more, door() asks for a new one
        if (m && /^[A-Z]{4,5}$/.test(m.code) && typeof m.key === 'string') return door(room, new Mail(m.code, 'host', m.key.slice(0, 64))); // prettier-ignore
        Mail.host().then((q) => (room.over ? q.close() : (door(room, q), room.say('change'))), () => {}); // prettier-ignore
      },
    });
  at.room = room;
  room.on((what) => {
    if (what !== 'end') return;
    // what was said last still has to get there
    setTimeout(() => {
      for (const w of others) w.close();
      setTimeout(() => (room.relay?.end(), at.line?.end()), 300);
    }, 250);
    // somebody else goes on with this code: only stop listening. Nobody there: close it
    if (room.mail) room.deputy && room.id === room.doc.host ? room.mail.stop.abort() : room.mail.close();
  });
  return room;
}
export async function openRoom(me, opts = {}) {
  const { signal, onPhase } = opts || {};
  checkAbort(signal);
  onPhase?.('server');
  if (!(await server({ signal }))) throw err('server');
  if (await stale({ signal })) throw err('version');
  checkAbort(signal);
  onPhase?.('host');
  const seat = await Mail.host({ v: print(), signal }).catch((e) =>
    Promise.reject(signal?.aborted || e?.name === 'AbortError' ? err('cancelled') : said(e)),
  );
  if (signal?.aborted) {
    seat.close();
    throw err('cancelled');
  }
  if (seat.serverAuth) {
    onPhase?.('peer');
    return guestSeat(seat.code, me, '', seat, { signal });
  }
  const room = hostSeat(me, seat);
  if (signal?.aborted) {
    room.leave();
    throw err('cancelled');
  }
  return room;
}
export async function joinServer(me, previous, opts = {}) {
  const { signal, onPhase } = opts || {};
  checkAbort(signal);
  onPhase?.('server');
  if (!(await server({ signal }))) throw err('server');
  if (await stale({ signal })) throw err('version');
  checkAbort(signal);
  onPhase?.('world');
  const seat = await Mail.lobby(print(), { signal }).catch((e) =>
    Promise.reject(signal?.aborted || e?.name === 'AbortError' ? err('cancelled') : said(e)),
  );
  if (signal?.aborted) {
    seat.close();
    throw err('cancelled');
  }
  const token = previous?.code === seat.code ? previous.token : '';
  let room;
  if (seat.serverAuth || seat.id !== 'host') {
    onPhase?.('peer');
    room = await guestSeat(seat.code, me, token, seat, { signal });
  } else {
    onPhase?.('host');
    room = hostSeat(me, seat);
  }
  if (signal?.aborted) {
    room.leave();
    throw err('cancelled');
  }
  room.shared = true;
  if (room.hosting && !seat.serverAuth) room.choose({ mode: 'world' });
  return room;
}
function hostSeat(me, seat) {
  const mail = seat,
    room = make({ host: true, me }, { code: mail.code });
  door(room, mail);
  return room;
}
export async function joinRoom(code, me, token = '', opts = {}) {
  const { signal, onPhase } = opts || {};
  checkAbort(signal);
  onPhase?.('server');
  if (!(await server({ signal }))) throw err('server');
  if (await stale({ signal })) throw err('version');
  checkAbort(signal);
  onPhase?.('peer');
  return guestSeat(String(code).toUpperCase(), me, token, undefined, { signal });
}
/**
 * Two at a table of the server, and nothing else: seat is what it gave us, calm() as in way.js. One of them calls (g1), the other one (host) answers.
 * Straight first, through the server as well after a moment. When every way is gone both begin again, as long as it is wanted.
 *   send(bytes) tell(message) onpacket onmessage      as with any link       tick()  about twenty times a second       end()       trip  ms
 */
export function between(seat, calm) {
  const first = seat.id !== 'host',
    mail = new Mail(seat.code, seat.id, seat.key),
    line = { onpacket() {}, onmessage() {}, over: false, moves: 0 },
    say = (m) => mail.send(first ? 'host' : 'g1', m);
  let way = null,
    relay = null,
    k = 0, // which way this is, counted by the one who calls. Letters about another one are old
    again = 0,
    miss = 0;
  const make = (n) => {
    k = n;
    const w = (way = new Way({ first, make: link, signal: (q) => say({ k: n, q }), calm }));
    line.moves++;
    w.onpacket = (a) => w === way && line.onpacket(a);
    w.onmessage = (m) => w === way && line.onmessage(m);
    w.onclose = () => {
      if (w !== way || line.over) return;
      if (first) again = performance.now() + 700;
      else say({ k: n, again: 1 });
    };
  };
  const dial = () => {
    if (line.over) return;
    const R = (relay = new Relay(mail));
    R.onlink = (l) => ((miss = 0), way.over ? l.close() : way.add(l, true));
    R.onend = () => relay === R && !line.over && setTimeout(dial, Math.min(5000, 400 * 2 ** miss++));
  };
  mail.on = (_, m) => {
    if (line.over || !Number.isInteger(m?.k)) return;
    if (first) return void (m.k === k && (m.again ? (again ||= performance.now()) : m.q && way.hear(m.q)));
    if (m.k < k) return;
    if (m.k > k) {
      // they have begun again, and so do we: a new line to the server too, or it would think that we are still talking on the old one
      const old = way;
      make(m.k);
      old.close();
      relay?.end();
    }
    if (m.q) way.hear(m.q);
  };
  make(1);
  const soon = setTimeout(dial, canConnect() ? HEAD : 0);
  line.send = (a) => way.send(a);
  line.tell = (m) => way.tell(m);
  line.tick = () => {
    if (again && performance.now() >= again) {
      again = 0;
      const old = way;
      make(k + 1);
      old.close();
      relay?.end();
    }
    way.tick();
  };
  line.end = () => {
    if (line.over) return;
    line.over = true;
    clearTimeout(soon);
    way.close();
    // what was said last still has to get there
    setTimeout(() => (relay?.end(), mail.stop.abort()), 400);
  };
  Object.defineProperty(line, 'open', { get: () => way.open });
  Object.defineProperty(line, 'far', { get: () => way.far });
  return line;
}
async function guestSeat(code, me, token, seat, opts = {}) {
  const { signal } = opts || {};
  checkAbort(signal);
  const at = { code },
    line = (at.line = await reach(at, seat, { signal }));
  if (signal?.aborted) {
    line.end();
    line.way.close();
    throw err('cancelled');
  }
  const room = make({ me, token }, at);
  room.code = code;
  if (seat?.serverAuth || line.serverAuth) room.doc.serverAuth = true;
  room.link(line.way);
  if (typeof globalThis.addEventListener === 'function') {
    const bye = () => room.leave();
    globalThis.addEventListener('pagehide', bye, { once: true });
    globalThis.addEventListener('beforeunload', bye, { once: true });
    room.on((what) => {
      if (what === 'end') {
        globalThis.removeEventListener('pagehide', bye);
        globalThis.removeEventListener('beforeunload', bye);
      }
    });
  }
  return new Promise((ok, no) => {
    let done = false;
    const cleanup = () => {
      clearTimeout(t);
      stop();
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      if (done) return;
      done = true;
      cleanup();
      room.leave();
      line.end();
      line.way.close();
      no(err('cancelled'));
    };
    const t = setTimeout(() => room.finish('far'), 8000),
      stop = room.on((what, d) => {
        if (what !== 'welcome' && what !== 'end') return;
        if (done) return;
        done = true;
        cleanup();
        // we have just asked: ours are the newest rules, so it is the others who have to load the page again
        what === 'end' ? no(err(d.why === 'version' && written() ? 'older' : d.why || 'lost')) : ok(room);
      });
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
