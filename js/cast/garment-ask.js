// Asks the trained eye about the clothes in a photo (garment-eye.js has what it learned).
//   ask(worn)    { question: { answer: how likely, 0..1 } }. Questions about something that is not in the picture are left out.
//                about the top: top, sleeve, neck, pattern, inner (what is under it), open, fit, hood, zip, collar. legs, length, legpat. glasses, hat
// Plain data, node can run it.
//   askHead(worn)    the same about the head: skin, hair (how long), wave, beard, hat, fringe. null when nobody has looked at it
import { EYE } from './garment-eye.js';
import { HEAD } from './head-eye.js';
/** how much the second opinion counts. Two that learned apart are wrong about different people */
const SECOND = 0.3,
  LEAST = 1e-4;
const bytes = (t) => Int8Array.from(atob(t), (c) => c.charCodeAt(0));
let eye = null,
  rows = null;
/** numbers into shares of one */
function shares(words, s) {
  const m = Math.max(...s),
    e = s.map((v) => Math.exp(v - m)),
    sum = e.reduce((a, b) => a + b, 0);
  return Object.fromEntries(words.map((w, i) => [w, e[i] / sum]));
}
function open() {
  eye = {
    few: bytes(EYE.few),
    turn: bytes(EYE.first.turn),
    parts: Object.fromEntries(Object.entries({ ...EYE.parts, head: EYE.head, first: EYE.first.up }).map(([k, p]) => [k, { ...p, first: bytes(p.first) }])),
  };
}
const place = (k) => (((Math.floor(k / 14) * 4) / 14) | 0) * 4 + ((((k % 14) * 4) / 14) | 0);
/** what the reader knows in the end of a picture and its 14 x 14 pieces: the whole, then 16 places, 256 numbers each */
export function see(t) {
  const out = new Float32Array(17 * 256),
    n = new Float32Array(17);
  for (let i = 0; i < 197; i++) {
    const at = i ? 1 + place(i - 1) : 0;
    let mid = 0,
      wide = 0;
    for (let c = 0; c < 256; c++) mid += t[i * 256 + c] / 256;
    for (let c = 0; c < 256; c++) wide += (t[i * 256 + c] - mid) ** 2 / 256;
    wide = Math.sqrt(wide + 1e-5);
    n[at]++;
    for (let c = 0; c < 256; c++) out[at * 256 + c] += ((t[i * 256 + c] - mid) / wide) * EYE.norm[c] + EYE.norm[256 + c];
  }
  return out.map((v, i) => v / n[i >> 8]);
}
/** the same of the reader as it was: only the 16 places, as they are */
export function saw(t) {
  const out = new Float32Array(16 * 256),
    n = new Float32Array(16);
  for (let i = 0; i < 196; i++) {
    const at = place(i);
    n[at]++;
    for (let c = 0; c < 256; c++) out[at * 256 + c] += t[(i + 1) * 256 + c];
  }
  return out.map((v, i) => v / n[i >> 8]);
}
function few(at) {
  const { middle, steps } = EYE.first,
    n = steps.length,
    out = new Float32Array(16 * n);
  for (let p = 0; p < 16; p++)
    for (let c = 0; c < 256; c++) {
      const v = at[p * 256 + c] - middle[c];
      for (let k = 0; k < n; k++) out[p * n + k] += v * eye.turn[c * n + k] * steps[k];
    }
  return out;
}
/** two opinions, one answer */
function agree(a, b, w) {
  const l = Object.keys(a).map((k) => [k, Math.exp((1 - w) * Math.log(a[k] + LEAST) + w * Math.log((b[k] ?? 0) + LEAST))]),
    sum = l.reduce((s, [, v]) => s + v, 0);
  return Object.fromEntries(l.map(([k, v]) => [k, v / sum]));
}
/** of the places only the few numbers that matter */
function short(at) {
  const n = EYE.from.length,
    out = [...at.slice(0, 256)];
  for (let p = 1; p < 17; p++)
    for (let k = 0; k < n; k++) {
      let s = 0;
      for (let c = 0; c < 256; c++) s += at[p * 256 + c] * eye.few[c * n + k];
      out.push(s * EYE.steps[k] + EYE.from[k]);
    }
  return out;
}
function answers(part, x) {
  const n = part.from.length,
    h = new Float64Array(n);
  for (let i = 0; i < x.length; i++) {
    const v = part.size ? x[i] / part.size[i] : x[i];
    for (let k = 0; k < n; k++) h[k] += v * part.first[i * n + k];
  }
  for (let k = 0; k < n; k++) h[k] = h[k] * part.steps[k] + part.from[k];
  const out = {};
  let at = 0;
  for (const [name, words] of part.asks) {
    out[name] = shares(words, words.map((_, i) => part.then[at + i].reduce((q, w, k) => (h[k] > 0 ? q + w * h[k] : q), part.last[at + i])));
    at += words.length;
  }
  return out;
}
export function ask(worn) {
  if (!eye) open();
  const { at = {} } = worn || {},
    p = eye.parts,
    out = {};
  if (worn?.head) Object.assign(out, answers(p.head, worn.head));
  if (at.cloth && at.whole) Object.assign(out, answers(p.up, [...short(at.cloth), ...short(at.whole)]));
  if (out.top && at.cloth0 && at.whole0) {
    const b = answers(p.first, [...worn.cloth, ...worn.whole, ...few(at.cloth0), ...few(at.whole0)]);
    for (const q in b) if (out[q]) out[q] = agree(out[q], b[q], SECOND);
  }
  if (at.legs) Object.assign(out, answers(p.legs, short(at.legs)));
  return out;
}
export function askHead(worn) {
  const x = worn?.head;
  if (x?.length !== 512) return null;
  rows ||= bytes(HEAD.by);
  const n = HEAD.from.length,
    s = HEAD.from.map((v, k) => x.reduce((q, w, i) => q + w * rows[i * n + k], 0) * HEAD.steps[k] + v),
    out = {};
  let at = 0;
  for (const [name, words] of HEAD.asks) out[name] = shares(words, s.slice(at, (at += words.length)));
  return out;
}
