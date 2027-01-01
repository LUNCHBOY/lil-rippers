// How bytes get from one computer to another. Everything above this file sees only a Link:
//   link.send(bytes)      fast: may arrive late, twice, in the wrong order or never
//   link.tell(message)    sure: an object (sent as JSON) or bytes, in order
//   link.onpacket(bytes)  link.onmessage(message)  link.onclose(why)  link.close()  link.open
//
// RTC links are WebRTC data channels: encrypted, straight from computer to computer. Mock links (BadNet) live in one page or one test and
// can be as bad as you like.
import { T, define } from '../tuning.js';
import { Bad } from './wire.js';
define(
  'badnet',
  'Pretend bad connection',
  {
    ping: [0, 0, 600, 'Extra ping', 'ms'],
    jitter: [0, 0, 200, 'Jitter', 'ms'],
    loss: [0, 0, 50, 'Lost packets', '%'],
    twice: [0, 0, 20, 'Packets that arrive twice', '%'],
  },
  { note: 'For testing. Added to what this computer sends in an online game.' },
);
export const MOST = 32768; // bytes in one sure message
/** a JSON message as it came: checked for size and that it is an object */
export function parse(s) {
  if (typeof s !== 'string' || s.length > MOST) throw new Bad('message too long');
  const m = JSON.parse(s);
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || m.t.length > 12)
    throw new Bad('not a message');
  return m;
}
/**
 * A pretend network. o: { ping: ms there and back, jitter: ms, loss: %, twice: %, seed }
 * now(): its clock, so tests can run faster than real time. Call pump() often: that is when things arrive
 */
export class BadNet {
  constructor(o = {}, now = () => performance.now()) {
    this.o = { ping: 0, jitter: 0, loss: 0, twice: 0, ...o };
    this.now = now;
    this.seed = (o.seed || 1) >>> 0 || 1;
    this.air = [];
    this.n = 0;
    this.count = { sent: 0, lost: 0, bytes: 0 };
  }
  rnd() {
    let s = this.seed;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (this.seed = s >>> 0) / 4294967296;
  }
  /** how long one trip takes: jitter has a long tail, like the real thing */
  trip(o) {
    const u = this.rnd();
    return o.ping / 2 + (o.jitter ? o.jitter * (u < 0.9 ? u * 0.8 : 0.72 + (u - 0.9) * 18) : 0);
  }
  put(at, f) {
    this.air.push({ at, n: this.n++, f });
  }
  /** two ends that are connected to each other. o: settings of its own for this pair */
  pair(o) {
    const q = o ? { ...this.o, ...o } : this.o,
      mk = () => ({ open: true, onpacket() {}, onmessage() {}, onclose() {}, sure: 0, stuck: false }),
      ends = [mk(), mk()];
    ends.forEach((me, i) => {
      const you = ends[1 - i];
      me.send = (a) => {
        if (!me.open) return;
        this.count.sent++;
        this.count.bytes += a.length;
        if (me.stuck || you.stuck) return;
        const copy = a.slice();
        for (let k = this.rnd() * 100 < q.twice ? 2 : 1; k--; ) {
          if (this.rnd() * 100 < q.loss) {
            this.count.lost++;
            continue;
          }
          this.put(this.now() + this.trip(q), () => you.open && you.onpacket(copy));
        }
      };
      // sure messages come in order, and a lost one costs a round trip or two
      me.tell = (m) => {
        if (!me.open || me.stuck || you.stuck) return;
        const c = m instanceof Uint8Array ? m.slice() : JSON.stringify(m);
        let d = this.trip(q);
        while (this.rnd() * 100 < q.loss) d += Math.max(60, q.ping * 1.5);
        me.sure = Math.max(me.sure + 0.01, this.now() + d);
        this.put(me.sure, () => you.open && you.onmessage(typeof c === 'string' ? parse(c) : c));
      };
      me.close = (why = 'closed') => {
        if (!me.open) return;
        me.open = false;
        this.put(this.now() + q.ping / 2, () => {
          if (!you.open) return;
          you.open = false;
          you.onclose(why);
        });
      };
      me.queued = () => 0;
    });
    return ends;
  }
  pump() {
    const t = this.now();
    if (!this.air.length) return;
    const due = this.air.filter((q) => q.at <= t).sort((a, b) => a.at - b.at || a.n - b.n);
    if (!due.length) return;
    this.air = this.air.filter((q) => q.at > t);
    for (const q of due) q.f();
  }
}
/** make a real link as bad as the 'badnet' sliders say. For the gym */
export function worsen(link) {
  const send = link.send.bind(link);
  link.send = (a) => {
    const B = T.badnet;
    if (!B.ping && !B.jitter && !B.loss && !B.twice) return send(a);
    for (let k = Math.random() * 100 < B.twice ? 2 : 1; k--; ) {
      if (Math.random() * 100 < B.loss) continue;
      const d = B.ping / 2 + Math.random() * B.jitter,
        c = a.slice();
      setTimeout(() => send(c), d);
    }
  };
  return link;
}
// ---------- WebRTC ----------
// STUN tells a computer what it looks like from outside. On a home network it is not needed, so there is none until somebody sets one:
// localStorage['risky-stun'] = 'stun:stun.example.org:3478'  (several: separated by spaces)
export function iceServers() {
  try {
    const l = (localStorage.getItem('risky-stun') || '').split(/\s+/).filter((u) => /^stuns?:[\w.-]+(:\d+)?$/.test(u));
    return l.length ? [{ urls: l.slice(0, 3) }] : [];
  } catch {
    return [];
  }
}
export const canConnect = () => typeof RTCPeerConnection === 'function';
/** only what a data channel needs may come in from outside: no audio, no video, nothing long */
export function cleanSignal(m) {
  if (!m || typeof m !== 'object') throw new Bad('signal');
  if (m.sdp !== undefined) {
    if (!['offer', 'answer'].includes(m.type) || typeof m.sdp !== 'string' || m.sdp.length > 8000)
      throw new Bad('signal');
    const media = m.sdp.match(/^m=.*$/gm) || [];
    if (!m.sdp.startsWith('v=0') || media.length !== 1 || !media[0].startsWith('m=application'))
      throw new Bad('signal');
    return { type: m.type, sdp: m.sdp };
  }
  if (m.ice !== undefined) {
    const c = m.ice;
    if (c === null) return { ice: null };
    if (typeof c?.candidate !== 'string' || c.candidate.length > 400) throw new Bad('signal');
    return {
      ice: { candidate: c.candidate, sdpMid: String(c.sdpMid ?? '0').slice(0, 8), sdpMLineIndex: c.sdpMLineIndex | 0 },
    };
  }
  throw new Bad('signal');
}
/**
 * One WebRTC connection. signal(m): get this message to the other side somehow. Feed what comes back to hear(m).
 * whole: wait for all addresses and give one signal instead of many (for copy and paste)
 */
