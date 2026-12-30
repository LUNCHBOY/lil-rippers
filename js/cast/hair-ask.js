// The haircut of ours that is most like the one in a photo. Three things speak: the outline of the hair around the face beside the outlines of all of ours, what the
// trained eye says about it (how long, straight or curly, a fringe), and what was learned from many heads (hair-eye.js). Plain data, node can run it.
//   askHair({ outline, hair, head, look, young, hatted })    [[cut, points], ...], the best first
import { CUTS } from './hair-eye.js';
const WIDE = 19,
  LEAST = 0.04;
/** how often each cut is: bald buzz short middle long tied, then straight wavy curly, then with a fringe */
const KNOW = {
  none: '900000 333 0', buzz: '292000 631 0', ring: '620000 333 0', rough: '018000 631 2', sidepart: '008000 631 0', quiff: '008000 541 0',
  gust: '008000 262 2', fringe: '008200 442 8', mop: '008100 018 3', curltop: '018000 018 0', afro: '008100 009 0', twists: '008200 216 3',
  bob: '000910 811 9', curlbob: '003800 018 1', midsleek: '000660 910 0', midwave: '000570 280 0', sleek: '000190 910 0', loose: '000190 281 0',
  ringlets: '000370 018 0', curtain: '000190 640 9', topknot: '000009 244 0', pony: '000019 541 0', lowknot: '001009 631 0', plaits: '000105 811 0',
}; // prettier-ignore
let all = null;
function open() {
  const n = CUTS.cuts.length,
    by = Int8Array.from(atob(CUTS.by), (c) => c.charCodeAt(0)),
    size = CUTS.shape.length / n;
  all = CUTS.cuts.map((name, k) => {
    const [a, b, c] = KNOW[name].split(' '),
      even = (t) => [...t].map((v, i, l) => +v / l.reduce((s, q) => s + +q, 0));
    return { name, k, n, by, shape: Array.from({ length: size }, (_, i) => +CUTS.shape[k * size + i] / 9), long: even(a), wave: even(b), fringe: +c / 10 + 0.02 };
  });
}
export function askHair({ outline, hair, head, look, young, hatted }) {
  if (!all) open();
  const long = Object.values(head.hair),
    wave = Object.values(head.wave),
    size = Math.hypot(...look) || 1,
    seen = [...[...long, ...wave, head.fringe.yes, head.hat.none].map((v) => Math.log(v + 0.03)), hair.n, hair.straight, hair.high, hair.side, hair.over, Math.max(young, -6) / 4, +hatted],
    each = [...Array.from(look, (v) => v / size), ...outline.map((v) => Math.max(0, v))],
    sum = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  return all
    .map(({ name, k, n, by, shape, long: l, wave: w, fringe }) => {
      let both = 0,
        any = 0;
      for (let i = 0; i < outline.length; i++) {
        const row = Math.floor(i / WIDE);
        // what a hat covers says nothing, and far above and below the face it matters less
        if (outline[i] < 0 || (hatted && row < 9)) continue;
        const much = row >= 21 ? 0.5 : row < 4 ? 0.6 : 1;
        both += much * Math.min(outline[i], shape[i]);
        any += much * Math.max(outline[i], shape[i]);
      }
      const like = [any > 3 ? both / any : +(name === 'none'), ...[sum(l, long), sum(w, wave), head.fringe.yes * fringe + head.fringe.no * (1 - fringe)].map((v) => Math.log(v + LEAST))];
      let learned = 0;
      for (let i = 0; i < each.length; i++) learned += each[i] * by[i * n + k];
      return [name, CUTS.base[k] + sum(seen, CUTS.head[k]) + learned * CUTS.steps[k] + sum(CUTS.mix, like)];
    })
    .sort((a, b) => b[1] - a[1]);
}
