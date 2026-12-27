// What a Lil Ripper can wear for the eye alone: pattern, sticker, finish, trail, topper. Their pictures, the same at the bench, in the shop and on
// the card. Importing this costs nothing, a picture is made when it is asked for.
//
//   LOOKS                    [{ id: 'pattern', name: 'Pattern' }, ..]
//   itemPic(R, slot, id, { px, dark, paint }) -> <span class="pic">     looks and parts. dark: one flat shape, for what is not open yet
//                            its .ready: a promise, kept when the picture is in it. The first one of a kind may have to be fetched
//   sticker(id, { c, dark, rim }) -> SVG as text                        also a crest: 'crest_alley'
// An id nobody knows gives an empty picture and never an error.
import { el, from } from '../../ui/el.js';
import { ART } from './stickers.js';
import { pic } from './parts.js';
import { drawPattern } from '../model/drawn.js';
export const LOOKS = [
  { id: 'pattern', name: 'Pattern' },
  { id: 'sticker', name: 'Sticker' },
  { id: 'finish', name: 'Finish' },
  { id: 'trail', name: 'Trail' },
  { id: 'topper', name: 'Topper' },
];
export const isLook = (slot) => LOOKS.some((l) => l.id === slot);
/** what there was before anybody chose */
export const BARE = { pattern: 'plain', sticker: 'none', finish: 'clay', trail: 'none', topper: 'none' };
/** a shape nobody has opened yet: seen on the ink of the shop and on cream */
export const DARK = '#857dcf';
const PAPER = '#fff1d6',
  INK = '#1e1b45';
/** nothing on it: a line across an empty place */
const EMPTY = `<svg viewBox="-112 -112 224 224" aria-hidden="true"><circle r="74" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="12"/><path d="M-50 50 50 -50" stroke="currentColor" stroke-opacity=".45" stroke-width="12"/></svg>`;
export function sticker(id, { c = '#f2552c', dark = false, rim = true } = {}) {
  const a = ART[id];
  if (!a) return EMPTY;
  const all = `<path d="${a.c}"/>${a.p ? `<path d="${a.p}"/>` : ''}`,
    ground = rim || dark ? `<g fill="${dark ? DARK : PAPER}" stroke="${dark ? DARK : PAPER}" stroke-width="${dark ? 14 : 34}" stroke-linejoin="round">${all}</g>` : ''; // prettier-ignore
  return `<svg viewBox="-112 -112 224 224" aria-hidden="true">${ground}${dark ? '' : `<path fill="${c}" d="${a.c}"/>${a.p ? `<path fill="${PAPER}" d="${a.p}"/>` : ''}`}${a.i ? `<path fill="${dark ? DARK : INK}" d="${a.i}"/>` : ''}</svg>`; // prettier-ignore
}
// the other areas are fetched once, when the first picture is wanted: this file must cost nothing, and works while one of them is not there yet
let model = null,
  trails = null;
const get = async (path) => {
  try {
    return await import(path);
  } catch (e) {
    console.warn('no picture:', e.message);
    return {};
  }
};
const FACE = { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' };
const made = new Map(); // key -> canvas, the last ones asked for
function keep(key, make) {
  let c = made.get(key);
  if (c) made.delete(key);
  else c = make();
  if (c) made.set(key, c);
  if (made.size > 160) made.delete(made.keys().next().value);
  return c;
}
function disc(px, id, q) {
  const c = Object.assign(document.createElement('canvas'), { width: px, height: px }),
    x = c.getContext('2d');
  x.beginPath();
  x.arc(px / 2, px / 2, px * 0.46, 0, 7);
  x.clip();
  drawPattern(x, id, px, q);
  // cream on cream paper would have no edge
  x.beginPath();
  x.arc(px / 2, px / 2, px * 0.46, 0, 7);
  x.strokeStyle = '#1e1b4540';
  x.lineWidth = px * 0.035;
  x.stroke();
  return c;
}
/** a canvas with one drawing, flat if it is still a secret */
function flat(px, draw, dark) {
  const c = Object.assign(document.createElement('canvas'), { width: px, height: px }),
    x = c.getContext('2d');
  draw(x);
  if (dark) {
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = DARK;
    x.fillRect(0, 0, px, px);
  }
  return c;
}
export function itemPic(R, slot, id, { px = 128, dark = false, paint } = {}) {
  const box = el('span.pic.i-' + slot, { 'aria-hidden': 'true' }),
    p = { ...FACE, ...paint };
  box.ready = Promise.resolve();
  if (!id || id === 'none') return box.append(from(EMPTY)), box;
  if (slot === 'sticker') return box.append(from(sticker(id, { c: p.c, dark }))), box;
  // patterns need no light: the very drawing the skin takes
  if (slot === 'pattern') {
    const q = dark ? { a: '#4b4585', b: DARK, c: '#5c55a0' } : p;
    box.append(...pic(keep([id, px, dark, q.a, q.b, q.c].join(), () => disc(px, id, q))).childNodes);
    return box;
  }
  const show = () => {
    try {
      const key = [slot, id, px, dark, p.a, p.b, p.c, isLook(slot) ? '' : p.pattern].join();
      const c = keep(key, () =>
        slot === 'trail'
          ? trails.drawTrail && flat(px, (x) => trails.drawTrail(x, id, px, p), dark)
          : isLook(slot) && dark
            ? model.partThumb &&
              flat(px, (x) => x.drawImage(model.partThumb(R, slot, id, px, { paint: p }), 0, 0, px, px), true)
            : model.partThumb?.(R, slot, id, px, { dark, paint: slot === 'core' || slot === 'cord' ? undefined : p }),
      );
      if (c) box.replaceChildren(...pic(c).childNodes);
    } catch (e) {
      console.warn('no picture:', slot, id, e.message);
    }
  };
  if (slot === 'trail') {
    if (trails) show();
    else box.ready = get('../fx/trails.js').then((m) => ((trails = m), show()));
  } else if (model) show();
  else box.ready = get('../model/ripper.js').then((m) => ((model = m), show()));
  return box;
}
