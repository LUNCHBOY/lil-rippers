// Asks the trained eye about the clothes in a photo (garment-eye.js has what it learned).
//   ask(worn)    { question: { answer: how likely, 0..1 } }. Questions about something that is not in the picture are left out.
//                about the top: top, sleeve, neck, pattern, inner (what is under it), open, fit, hood, zip, collar. legs, length, legpat. glasses, hat
// Plain data, node can run it.
//   askHead(worn)    the same about the head: skin, hair (how long), wave, beard, hat, fringe. null when nobody has looked at it
import { EYE } from './garment-eye.js';
import { HEAD } from './head-eye.js';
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
  const n = EYE.steps.length,
    turn = bytes(EYE.turn);
  eye = {
    parts: Object.fromEntries(Object.entries(EYE.parts).map(([k, p]) => [k, { ...p, first: bytes(p.first) }])),
    /** 16 places of 256 numbers: 16 of the few that matter */
    few(at) {
      const out = new Float32Array(16 * n);
      for (let p = 0; p < 16; p++)
        for (let c = 0; c < 256; c++) {
          const v = at[p * 256 + c] - EYE.middle[c];
          for (let k = 0; k < n; k++) out[p * n + k] += v * turn[c * n + k] * EYE.steps[k];
        }
      return out;
    },
  };
}
function answers(part, x) {
  const n = part.from.length,
    h = Float64Array.from(part.from);
  for (let i = 0; i < x.length; i++) {
    const v = x[i] / part.size[i];
    for (let k = 0; k < n; k++) h[k] += v * part.first[i * n + k] * part.steps[k];
  }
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
  if (p.head && worn?.head) Object.assign(out, answers(p.head, worn.head));
  if (p.up && at.cloth && at.whole) Object.assign(out, answers(p.up, [...worn.cloth, ...worn.whole, ...eye.few(at.cloth), ...eye.few(at.whole)]));
  if (p.legs && at.legs) Object.assign(out, answers(p.legs, [...worn.legs, ...eye.few(at.legs)]));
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
