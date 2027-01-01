// The sounds of the places: one file each, audio/at-<place>.mp3, packed by tools/sounds.py. A place asks for its own once one stands in it and
// lets go of it when it is left. Until then, and if it never comes, has() says no and the caller plays what it had before.
//   want(A, 'cuando')      has('cuando/paddle')      cut('cuando/paddle')      drop('cuando')      only('cuando')
// A name without its number means any of its versions, never the same one twice running.
import { BANKS } from './banks.js';
// what the packed files are brought to, back to 0 dB: one sound, a loop
const ONE = 10,
  LOOP = 20,
  held = new Map(),
  pools = new Map(),
  last = new Map();
/** 'cuando/paddle' -> ['paddle-1', 'paddle-2', ..], one name that is there as written, or nothing */
export function pool(name) {
  let q = pools.get(name);
  if (!q) {
    const [place, id] = name.split('/'),
      all = BANKS[place] || {};
    q = all[id] ? [id] : Object.keys(all).filter((k) => k.startsWith(id + '-') && /^\d+$/.test(k.slice(id.length + 1)));
    pools.set(name, q);
  }
  return q;
}
const bufferOf = (name) => held.get(name.slice(0, name.indexOf('/')))?.buffer;
export const has = (name) => !!bufferOf(name) && pool(name).length > 0;
/** { buffer, from, long, k }: k lifts it to 0 dB, so that a gain says how loud it is. null when it is not there */
export function cut(name) {
  const buffer = bufferOf(name),
    q = pool(name);
  if (!buffer || !q.length) return null;
  let i = 0;
  if (q.length > 1) {
    const old = last.get(name);
    i = old === undefined ? Math.floor(Math.random() * q.length) : (old + 1 + Math.floor(Math.random() * (q.length - 1))) % q.length; // prettier-ignore
    last.set(name, i);
  }
  const [from, long, lift, loop] = BANKS[name.split('/')[0]][q[i]];
  return { buffer, from, long, k: lift * (loop ? LOOP : ONE) };
}
/** fetches it once. A failure is only a warning */
export function want(A, place) {
  if (held.has(place) || !BANKS[place]) return held.get(place)?.ready;
  const stop = new AbortController(),
    h = { stop };
  held.set(place, h);
  const url = new URL('../../../audio/at-' + place + '.mp3', import.meta.url);
  // The surface bank was repacked. Old offsets point at unrelated footsteps.
  if (place === 'steps') url.searchParams.set('v', '2');
  return (h.ready = fetch(url, { signal: stop.signal })
    .then((r) => {
      if (!r.ok) throw Error(r.status);
      return r.arrayBuffer();
    })
    .then((bytes) => A.decodeAudioData(bytes))
    .then((buffer) => {
      if (!stop.signal.aborted) h.buffer = buffer;
    })
    .catch((error) => stop.signal.aborted || console.warn('Sounds', place, String(error))));
}
export function drop(place) {
  held.get(place)?.stop.abort();
  held.delete(place);
}
/** nobody is anywhere else: the sounds of other places go. The steps stay */
export function only(place) {
  for (const k of held.keys()) if (k !== place && k !== 'steps') drop(k);
}
