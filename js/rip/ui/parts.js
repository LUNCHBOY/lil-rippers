// Small pieces several pages use: the coins, bond, stats, a name on a slab.
import { el, esc, from } from '../../ui/el.js';
import { capsule, coin } from '../../ui/shapes.js';
import { BOND, STATS, bondLevel } from '../words.js';
/** a number never goes over this (parts/strength.js): the length of a bar */
const TOP = 95;
export { el, esc, from };
export const btn = (text, onclick, cls = '', o = {}) => el('button' + cls, { type: 'button', onclick, ...o }, text);
export const purse = (n) => from(`<span class="money purse" aria-label="${n} coins">${coin()}<b>${n}</b></span>`);
/** how close you are: capsules that shut one by one */
export const bond = (points, word = true) => {
  const l = bondLevel(points);
  return from(
    `<div class="bond" role="img" aria-label="${BOND[l].name}">${BOND.map((_, i) => capsule(i <= l ? 'hot' : 'lilac', { open: i > l })).join('')}${word ? `<span aria-hidden="true">${BOND[l].name}</span>` : ''}</div>`,
  );
};
/** the four numbers as bars: the longer, the stronger. was: how it is now, when `now` is only being tried. What it would gain is mint, what it
 *  would lose pale red */
export const stats = (now, was) =>
  from(
    `<dl class="stats">${STATS.map(({ id, name }) => {
      const v = Math.round(now[id]),
        w = was ? Math.round(was[id]) : v,
        d = v - w,
        k = (n) => Math.max(0, Math.min(100, (n * 100) / TOP)).toFixed(1);
      return `<dt>${name}</dt><dd class="sb" data-k="${id}"><i style="width:${k(Math.min(v, w))}%"></i>${d ? `<u class="${d > 0 ? 'more' : 'fewer'}" style="left:${k(Math.min(v, w))}%;width:${k(Math.abs(d))}%"></u>` : ''}</dd><dd class="num">${v}${was ? `<small class="${d > 0 ? 'more' : d ? 'fewer' : ''}">${d > 0 ? '+' + d : d ? '−' + -d : ''}</small>` : ''}</dd>`; // prettier-ignore
    }).join('')}</dl>`,
  );
/** a small drawing of a Lil Ripper or a part, made by the model area */
export const pic = (canvas, cls = 'pic') => {
  const s = el('span.' + cls, { 'aria-hidden': 'true' }),
    c = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
  c.getContext('2d').drawImage(canvas, 0, 0);
  s.append(c);
  return s;
};
/** a name as a headline, in one line whatever it is: it gets smaller until it fits */
export const headline = (name) => {
  const h = el('h2.long', {}, name);
  requestAnimationFrame(() => {
    if (!h.isConnected) return;
    const wide = h.scrollWidth,
      room = h.parentElement.clientWidth - ['paddingLeft', 'paddingRight'].reduce((n, k) => n + parseFloat(getComputedStyle(h.parentElement)[k]), 0); // prettier-ignore
    if (wide > room) h.style.fontSize = `calc(3.2rem*${(room / wide).toFixed(3)})`;
  });
  return h;
};
