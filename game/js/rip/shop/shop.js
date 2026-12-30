// Top Shelf, the shop: a room, somebody happy in it, five shelves of parts and, behind them, a wall of looks. Screen 'shop'.
//
//   app.go('shop', { slot, id, back: ['bench', { id }] })     opens at a shelf or a part. back: the page that opened it. Without one you walk on
import { clamp } from '../../util.js';
import { shell, calm } from '../ui/shell.js';
import { el, btn, from, purse, esc } from '../ui/parts.js';
import { coin } from '../../ui/shapes.js';
import { gauge, badge } from '../ui/strength.js';
import { region } from '../tour/cities.js';
import { RARITY, blank } from '../words.js';
import { isOffensiveName } from '../../cast/names.js';
import { define, T } from '../../tuning.js';
import {
  LOOKS,
  PARTS,
  RipperMesh,
  STANDS,
  itemPic,
  partThumb,
  play,
  save as saveOf,
  statsOf,
  trails,
  wayTo,
} from './deps.js';
import { RACKS, Room, SHELVES, SIZE } from './room.js';
import { shopLight } from './light.js';
import { Pom } from './pom.js';
import { Stock, Show, Capsule } from './goods.js';
import { BARE, RARE, SLOTS, compare, cords, isLook, keyOf, news, shown, sorted, stateOf, stocked, talker, wearing } from './logic.js'; // prettier-ignore
import { V } from './kit.js';

define('shop', 'Shop', {
  walk: [1.7, 0.3, 4, 'Walking in', 's'],
  fov: [34, 20, 60, 'Lens at the counter', '°'],
  sway: [0.05, 0, 0.3, 'Camera follows the mouse', 'm'],
  paint: [5, 1, 16, 'Time for new pictures in one frame', 'ms'],
});
/** far from the home, on the same level: shadows are drawn from above */
const AT = V(300, 0, 0),
  POM = V(0.62, 0, -0.56);
/** looks that are a thing one can hold. The others are seen on the Lil Ripper only */
const HAND = ['topper', 'pattern', 'finish'];
const VIEW = {
  door: [V(0.3, 1.62, 4.05), V(0, 1.3, 0), 50],
  counter: [V(0.06, 1.46, 3.02), V(0.04, 1.2, 0), 0],
  close: [V(0.06, 1.42, 2.45), V(0.16, 1.26, 0), 0],
  pom: [V(0.42, 1.52, 2.5), V(0.46, 1.42, 0), 0],
  whole: [V(0.04, 1.38, 2.3), V(0.12, 1.22, 0), 0],
};

/** the set stays built after the first visit: its shaders take two seconds to make, and the graphics card forgets them with the things */
let made = null;
const GOODS = stocked(PARTS, LOOKS, STANDS),
  /** a shelf of its own for what was opened since you were last here, as soon as there are two of them */
  NEW = { slot: 'new', name: 'New', back: '#ffe39a', tone: '#ffd56b' },
  PARTS_SIDE = SHELVES.map((s) => s.slot),
  LOOKS_SIDE = RACKS.filter((s) => GOODS[s.slot].length).map((s) => s.slot),
  RACK = Object.fromEntries([NEW, ...SHELVES, ...RACKS].map((s) => [s.slot, s])),
  mod = (i, n) => ((i % n) + n) % n;
function build(R) {
  const room = new Room(R, GOODS),
    pom = new Pom(R),
    show = new Show(R, room, pom),
    warm = new RipperMesh(R, blank()); // never seen: so that the first Try does not stop to make its shaders
  warm.root.visible = false;
  room.root.position.copy(AT);
  room.root.add(warm.root);
  pom.root.position.copy(AT).add(POM);
  return { room, pom, show, stock: new Stock(R, room), caps: new Capsule(room) };
}

