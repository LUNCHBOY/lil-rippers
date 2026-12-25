// Three colours, a pattern, a sticker. Used by the first start and by the bench.
//   const p = painter({ paint, onChange(paint) })     p.root   p.set(paint)   surprise()   a whole new paint job
import { el, from } from './parts.js';
import { PATTERNS, STICKERS } from '../words.js';
import { play } from './deps.js';
import { COLOURS, COLOUR_NAMES, PAT, STICK, surprise } from './logic.js';

const R = 21;
const disc = (p, a, b) =>
  `<svg viewBox="-24 -24 48 48" aria-hidden="true"><clipPath id="pt-${p}"><circle r="${R}"/></clipPath><circle r="${R}" fill="${a}"/><g clip-path="url(#pt-${p})" fill="${b}">${PAT[p]}</g></svg>`;
export function painter({ paint, onChange }) {
  let now = { ...paint },
    slot = 'a';
  const put = (o) => {
      now = { ...now, ...o };
      play('pick');
      draw();
      onChange({ ...now });
    },
    radio = (label, on, f, style, html, cls) =>
      el('button' + cls, { type: 'button', role: 'radio', 'aria-label': label, 'aria-checked': String(on), onclick: f, style, html }), // prettier-ignore
    pots = el('div.pots', { role: 'radiogroup', 'aria-label': 'Which colour' }),
    dots = el('div.dots', { role: 'radiogroup', 'aria-label': 'Colour' }),
    pats = el('div.pats', { role: 'radiogroup', 'aria-label': 'Pattern' }),
    stks = el('div.stks', { role: 'radiogroup', 'aria-label': 'Sticker' });
  const P = ['a', 'b', 'c'].map((k, i) =>
      radio('Colour ' + (i + 1), false, () => ((slot = k), play('tick'), draw()), {}, '', '.pot.bare'),
    ),
    D = COLOURS.map((c, i) => radio(COLOUR_NAMES[i], false, () => put({ [slot]: c }), { '--c': c }, '', '.dot.bare')),
    T = PATTERNS.map((p) => radio(p, false, () => put({ pattern: p }), {}, '', '.pat.bare')),
    K = STICKERS.map((s) => radio(s, false, () => put({ sticker: s }), {}, `<svg viewBox="-20 -20 40 40" fill="currentColor" aria-hidden="true">${STICK[s]}</svg>`, '.stk.bare')); // prettier-ignore
  pots.append(...P);
  dots.append(...D);
  pats.append(...T);
  stks.append(...K);
  function draw() {
    P.forEach((b, i) => {
      const k = 'abc'[i];
      b.style.setProperty('--c', now[k]);
      b.setAttribute('aria-checked', String(slot === k));
    });
    D.forEach((b, i) => b.setAttribute('aria-checked', String(COLOURS[i] === now[slot])));
    T.forEach((b, i) => {
      b.setAttribute('aria-checked', String(PATTERNS[i] === now.pattern));
      b.replaceChildren(from(disc(PATTERNS[i], now.a, now.b)));
    });
    K.forEach((b, i) => b.setAttribute('aria-checked', String(STICKERS[i] === now.sticker)));
  }
  draw();
  return {
    root: el('div.painter', {}, el('div.cols', {}, pots, dots), pats, stks),
    set(p) {
      now = { ...p };
      draw();
    },
    get first() {
      return D[Math.max(0, COLOURS.indexOf(now[slot]))];
    },
    surprise() {
      put(surprise());
    },
  };
}
