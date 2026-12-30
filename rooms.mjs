// Room codes: a tiny post office that lets two browsers find each other. It passes notes between a host and their guests until they are
// connected directly, and then has nothing more to do: no part of a game ever goes through here. Everything is in memory, small, and
// forgotten soon. All requests are POST /net/<what> with JSON.
//
//   host {}                         -> { code, id: 'host', key }
//   join { code }                   -> { code, id: 'g1', key }
//   send { code, id, key, to, m }   -> {}            guests can only write to the host
//   poll { code, id, key }          -> { mail: [{ from, m }] }    waits up to 20 s for something to arrive
//   close { code, id, key }         -> {}            hello {} -> { rooms: true, lan: [addresses], relay, stun: [addresses], letters, at, rules, ranked }
// more: other questions under /net/, those of ladder.mjs. ranked: there are some. pair(): a table for two whom the ladder has brought together
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels: no accidental words, and nothing that looks like a number
export function rooms(o = {}) {
  const L = {
    rooms: 50,
    own: 50, // open at once from one address
    letters: 4, // in a code. More when strangers can reach us
    guests: 500, // seats handed out at one table are four times this. Whoever comes back takes a new one
    mail: 400, // notes waiting for one person
    note: 12000, // bytes in one request
    routeLimits: { progress: 512 * 1024, moves: 64 * 1024 }, // per-route body size limits
    routeRates: { progress: 20, auth: 30, host: 20, lobby: 80 }, // per-IP requests per 60 seconds
    idle: 15 * 60e3,
    old: 6 * 3600e3,
    wait: 20000,
    each: 900, // requests from one address in 10 seconds
    guess: 10, // wrong codes from one address in a minute
    guesses: 40, // and from everybody together. A code is short, so this is what keeps strangers out
    from: (q) => q.socket.remoteAddress || '?', // who asks
    allowedOrigin: null, // (origin, req) => boolean; null = strict same-origin
    lobbyHandler: null, // (body, who) => seat object for authoritative sharded lobbies
    hostHandler: null, // (body, who) => seat object for authoritative private rooms
    ...o,
    routeRates: o.routeRates === null ? null : { progress: 20, auth: 30, host: 20, lobby: 80, ...(o.routeRates || {}) },
  };
  const all = new Map(),
    seen = new Map(),
    wrong = { t: 0, n: 0 },
    now = () => Date.now();
  const key = () => randomBytes(18).toString('base64url'),
    is = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const err = (status, error) => Object.assign(new Error(error), { status });
  const drop = (r) => {
    all.delete(r.code);
    for (const [v, q] of lobbies) if (q === r) lobbies.delete(v);
    for (const b of r.boxes.values()) b.wake?.();
  };
  const sweep = setInterval(() => {
    const t = now();
    for (const r of all.values()) if (t - r.used > L.idle || t - r.born > L.old) drop(r);
    for (const [k, v] of seen) if (t - (v.last ?? v.t) > 60e3) seen.delete(k);
  }, 30e3);
  sweep.unref?.();
  const box = () => ({ key: key(), mail: [], wake: null });
  const count = (who, what = '') => {
    const t = now();
    let q = seen.get(who);
    if (!q) {
      if (seen.size > 5000) throw err(503, 'Too busy.');
      seen.set(who, (q = { name: who, t, last: t, n: 0, bad: 0, badT: t, routes: {} }));
    }
    q.last = t;
    if (t - q.t > 10e3) (q.t = t), (q.n = 0);
    if (t - q.badT > 60e3) (q.badT = t), (q.bad = 0);
    if (++q.n > L.each) throw err(429, 'Too many requests. Wait a moment.');
    const rLimit = what && L.routeRates && Object.hasOwn(L.routeRates, what) ? L.routeRates[what] : 0;
    if (rLimit > 0) {
      let rq = q.routes[what];
      if (!rq || t - rq.t > 60e3) q.routes[what] = rq = { t, n: 0 };
      if (++rq.n > rLimit) throw err(429, 'Too many requests. Wait a moment.');
    }
    return q;
  };
  const room = (b) => {
    const r = typeof b.code === 'string' && b.code.length < 12 && all.get(b.code.toUpperCase());
    if (!r) throw err(404, 'There is no room with that code.');
    return r;
  };
  const mine = (b) => {
    const r = room(b),
      x = typeof b.id === 'string' && r.boxes.get(b.id);
    if (!x || !is(b.key, x.key)) throw err(403, 'That is not your seat.');
    r.used = now();
    return [r, x];
  };
  // Allocate one shared lobby synchronously, even when two players arrive together. One for each version of the game: they cannot play with each other
  const lobbies = new Map();
  const open = (by, { serverAuth = false } = {}) => {
    const space = LETTERS.length ** L.letters;
    if (all.size >= space) throw err(503, 'Too many rooms are open here.');
    const maxTries = Math.min(256, Math.max(32, space * 2));
    let code = '';
    for (let i = 0; i < maxTries; i++) {
      const candidate = Array.from({ length: L.letters }, () => LETTERS[randomInt(LETTERS.length)]).join('');
      if (!all.has(candidate)) {
        code = candidate;
        break;
      }
    }
    if (!code) throw err(503, 'Too many rooms are open here.');
    const x = box();
    all.set(code, { code, by, born: now(), used: now(), n: 0, term: 0, serverAuth, boxes: new Map([['host', x]]) });
    return { code, id: 'host', key: x.key };
  };
  const openServerRoom = () => open('server', { serverAuth: true });
  const joinSeat = (code) => {
    const r = all.get(String(code || '').toUpperCase());
    if (!r) throw err(404, 'There is no room with that code.');
    if (r.boxes.size > L.guests * 4) throw err(429, 'Too many people have tried this room.');
    const id = 'g' + ++r.n,
      x = box();
    r.boxes.set(id, x);
    r.used = now();
    return { code: r.code, id, key: x.key, ...(r.serverAuth && { serverAuth: true }) };
  };
  const pair = () => {
    if (all.size >= L.rooms) throw err(503, 'Too many rooms are open here.');
    const host = open('ranked'),
      r = all.get(host.code),
      x = box();
    r.boxes.set('g' + ++r.n, x);
    return [host, { code: r.code, id: 'g1', key: x.key }];
  };
  const does = {
    ...L.more,
    lobby(b, who) {
      if (L.lobbyHandler) return L.lobbyHandler(b, who);
      const v = typeof b.v === 'string' ? b.v.slice(0, 24) : '',
        lobby = lobbies.get(v);
      if (lobby && all.get(lobby.code) === lobby) {
        // Host polls last up to 20 seconds. Guest attempts must never keep an abandoned lobby alive.
        if (now() - lobby.lastHost < 55000) return does.join({ code: lobby.code }, who);
        drop(lobby);
      }
      const seat = does.host({}, who);
      const r = all.get(seat.code);
      r.lastHost = now();
      lobbies.set(v, r);
      return seat;
    },
    hello: (b, who, gone, q) => ({ rooms: true, lan: L.lan?.(q) || [], relay: L.relay === true, stun: L.stun || [], letters: L.letters, at: L.at || '', rules: L.rules?.() || '', ranked: !!L.more }), // prettier-ignore
    host(b, who) {
      if ([...all.values()].filter((r) => r.by === who.name).length >= L.own)
        throw err(429, 'Too many rooms are open.');
      if (all.size >= L.rooms) throw err(503, 'Too many rooms are open here.');
      if (L.hostHandler) return L.hostHandler(b, who);
      return open(who.name);
    },
    join(b, who) {
      let r;
      if (now() - wrong.t > 60e3) (wrong.t = now()), (wrong.n = 0);
      // when many are guessing, whoever is wrong once has to wait. Somebody who types the right code at once still gets in
      if (who.bad >= L.guess || (who.bad && wrong.n >= L.guesses))
        throw err(429, 'Too many wrong codes. Wait a minute.');
      try {
        r = room(b);
      } catch (e) {
        who.bad++;
        wrong.n++;
        throw e;
      }
      if (r.boxes.size > L.guests * 4) throw err(429, 'Too many people have tried this room.');
      const id = 'g' + ++r.n,
        x = box();
      r.boxes.set(id, x);
      r.used = now();
      return { code: r.code, id, key: x.key, ...(r.serverAuth && { serverAuth: true }) };
    },
    send(b) {
      const [r] = mine(b),
        to = b.id === 'host' ? r.boxes.get(b.to) : b.to === 'host' && r.boxes.get('host');
      if (!to || !b.m || typeof b.m !== 'object') throw err(400, 'Nobody to send that to.');
      if (to.mail.length >= L.mail) throw err(429, 'Their letterbox is full.');
      to.mail.push({ from: b.id, m: b.m });
      to.wake?.();
      return {};
    },
    async poll(b, who, gone) {
      const [r, x] = mine(b);
      if (b.id === 'host' && Number.isInteger(b.term)) {
        if (b.term < (r.term || 0)) throw err(409, 'Stale host term.');
        if (b.term > (r.term || 0)) r.term = b.term;
      }
      if (r.lastHost && b.id === 'host') r.lastHost = now();
      x.wake?.(); // only one poll at a time
      if (!x.mail.length)
        await new Promise((ok) => {
          const t = setTimeout(ok, L.wait);
          x.wake = () => (clearTimeout(t), ok());
          gone(x.wake);
        });
      x.wake = null;
      if (!all.has(r.code)) throw err(404, 'The room has closed.');
      return { mail: x.mail.splice(0) };
    },
    close(b) {
      const [r] = mine(b);
      if (b.id === 'host') drop(r);
      else r.boxes.delete(b.id);
      return {};
    },
  };
  /** answers a request under /net/ */
  async function handle(q, r) {
    const corsHeaders = (q) => {
      const from = q.headers.origin;
      if (!from || !L.allowedOrigin) return {};
      if (!L.allowedOrigin(from, q)) return {};
      return {
        'access-control-allow-origin': from,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type, x-rip-client',
        'access-control-max-age': '86400',
        vary: 'origin',
      };
    };
    const answer = (status, o) => {
      if (r.headersSent || r.destroyed) return;
      r.writeHead(status, {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        ...corsHeaders(q),
      });
      r.end(JSON.stringify(o));
    };
    try {
      if (q.method === 'OPTIONS') {
        const ch = corsHeaders(q);
        if (q.headers.origin && !Object.keys(ch).length) throw err(403, 'Not from this page.');
        r.writeHead(204, { 'cache-control': 'no-store', ...ch });
        return r.end();
      }
      const what = q.url.slice(5).split('?')[0];
      if (q.method !== 'POST' || !Object.hasOwn(does, what)) throw err(404, 'No such thing.');
      // only our own pages may ask: other sites cannot send JSON here without the browser naming them
      if (!/^application\/json\b/.test(q.headers['content-type'] || '')) throw err(415, 'JSON only.');
      const from = q.headers.origin;
      if (from) {
        if (L.allowedOrigin) {
          if (!L.allowedOrigin(from, q)) throw err(403, 'Not from this page.');
        } else {
          let h = '';
          try {
            h = new URL(from).host;
          } catch {}
          if (h !== q.headers.host) throw err(403, 'Not from this page.');
        }
      }
      const who = count(L.from(q), what);
      const maxBytes = (L.routeLimits && Object.hasOwn(L.routeLimits, what) ? L.routeLimits[what] : L.note) || L.note;
      let n = 0;
      const l = [];
      for await (const c of q) {
        if ((n += c.length) > maxBytes) throw err(413, 'Too long.');
        l.push(c);
      }
      let b;
      try {
        b = JSON.parse(Buffer.concat(l).toString('utf8') || '{}');
      } catch {
        throw err(400, 'That is not JSON.');
      }
      if (!b || typeof b !== 'object' || Array.isArray(b)) throw err(400, 'That is not JSON.');
      answer(200, await does[what](b, who, (f) => r.on('close', f), q));
    } catch (e) {
      answer(e.status || 500, { error: e.status ? e.message : 'Something went wrong.' });
      if (!e.status) console.error(e);
    }
  }
  /** the relay asks: is this really them? Then their table, else null */
  const seat = (b) => {
    try {
      return mine(b)[0];
    } catch {
      return null;
    }
  };
  const stop = () => (clearInterval(sweep), [...all.values()].forEach(drop));
  return { handle, all, seat, pair, openServerRoom, joinSeat, stop, close: stop };
}
