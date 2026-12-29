// What a Lil Ripper looks like. Two of them:
//   painter({ paint, onChange })             the first start: three colours, a pattern, a sticker, only what everybody has
//   wardrobe({ app, S, paint, slot, onChange, onTry, onOpen })   the bench: colours, and the five looks. What is yours first, then what can be bought, then
//                                            dark shapes with their hint. Whatever is touched is on the Lil Ripper at once
//     p.root   p.first   p.surprise()        a whole new paint job, out of what is yours
//     p.end()                                takes off what was only tried
import { el, btn, from, purse } from './parts.js';
import { coin } from '../../ui/shapes.js';
import { PATTERNS, STICKERS } from '../words.js';
import { play, wayTo } from './deps.js';
import { COLOURS, COLOUR_NAMES, FREE, lookList, sortLooks, surprise } from './logic.js';
import { LOOKS, itemPic } from './looks.js';

const radio = (label, on, f, cls, ...kids) =>
  el('button' + cls, { type: 'button', role: 'radio', 'aria-label': label, 'aria-checked': String(on), onclick: f }, ...kids); // prettier-ignore
/** three pots, and what can go into them */
function pots(get, put) {
  let slot = 'a';
  const P = ['a', 'b', 'c'].map((k, i) => radio('Colour ' + (i + 1), false, () => ((slot = k), play('tick'), draw()), '.pot.bare')), // prettier-ignore
    D = COLOURS.map((c, i) => {
      const b = radio(COLOUR_NAMES[i], false, () => put({ [slot]: c }), '.dot.bare');
      b.style.setProperty('--c', c);
      return b;
    });
  function draw() {
    const now = get();
    P.forEach((b, i) => {
      b.style.setProperty('--c', now['abc'[i]]);
      b.setAttribute('aria-checked', String(slot === 'abc'[i]));
    });
    D.forEach((b, i) => b.setAttribute('aria-checked', String(COLOURS[i] === now[slot])));
  }
  draw();
  return {
    root: el(
      'div.cols',
      {},
      el('div.pots', { role: 'radiogroup', 'aria-label': 'Which colour' }, ...P),
      el('div.dots', { role: 'radiogroup', 'aria-label': 'Colour' }, ...D),
    ),
    draw,
    get first() {
      return D[Math.max(0, COLOURS.indexOf(get()[slot]))];
    },
  };
}

export function painter({ paint, onChange }) {
  let now = { ...paint };
  const put = (o) => {
      now = { ...now, ...o };
      play('pick');
      draw();
      onChange({ ...now });
    },
    cols = pots(() => now, put),
    row = (slot, ids, cls) =>
      ids.map((id) =>
        radio(id, false, () => put({ [slot]: id }), cls, itemPic(null, slot, id, { px: 96, paint: now })),
      ),
    T = row('pattern', PATTERNS.slice(0, FREE.pattern), '.pat.bare'),
    K = row('sticker', STICKERS.slice(0, FREE.sticker), '.stk.bare');
  let drawn = '';
  function draw() {
    cols.draw();
    const c = now.a + now.b + now.c;
    T.forEach((b, i) => {
      b.setAttribute('aria-checked', String(PATTERNS[i] === now.pattern));
      if (c !== drawn) b.replaceChildren(itemPic(null, 'pattern', PATTERNS[i], { px: 96, paint: now }));
    });
    K.forEach((b, i) => {
      b.setAttribute('aria-checked', String(STICKERS[i] === now.sticker));
      if (c !== drawn) b.replaceChildren(itemPic(null, 'sticker', STICKERS[i], { px: 96, paint: now }));
    });
    drawn = c;
  }
  draw();
  return {
    root: el(
      'div.painter',
      {},
      cols.root,
      el('div.pats', { role: 'radiogroup', 'aria-label': 'Pattern' }, ...T),
      el('div.stks', { role: 'radiogroup', 'aria-label': 'Sticker' }, ...K),
    ),
    set(p) {
      now = { ...p };
      draw();
    },
    get first() {
      return cols.first;
    },
    surprise: () => put(surprise()),
  };
}

