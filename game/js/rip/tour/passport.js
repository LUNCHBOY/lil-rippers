// The passport: whose it is and the four stamps, a page for each city, and all 24 creatures. And the moment a stamp comes down.
//
//   const B = passport(app, P, { page: 'me' | city | 'creatures', stamp, done() })     P: the shell. stamp: true: it comes down now
//   B.show(page)   B.leave()
// Two pages lie side by side; on an upright picture they are one under the other. 1em is a unit of the book, see .tbk in the style sheet.
import { personOf } from '../../cast/index.js';
import { el, from } from '../../ui/el.js';
import { burst } from '../../ui/shapes.js';
import { shout } from '../../ui/shout.js';
import { HEADS } from '../model/heads.js';
import { calm } from '../ui/shell.js';
import { photos } from './photo.js';
import { partThumb, play, save, thumb } from '../ui/deps.js';
import { card } from './cards.js';
import { CITIES, PLACE } from './cities.js';
import { CREATURES, entryOf, reachable, sofar } from './creatures.js';
import { pencil } from './draw.js';
import { DOT, STAR } from './mark.js';
import { charm, stamp, sticker, ticket } from './stamps.js';
import { tour } from './index.js';
const DARK = '#6d5f96',
  OFF = ['#d9c3c0', '#bfa6ae'];
/** only the outline of somebody, in one colour */
export function shade(c, colour = DARK) {
  const g = c.getContext('2d');
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  return c;
}
const BAG = `<svg viewBox="0 0 100 100"><path fill="${DARK}" d="M50 14C74 14 86 34 86 56C86 78 72 90 50 90C28 90 14 78 14 56C14 34 26 14 50 14Z"/><path fill="#f3dfc4" d="M36 44C36 30 64 28 65 44C65 54 55 54 55 63H45C45 50 54 50 54 44C54 39 46 40 46 46Z"/><path fill="#f3dfc4" d="M45 68H55V78H45Z"/></svg>`, // prettier-ignore
  PAW = `<svg viewBox="0 0 100 100"><path fill="#fff1d6" d="M50 46C66 46 78 62 76 74C74 86 60 82 50 82C40 82 26 86 24 74C22 62 34 46 50 46ZM22 34C30 34 34 44 32 50C28 58 18 54 15 46C13 40 16 34 22 34ZM78 34C84 34 87 40 85 46C82 54 72 58 68 50C66 44 70 34 78 34ZM39 14C47 14 50 24 48 32C45 41 34 40 31 32C28 24 32 14 39 14ZM61 14C68 14 72 24 69 32C66 40 55 41 52 32C50 24 53 14 61 14Z"/></svg>`, // prettier-ignore
  TOP = `<svg viewBox="0 0 100 100"><path fill="#fff1d6" d="M12 36H88L74 58H26ZM34 62H66L50 90ZM40 12H60L64 32H36Z"/></svg>`,
  MAN = `<svg viewBox="0 0 100 100"><path fill="${DARK}" d="M50 14C66 14 74 26 74 40C74 54 66 66 60 70C78 74 90 84 92 100H8C10 84 22 74 40 70C34 66 26 54 26 40C26 26 34 14 50 14Z"/></svg>`, // prettier-ignore
  /** the big wooden stamp, its rubber in the colour of the city */
  TOOL = (c) =>
    `<svg viewBox="0 0 200 300"><path fill="#f7bd84" d="M100 4C134 4 150 30 146 56C142 84 124 92 122 118C120 150 130 176 150 196H50C70 176 80 150 78 118C76 92 58 84 54 56C50 30 66 4 100 4Z"/><path fill="#c9764a" d="M100 4C134 4 150 30 146 56C142 84 124 92 122 118C120 150 130 176 150 196H112C96 160 98 120 108 92C122 62 124 26 100 4Z"/><path fill="#fff1d6" d="M70 30C74 20 84 14 92 14C82 24 78 38 80 54C70 50 66 40 70 30Z"/><path fill="#4a2747" d="M20 196H180L188 252H12Z"/><path fill="#331a38" d="M112 196H180L188 252H118Z"/><path fill="${c}" d="M14 252H186V272H14Z"/></svg>`; // prettier-ignore
