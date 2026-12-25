// How a room finds its people: a code of four letters, five when strangers can reach the server, at our own small server (rooms.mjs), then straight from computer to computer.
//
//   await server()                    { rooms, lan: [addresses], relay, stun, letters, at } or false: there is no server that knows about rooms
//   await openRoom(me)                a Room we host. room.code
//   await joinRoom(code, me, token)   a Room somebody else hosts. Throws an Error with a `why`: code · busy · far · or what the host said
//
// Nothing outside is asked. Friends in other houses need the owner of the server to allow it there (serve.mjs --friends, --relay, --stun):
// see docs/notes/net.md. With a relay the straight way gets a few seconds to itself, then both are tried, and the first that opens is taken.
import { RtcLink, Mail, hasRooms, canConnect, worsen } from '../../net/transport.js';
import { Relay } from '../../net/relay.js';
import { Room } from './room.js';
import { written } from './print.js';
const WAIT = 12000,
  HEAD = 2500, // ms the straight way has for itself
  err = (why, more) => Object.assign(new Error(more || why), { why });
let known = null;
export const server = () => (known ||= canConnect() ? hasRooms().then((j) => j || ((known = null), false)) : Promise.resolve(false)); // prettier-ignore
/** the server hands out other rules by now than this page has: it has to be loaded again before it can play with anybody */
const stale = async () => {
  const s = written() && (await hasRooms());
  return !!s?.rules && s.rules !== written();
};
/** a connection. Which addresses it may use is up to our server: none but our own unless its owner set one */
const link = async (signal) => {
  const s = await server(),
    urls = (Array.isArray(s?.stun) ? s.stun : []).filter((u) => /^stuns?:[\w.-]+(:\d+)?$/.test(u)).slice(0, 3);
  return worsen(new RtcLink({ signal, servers: urls.length ? [{ urls }] : [] }));
};
const said = (e) => err(e.status === 404 ? 'code' : e.status === 429 || e.status === 503 ? 'busy' : 'lost', e.message);
/** host: answer everybody who writes to our letterbox */
function door(room, mail) {
  const calls = new Map();
  room.mail?.stop.abort();
  room.mail = mail;
  room.code = mail.code;
  mail.on = async (from, m) => {
    let c = calls.get(from);
    if (!c) {
      if (calls.size >= 12 || m?.type !== 'offer') return;
      calls.set(from, (c = { late: [], l: null }));
      const l = await link((x) => mail.send(from, x));
      l.onopen = () => (clearTimeout(t), calls.delete(from), room.over ? l.close() : room.link(l));
      const t = setTimeout(() => (calls.delete(from), l.close()), WAIT + 3000);
      c.l = l;
      for (const q of [m, ...c.late]) l.hear(q).catch((e) => console.warn('net:', e.message));
      return;
    }
    if (!c.l) return void (c.late.length < 40 && c.late.push(m));
    c.l.hear(m).catch((e) => console.warn('net:', e.message));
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
    R.onlink = (l) => room.link(l);
    // the line to the server broke: people must be able to come back this way. If the letterbox is gone too, mail.onend finds a new one
    R.onend = () => room.relay === R && !room.over && setTimeout(far, 1000);
  };
  far();
}
/** a guest's way to the host of this code. Straight, or through the server if it offers that */
async function reach(code) {
  let mail;
  try {
    mail = await Mail.join(code);
  } catch (e) {
    throw said(e);
  }
  const s = await server(),
    l = await link((m) => mail.send('host', m));
  let R = null,
    late = 0,
    done = false;
  mail.on = (_, m) => l.hear(m).catch((e) => console.warn('net:', e.message));
  return new Promise((ok, no) => {
    const end = (f, x, keep) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        clearTimeout(late);
        mail.stop.abort();
        if (keep !== l) l.close();
        if (keep !== R) R?.end();
        f(x);
      },
      fail = (e) => end(no, e?.why ? e : err('far', e?.message)),
      t = setTimeout(fail, WAIT),
      around = () => {
        clearTimeout(late);
        if (R || done) return;
        R = new Relay(mail);
        R.onlink = (q) => end(ok, q, R);
        R.onend = () => ((R.dead = true), straight || fail());
      };
    let straight = true;
    /** no straight way: then only the other one is left */
    const lost = (e) => ((straight = false), s?.relay && !R?.dead ? around() : fail(e));
    l.onopen = () => end(ok, l, l);
    l.onclose = () => lost();
    mail.onend = () => end(no, err('code'));
    if (s?.relay) late = setTimeout(around, HEAD);
    l.call().catch(lost);
  });
}
function make(o, at) {
  const room = new Room({
    ...o,
    wire(id, signal, first) {
      // a stand-in until the real one is made: that needs a moment
      const w = { open: false, late: [], send() {}, tell() {}, onmessage() {}, onpacket() {}, onclose() {} };
      w.hear = (m) => (w.l ? w.l.hear(m) : void w.late.push(m));
      w.close = () => (w.shut = true) && w.l?.close();
      link(signal).then(async (l) => {
        if (w.shut) return l.close();
        w.l = l;
        const t = setTimeout(() => l.close(), WAIT);
        l.onopen = () => (clearTimeout(t), (w.open = true));
        l.onmessage = (m) => w.onmessage(m);
        l.onpacket = (a) => w.onpacket(a);
        l.onclose = (why) => (clearTimeout(t), (w.open = false), w.onclose(why));
        w.send = (a) => l.send(a);
        w.tell = (m) => l.tell(m);
        if (first) await l.call();
        for (const m of w.late.splice(0)) await l.hear(m);
      }).catch((e) => console.warn('net:', e.message)); // prettier-ignore
      return w;
    },
    again: () => reach(at.code),
    mail: () => (room.mail ? { code: room.mail.code, key: room.mail.key } : null),
    open(m) {
      // the one before us gave us the key to the letterbox. If not, or if it does not fit any more, door() asks for a new one
      if (m && /^[A-Z]{4,5}$/.test(m.code) && typeof m.key === 'string') return door(room, new Mail(m.code, 'host', m.key.slice(0, 64))); // prettier-ignore
      Mail.host().then((q) => (room.over ? q.close() : (door(room, q), room.say('change'))), () => {}); // prettier-ignore
    },
  });
  room.on((what) => {
    if (what !== 'end') return;
    room.relay?.end();
    // somebody else goes on with this code: only stop listening. Nobody there: close it
    if (room.mail) room.deputy && room.id === room.doc.host ? room.mail.stop.abort() : room.mail.close();
  });
  return room;
}
export async function openRoom(me) {
  if (!(await server())) throw err('server');
  if (await stale()) throw err('version');
  const mail = await Mail.host().catch((e) => Promise.reject(said(e))),
    room = make({ host: true, me }, mail);
  door(room, mail);
  return room;
}
export async function joinRoom(code, me, token = '') {
  if (!(await server())) throw err('server');
  if (await stale()) throw err('version');
  code = String(code).toUpperCase();
  const l = await reach(code),
    room = make({ me, token }, { code });
  room.code = code;
  room.link(l);
  return new Promise((ok, no) => {
    const t = setTimeout(() => room.finish('far'), 8000),
      stop = room.on((what, d) => {
        if (what !== 'welcome' && what !== 'end') return;
        clearTimeout(t);
        stop();
        // we have just asked: ours are the newest rules, so it is the others who have to load the page again
        what === 'end' ? no(err(d.why === 'version' && written() ? 'older' : d.why || 'lost')) : ok(room);
      });
  });
}