export class RtcLink {
  constructor({ signal, whole = false, servers = iceServers() }) {
    Object.assign(this, {
      signal,
      whole,
      open: false,
      onpacket() {},
      onmessage() {},
      onclose() {},
      onopen() {},
      wait: [],
    });
    const pc = (this.pc = new RTCPeerConnection({ iceServers: servers }));
    // both sides make both channels with the same numbers, so neither has to be announced
    this.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.sure = pc.createDataChannel('sure', { negotiated: true, id: 2 });
    for (const c of [this.fast, this.sure]) {
      c.binaryType = 'arraybuffer';
      c.onopen = () => {
        if (this.open || this.fast.readyState !== 'open' || this.sure.readyState !== 'open') return;
        this.open = true;
        this.onopen();
      };
      c.onclose = () => this.end('closed');
    }
    this.fast.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer && e.data.byteLength <= 2048) this.onpacket(new Uint8Array(e.data));
    };
    this.sure.onmessage = (e) => {
      try {
        if (typeof e.data === 'string') this.onmessage(parse(e.data));
        else if (e.data.byteLength <= MOST) this.onmessage(new Uint8Array(e.data));
      } catch (x) {
        this.bad = (this.bad || 0) + 1;
        if (this.bad > 20) this.close('nonsense');
        console.warn('net: a message was dropped:', x.message);
      }
    };
    pc.onicecandidate = (e) => {
      if (whole) {
        if (!e.candidate) this.gathered?.();
      } else if (e.candidate) signal({ ice: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') this.end('could not connect');
    };
  }
  async describe() {
    const pc = this.pc;
    if (this.whole && pc.iceGatheringState !== 'complete')
      await new Promise((ok) => {
        this.gathered = ok;
        setTimeout(ok, 4000); // some address is slow: go with what we have
      });
    this.signal({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });
  }
  /** start: we make the offer */
  async call() {
    await this.pc.setLocalDescription(await this.pc.createOffer());
    await this.describe();
  }
  async hear(raw) {
    const m = cleanSignal(raw),
      pc = this.pc;
    if (m.sdp) {
      await pc.setRemoteDescription(m);
      for (const c of this.wait.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (m.type === 'offer') {
        await pc.setLocalDescription(await pc.createAnswer());
        await this.describe();
      }
    } else if (m.ice) {
      if (pc.remoteDescription) await pc.addIceCandidate(m.ice).catch(() => {});
      else if (this.wait.length < 40) this.wait.push(m.ice);
    }
  }
  send(a) {
    // a full pipe means the connection is choking: old inputs are worthless, so drop rather than queue
    if (this.fast.readyState === 'open' && this.fast.bufferedAmount < 20000) this.fast.send(a);
  }
  tell(m) {
    if (this.sure.readyState === 'open') this.sure.send(m instanceof Uint8Array ? m : JSON.stringify(m));
  }
  end(why) {
    if (this.done) return;
    this.done = true;
    this.open = false;
    try {
      this.pc.close();
    } catch {}
    this.onclose(why);
  }
  close() {
    this.end('left');
  }
}
// ---------- invites without a server: copy, paste, paste back ----------
const b64 = (s) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const un64 = (s) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
/** a connection description as one line of text to send in any chat */
export const toInvite = (m) =>
  'RISKY1.' + b64(JSON.stringify([m.type === 'offer' ? 0 : 1, m.sdp.replace(/\r\n/g, '\n').trimEnd()]));
export function fromInvite(s) {
  const q = /RISKY1\.([\w-]{40,12000})/.exec(String(s).replace(/\s+/g, ''));
  if (!q) throw new Error('That is not an invite. Copy all of it, from RISKY1 to the end.');
  let l;
  try {
    l = JSON.parse(un64(q[1]));
  } catch {
    throw new Error('Part of that invite is missing. Copy all of it.');
  }
  if (!Array.isArray(l) || typeof l[1] !== 'string') throw new Error('That is not an invite.');
  return cleanSignal({ type: l[0] ? 'answer' : 'offer', sdp: l[1].replace(/\n/g, '\r\n') + '\r\n' });
}
// ---------- room codes, through serve.mjs ----------
let base = ''; // our server lies somewhere else than this page: where. Else it is the one the page came from
const desktopOrigin = () => {
  try {
    const u = globalThis.window?.desktop?.serverUrl;
    if (typeof u === 'string' && isValidServerOrigin(u)) return u.replace(/\/$/, '');
  } catch {}
  try {
    const m = globalThis.document?.querySelector?.('meta[name=server]')?.content;
    if (typeof m === 'string' && isValidServerOrigin(m)) return m.replace(/\/$/, '');
  } catch {}
  return '';
};
const isValidServerOrigin = (u) => {
  if (typeof u !== 'string') return false;
  try {
    const parsed = new URL(u);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) return true;
  } catch {}
  return false;
};
const clientHeaders = () => {
  const h = { 'content-type': 'application/json' };
  try {
    if (globalThis.window?.desktop?.isDesktop) h['x-rip-client'] = 'steam';
  } catch {}
  return h;
};
export const home = () => base || desktopOrigin() || (globalThis.location || globalThis.window?.location)?.origin || '';
export const post = async (path, body, stop) => {
  const target = base || desktopOrigin();
  const r = await fetch(target + '/net/' + path, {
    method: 'POST',
    headers: clientHeaders(),
    body: JSON.stringify(body),
    signal: stop,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The server did not answer.'), { status: r.status });
  return j;
};
const abortError = (signal) =>
  signal?.reason instanceof Error ? signal.reason : Object.assign(new Error('Aborted'), { name: 'AbortError' });
/** combine an optional caller AbortSignal with a timeout AbortSignal */
export function combineSignals(signal, ms) {
  const timeout = AbortSignal.timeout(ms);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout]);
  const ac = new AbortController();
  const trip = (s) => {
    if (!ac.signal.aborted) ac.abort(s.reason);
  };
  if (signal.aborted) return ac.abort(signal.reason), ac.signal;
  if (timeout.aborted) return ac.abort(timeout.reason), ac.signal;
  signal.addEventListener('abort', () => trip(signal), { once: true });
  timeout.addEventListener('abort', () => trip(timeout), { once: true });
  return ac.signal;
}
function raceSignal(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError(signal));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError(signal));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}
const HELLO_TTL = 5000;
let meet = null, // there is no server of ours, only files: then people find each other without one (meet.js)
  files = false, // the page comes from a host that only has files (GitHub Pages)
  awayAt = -1e9,
  helloCache = { at: 0, data: null },
  pendingRooms = null,
  discoveryEpoch = 0;