/** a creature's head, or its shape in the dark. Those nobody has made yet are a closed bag */
export function headOf(app, id, yours, px = 160) {
  if (!HEADS[id]) return from(BAG);
  const c = partThumb(app.R, 'core', id, px);
  return yours ? c : shade(c);
}
export function passport(app, P, { page = 'me', stamp: falls = false, done }) {
  const T = tour(app),
    S = save(app),
    yours = (id) => {
      const c = CREATURES.find((q) => q.id === id);
      return !!S.owned('core', id) || (!!c?.city && T.city(c.city).creatures.some((q) => q.id === id && q.yours));
    },
    PAGES = ['me', ...CITIES, 'creatures'],
    word = { me: 'Stamps', creatures: 'Creatures' };
  let at = PAGES.includes(page) ? page : 'me',
    stop = null,
    late = [];
  const pages = el('div.tpages'),
    tabs = el('div.ttabs', { role: 'tablist' }),
    book = el('div.tbk', {}, el('i.cover'), tabs, pages),
    back = el('button.txt.tback', { type: 'button', onclick: () => P.back() }, 'Back'),
    node = el('section.pg.tpass', { 'aria-label': 'Passport' }, book, back);
  for (const id of PAGES)
    tabs.append(
      el(
        'button.bare',
        {
          type: 'button',
          role: 'tab',
          'aria-label': word[id] || PLACE[id].name,
          data: { id },
          style: { '--c': PLACE[id]?.colour || (id === 'me' ? '#f2552c' : '#0f7f74') },
          onclick: () => (play('tick'), show(id)),
        },
        from(id === 'me' ? TOP : id === 'creatures' ? PAW : stamp(id, '#fff1d6')),
      ),
    );
  const later = (ms, f) => late.push(setTimeout(f, ms));
  function clear() {
    stop?.();
    stop = null;
    late.forEach(clearTimeout);
    late = [];
  }
  const quit = () => {
    P.close();
    clear();
    done?.();
  };
  /** faces are drawn one after the other, so that nothing waits for them */
  function draw(list) {
    if (!list.length) return;
    const each = [...new Map(list.map((l) => [l.who.id, l.who])).values()];
    stop = photos(app, each, (who, c) => {
      for (const l of list) if (l.who.id === who.id) l.to.replaceChildren(l.known ? c : shade(c));
    });
  }
  function me() {
    const who = personOf(S.data.who),
      r = S.active?.(),
      f = el('span.face.big'),
      places = CITIES.map((id, i) => {
        const has = T.city(id).stamp;
        return el('button.bare.place', { type: 'button', 'aria-label': `${PLACE[id].name}, ${has ? 'stamped' : 'no stamp yet'}`, style: { '--r': [-7, 5, 4, -6][i] + 'deg' }, onclick: () => (play('tick'), show(id)) }, has ? from(stamp(id)) : el('i.empty'), el('small', {}, PLACE[id].name)); // prettier-ignore
      });
    return [
      el(
        'div.tpage.me',
        {},
        el('h2', {}, 'Passport'),
        el('div.owner', {}, f, r ? el('span.mine', {}, thumb(app.R, r, 320)) : ''),
        el('b.nm.sign', {}, r?.name || who.name),
        el('p.count', {}, `${T.stamps.length} of 4 stamps`),
      ),
      el('div.tpage.four', {}, ...places),
      [{ who, to: f, known: true }],
    ];
  }
  function city(id) {
    const q = PLACE[id],
      c = T.city(id),
      s = T.status(id),
      gifts = T.gifts(id),
      why = T.why(id),
      list = [];
    const one = (l, hero) => {
      const f = el('span.face'),
        known = l.met || l.beaten > 0 || (hero && l.here),
        won = l.beaten > 0;
      list.push({ who: l.who, to: f, known });
      return el(
        'div.who' + (hero ? '.hero' : '') + (known ? '' : '.dark'),
        {},
        f,
        from(hero ? STAR(won ? '#ffd56b' : OFF[0]) : DOT(won ? '#f2552c' : OFF[0], won ? '#b3203f' : OFF[1])),
        el('b', {}, known ? l.name : '?'),
      );
    };
    const people = c.locals.length
      ? [...c.locals.map((l) => one(l)), c.hero ? one(c.hero, true) : '']
      : [...Array(6)].map((_, i) =>
          el('div.who.dark' + (i === 5 ? '.hero' : ''), {}, el('span.face', {}, from(MAN)), el('b', {}, '?')),
        );
    const got = c.creatures.map(({ id: k, yours: y }) => {
      const e = entryOf(k);
      return el(
        'div.beast' + (y ? '' : '.dark'),
        {},
        el('span', {}, headOf(app, k, y, 200)),
        y ? el('b', {}, e.name) : el('small', {}, e.from === 'find' ? 'Hides here' : 'Beat the best'),
      );
    });
    const gift = (has, svg, text) => el('div.gift' + (has ? '' : '.dark'), {}, from(svg), el('small', {}, text));
    return [
      el(
        'div.tpage.city',
        {},
        el('h2', {}, q.name),
        el('span.photo', {}, from(c.open ? card(id) : pencil(card(id)))),
        el('p', {}, s === 'soon' ? 'Soon' : why ? why.line : q.line),
        el('span.inked', {}, c.stamp ? from(stamp(id)) : el('i.empty')),
      ),
      el(
        'div.tpage.people',
        {},
        el('div.six', {}, ...people),
        el('div.finds', {}, ...got, gift(gifts.sticker, sticker(id), gifts.sticker ? 'Sticker' : 'Stamp'), gift(gifts.charm, charm(id), gifts.charm ? 'Charm' : 'Beat all five')), // prettier-ignore
      ),
      list,
    ];
  }
  function creatures() {
    const name = el('b.nm'),
      line = el('span'),
      say = el('div.beastsay', {}, name, line),
      n = CREATURES.filter((c) => yours(c.id)).length,
      all = CREATURES.filter((c) => yours(c.id) || reachable(c)).length,
      tiles = CREATURES.map((c) => {
        const y = yours(c.id),
          e = entryOf(c.id),
          can = y || reachable(c),
          how = can ? [e.line, sofar(c.id, S.data)].filter(Boolean).join(': ') : 'Soon',
          tell = () => {
            name.textContent = y ? e.name : '';
            line.textContent = y ? '' : how;
            for (const t of tiles) t.classList.toggle('on', t === b);
          },
          b = el('button.bare.beast' + (y ? '' : '.dark') + (can ? '' : '.later'), { type: 'button', 'aria-label': y ? e.name : `Unknown. ${how}`, onfocus: tell, onclick: tell, onpointerenter: tell }, headOf(app, c.id, y)); // prettier-ignore
        b.tell = tell;
        return b;
      });
    // the first one you do not have yet is the one to think about
    (tiles[CREATURES.findIndex((c) => !yours(c.id))] || tiles[0]).tell();
    return [
      el('div.tpage.zoo', {}, ...tiles.slice(0, 12)),
      el('div.tpage.zoo', {}, ...tiles.slice(12), el('b.nm.sum', {}, `${n} of ${all}`)),
      [],
      say,
    ];
  }
  function show(id, quiet) {
    clear();
    const step = PAGES.indexOf(id) - PAGES.indexOf(at);
    at = id;
    for (const t of tabs.children) t.setAttribute('aria-selected', t.dataset.id === id);
    const [l, r, list, more] = id === 'me' ? me() : id === 'creatures' ? creatures() : city(id);
    pages.style.setProperty('--c', PLACE[id]?.colour || '#f2552c');
    pages.replaceChildren(l, r, more || '');
    pages.scrollTop = 0;
    if (step && !quiet && !calm()) {
      const leaf = el('i.leaf' + (step > 0 ? '.on' : '.off'));
      pages.append(leaf);
      leaf.addEventListener('animationend', () => leaf.remove());
    }
    draw(list);
  }
  /** the stamp comes down. The save has it already, so on the page it is hidden until then */
  function slam(id) {
    const ink = pages.querySelector('.inked'),
      late = [pages.querySelector('.finds .beast:nth-child(2)'), pages.querySelector('.finds .gift')],
      quick = calm(),
      base = quick ? 200 : 620,
      n = T.tickets,
      e = entryOf(PLACE[id].hero),
      go = el('button.hot.big', { type: 'button', onclick: () => (play('pick'), quit()) }, 'Go on'),
      news = el(
        'div.tnews',
        {},
        el('span.b', {}, headOf(app, e.id, true, 256), el('b.nm.slab', {}, e.name)),
        n ? el('span.t', {}, from(ticket()), el('b.nm.slab', {}, n > 1 ? `${n} tickets` : 'A ticket')) : '',
        go,
      );
    ink.replaceChildren(el('i.empty'), from(stamp(id)));
    for (const q of [ink, ...late]) q.classList.add('wait');
    book.classList.add('event');
    if (!quick) ink.append(el('i.stamper', {}, from(TOOL(PLACE[id].colour))));
    later(base, () => {
      ink.classList.add('hit');
      ink.classList.remove('wait');
      play('equip');
      play('buy', { vol: 0.8 });
      if (quick) return;
      book.classList.add('shake');
      const drop = (i) => el('i.drop', { style: { '--a': i * 36 + (i % 3) * 9 + 'deg', '--d': 11 + (i % 4) * 2.4 + 'em', '--k': 0.6 + (i % 3) * 0.35 } }); // prettier-ignore
      ink.append(el('i.rays', {}, from(burst('#ffd56b', '#f7a63f', 15, 9))), ...[...Array(10)].map((_, i) => drop(i)));
    });
    later(base + (quick ? 100 : 700), () => {
      node.append(news);
      if (T.full) node.append(from(`<div class="tall">${shout('Around the world', 'big')}</div>`));
      play('open');
      for (const q of late) q.classList.remove('wait');
      P.focus(go);
    });
    if (n) later(base + (quick ? 200 : 1050), () => play('coin'));
  }
  show(at, true);
  P.open(node, {
    back: quit,
    focus: tabs.querySelector(`[data-id="${at}"]`),
    on: { alt: () => falls || quit() },
  });
  if (falls && PLACE[at]) slam(at);
  return {
    show,
    get page() {
      return at;
    },
    leave: clear,
  };
}
