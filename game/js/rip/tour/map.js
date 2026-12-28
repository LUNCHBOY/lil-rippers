// The map on the table: it unfolds, the postcards stand on it, your Lil Ripper spins where you are and runs along the dotted line to where you go.
//
//   const M = await map(app, P, { to, go(id, rect), book() })      P: the shell. go: the top has arrived. rect: the postcard on the screen
//   M.leave()
// One unit is a hundred-and-sixtieth of the map's width: 1em in the style sheet. Where the map is larger than the window it moves with the focus.
import { el, from } from '../../ui/el.js';
import { calm, hands, legend, tall } from '../ui/shell.js';
import { play, strengthAt, strengthOf } from '../ui/deps.js';
import { against, might, own } from '../ui/strength.js';
import { CITIES, FINAL, HOME, PLACE } from './cities.js';
import { CLOUDS, W, H, aCloud, spot, world } from './world.js';
import { card } from './cards.js';
import { pencil, picture } from './draw.js';
import { stamp, ticket } from './stamps.js';
import { spinner } from './arrive.js';
import { DOT, STAR } from './mark.js';
import { tour } from './index.js';
import { PLACES } from '../screens.js';
import { fetchAhead, know } from '../needs.js';
/** where the middle of each postcard is, in the map's units, and how it lies */
const AT = {
    [FINAL]: [607, 736, -2],
    home: [590, 150, -2.5],
    marseille: [138, 150, -3],
    anatolia: [380, 150, 2.5],
    leshan: [395, 560, 2],
    cuando: [150, 610, -2.5],
    seattle: [850, 165, -2],
    met: [1125, 715, 1.5],
    cincinnati: [1280, 404, -1.5],
    malibu: [859, 620, -3],
    timp: [1130, 150, 2],
    orem: [1420, 151, -2],
    mexico: [1390, 672, 2.5],
  },
  WIDE = { home: 170 },
  /** neighbours in the real world, half an hour apart: their pins stand a little further from each other than that */
  APART = { orem: [-7, 9], timp: [9, -11] },
  COLS = 4,
  ROWS = 2;