export function wardrobe({ app, S, paint, slot = 'colour', onChange, onTry, onOpen }) {
  let worn = { ...paint }, // what it really has on
    look = null, // what is being looked at: an entry of the list
    cards = [],
    todo = [],
    beat = 0;
  const body = el('div.rack.looks'),
    line = el('p.what2'),
    act = el('div.go'),
    KINDS = [{ id: 'colour', name: 'Colour' }, ...LOOKS],
    mineOf = (s) => sortLooks(lookList(s), S).mine.map((p) => p.id),
    face = (s) =>
      s === 'colour'
        ? el('span.pic.trio', {}, ...['a', 'b', 'c'].map((k) => el('i', { style: { background: worn[k] } })))
        : itemPic(app.R, s, worn[s], { px: 96, paint: worn }),
    heads = KINDS.map((k) => {
      const b = radio(k.name, false, () => open(k.id, true), '.slot.bare', face(k.id), el('span', {}, k.name));
      b.onfocus = () => document.body.matches('.keys,.pad') && open(k.id);
      return b;
    }),
    cols = pots(
      () => worn,
      (o) => {
        put(o);
        cols.draw();
      },
    );
  const colours = el('div.painter', {}, cols.root);
  function put(o) {
    worn = { ...worn, ...o };
    play('pick');
    onChange({ ...worn });
    heads.forEach((b, i) => b.firstChild.replaceWith(face(KINDS[i].id)));
  }
  /** pictures come a few at a time: thirty at once would be felt */
  function fill() {
    beat = 0;
    for (const f of todo.splice(0, 3)) f();
    if (todo.length) beat = requestAnimationFrame(fill);
  }
  const state = (p) => (p.free || S.owned(slot, p.id) ? 'mine' : S.unlocked(slot, p.id) ? 'sale' : 'dark');
  function tell() {
    const p = look,
      s = state(p);
    if (s === 'dark') {
      const w = wayTo(p, S.data) || {};
      line.replaceChildren(el('b', {}, w.placeName || 'Not yet'), ' ', w.line || '', w.at ? el('i.at', {}, ` ${w.at[0]} of ${w.at[1]}`) : ''); // prettier-ignore
    } else line.replaceChildren(el('b', {}, p.name), ' ', p.line || '');
    if (s === 'sale') {
      const short = p.price - S.data.coins,
        b = btn('', () => buy(p), short > 0 ? '' : '.hot', { disabled: short > 0, 'aria-label': `Buy ${p.name}, ${p.price}` }); // prettier-ignore
      b.append('Buy ', from(`<span class="money">${coin()}<b>${p.price}</b></span>`));
      act.replaceChildren(b, short > 0 ? el('p.short', {}, `${short} short`) : purse(S.data.coins));
    } else act.replaceChildren();
    cards.forEach(({ p: q, b }) => {
      b.setAttribute('aria-current', String(q === p));
      b.classList.toggle('worn', q.id === worn[slot]);
    });
    // the words and the button under the shelf may just have made it lower
    cards.find((c) => c.p === p).b.scrollIntoView({ block: 'nearest' });
  }
  /** on it at once. What is yours stays on when it is pressed, the rest is only tried */
  function attempt(p, wear) {
    const s = state(p),
      other = look !== p;
    look = p;
    if (wear && s === 'mine') {
      if (worn[slot] !== p.id) put({ [slot]: p.id });
    } else if (other) {
      play('tick');
      onTry(s === 'dark' ? null : { ...worn, [slot]: p.id }, slot);
    }
    tell();
  }
  function buy(p) {
    if (state(p) !== 'sale' || !S.buy(slot, p.id).ok) return play('deny');
    play('coin');
    put({ [slot]: p.id });
    open(slot, false, p.id);
  }
  function end() {
    if (look && look.id !== worn[slot]) onTry(null);
  }
  function open(s, loud, at) {
    if (s === slot && !at && body.childElementCount) return;
    if (loud) play('tick');
    end();
    slot = s;
    onOpen?.(s);
    todo = [];
    look = null;
    cards = [];
    heads.forEach((b, i) => b.setAttribute('aria-checked', String(KINDS[i].id === s)));
    body.classList.toggle('only', s === 'colour');
    if (s === 'colour') {
      cols.draw();
      body.replaceChildren(colours);
      line.replaceChildren();
      act.replaceChildren(btn('Surprise me', () => p.surprise(), '.hot'));
      return;
    }
    const { mine, sale, dark } = sortLooks(lookList(s), S),
      card = (q) => {
        const how = state(q),
          pic = el('span.pic'),
          b = el('button.part.bare.' + how, { type: 'button', 'aria-label': how === 'dark' ? 'Not found yet' : how === 'sale' ? `${q.name}, ${q.price}` : q.name }, pic, how === 'sale' ? el('em', {}, String(q.price)) : ''); // prettier-ignore
        todo.push(() => pic.replaceWith(itemPic(app.R, s, q.id, { px: 128, paint: worn, dark: how === 'dark' })));
        b.onfocus = () => document.body.matches('.keys,.pad') && attempt(q);
        b.onclick = () => attempt(q, true);
        cards.push({ p: q, b });
        return b;
      };
    body.replaceChildren(...[mine, sale, dark].filter((l) => l.length).map((l) => el('div.set', {}, ...l.map(card)))); // prettier-ignore
    body.scrollTop = body.scrollLeft = 0;
    look = cards.find((c) => c.p.id === (at || worn[s]))?.p || cards[0].p;
    tell();
    if (at) cards.find((c) => c.p === look).b.focus({ preventScroll: true });
    if (!beat) fill();
  }
  const p = {
    root: [el('div.slots.six', { role: 'radiogroup', 'aria-label': 'Look' }, ...heads), body, line, act],
    get first() {
      return heads[KINDS.findIndex((k) => k.id === slot)];
    },
    get slot() {
      return slot;
    },
    surprise() {
      put(surprise({ patterns: mineOf('pattern'), stickers: mineOf('sticker') }));
      if (slot === 'colour') cols.draw();
      else open(slot, false, worn[slot]);
    },
    end() {
      cancelAnimationFrame(beat);
      end();
    },
  };
  const s0 = KINDS.some((k) => k.id === slot) ? slot : 'colour';
  slot = '';
  open(s0);
  return p;
}
