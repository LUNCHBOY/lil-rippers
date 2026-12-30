// The passport, a page for each region (journal.js), and the creatures. A Riplord's crest and city stamp land together.
//
//   const B = passport(app, P, { page: 'me' | region | 'creatures', creature, crest, done() })
//   B.show(page)   B.leave()
// Two pages lie side by side; on an upright picture they are one under the other. 1em is a unit of the book, see .tbk in the style sheet.
import { personOf } from '../../cast/index.js';
import { el, from } from '../../ui/el.js';
import { burst } from '../../ui/shapes.js';
import { shout } from '../../ui/shout.js';
import { calm } from '../ui/shell.js';
import { photos } from './photo.js';
import { part, play, save, thumb } from '../ui/deps.js';
import { RIPLORDS } from '../words.js';
import { CITIES, PLACE, REGIONS, isRegion, region } from './cities.js';
import { CREATURES, entryOf, reachable, sofar } from './creatures.js';
import { headOf, shade } from './heads.js';
import { crest, regionPage } from './journal.js';
import { stamp, sticker, ticket } from './stamps.js';
import { PAY } from '../progress/save.js';
import { tour } from './index.js';
const PAW = `<svg viewBox="0 0 100 100"><path fill="#fff1d6" d="M50 46C66 46 78 62 76 74C74 86 60 82 50 82C40 82 26 86 24 74C22 62 34 46 50 46ZM22 34C30 34 34 44 32 50C28 58 18 54 15 46C13 40 16 34 22 34ZM78 34C84 34 87 40 85 46C82 54 72 58 68 50C66 44 70 34 78 34ZM39 14C47 14 50 24 48 32C45 41 34 40 31 32C28 24 32 14 39 14ZM61 14C68 14 72 24 69 32C66 40 55 41 52 32C50 24 53 14 61 14Z"/></svg>`, // prettier-ignore
  TOP = `<svg viewBox="0 0 100 100"><path fill="#fff1d6" d="M12 36H88L74 58H26ZM34 62H66L50 90ZM40 12H60L64 32H36Z"/></svg>`,
  LAMP = `<svg viewBox="0 0 100 100"><path fill="#fff1d6" d="M34 10H66V20H34ZM34 80H66V90H34Z"/><path fill="#ffd56b" d="M36 23H64C88 30 88 70 64 77H36C12 70 12 30 36 23Z"/><path fill="#f7a63f" d="M58 23H64C88 30 88 70 64 77H58C76 66 76 34 58 23Z"/><path fill="#d8452f" d="M20 36H80V41H20ZM16 48H84V53H16ZM20 60H80V65H20Z"/></svg>`, // prettier-ignore
  /** the big wooden stamp, its rubber in the colour of the city */
  TOOL = (c) =>
    `<svg viewBox="0 0 200 300"><path fill="#f7bd84" d="M100 4C134 4 150 30 146 56C142 84 124 92 122 118C120 150 130 176 150 196H50C70 176 80 150 78 118C76 92 58 84 54 56C50 30 66 4 100 4Z"/><path fill="#c9764a" d="M100 4C134 4 150 30 146 56C142 84 124 92 122 118C120 150 130 176 150 196H112C96 160 98 120 108 92C122 62 124 26 100 4Z"/><path fill="#fff1d6" d="M70 30C74 20 84 14 92 14C82 24 78 38 80 54C70 50 66 40 70 30Z"/><path fill="#4a2747" d="M20 196H180L188 252H12Z"/><path fill="#331a38" d="M112 196H180L188 252H118Z"/><path fill="${c}" d="M14 252H186V272H14Z"/></svg>`; // prettier-ignore
/** so many creatures on the left page: five rows of five */
const HALF = 25,
  ANGLES = [-7, 5, -3, 4, -6, 8, -4, 6, -5];