const size = (id) => WIDE[id] || 230;
let paper = null; // the drawn map, kept: it is the same every time
/** the line from a to b: a long throw, always over the top */
function way(a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy) || 1,
    k = Math.min(0.2, 40 / l + 0.1) * l,
    s = dx < 0 ? 1 : -1;
  return `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2 - (dy / l) * k * s} ${(a[1] + b[1]) / 2 + (dx / l) * k * s} ${b[0]} ${b[1]}`;
}
export async function map(app, P, { to, go, book }) {
  const T = tour(app),
    here = () => (T.at && PLACE[T.at] ? T.at : 'home'),
    at = (id) => spot((PLACE[id] || HOME).at).map((v, i) => v + (APART[id]?.[i] || 0)),
    ids = [...CITIES, FINAL, 'home'];
  /** how strong your Lil Ripper is */
  const mine = strengthOf(app.save?.active?.());
  let sel = '',
    busy = false,
    gone = false,
    pan = [0, 0],
    M = 0;
  // ---- what lies on the table
  const fold = el('div.tfold'),
    over = from(`<svg class="tover" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="strings"></g><path class="route" d=""/></svg>`), // prettier-ignore
    pins = el('div.tpins'),
    sheet = el('div.tmap', {}, fold, over, pins),
    view = el('div.tview', {}, sheet),
    foot = el('div.tfoot'),
    route = over.querySelector('.route');
  P.root.append(view, foot);
  // eight panels, each hanging on the one before
  const panels = [];
  for (let r = 0; r < ROWS; r++) {
    let on = el('div.trow.r' + r);
    fold.append(on);
    for (let c = 0; c < COLS; c++) {
      const cv = document.createElement('canvas'),
        p = el('div.tpan.c' + c, {}, cv, el('i.back'), el('i.tone'));
      on.append(p);
      on = p;
      panels.push([cv, c, r]);
    }
  }
  const strings = over.querySelector('.strings'),
    cards = {};
  for (const id of ids) {
    const [x, y, turn] = AT[id],
      [px, py] = at(id),
      w = size(id);
    strings.append(...from(`<svg><path class="str" d="M${px} ${py}Q${(px + x) / 2 + 6} ${(py + y) / 2 + 16} ${x} ${y}"/><g class="pin" data-id="${id}"><ellipse cx="${px + 3}" cy="${py + 3}" rx="8" ry="6"/><circle cx="${px}" cy="${py - 3}" r="8"/><circle cx="${px - 2.5}" cy="${py - 5.500}" r="2.600"/></g></svg>`).children); // prettier-ignore
    const b = el('button.bare.tcard', { type: 'button', data: { id }, style: { left: x / 10 + 'em', top: y / 10 + 'em', width: w / 10 + 'em', '--r': turn + 'deg' } }); // prettier-ignore
    b.addEventListener('focus', () => pick(id));
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !busy && b.focus({ preventScroll: true }));
    let had = false;
    b.addEventListener('pointerdown', () => (had = sel === id));
    b.addEventListener('click', () => {
      // with a finger the first touch only looks
      if (dragged) return;
      if (hands === 'touch' && !had) return pick(id);
      travel(id);
    });
    pins.append(b);
    cards[id] = b;
    dress(id);
  }
  const top = el('div.ttop', {}, spinner(app, 192));
  pins.append(top);
  if (!calm())
    CLOUDS.forEach(([x, y, k], i) => {
      const c = el('i.tcloud', { style: { left: x / 10 + 'em', top: y / 10 + 'em', fontSize: k + 'em', animationDelay: -i * 7 + 's' } }, from(aCloud())); // prettier-ignore
      fold.append(c);
    });
  const passport = el('button.bare.tbook', { type: 'button', onclick: () => busy || book() }, from(BOOK), el('b.nm', {}, 'Passport')), // prettier-ignore
    say = el('div.tsay'),
    strip = el('div.tstrip'),
    keys = legend([
      ['Enter', 'A', 'Go'],
      ['R', 'Y', 'Passport'],
    ]),
    tk = el('span.ttickets');
  foot.append(say, strip, passport, tk, keys, el('button.txt.tback', { type: 'button', onclick: () => P.back() }, 'Back')); // prettier-ignore
  for (const id of ids) {
    const b = el('button.bare', { type: 'button', tabindex: -1, 'aria-label': (PLACE[id] || HOME).name, data: { id }, onclick: () => (play('tick'), cards[id].focus({ preventScroll: true }), pick(id)) }); // prettier-ignore
    b.append(from(state(id) === 'open' ? card(id) : pencil(card(id))));
    strip.append(b);
  }
  count();
  put(at(here()));
  // what belongs to each place you may go to: known before a card is touched
  know(ids.filter((id) => id !== 'home' && ['open', 'ticket'].includes(state(id))).map((id) => PLACES[id]));

  function state(id) {
    return id === 'home' ? 'open' : T.status(id);
  }
  function count() {
    const n = T.tickets;
    tk.replaceChildren(...(n ? [from(ticket()), el('b.nm', {}, String(n))] : []));
    tk.setAttribute('aria-label', n ? `${n} tickets` : '');
  }
  /** what a postcard says about itself */
  function dress(id) {
    const s = state(id),
      b = cards[id],
      q = PLACE[id] || HOME,
      c = id !== FINAL && PLACE[id] && T.city(id);
    b.className = `bare tcard ${s}${c?.stamp ? ' done' : ''}${id === 'home' ? ' small' : ''}${b === document.activeElement ? ' on' : ''}`; // prettier-ignore
    const pic = el('span.pic', {}, from(card(id)));
    if (s !== 'open') pic.append(el('span.pen', {}, from(pencil(card(id)))));
    const w = PLACE[id] && T.why(id);
    b.replaceChildren(pic, el('b.nm', {}, q.name));
    // how strong they are there, and beside it, when it is the one you are looking at, how strong you are
    const at = id === FINAL ? T.finals.strength : strengthAt(id).at,
      how = against(mine, at);
    b.append(
      el('span.pow', {}, might(at, how.cls)),
      el('span.you', {}, own(app)),
    );
    if (s === 'soon') b.append(el('small', {}, 'Soon'));
    else if (s === 'shut') b.append(el('small', {}, w.need > 1 ? `${w.line} ${w.n}/${w.need}` : w.line));
    else if (s === 'ticket') b.append(el('span.tk', {}, from(ticket())));
    if (id === FINAL && s === 'open') {
      const { titles, round, size } = T.finals;
      b.append(el('small.halltag', {}, titles && !round ? 'World Champion Ripper' : `${round}/${size}`));
    }
    if (c?.open) {
      if (c.stamp) b.append(el('span.st', {}, from(stamp(id))));
      else b.append(dots(c));
    }
    b.setAttribute('aria-label', [q.name, `Strength ${at}`, how.word, s === 'soon' ? 'Soon' : s === 'shut' ? w.line : s === 'ticket' ? 'Use a ticket' : c?.stamp ? 'Stamped' : id === FINAL ? 'Hall of Rippers' : c ? `${c.left} to beat` : ''].filter(Boolean).join(', ')); // prettier-ignore
  }
  let soon = 0;
  /** the files of that place, before anybody has said Go. later: only when the card is looked at for a moment, a mouse passes over many */
  function fetchFor(id, later) {
    clearTimeout(soon);
    if (id === 'home' || id === here() || !['open', 'ticket'].includes(state(id))) return;
    if (later) soon = setTimeout(() => !gone && fetchAhead(PLACES[id]), 150);
    else fetchAhead(PLACES[id]);
  }
  function pick(id) {
    if (busy) return;
    sel = id;
    fetchFor(id, true);
    for (const k of ids) cards[k].classList.toggle('on', k === id);
    for (const g of over.querySelectorAll('.pin')) g.classList.toggle('on', g.dataset.id === id);
    for (const b of strip.children) b.classList.toggle('on', b.dataset.id === id);
    const s = state(id),
      q = PLACE[id] || HOME,
      w = PLACE[id] && T.why(id);
    route.setAttribute('d', id !== here() && s !== 'soon' ? way(at(here()), at(id)) : '');
    route.classList.toggle('no', s === 'shut');
    say.replaceChildren(
      el('b.nm', {}, q.name),
      el('p', {}, s === 'soon' ? 'Soon' : s === 'shut' ? w.line : q.line || ''),
      s === 'open' || s === 'ticket'
        ? el('button.hot.big', { type: 'button', tabindex: -1, onclick: () => travel(id) }, s === 'ticket' ? 'Use ticket' : 'Go') // prettier-ignore
        : '',
    );
    show(id);
  }
  // ---- the map in the window
  function fit() {
    const up = tall();
    P.root.classList.toggle('up', up); // first: it decides how high the window onto the map is
    const vw = view.clientWidth,
      vh = view.clientHeight,
      whole = Math.min(vw * (up ? 1 : 0.95), (vh * 0.965 * W) / H);
    M = Math.round(Math.max(whole, up ? (vh * 0.97 * W) / H : Math.min(960, vh * 2.4)));
    sheet.style.fontSize = M / 160 + 'px';
    paint();
    if (sel) show(sel, true);
    else slide([0, 0], true);
  }
  let drawn = 0;
  async function paint() {
    const px = Math.min(3200, Math.round((M * Math.min(2, devicePixelRatio || 1)) / 4) * 4);
    if (Math.abs(px - drawn) < 8) return;
    drawn = px;
    paper ||= await picture(world());
    if (gone) return;
    const w = px / COLS,
      h = Math.round((px * H) / W / ROWS);
    for (const [cv, c, r] of panels) {
      cv.width = w;
      cv.height = h;
      cv.getContext('2d').drawImage(paper, (-c * px) / COLS, -r * h, px, h * ROWS);
    }
  }
  /** how far the map may go before you see behind its edge */
  function slide([x, y], quick) {
    const ex = Math.max(0, (M - view.clientWidth) / 2 + 14),
      ey = Math.max(0, ((M * H) / W - view.clientHeight) / 2 + 14);
    pan = [M > view.clientWidth ? clamp(x, ex) : 0, (M * H) / W > view.clientHeight ? clamp(y, ey) : 0];
    sheet.classList.toggle('quick', !!quick);
    sheet.style.transform = `translate(${pan[0]}px,${pan[1]}px)`;
  }
  const clamp = (v, e) => Math.max(-e, Math.min(e, v));
  function show(id, quick) {
    const k = M / W,
      [x, y] = AT[id],
      p = at(id),
      // the card in the middle, and as much of its place as fits
      cx = tall() ? x * 0.8 + p[0] * 0.2 : x,
      cy = tall() ? y * 0.7 + p[1] * 0.3 : y,
      wx = (W / 2 - cx) * k,
      wy = (H / 2 - cy) * k;
    if (tall()) return slide([wx, wy], quick);
    // otherwise only as far as it has to
    const hw = view.clientWidth / 2 - (size(id) / 2 + 40) * k,
      hh = view.clientHeight / 2 - (size(id) / 3 + 50) * k;
    slide([Math.max(wx - hw, Math.min(wx + hw, pan[0])), Math.max(wy - hh, Math.min(wy + hh, pan[1]))], quick);
  }
  // pulled along with a finger or the mouse
  let grab = null,
    dragged = false;
  view.addEventListener('pointerdown', (e) => {
    dragged = false;
    grab = busy ? null : { x: e.clientX, y: e.clientY, p: [...pan] };
  });
  const pull = (e) => {
      if (!grab) return;
      const dx = e.clientX - grab.x,
        dy = e.clientY - grab.y;
      if (!dragged && Math.hypot(dx, dy) < 9) return;
      dragged = true;
      slide([grab.p[0] + dx, grab.p[1] + dy], true);
    },
    drop = () => (grab = null);
  addEventListener('pointermove', pull);
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  addEventListener('resize', fit);
  // ---- on the way
  function put([x, y], lift = 0) {
    top.style.left = x / 10 + 'em';
    top.style.top = y / 10 + 'em';
    top.style.setProperty('--up', lift);
  }
  async function travel(id) {
    if (busy) return;
    const s = state(id),
      b = cards[id];
    if (s === 'soon' || s === 'shut') {
      play('deny');
      b.classList.remove('no');
      void b.offsetWidth;
      return b.classList.add('no');
    }
    pick(id);
    fetchFor(id);
    busy = true;
    P.root.classList.add('away');
    const from = here();
    if (s === 'ticket') {
      // the ticket is torn, and the colours come
      play('buy');
      b.classList.add('tear');
      await wait(calm() ? 200 : 820);
    } else play('pick');
    if (gone) return;
    if (from !== id && !calm()) {
      route.setAttribute('d', way(at(from), at(id)));
      await run(route.getTotalLength());
    }
    if (gone) return;
    put(at(id));
    go(id, b.querySelector('.pic').getBoundingClientRect(), s === 'ticket');
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function run(l) {
    const secs = Math.min(1.7, 0.7 + l / 900);
    let t = 0,
      beat = 0;
    return new Promise((ok) => {
      const stop = app.each((dt) => {
        t = Math.min(1, t + dt / secs);
        const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
          p = route.getPointAtLength(l * e);
        // it hops, as they do
        const hop = Math.abs(Math.sin(e * Math.PI * Math.max(2, Math.round(l / 150))));
        put([p.x, p.y], hop);
        if (Math.floor(e * Math.max(2, Math.round(l / 150))) !== beat) (beat = Math.floor(e * Math.max(2, Math.round(l / 150)))), play('tick', { vol: 0.5 }); // prettier-ignore
        route.style.strokeDashoffset = 0;
        if (M > view.clientWidth) slide([(W / 2 - p.x) * (M / W), (H / 2 - p.y) * (M / W)], true);
        if (t >= 1) stop(), ok();
      });
    });
  }
  fit();
  P.root.classList.add('unfold');
  const flat = setTimeout(() => fold.classList.add('flat'), calm() ? 0 : 1150);
  const first = PLACE[to] || to === 'home' ? to : T.finals.open && !T.finals.titles ? FINAL : ids.find((id) => T.status(id) === 'ticket') || (here() === 'home' ? 'mexico' : here()); // prettier-ignore
  P.start(cards[first]);
  pick(first);
  return {
    cards,
    travel,
    dress,
    focus: () => P.focus(cards[sel || first]),
    get busy() {
      return busy;
    },
    /** back on the map after a journey that did not work */
    stay() {
      busy = false;
      P.root.classList.remove('away');
      ids.forEach(dress);
      put(at(here()));
      count();
      pick(sel);
    },
    leave() {
      gone = true;
      clearTimeout(flat);
      keys.done();
      removeEventListener('pointermove', pull);
      removeEventListener('pointerup', drop);
      removeEventListener('pointercancel', drop);
      removeEventListener('resize', fit);
    },
  };
}
/** five small tops and a star: who has been beaten here */
export function dots(c) {
  const n = el('span.tdots', { 'aria-hidden': 'true' });
  for (const l of c.locals) n.append(from(DOT(l.beaten ? '#f2552c' : '#d9c3c0', l.beaten ? '#b3203f' : '#bfa6ae')));
  if (c.hero) {
    const p = from(STAR(c.hero.beaten ? '#ffd56b' : c.hero.here ? '#f7a63f' : '#d9c3c0'));
    p.classList.toggle('on', c.hero.here && !c.hero.beaten);
    n.append(p);
  }
  return n;
}
/** the passport, shut, lying on the table */
export const BOOK = `<svg viewBox="0 0 120 150" aria-hidden="true"><path fill="#141133" d="M16 14L108 10L112 140L20 146Z"/><path fill="#fff1d6" d="M14 8L104 6L107 136L17 140Z"/><path fill="#c22a4a" d="M8 6L100 4L103 134L11 138Z"/><path fill="#f2552c" d="M8 6L100 4L102.300 104L10 112Z"/><g transform="translate(56 58) rotate(-4)"><circle r="28" fill="none" stroke="#ffd56b" stroke-width="4"/><path fill="#ffd56b" d="M-19 -7H19L13 3H-13ZM-8 5H8L0 18ZM-5 -17H5L7 -9H-7Z"/></g><path fill="#ffd56b" d="M30 114L82 111L82 116L30 119ZM38 124L75 122V126L38 128Z"/></svg>`; // prettier-ignore
