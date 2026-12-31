// The colour of somebody's skin and hair, out of a photo. A photo is as much lamp and shadow as it is a person: blond hair in a dark room has the numbers of
// brown hair in the sun. So nothing here is a rule. What a photo shows (skin beside the whites, hair beside the skin, the brows, how it all looks to the
// trained eye) is weighed by what was learned from a thousand heads, looked at one by one (colour-eye.js).
//   askColour(m, head, look)    m: measure() of likeness.js, head: askHead(), look: the 512 numbers of the head. Without the last two it still works, a little less well
//     -> { tone: 1..7 from very fair to very dark, skin: '#hex', hair: '#hex', dyed: is it a colour nobody is born with, likely: { k: share, ... } }
// Plain data, node can run it.
import { COLOURS } from './colour-eye.js';
const LUM = [0.3, 0.59, 0.11],
  lum = (c) => c[0] * LUM[0] + c[1] * LUM[1] + c[2] * LUM[2],
  log = (v) => Math.log(Math.max(v, 4)),
  num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join(''),
  mix = (a, b, k) => hex(num(a).map((v, i) => v + (num(b)[i] - v) * k));
/** ours, from very fair to very dark. The first two and the fourth are those of the cast */
export const TONES = ['#fbccb0', '#f8c3a1', '#e6b18a', '#c8966f', '#a06c4e', '#7a4c34', '#583225'];
/** black, dark brown, brown, light brown, blond, platinum, auburn, ginger, grey, white. x is dyed: its colour is measured */
export const HAIRS = { k: '#2a1e27', d: '#46302a', m: '#6e4731', l: '#a27748', y: '#dcb873', p: '#efdcae', a: '#7c3524', r: '#b9532a', g: '#8f8a88', w: '#dcd6cc', x: '#c0405f' };
const AT = [0.15, 0.25, 0.5, 0.75, 0.85, 0.95];
/** what the photo says, in numbers that mean the same in a dark photo and a bright one */
export function facts(m, head) {
  const W = m.white,
    ls = log(lum(m.skin)),
    [r, , b] = m.skin.map((v) => log(v) - ls),
    [sr, sg, sb] = m.skin.map(log),
    beside = (c) => ls - log(lum(c)),
    cast = (c) => [log(c[0]) - log(lum(c)), log(c[2]) - log(lum(c))],
    out = [ls, r, b, beside(W.scene), beside(W.whites), beside(W.teeth), Math.min(m.smile, 1) * (m.mouth.open > 0.05), ...cast(W.scene), ...cast(W.whites), ...W.around.map(beside), ...cast(W.around[1])],
    by = [...m.hair.all].sort((p, q) => lum(p) - lum(q));
  for (const k of AT) {
    const c = by.length ? by[Math.floor(k * by.length)] : [0, 0, 0],
      l = log(lum(c)),
      [cr, cg, cb] = [c[0], c[1], c[2]].map(log);
    out.push(l - ls, l, cr - cg - (sr - sg), cb - cg - (sb - sg), cr - cg, cb - cg);
  }
  const [br, bg, bb] = [...m.brows.col].slice(0, 3).map(log);
  out.push(log(lum(m.brows.col)) - ls, br - bg, bb - bg, Math.log(m.hair.n + 0.03), m.hair.side);
  if (head) for (const q of ['skin', 'hair', 'hat']) for (const v of Object.values(head[q])) out.push(Math.log(v + 0.02));
  return out;
}
const SKINS = TONES.length,
  WAYS = Object.keys(HAIRS);
let bytes = null;
function shares(s) {
  const top = Math.max(...s),
    e = s.map((v) => Math.exp(v - top)),
    all = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / all);
}
export function askColour(m, head, look) {
  const all = head && look?.length === 512,
    { mid, wide, pick, miss } = COLOURS,
    by = all ? COLOURS.full : COLOURS.plain,
    n = by.base.length,
    s = [...by.base];
  facts(m, all && head).forEach((v, i) => {
    const x = Math.max(-4, Math.min(4, (v - mid[i]) / wide[i]));
    for (let k = 0; k < n; k++) s[k] += x * by.facts[i * n + k];
  });
  if (all) {
    bytes ||= Int8Array.from(atob(by.look), (c) => c.charCodeAt(0));
    for (let k = 0; k < n; k++) {
      let t = 0;
      for (let i = 0; i < 512; i++) t += look[i] * bytes[i * n + k];
      s[k] += t * by.steps[k];
    }
  }
  const tones = shares(s.slice(0, SKINS)).map((v) => v ** 1.6),
    size = tones.reduce((a, b) => a + b, 0),
    tone = tones.reduce((a, v, i) => a + (v / size) * (i + 1), 0),
    low = Math.min(SKINS - 1, Math.floor(tone)),
    hair = shares(s.slice(SKINS)),
    // in doubt the colour that would be least wrong
    wrong = pick.map((_, j) => hair.reduce((a, p, k) => a + p * miss[k * pick.length + j], 0)),
    best = pick[wrong.indexOf(Math.min(...wrong))];
  return { tone, skin: mix(TONES[low - 1], TONES[low], tone - low), hair: best, dyed: best === HAIRS.x, likely: Object.fromEntries(WAYS.map((k, i) => [k, hair[i]])) };
}