export const getDiscoveryEpoch = () => discoveryEpoch;
export function resetDiscoveryCache() {
  discoveryEpoch++;
  helloCache = { at: 0, data: null };
  if (pendingRooms) {
    const job = pendingRooms;
    pendingRooms = null;
    if (!job.ac.signal.aborted) job.ac.abort();
  }
  base = '';
  files = false;
  awayAt = -1e9;
  meet = null;
}
// Online play may still have a server then, on a computer of ours that is not always on. Its address changes, and is written down here.
// The second place is asked when the first one still has an old one
const WHERE = [
  'https://raw.githubusercontent.com/LUNCHBOY/lil-rippers/online/online.json',
  'https://api.github.com/repos/LUNCHBOY/lil-rippers/contents/online.json?ref=online',
];
/** what our server says when it is there, else null */
async function away(opts = {}) {
  const { signal } = opts || {};
  const greet = async (at) => {
    if (signal?.aborted) throw abortError(signal);
    base = at;
    try {
      const j = await post('hello', {}, combineSignals(signal, 2500));
      if (j?.rooms === true) return j;
    } catch {
      if (signal?.aborted) {
        base = '';
        throw abortError(signal);
      }
    }
    base = '';
    return null;
  };
  const preferred = desktopOrigin();
  if (preferred && !base) {
    const j = await greet(preferred);
    if (j) return j;
  }
  if (base) {
    const j = await greet(base);
    if (j) return j;
  } else if (performance.now() - awayAt < 20000) return null; // just asked
  const tried = new Set();
  for (const u of WHERE) {
    if (signal?.aborted) throw abortError(signal);
    let at = null;
    try {
      const r = await fetch(u, {
        cache: 'no-cache',
        headers: { accept: 'application/vnd.github.raw+json' },
        signal: combineSignals(signal, 2500),
      });
      if (r.ok) at = (await r.json())?.at;
    } catch {
      if (signal?.aborted) throw abortError(signal);
    }
    if (signal?.aborted) throw abortError(signal);
    if (!isValidServerOrigin(at) || tried.has(at)) continue;
    tried.add(at);
    const j = await greet(at.replace(/\/$/, ''));
    if (j) return j;
  }
  if (signal?.aborted) throw abortError(signal);
  awayAt = performance.now();
  return null;
}
async function discoverRooms(signal) {
  if (signal?.aborted) throw abortError(signal);
  const preferred = desktopOrigin();
  if (preferred && !base) {
    base = preferred;
    try {
      const j = await post('hello', {}, combineSignals(signal, 2500));
      if (j?.rooms === true) return (meet = null), j;
    } catch {
      if (signal?.aborted) {
        base = '';
        throw abortError(signal);
      }
    }
    base = '';
  }
  const loc = globalThis.location || globalThis.window?.location;
  if (!files && (/(^|\.)github\.io$/i.test(loc?.hostname || '') || (!!loc?.protocol && !/^https?:/.test(loc.protocol)))) {
    files = true;
  }
  if (!files)
    try {
      const j = await post('hello', {}, combineSignals(signal, 2500));
      return j.rooms === true && j;
    } catch (e) {
      if (signal?.aborted) throw abortError(signal);
      // Non-HTTP origins (app://, file://) throw TypeError on relative fetch: fall through to remote discovery
      const isNonHttp = e instanceof TypeError && !/^https?:/.test(loc?.protocol || '');
      if (e.status !== 404 && e.status !== 405 && !isNonHttp) return false;
      files = true;
    }
  const j = await away({ signal });
  if (j) return (meet = null), j;
  // the Steam program only talks to our server. In a browser two people can still find each other without it
  if (globalThis.window?.desktop?.isDesktop || !canConnect()) return false;
  if (signal?.aborted) throw abortError(signal);
  const loaded = meet || (await import('./meet.js').catch((x) => (console.warn('net:', x.message), null)));
  if (signal?.aborted) throw abortError(signal);
  meet = loaded;
  return !!meet && meet.hello();
}
/** is there a server here that knows about rooms? */
export const hasRooms = async (opts = {}) => {
  const { signal, force = false } = opts || {};
  if (signal?.aborted) throw abortError(signal);
  if (!force && helloCache.data && performance.now() - helloCache.at < HELLO_TTL) return helloCache.data;
  let job = pendingRooms && !pendingRooms.ac.signal.aborted ? pendingRooms : null;
  if (!job) {
    const ac = new AbortController();
    job = { ac, waiters: 0, promise: null };
    job.promise = discoverRooms(ac.signal)
      .then((res) => {
        if (res && typeof res === 'object') helloCache = { at: performance.now(), data: res };
        else if (force) helloCache = { at: 0, data: null };
        return res;
      })
      .finally(() => {
        if (pendingRooms === job) pendingRooms = null;
      });
    job.promise.catch(() => {});
    pendingRooms = job;
  }
  job.waiters++;
  let detached = false;
  const detach = () => {
    if (detached) return;
    detached = true;
    job.waiters--;
    if (job.waiters <= 0 && !job.ac.signal.aborted) {
      if (pendingRooms === job) pendingRooms = null;
      job.ac.abort(signal?.reason);
    }
  };
  const onAbort = () => detach();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await raceSignal(job.promise, signal);
  } finally {
    signal?.removeEventListener('abort', onAbort);
    if (!detached) {
      detached = true;
      job.waiters--;
    }
  }
};
const rulesMeta = () => {
  try {
    return globalThis.document?.querySelector?.('meta[name=rules]')?.content || '';
  } catch {
    return '';
  }
};
/** a mailbox at the server: only used until two computers are connected */
export class Mail {
  constructor(code, id, key, serverAuth = false) {
    if (meet) return new meet.Post(code, id, key);
    Object.assign(this, { code, id, key, serverAuth: !!serverAuth, stop: new AbortController(), on() {}, onend() {} });
    if (!this.serverAuth) this.loop();
  }
  static async lobby(v = rulesMeta(), opts = {}) {
    const body = typeof v === 'string' && v ? { v } : {};
    const j = await post('lobby', body, opts?.signal);
    return new Mail(j.code, j.id, j.key, j.serverAuth);
  }
  static async host(opts = {}) {
    const { signal, ...rest } = opts && typeof opts === 'object' ? opts : {};
    const body = { ...rest };
    if (!body.v) {
      const m = rulesMeta();
      if (m) body.v = m;
    }
    const j = await post('host', body, signal);
    return new Mail(j.code, j.id || 'host', j.key, j.serverAuth);
  }
  static async join(code, opts = {}) {
    const j = await post('join', { code }, opts?.signal);
    return new Mail(j.code, j.id, j.key, j.serverAuth);
  }
  send(to, m) {
    return post('send', { code: this.code, id: this.id, key: this.key, to, m }).catch((e) =>
      console.warn('net:', e.message),
    );
  }
  async loop() {
    for (let miss = 0; !this.stop.signal.aborted; ) {
      try {
        const j = await post('poll', { code: this.code, id: this.id, key: this.key }, this.stop.signal);
        miss = 0;
        for (const q of j.mail || []) this.on(String(q.from), q.m);
      } catch (e) {
        if (this.stop.signal.aborted) return;
        if (e.status === 404 || e.status === 403 || ++miss > 8) return this.onend(e.message);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
  close() {
    if (this.id === 'host') post('close', { code: this.code, id: this.id, key: this.key }).catch(() => {});
    this.stop.abort();
  }
}
// without a server of ours the same three questions go to meet.js
for (const what of ['lobby', 'host', 'join']) {
  const ask = Mail[what];
  Mail[what] = (...args) => (meet ? meet[what](...args) : ask(...args));
}
// our server away from the page: one shared world for each version of the game
const shared = Mail.lobby;
Mail.lobby = async (v, opts = {}) => {
  if (!base || meet) return shared(v, opts);
  const ver = typeof v === 'string' && v ? v : rulesMeta();
  const j = await post('lobby', ver ? { v: ver } : {}, opts?.signal);
  return new Mail(j.code, j.id, j.key, j.serverAuth);
};