export default (app) => {
  const { R, scene, cam } = app,
    S = saveOf(app),
    d = S.data,
    say = talker();
  let P,
    room,
    pom,
    stock,
    show,
    caps,
    undo,
    off,
    ui = {},
    list = [],
    shelf = 'crown', // or 'new'
    looksSide = false,
    last = { false: '', true: '' }, // where you were on each side
    cur = null, // the thing being looked at
    trying = false,
    fitting = false, // Try stays on until you turn it off
    todo = [], // pictures still to be made, a few in every frame
    makeTrail = null, // from fx, when somebody first turns to the trails
    undone = null, // what the look you have just bought replaced
    busy = false,
    mode = 'in', // in, look, after, name, out
    t = 0,
    soon = [], // [when, what to do]
    mx = 0,
    my = 0,
    fresh = [],
    marvelled = new Set(),
    looks = 0,
    view = VIEW.door,
    way = 1, // 0..1 from one camera place to the next
    secs = 1,
    ready = false,
    bubble = 0,
    bubbleX = 0,
    under = false,
    wide = 0; // of the paper, in px
  const p0 = V(),
    l0 = V(),
    pos = V(),
    look = V(),
    head = V(),
    scr = V(),
    standAt = V();
  let f0 = 50,
    fov = 50;
  const later = (s, f) => soon.push([t + s, f]);
  const glide = (v, s) => {
    p0.copy(pos);
    l0.copy(look);
    f0 = fov;
    view = v;
    way = calm() ? 1 : 0;
    secs = s;
  };
  function camera(dt) {
    way = Math.min(1, way + dt / secs);
    const k = way * way * way * (way * (way * 6 - 15) + 10),
      f = view[2] || T.shop.fov;
    pos.lerpVectors(p0, view[0], k);
    look.lerpVectors(l0, view[1], k);
    fov = f0 + (f - f0) * k;
    // steps: a walk in, not a rail
    const step = view === VIEW.counter && secs > 1 ? Math.sin(way * Math.PI * 4) * Math.sin(way * Math.PI) * 0.012 : 0,
      s = calm() ? 0 : T.shop.sway;
    cam.near = 0.05;
    cam.up.set(0, 1, 0);
    cam.position.copy(AT).add(pos);
    cam.position.x += mx * s;
    cam.position.y += step - my * s * 0.5;
    scr.copy(AT).add(look);
    // a tall window: both of them side by side in the upper third, the paper is below
    if (cam.aspect < 1 && (view !== VIEW.door || k < 1)) {
      const w = view === VIEW.door ? 1 - k : p0.z > 3.5 ? k : 1;
      cam.position.x += (AT.x + 0.17 - cam.position.x) * w;
      scr.x += (AT.x + 0.17 - scr.x) * w;
      scr.y += (0.42 - scr.y) * w;
    }
    // little room beside the paper: the counter moves to the right until its plate is clear of it
    else if (view !== VIEW.door || k < 1) {
      const w = view === VIEW.door ? 1 - k : p0.z > 3.5 ? k : 1,
        s = clamp(((wide - innerWidth / 2) / innerHeight) * 1.84 + 0.58, 0, 0.45) * w;
      cam.position.x -= s;
      scr.x -= s;
    }
    cam.lookAt(scr);
    R.setLens(fov * Math.max(1, Math.min(1.75, 1.5 / cam.aspect)), 0);
  }

  // ---------- the page
  const price = (n) => `<span class="money">${coin()}<b>${n}</b></span>`;
  const btns = () => ui.card.querySelector('.do');
  function page() {
    ui.purse = purse(d.coins);
    ui.card = el('section.ware', { 'aria-live': 'polite' });
    ui.tabs = el('div.shelves', { role: 'tablist', 'aria-label': 'Shelves' });
    ui.row = el('div.things', { role: 'group' });
    // a wheel only turns up and down, the row lies on its side
    ui.row.addEventListener('wheel', (e) => (ui.row.scrollLeft += e.deltaY), { passive: true });
    ui.say = el('p.say', { 'aria-live': 'polite' });
    P.tips = [
      ['Q E', 'LB RB', 'Shelf'],
      ['R', 'Y', 'Try'],
    ];
    ui.dim = el('div.dim');
    P.root.append(ui.dim, ui.card, el('div.tray', {}, ui.tabs, ui.row), ui.purse, ui.say);
  }
  function coins() {
    const n = purse(d.coins);
    ui.purse.replaceWith(n);
    ui.purse = n;
    n.classList.add('hop');
  }
  const racks = () => [...(fresh.length > 1 || shelf === 'new' ? ['new'] : []), ...PARTS_SIDE, ...LOOKS_SIDE];
  const itemsOf = (slot) => (slot === 'new' ? { open: fresh, rest: [] } : sorted(GOODS[slot], S, fresh));
  const hidden = (p) => stateOf(S, p) === 'locked';
  /** the picture of one thing. The place for it is there at once, the picture when its turn comes */
  function picture(p, dark, then) {
    const into = el('span.pic', { 'aria-hidden': 'true' });
    todo.push(() => {
      const e = isLook(p)
        ? itemPic(R, p.slot, p.id, { px: 144, dark, paint: S.active()?.paint })
        : el('span.pic', { 'aria-hidden': 'true' }, partThumb(R, p.slot, p.id, 144, { dark }));
      into.replaceWith(e);
      if (then) drawn(e, then);
    });
    return into;
  }
  /** the very first picture of a kind may come a moment later */
  const drawn = (e, then, n = 0) => (e.firstChild ? then(e) : n < 100 && setTimeout(() => room && drawn(e, then, n + 1), 60)); // prettier-ignore
  /** the same picture on the sheet on the wall. Drawings made of lines have to be read first */
  function pin(on, p, e) {
    const c = e.querySelector('canvas'),
      v = e.querySelector('svg'),
      put = (q) => room && (room.pin(on, p, q), todo.length || room.dry());
    if (c?.width) return put(c);
    if (!v) return;
    const q = v.cloneNode(true),
      i = new Image();
    q.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    q.setAttribute('width', 144);
    q.setAttribute('height', 144);
    i.onload = () => put(i);
    i.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(q));
  }
  function tabs() {
    const isNew = (slots) => fresh.some((p) => slots.includes(p.slot)),
      other = looksSide ? PARTS_SIDE : LOOKS_SIDE,
      tab = (slot) =>
        el(
          'button' + (slot !== 'new' && isNew([slot]) ? '.new' : ''),
          { type: 'button', role: 'tab', tabIndex: -1, data: { slot }, 'aria-selected': String(slot === shelf), onclick: () => turn(slot) }, // prettier-ignore
          RACK[slot].name,
        ),
      way = () =>
        el(
          'button.side' + (isNew(other) ? '.new' : ''),
          { type: 'button', tabIndex: -1, 'aria-label': looksSide ? 'To the parts' : 'To the looks', onclick: () => turn(last[!looksSide] || other[0]) }, // prettier-ignore
          looksSide ? 'Parts' : 'Looks',
        );
    ui.tabs.replaceChildren(
      ...[racks()[0] === 'new' && tab('new'), ...(looksSide ? LOOKS_SIDE : PARTS_SIDE).map(tab), other.length && way()].filter(Boolean), // prettier-ignore
    );
  }
  /** the row of small pictures: large what you can buy, small what is yours and what is still hidden */
  function thumbs(way = 0) {
    const { open, rest } = itemsOf(shelf),
      sheet = (looksSide || shelf === 'new') && {}; // where the pictures of this visit to the shelf belong
    list = [...open, ...rest];
    todo = [];
    const tile = (p, small) => {
      const offer = S.offer(p),
        st = stateOf(S, p),
        dark = st === 'locked',
        n = S.owned(p.slot, p.id),
        b = el('button.it' + (dark ? '.dark' : ''), {
          type: 'button',
          data: { id: p.id, slot: p.slot },
          'aria-label': dark ? `Hidden. ${wayTo(p, d).line}` : `${p.name}, ${offer.rarity}, ${st === 'owned' ? 'yours' : offer.price}`,
        });
      b.append(picture(p, dark, sheet && ((e) => pin(sheet, p, e))));
      const tier = offer.rarity;
      if (!dark && Number.isInteger(p.step)) b.append(el('span.gem.' + tier, { title: tier }));
      if (!small) b.append(from(`<i class="${st === 'coins' ? 'poor' : ''}">${offer.price}</i>`));
      if (fresh.includes(p) && shelf !== 'new') b.append(el('em', {}, 'New'));
      else if (st === 'owned') b.append(el('u', { 'aria-hidden': 'true' }));
      else if (n > 0 && !dark) b.append(el('em.n', { title: 'You have' }, String(n)));
      b.onfocus = () => mode === 'look' && pick(p);
      // a second press goes to the price
      b.onclick = (e) => {
        if (mode !== 'look') return;
        b.focus();
        pick(p);
        if (!e.detail) btns()?.querySelector('button')?.focus();
      };
      return b;
    };
    const small = rest.map((p) => tile(p, true));
    ui.row.setAttribute('aria-label', RACK[shelf].name);
    ui.row.replaceChildren(...open.map((p) => tile(p)), ...(small.length ? [el('div.rest', {}, small)] : []));
    if (sheet) room.hang(Object.assign(sheet, { rack: RACK[shelf], items: list.map((p) => [p, hidden(p)]), pics: new Map() }), way); // prettier-ignore
    // what you see first is made first
    todo = [...todo.slice(rest.length), ...todo.slice(0, rest.length)];
    tabs();
  }
  /** what draws trails is only needed here */
  async function fetchTrail() {
    if (makeTrail) return;
    makeTrail = (await trails()).trail;
    if (room && makeTrail && cur?.slot === 'trail' && mode === 'look' && !busy) onMine(cur);
  }
  const tiles = () => [...ui.row.querySelectorAll('.it')];
  const mark = () => {
    for (const b of tiles()) b.setAttribute('aria-current', b.dataset.id === cur?.id && b.dataset.slot === cur?.slot);
  };
  const thumbOf = (p) => tiles().find((b) => b.dataset.id === p?.id && b.dataset.slot === p?.slot);
  function focus(p) {
    const b = thumbOf(p);
    b?.focus({ preventScroll: true });
    b?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  function card() {
    const p = cur,
      offer = S.offer(p),
      st = stateOf(S, p),
      mine = S.active(),
      n = [];
    if (st === 'locked') {
      const o = wayTo(p, d),
        name = o.name || '?';
      n.push(
        o.placeName && el('p.on', {}, o.placeName),
        el('h2' + (name.length > 10 ? '.long' : ''), {}, name),
        el('div.what', {}, picture(p, true), badge(offer.rarity)),
        el('p.how', {}, o.line),
        o.at &&
          from(`<div class="far"><span class="bar"><i style="transform:scaleX(${o.at[0] / o.at[1]})"></i></span><b>${o.at[0]} / ${o.at[1]}</b></div>`), // prettier-ignore
      );
    } else if (isLook(p)) {
      const on = mine?.paint?.[p.slot] === p.id,
        b = btn('', st === 'owned' ? () => wear(on ? BARE[p.slot] : p.id) : buy, '.hot.buy' + (st === 'coins' ? '.poor' : '')); // prettier-ignore
      if (st === 'owned') b.textContent = on ? 'Take off' : 'Equip';
      else b.append(from(`<span>Buy</span>`), from(price(offer.price)));
      n.push(
        mine && el('p.on', {}, 'On ', el('b', {}, mine.name)),
        el('h2' + (p.name.length > 10 ? '.long' : ''), {}, p.name),
        el('div', {}, badge(offer.rarity)),
        el('p', {}, p.line),
        el('div.do', {}, b),
        st === 'coins' && el('p.need', {}, `${offer.price - d.coins} short`),
      );
    } else {
      n.push(
        el('h2' + (p.name.length > 10 ? '.long' : ''), {}, p.name),
        el('div', {}, badge(offer.rarity)),
        el('p', {}, p.line),
      );
      if (p.step && p.region) n.push(el('p.lvl', {}, region(p.region)?.name || ''));
      if (p.slot === 'core')
        n.push(
          from(`<dl class="moves"><dt>Trait</dt><dd>${esc(p.trait.name)}</dd><dt>Special</dt><dd>${esc(p.special.name)}</dd><dt>Full special</dt><dd>${esc(p.signature.name)}</dd></dl>`), // prettier-ignore
        );
      const c = compare(statsOf, mine, p, blank());
      if (c) {
        if (c.was) n.push(el('p.on', {}, 'On ', el('b', {}, mine.name)));
        n.push(c.was ? gauge(S.wear(mine, p.slot, p.id), mine) : gauge({ ...blank(), [p.slot]: p.id, ...p.brings }));
      } else
        n.push(
          from(
            `<dl class="stats pull">${cords(PARTS.cord, p, d.cord)
              .map((q) => {
                const k = Math.round((q.now - q.was) * 100);
                return `<dt>${q.name}</dt><dd class="bar"><i style="transform:scaleX(${q.now})"></i></dd><dd class="num"><small class="${k > 0 ? 'more' : k < 0 ? 'fewer' : ''}">${k > 0 ? '+' : ''}${k || ''}</small></dd>`; // prettier-ignore
              })
              .join('')}</dl>`,
          ),
        );
      const buyIt = btn('', buy, '.hot.buy' + (st === 'coins' ? '.poor' : ''));
      if (st === 'owned') buyIt.textContent = d.cord === p.id ? 'Equipped' : 'Equip';
      else buyIt.append(from(`<span>Buy</span>`), from(price(offer.price)));
      if (st === 'owned') buyIt.onclick = () => use();
      n.push(
        el('div.do', {}, buyIt, p.slot !== 'cord' && mine && btn(trying ? 'Off' : 'Try', tryOn, '.try')),
        st === 'coins' && el('p.need', {}, `${offer.price - d.coins} short`),
        st === 'full' && el('p.need', {}, 'Your box is full'),
      );
    }
    ui.card.className = 'ware' + (st === 'locked' ? ' shut' : '') + (isLook(p) ? ' look' : '');
    // Keep flavour text on the item. The card shows the purchase and any unlock condition.
    const description = n.find((node) => node?.matches?.('p:not([class])'));
    ui.card.title = description?.textContent || '';
    ui.card.replaceChildren(...n.filter(node => node && node !== description));
    wide = ui.card.offsetWidth;
  }

  // ---------- looking
  /** to a shelf, on either side. id: a thing on it */
  function turn(slot, id, quiet) {
    if (busy || mode !== 'look') return;
    const l = racks(),
      ahead = mod(l.indexOf(slot) - l.indexOf(shelf), l.length),
      right = ahead <= l.length / 2,
      moved = slot !== shelf || id,
      onWall = looksSide || shelf === 'new';
    shelf = slot;
    if (slot !== 'new') last[(looksSide = LOOKS_SIDE.includes(slot))] = slot;
    const wall = looksSide || slot === 'new';
    if (moved) {
      if (slot === 'trail' || slot === 'new') fetchTrail();
      room.side(wall);
      if (!wall) room.turn(PARTS_SIDE.indexOf(slot), onWall);
      if (!quiet) {
        play('tick');
        pom.watch(null);
        pom.act(right ? 'pushR' : 'pushL');
        looks = 0;
      }
    }
    thumbs(moved && wall && onWall && !quiet ? (right ? 1 : -1) : 0);
    ui.row.scrollLeft = 0;
    const p = (id && list.find((q) => q.id === id)) || list[0];
    pick(p, true);
    focus(p);
  }
  /** Q and E, LB and RB: through all of them, and round */
  const step = (s) => {
    const l = racks();
    turn(l[mod(l.indexOf(shelf) + s, l.length)]);
    return true;
  };
  /** looks are seen on your own Lil Ripper at once */
  function onMine(p) {
    const mine = S.active(),
      shut = hidden(p);
    if (p.slot === 'trail' && makeTrail) show.trail ||= makeTrail(room.stand, { cam, scale: 1.75, floor: -0.05 });
    show.whole(shut ? mine : wearing(mine, p), shut ? '' : p.slot);
    show.trail?.set(p.slot === 'trail' && !shut ? p.id : 'none', mine.paint.a, mine.paint.b);
  }
  const tried = (p) => (p.slot === 'core' ? { ...blank(), core: p.id, ...p.brings, paint: { ...p.paint } } : wearing(S.active(), p));
  const canTry = (p) => !isLook(p) && p.slot !== 'cord' && !hidden(p) && !!S.active();
  function pick(p, slow) {
    if (busy || !p || cur === p) return;
    if (cur) stock.hide(cur.slot, cur.id, false);
    cur = p;
    trying = fitting && canTry(p);
    const locked = hidden(p),
      seen = room.spot(p.slot, p.id, head);
    head.sub(AT);
    if (slow) head.x = clamp(head.x, -1.2, 1.2);
    show.inHand = false;
    if (isLook(p)) onMine(p);
    else if (trying) show.whole(tried(p));
    else show.part(p.slot, p.id, { dark: locked, from: seen ? head : null });
    stock.hide(p.slot, p.id, true);
    mark();
    card();
    if (!slow) play('tick');
    // she looks up from it only when you have stopped
    const mineNow = ++looks;
    pom.watch(standAt);
    later(slow ? 0.75 : 0.22, () => {
      if (mineNow !== looks || cur !== p || busy || mode !== 'look') return;
      const key = keyOf(p);
      if (locked) pom.act('hush', marvelled.has(key) ? '' : say('locked'));
      else if (RARE.includes(S.offer(p).rarity) && !marvelled.has(key)) pom.act('gasp', say('rare'));
      else pom.act('lean', looks % 5 === 2 ? say('look') : '');
      marvelled.add(key);
      later(2.1, () => mineNow === looks && pom.watch(null));
    });
  }
  function tryOn() {
    if (busy || mode !== 'look' || !cur || !canTry(cur)) return;
    fitting = trying = !trying;
    play(trying ? 'equip' : 'back');
    if (trying) {
      show.whole(tried(cur));
      pom.act('lean', say('fit'));
      pom.watch(standAt);
    } else show.part(cur.slot, cur.id);
    const b = document.activeElement?.classList.contains('try');
    card();
    if (b) ui.card.querySelector('.try')?.focus();
  }
  /** changes one thing about your Lil Ripper. Only what is yours, the save sees to that */
  function wear(id) {
    const { slot } = cur,
      mine = S.active();
    S.paint(mine.id, { ...mine.paint, [slot]: id });
    play('equip');
    show.whole(S.active(), slot);
    show.trail?.set(slot === 'trail' ? id : 'none', mine.paint.a, mine.paint.b);
    show.bump(6);
    if (id !== BARE[slot]) pom.act('clap', say('worn'));
    card();
    btns().firstChild.focus();
  }

  // ---------- buying
  function shake(e) {
    if (!e) return;
    e.classList.remove('nope');
    void e.offsetWidth;
    e.classList.add('nope');
  }
  function buy() {
    if (busy || !cur || mode !== 'look') return;
    const p = cur,
      r = S.buy(p.slot, p.id);
    if (!r.ok) {
      play('deny');
      shake(ui.card.querySelector('.buy'));
      if (r.why === 'coins') {
        shake(ui.purse);
        looks++;
        pom.watch(null);
        pom.act('comfort', say('short'));
      }
      return;
    }
    fresh = fresh.filter((q) => q !== p);
    busy = true;
    looks++;
    play('buy');
    coins();
    if (trying) (trying = fitting = false), show.part(p.slot, p.id);
    P.root.classList.add('quiet');
    const core = p.slot === 'core',
      look = isLook(p);
    if (look) {
      // it is what you see already: so it stays on
      const mine = S.active();
      undone = mine.paint[p.slot];
      S.paint(mine.id, { ...mine.paint, [p.slot]: p.id });
    }
    glide(core ? VIEW.whole : VIEW.close, 0.7);
    pom.watch(standAt);
    const rewards = r.achievements || [],
      bonus = rewards.reduce((n, a) => n + a.reward, 0);
    pom.act('clap', bonus ? `${rewards.length === 1 ? rewards[0].name : 'Achievements'}! +${bonus} coins` : say('sold'));
    show.rate = 2.4;
    if (core) ui.dim.classList.add('on');
    later(0.45, () =>
      caps.shut(
        S.offer(p).rarity,
        () => {
          play('pick');
          show.root.visible = false;
        },
        () => {
          play('open');
          show.root.visible = true;
          show.rate = 0.7;
          if (look) {
            show.bump(7);
            pom.act('clap', say('worn'));
          } else if (core) {
            show.creature(p.id);
            pom.act('gasp', say('born'));
          } else {
            // up it goes, and back on the counter for you
            show.bump(6);
            pom.act('raise');
            later(0.12, () => (show.inHand = true));
            later(1.55, () => ((show.inHand = false), show.bump(3)));
          }
          later(core ? 0.75 : 0.95, () => (core ? named(r.ripper) : look ? worn(p) : after(p)));
          for (const q of r.unlocked || []) stock.put(q.slot, q.id, false);
        },
        core ? 0.5 : 0,
      ),
    );
  }
  function end() {
    show.inHand = false;
    busy = false;
    mode = 'look';
    P.root.classList.remove('quiet', 'only');
    ui.dim.classList.remove('on');
    glide(VIEW.counter, 0.8);
    let p = cur;
    cur = null;
    // that was the last new one: on to the shelf it came from
    if (shelf === 'new' && !fresh.length) return turn(p.slot, p.id, true);
    thumbs();
    if (!list.includes(p)) p = list[0];
    pick(p);
    focus(p);
  }
  /** a look that was just bought: it is on already */
  function worn(p) {
    mode = 'after';
    P.root.classList.remove('quiet');
    P.root.classList.add('only');
    const mine = S.active(),
      on = btn('Keep shopping', end, '.hot.big'),
      off = btn('Take off', () => {
        S.paint(mine.id, { ...S.active().paint, [p.slot]: undone });
        play('back');
        end();
      });
    ui.card.className = 'ware bought';
    ui.card.replaceChildren(el('p.on', {}, 'On ', el('b', {}, mine.name)), el('h2' + (p.name.length > 10 ? '.long' : ''), {}, p.name), el('div.do', {}, on, off)); // prettier-ignore
    on.focus();
  }
  function after(p) {
    mode = 'after';
    P.root.classList.remove('quiet');
    P.root.classList.add('only');
    const mine = S.active(),
      cord = p.slot === 'cord',
      a = btn('Equip now', () => use(p), '.hot.big'),
      b = btn('Keep shopping', end);
    ui.card.className = 'ware bought';
    ui.card.replaceChildren(
      el('p.on', {}, 'Yours'),
      el('h2', {}, p.name),
      el('p', {}, cord || !mine ? '' : 'For ', !cord && mine && el('b', {}, mine.name)),
      el('div.do', {}, a, b),
    );
    a.focus();
  }
  /** puts it in the Lil Ripper you have with you, or the cord in your pocket */
  function use(p = cur) {
    show.inHand = false;
    const mine = S.active(),
      r = S.fit(mine?.id, p.slot, p.id);
    if (!r.ok) return play('deny');
    play('equip');
    if (p.slot === 'cord') {
      pom.act('clap', say('fit'));
      if (mode === 'after') later(0.5, end);
      else card();
      return;
    }
    show.whole(S.active());
    show.bump(7);
    caps.burst();
    pom.act('clap', say('fit'));
    ui.card.replaceChildren(el('p.on', {}, 'Equipped'), el('h2', {}, S.active().name), gauge(S.active()), el('div.do', {}, btn('Keep shopping', end, '.hot'))); // prettier-ignore
    ui.card.querySelector('button').focus();
  }
  /** somebody new. It has a name already, change it or not */
  function named(ripper) {
    mode = 'name';
    P.root.classList.remove('quiet');
    P.root.classList.add('only');
    const i = el('input', { type: 'text', maxLength: 14, value: ripper.name, 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }), // prettier-ignore
      warn = el('p.trouble', { role: 'alert', hidden: true }, 'Pick another name.'),
      ok = btn('OK', () => done(), '.hot.big'),
      done = () => {
        if (mode !== 'name') return;
        if (isOffensiveName(i.value)) {
          warn.hidden = false;
          ok.disabled = true;
          return play('deny');
        }
        const n = S.rename(ripper.id, i.value) || ripper.name;
        play('name');
        mode = 'after';
        show.whole(S.of ? S.of(ripper.id) : ripper);
        show.bump(6);
        caps.burst();
        pom.act('clap', `${n}!`);
        const take = btn('Equip', () => (S.use?.(ripper.id), play('equip'), end()), '.hot.big');
        ui.card.replaceChildren(el('p.on', {}, 'New'), el('h2', {}, n), gauge(ripper), el('div.do', {}, take, btn('Box', end))); // prettier-ignore
        take.focus();
      };
    i.oninput = () => {
      const bad = isOffensiveName(i.value);
      warn.hidden = !bad;
      ok.disabled = bad;
    };
    i.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        done();
      }
    };
    ui.card.className = 'ware bought';
    ui.card.replaceChildren(el('p.on', {}, 'A new ' + cur.name), el('h2', {}, 'Name'), i, warn, el('div.do', {}, ok)); // prettier-ignore
    i.focus();
    i.select();
  }

  // ---------- coming and going
  function open(o) {
    if (mode !== 'in') return;
    mode = 'look';
    P.root.classList.remove('quiet');
    const kept = fresh[0];
    if (!kept || o.id) {
      const slot = GOODS[o.slot]?.length ? o.slot : PARTS_SIDE[0],
        { open: l } = itemsOf(slot);
      shelf = '';
      return turn(slot, o.id || (l.find((p) => !S.owned(p.slot, p.id) && !stateOf(S, p)) || l[0])?.id, true);
    }
    // something was found: she has it here already
    shown(d, fresh);
    S.touch('shop');
    const look = isLook(kept),
      wall = fresh.length > 1 || look,
      hand = !look || HAND.includes(kept.slot);
    shelf = fresh.length > 1 ? 'new' : kept.slot;
    looksSide = look;
    if (fresh.length < 2) last[look] = shelf;
    room.side(wall);
    if (!wall) room.turn(PARTS_SIDE.indexOf(shelf));
    thumbs();
    if (wall) fetchTrail();
    cur = kept;
    mark();
    busy = true;
    stock.hide(kept.slot, kept.id, true);
    P.root.classList.add('quiet', 'hushed');
    pom.act('fetch', say(kept.secret || kept.hidden ? 'found' : 'kept'));
    glide(VIEW.pom, 0.9);
    pom.watch(null);
    show.root.visible = false;
    later(1.35, () => {
      try {
        if (!hand) throw 0;
        show.part(kept.slot, kept.id);
        show.hand = 1;
        show.inHand = true;
      } catch {
        onMine(kept); // nothing one could hold, or no model for it yet
      }
      show.root.visible = true;
      show.bump(5);
      play('open');
    });
    later(3.5, () => {
      show.inHand = false;
      if (look) {
        onMine(kept);
        show.bump(7);
        caps.burst();
      }
      busy = false;
      glide(VIEW.counter, 0.8);
      P.root.classList.remove('quiet', 'hushed');
      card();
      pom.watch(standAt);
      pom.act(look ? 'clap' : 'lean');
      marvelled.add(keyOf(kept));
      focus(kept);
    });
  }
  function go([where, o]) {
    if (mode === 'out') return;
    mode = 'out';
    busy = true;
    P.root.classList.add('quiet');
    pom.watch(null);
    pom.act('bye', say('bye'));
    glide(VIEW.door, 1.35);
    later(1.25, () => P.root.classList.add('shut'));
    later(1.5, () => app.go(where, o));
  }
  const mouse = (e) => {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  };
  /** the things on the shelf can be pointed at too */
  const press = (e) => {
    if (mode === 'in') return (way = Math.max(way, 0.999));
    if (e.target.closest('button, input, .ware, .tray') || mode !== 'look' || busy) return;
    let best = null,
      near = 0.045;
    for (const p of list) {
      if (!room.spot(p.slot, p.id, head)) continue;
      R.project(head, scr);
      const q = Math.hypot(scr.x - e.clientX / innerWidth, (scr.y - e.clientY / innerHeight) / cam.aspect);
      if (q < near) (near = q), (best = p);
    }
    if (best) focus(best), pick(best);
  };
  let keep = null;

  return {
    async enter(o = {}) {
      if (!S.active()) return app.go('start');
      keep = { focus: app.focus.position.clone(), place: app.place?.group?.visible, bowl: app.bowl?.visible, near: cam.near }; // prettier-ignore
      if (app.place?.group) app.place.group.visible = false;
      if (app.bowl) app.bowl.visible = false;
      // the door is shut until everything behind it is ready
      P = shell(app, 'shop', {
        back: () => {
          if (mode === 'in') return (way = 1);
          if (busy) return;
          if (mode === 'after') return end();
          if (mode === 'name') return;
          if (ui.card.contains(document.activeElement)) return focus(cur);
          go(o.back || ['hub', { door: 'shop' }]);
        },
        word: () => (mode === 'look' && !busy ? 'Back' : ''),
      });
      P.eye.update = () => {}; // this room has a camera of its own
      P.on = { page: step, alt: tryOn };
      page();
      P.root.classList.add('quiet', 'shut');
      ({ room, pom, show, stock, caps } = made ||= build(R));
      scene.add(room.root, pom.root);
      room.root.updateMatrixWorld(true);
      undo = shopLight(R, AT.toArray(), [[-SIZE.x, 0, SIZE.back], [SIZE.x, SIZE.h, SIZE.front]], [0, 2.3, 0.4]); // prettier-ignore
      fresh = news(GOODS, S, RARITY);
      for (const s of SLOTS)
        for (const p of GOODS[s]) {
          stock.put(s, p.id, hidden(p));
          stock.hide(s, p.id, false);
        }
      // what stands behind her when you come in, so that it is ready before the door opens
      const kept = !o.id && fresh[0];
      room.side(kept ? fresh.length > 1 || isLook(kept) : LOOKS_SIDE.includes(o.slot), true);
      room.turn(Math.max(0, SLOTS.indexOf(o.slot)), true);
      room.stand.getWorldPosition(standAt).y += 0.2;
      app.focus.position.copy(AT).add(V(0.2, 1, 0.1));
      off = [
        ['pointermove', mouse],
        ['pointerdown', press],
      ];
      for (const [n, f] of off) addEventListener(n, f);
      pom.onsay = (text, s) => {
        ui.say.textContent = text;
        ui.say.className = 'say';
        void ui.say.offsetWidth;
        ui.say.className = 'say on';
        bubble = s + 1.1;
        bubbleX = 0;
        under = false;
      };
      pos.copy(VIEW.door[0]);
      look.copy(VIEW.door[1]);
      p0.copy(pos);
      l0.copy(look);
      camera(0);
      this.o = o;
      room.root.visible = pom.root.visible = false;
      R.r.setRenderTarget(R.rt);
      const making = R.r.compileAsync(scene, cam).catch(() => {});
      R.r.setRenderTarget(null);
      await Promise.race([making, new Promise((f) => setTimeout(f, 6000))]);
      if (!room) return; // gone again meanwhile
      room.root.visible = pom.root.visible = true;
      ready = true;
      P.root.classList.remove('shut');
      play('open');
      const back = d.settings.shop?.been;
      later(0.25, () => {
        glide(VIEW.counter, T.shop.walk);
        pom.act('hello', say(back ? 'hello' : 'first'));
        (d.settings.shop ||= {}).been = 1;
        S.touch('shop');
      });
    },
    /** for the tests */
    get pom() {
      return pom;
    },
    get room() {
      return room;
    },
    update(dt) {
      if (!ready) return;
      t += dt;
      for (let i = 0; i < soon.length; i++)
        if (soon[i][0] <= t) {
          const [f] = soon.splice(i--, 1);
          f[1]();
          if (!room) return;
        }
      // new pictures, a few in every frame: nobody waits for a shelf
      if (todo.length) {
        const end = performance.now() + T.shop.paint;
        do todo.shift()();
        while (todo.length && performance.now() < end);
        if (!todo.length) room.dry();
      }
      if (mode === 'in' && view === VIEW.counter && way >= 0.86) open(this.o);
      room.update(dt);
      pom.update(dt);
      show.update(dt, t);
      caps.update(dt);
      camera(dt);
      // what she says stands beside her, never over her
      if (bubble > 0) {
        if ((bubble -= dt) <= 0) ui.say.classList.remove('on');
        pom.edge(head);
        head.x += 0.09;
        head.y -= 0.02;
        R.project(head, scr);
        const x = scr.x * innerWidth;
        // it only ever moves away from her while it is up: no trembling with every nod
        bubbleX = Math.max(bubbleX, x);
        // no room beside her: two lines, broken where they come out most alike
        if (cam.aspect >= 1 && !ui.say.textContent.includes('\n') && ui.say.offsetWidth > innerWidth - bubbleX - 12) {
          const w = ui.say.textContent.split(' ');
          let best = 1,
            least = 99;
          for (let i = 1; i < w.length; i++) {
            const n = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
            if (n < least) (least = n), (best = i);
          }
          if (w.length > 1) ui.say.textContent = w.slice(0, best).join(' ') + '\n' + w.slice(best).join(' ');
        }
        // still none: under her face, in front of the apron, against the edge of the screen
        const room4 = innerWidth - 8 - ui.say.offsetWidth;
        if (cam.aspect >= 1 && bubbleX > room4) under = true;
        if (cam.aspect < 1) ui.say.style.translate = '1.2rem 1.2rem';
        else if (under) {
          head.copy(AT).add(POM);
          head.y = 0.9;
          R.project(head, scr);
          ui.say.style.translate = `${room4}px calc(${(scr.y * innerHeight).toFixed(1)}px - 50%)`;
        } else ui.say.style.translate = `${bubbleX.toFixed(1)}px calc(${(scr.y * innerHeight).toFixed(1)}px - 50%)`;
      }
    },
    leave() {
      if (!keep) return;
      for (const [n, f] of off || []) removeEventListener(n, f);
      P?.leave();
      todo = [];
      if (room) {
        show.clear();
        show.inHand = false;
        caps.rest();
        pom.onsay = null;
        pom.watch(null);
        room.root.removeFromParent();
        pom.root.removeFromParent();
        room = null;
      }
      undo?.();
      app.focus.position.copy(keep.focus);
      if (app.place?.group) app.place.group.visible = keep.place;
      if (app.bowl) app.bowl.visible = keep.bowl;
      cam.near = keep.near;
      keep = null;
    },
  };
};