export function passport(app, P, { page = 'me', creature = false, crest: pressed = false, coins = 0, done }) {
  const T = tour(app),
    S = save(app),
    yours = (id) => !!S.owned('core', id),
    PAGES = ['me', ...REGIONS, 'creatures'],
    options = arguments[2],
    word = { me: 'Stamps', creatures: 'Creatures' };
  let at = PAGES.includes(page) ? page : 'me',
    stop = null,
    off = false, // on the way to the next region
    late = [];
  const pages = el('div.tpages'),
    tabs = el('div.ttabs', { role: 'tablist' }),
    book = el('div.tbk', {}, el('i.cover'), tabs, pages),
    node = el('section.pg.tpass', { 'aria-label': 'Journal' }, book);
  for (const id of PAGES)
    tabs.append(
      el(
        'button.bare',
        {
          type: 'button',
          role: 'tab',
          'aria-label': word[id] || region(id).name,
          data: { id },
          style: { '--c': isRegion(id) ? region(id).colour : id === 'me' ? '#f2552c' : '#0f7f74' },
          onclick: () => (play('tick'), show(id)),
        },
        from(id === 'me' ? TOP : id === 'creatures' ? PAW : id === 'alley' ? LAMP : sticker(id)),
      ),
    );
  const later = (ms, f) => late.push(setTimeout(f, ms));
  function clear() {
    stop?.();
    stop = null;
    late.forEach(clearTimeout);
    late = [];
  }
  /** a complete page leads on: its button takes you to the next region (travel, from screen.js). Back still leaves you where you are */
  function leads(go) {
    const { travel } = options,
      next = pressed && travel && T.next(at);
    if (!next) return go;
    go.textContent = next === 'home' ? 'Back to the alley' : `On to ${PLACE[next].name}`;
    go.onclick = () => {
      if (off) return;
      off = true;
      play('pick');
      travel(next);
    };
    return go;
  }
  const quit = () => {
    if (off) return;
    P.close();
    clear();
    done?.();
  };
  /** faces are drawn one after the other, so that nothing waits for them */
  function draw(list) {
    if (!list.length) return;
    const stops = [undefined, 560].map((px) => {
      const some = list.filter((l) => l.px === px);
      return photos(app, [...new Map(some.map((l) => [l.who.id, l.who])).values()], (who, c) => {
        for (const l of some) if (l.who.id === who.id) l.to.replaceChildren(l.known ? c : shade(c));
      }, px); // prettier-ignore
    });
    stop = () => stops.forEach((f) => f());
  }
  function me() {
    const who = personOf(S.data.who),
      r = S.active?.(),
      f = el('span.face.big'),
      places = CITIES.map((id, i) => {
        const has = T.city(id).stamp;
        return el('button.bare.place', { type: 'button', 'aria-label': `${PLACE[id].name}, ${has ? 'stamped' : 'no stamp yet'}`, style: { '--r': ANGLES[i % ANGLES.length] + 'deg' }, onclick: () => (play('tick'), show(id)) }, has ? from(stamp(id)) : el('i.empty'), T.page(id).riplord === 'beaten' ? el('span.crest', {}, from(crest(id))) : '', el('small', {}, PLACE[id].name)); // prettier-ignore
      });
    return [
      el(
        'div.tpage.me',
        {},
        el('h2', {}, 'Stamps'),
        el('div.owner', {}, f, r ? el('span.mine', {}, thumb(app.R, r, 320)) : ''),
        el('b.nm.sign', {}, r?.name || who.name),
        el('p.count', {}, `${T.stamps.length} of ${CITIES.length} stamps`),
        T.finals.open && el('b.honour', {}, T.finals.titles ? 'World Champion Ripper' : 'Sailport'),
      ),
      el('div.tpage.nine', {}, ...places),
      [{ who, to: f, known: true }],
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
          how = !can ? 'Soon' : S.unlocked('core', c.id) ? `${e.name} in the shop` : [e.line, sofar(c.id, S.data)].filter(Boolean).join(': '),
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
      el('div.tpage.zoo', {}, ...tiles.slice(0, HALF)),
      el('div.tpage.zoo.more', {}, ...tiles.slice(HALF), el('b.nm.sum', {}, `${n} of ${all}`)),
      [],
      say,
    ];
  }
  function show(id, quiet) {
    clear();
    const step = PAGES.indexOf(id) - PAGES.indexOf(at);
    at = id;
    for (const t of tabs.children) t.setAttribute('aria-selected', t.dataset.id === id);
    tabs.querySelector(`[data-id="${id}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const [l, r, list, more] = id === 'me' ? me() : id === 'creatures' ? creatures() : regionPage(app, T, S, id);
    pages.style.setProperty('--c', isRegion(id) ? region(id).colour : '#f2552c');
    pages.replaceChildren(l, r, more || '');
    pages.scrollTop = 0;
    if (step && !quiet && !calm()) {
      const leaf = el('i.leaf' + (step > 0 ? '.on' : '.off'));
      pages.append(leaf);
      leaf.addEventListener('animationend', () => leaf.remove());
    }
    draw(list);
  }
  /** A hero reveals the creature. Only the Riplord presses ink onto the page. */
  function celebrate(id) {
    const ink = pages.querySelector('.lord>.crest'),
      cityStamp = pressed && pages.querySelector('.inked'),
      late = pressed ? [pages.querySelector('.finds .gift')] : [pages.querySelector('.finds .beast:nth-child(2)')],
      quick = calm(),
      base = quick ? 200 : 620,
      n = pressed ? T.tickets : 0,
      hero = !pressed && entryOf(PLACE[id].hero),
      all = pressed && T.crests.length === REGIONS.length,
      theirs = pressed && part('core', RIPLORDS[id].core),
      go = el('button.hot.big', { type: 'button', onclick: () => (play('pick'), quit()) }, 'Continue'),
      news = el(
        'div.tnews' + (pressed ? '.won' : ''),
        {},
        // above what they paid: their Lil Ripper, which one can buy from now on
        hero ? el('span.b', {}, headOf(app, hero.id, true, 256), el('b.nm.slab', {}, `${hero.name} in the shop`)) : el('span.b', {}, ...(theirs && !yours(theirs.id) ? [headOf(app, theirs.id, true, 256), el('b.nm.slab.new', {}, `${theirs.ripper} in the shop`)] : []), el('b.nm.slab', {}, coins > PAY.page ? `+${coins} coins · Dragon in the shop` : coins ? `+${coins} coins` : 'Their crest is yours')), // prettier-ignore
        n ? el('span.t', {}, from(ticket()), el('b.nm.slab', {}, n > 1 ? `${n} tickets` : 'A ticket')) : '',
        leads(go),
      );
    for (const q of late) q?.classList.add('wait');
    book.classList.add('event');
    if (pressed) {
      ink.classList.add('wait');
      cityStamp?.classList.add('wait');
      if (pages.scrollHeight > pages.clientHeight + 2) ink.scrollIntoView({ block: 'center' });
      if (!quick) ink.append(el('i.stamper', {}, from(TOOL(region(id).colour))));
    }
    later(base, () => {
      if (!pressed) return;
      ink.classList.replace('wait', 'hit');
      cityStamp?.classList.replace('wait', 'hit');
      play('equip');
      play('buy', { vol: 0.8 });
      if (quick) return;
      book.classList.add('shake');
      const drop = (i) => el('i.drop', { style: { '--a': i * 36 + (i % 3) * 9 + 'deg', '--d': 11 + (i % 4) * 2.4 + 'em', '--k': 0.6 + (i % 3) * 0.35 } }); // prettier-ignore
      ink.append(el('i.rays', {}, from(burst('#ffd56b', '#f7a63f', 15, 9))), ...[...Array(10)].map((_, i) => drop(i)));
    });
    later(pressed ? base + (quick ? 100 : 700) : 200, () => {
      node.append(news);
      if (all) node.append(from(`<div class="tall">${shout('Nobody left to beat', 'big')}</div>`)); // prettier-ignore
      play('open');
      for (const q of late) q?.classList.remove('wait');
      P.focus(go);
      if (all) {
        node.querySelector('.tall').replaceChildren(from(shout('Sailport unlocked', 'big')));
        go.textContent = 'Map';
        go.onclick = () => app.go('tour', { to: 'sailport' });
      }
    });
    if (n || coins) later(base + (quick ? 200 : 1050), () => play('coin'));
  }
  show(at, true);
  P.open(node, {
    back: quit,
    word: () => (book.classList.contains('event') ? '' : 'Back'),
    focus: tabs.querySelector(`[data-id="${at}"]`),
    on: { alt: () => creature || pressed || quit() },
  });
  if (pressed ? T.page(at)?.riplord === 'beaten' : creature && PLACE[at]) celebrate(at);
  return {
    show,
    get page() {
      return at;
    },
    leave: clear,
  };
}
