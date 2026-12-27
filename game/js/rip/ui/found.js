// Two quiet things at the left edge while you walk about. Nothing here can be pressed, and nothing here waits for anybody.
//
//   foundCard(app, [slot, id])       "Now at Top Shelf: Night Cap", with its picture, for three seconds. Several come one after the other. While there is
//                                    a battle, a page or the stroke between two places they wait
//   opened(app)                      the same for all parts of regions that have opened since it was last asked
//                                    and "Now at the bench: Rare upgrades" when that has opened
//   k = tally(app, { n, have })      so many of so many        k.count(n)
//   k = tally(app, { secs, best })   the clock of a course or a game        k.time(s, late)   k.score(n)
//       k.end(won)   says how it was and goes    k.close()   goes at once.     A new one takes the place of the old one
// They stand beside #ui, because app.go() empties that.
import { el, from } from '../../ui/el.js';
import { capsule } from '../../ui/shapes.js';
import { PAY } from '../progress/save.js';
import { lookList } from './logic.js';
import { isLook, itemPic } from './looks.js';
import { part, save } from './deps.js';
import { TIERS } from '../parts/strength.js';
const STAYS = 3000,
  GOES = 260,
  LATE = 6000, // a picture that is not there by then never comes: only the words
  WALK = /^(hub|roam)$/,
  WATCH =
    '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M15 2h10v6H15z" fill="#1e1b45"/><circle cx="20" cy="25" r="17" fill="#1e1b45"/><circle cx="20" cy="25" r="12.500" fill="#fff1d6"/><path d="M20 25V16M20 25l6 4" stroke="#1e1b45" stroke-width="3.400" stroke-linecap="round" fill="none"/></svg>';
let host = null,
  card = null, // { item, node, till }
  pic = null, // of the next card: { item, box, there }
  now = null, // the tally that is there
  beat = 0;
const list = [];
function edge() {
  if (!host?.isConnected) document.body.append((host = el('div.stats.edge', { role: 'status' })));
  return host;
}
/** may something be shown: somebody walks, with no page over it and no stroke of paint across it */
const free = (app) => WALK.test(app.name) && !document.querySelector('.roam-wipe,#ui .pg,#ui .sheet');
const named = ([slot, id]) => (isLook(slot) ? lookList(slot).find((p) => p.id === id) : part(slot, id));
function look(app) {
  const t = performance.now(),
    ok = free(app);
  host?.classList.toggle('off', !ok);
  if (card && !ok) {
    // it was there for a moment only: once more, later
    if (card.till - t > STAYS / 2) list.unshift(card.item);
    card.node.remove();
    card = null;
  } else if (card && t > card.till) {
    const { node } = card;
    card = null;
    node.classList.add('out');
    setTimeout(() => node.remove(), GOES);
  } else if (!card && ok && list.length) {
    const item = list[0],
      p = named(item);
    if (!p) return void list.shift();
    if (pic?.item !== item) {
      // the card comes when its picture is there
      const mine = (pic = { item, there: false, box: itemPic(app.R, item[0], item[1], { px: 160, paint: save(app).active?.()?.paint }) }); // prettier-ignore
      Promise.race([mine.box.ready, new Promise((r) => setTimeout(r, LATE))]).then(() => (mine.there = true));
    } else if (pic.there) {
      list.shift();
      const node = el(
        'div.found',
        {},
        pic.box.childElementCount ? pic.box : '',
        el('p', {}, el('small', {}, p.city ? 'Now at the stand' : 'Now at Top Shelf'), el('b', {}, p.name), p.secret ? el('small', {}, `+${PAY.secret} coins`) : ''),
      );
      edge().append(node);
      if (item[2]) node.querySelector('p').replaceChildren(el('small', {}, 'Now at the bench'), el('b', {}, `${item[2]} upgrades`));
      host.classList.remove('off');
      card = { item, node, till: t + STAYS };
      pic = null;
    }
  }
  if (!card && !list.length && !now) clearInterval(beat), (beat = 0);
}
const wake = (app) => (beat ||= setInterval(look, 150, app));
/** the better parts that a battle or a secret has just opened, one card for each. The save tells each of them once */
export function opened(app) {
  for (const p of save(app).news?.() || []) foundCard(app, [p.slot, p.id]);
  // and the rarity the bench upgrades to from now on, with the crown one wears
  const tier = TIERS[save(app).benchNews?.()],
    crown = save(app).active?.()?.crown;
  if (tier?.regions && crown) foundCard(app, ['crown', crown, tier.label]);
}
export function foundCard(app, item) {
  if (!Array.isArray(item) || !item[1]) return;
  if (card?.item.join() === item.join() || list.some((q) => q.join() === item.join())) return;
  list.push(item);
  wake(app);
}
export function tally(app, { n = 0, have = 0, secs, best, title, goal, tip } = {}) {
  now?.close();
  if (title) return challenge(app, { title, goal, tip, secs, best });
  const clock = secs !== undefined,
    num = el('b'),
    small = el('small'),
    node = el('div.tally', {}, clock ? from(WATCH) : ''),
    dots = !clock && n > 0 && n <= 8 ? Array.from({ length: n }, () => el('i')) : null;
  let was = null,
    points = null,
    over = false;
  const good = Math.round(best * 10) / 10;
  if (dots) node.append(...dots);
  else if (clock || n) node.append(num);
  node.append(small);
  if (best !== undefined && best !== null && Number.isFinite(good)) small.textContent = `Best ${good}`;
  const put = (e, t) => e.textContent !== t && (e.textContent = t),
    hop = (e) => {
      e.classList.remove('hop');
      void e.offsetWidth;
      e.classList.add('hop');
    };
  const k = {
    count(c) {
      if (over || c === was) return;
      if (dots)
        dots.forEach((e, i) => {
          if (was === null || i < c !== i < was) e.innerHTML = capsule(i < c ? 'hot' : 'lilac', { open: i >= c });
          if (was !== null && i >= was && i < c) hop(e);
        });
      else put(num, n ? `${c} of ${n}` : String(c));
      was = c;
    },
    time(s, late = false) {
      const c = Math.max(0, Math.ceil(s));
      if (over || c === was) return;
      was = c;
      put(num, String(c));
      node.classList.toggle('late', late);
      if (late) hop(num);
    },
    score(c) {
      if (over || c === points) return;
      points = c;
      let e = node.querySelector('.points');
      if (!e) small.before((e = el('b.points')));
      put(e, String(c));
      hop(e);
    },
    end(won) {
      if (over) return;
      over = true;
      node.classList.remove('late');
      node.classList.add(won ? 'won' : 'lost');
      small.textContent = won ? 'Done!' : 'Again?';
      setTimeout(gone, 1600);
    },
    close: () => gone(),
  };
  function gone() {
    over = true;
    if (now === k) now = null;
    if (node.classList.contains('out')) return;
    node.classList.add('out');
    setTimeout(() => node.remove(), GOES);
  }
  if (clock) k.time(secs);
  else if (n) k.count(have);
  now = k;
  edge().prepend(node);
  host.classList.remove('off');
  wake(app);
  return k;
}

// One compact scorecard for the whole round. The clock and score are independent:
// a game can start the clock on its first move, well after it first shows the goal.
function challenge(app, { title, goal, tip, secs, best }) {
  const points = el('b'),
    time = el('b'),
    clock = el('span.timer', {}, from(WATCH), time),
    record = el('small.record', {}, best ? 'Best ' + best : ''),
    head = el('div.round-head', {}, el('b', {}, title), points, clock, record),
    aim = el('strong', {}, goal),
    controls = el('span'),
    note = el('span', {}, tip),
    node = el('div.round', {}, head, aim, el('small', {}, controls, note));
  let over = false, marker, last, observer, bounds;
  clock.hidden = true;
  const put = (e, value) => {
    if (!over && e.textContent !== String(value ?? '')) e.textContent = value ?? '';
  };
  function close() {
    over = true;
    observer?.disconnect();
    marker?.remove();
    node.remove();
    if (now === k) now = null;
  }
  const k = {
    goal: (text) => put(aim, text),
    controls: (text) => put(controls, text),
    note: (text) => put(note, text),
    time(s, late) {
      const v = Math.max(0, Math.ceil(s));
      if (over || last === v) return;
      last = v;
      clock.hidden = false;
      put(time, v + 's');
      clock.classList.toggle('late', !!late);
    },
    score(value) {
      put(points, value);
    },
    // Project only the next checkpoint. Keep its number on the edge when it goes out of view.
    mark(x, y, label, side) {
      if (over) return;
      if (!marker) {
        edge().append((marker = el('div.route-pin', { 'aria-hidden': 'true' })));
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(() => { bounds = node.getBoundingClientRect(); });
          observer.observe(node);
        }
      }
      if (bounds && x * innerWidth / 100 < bounds.right + 20)
        y = Math.max(y, (bounds.bottom + 44) / innerHeight * 100);
      put(marker, label);
      if (marker.dataset.side !== side) marker.dataset.side = side;
      marker.style.transform = `translate3d(${x}vw,${y}vh,0) translate(-50%,-100%)`;
    },
    end(won, result, finalBest) {
      if (over) return;
      observer?.disconnect();
      marker?.remove();
      node.classList.add(won ? 'won' : 'lost');
      put(aim, result || (won ? 'You did it!' : 'Try again'));
      if (finalBest) put(record, (best && best !== finalBest ? 'New best ' : 'Best ') + finalBest);
      if (won) put(note, '');
      put(controls, '');
      clock.hidden = true;
      over = true;
      setTimeout(close, 2800);
    },
    close,
  };
  if (secs !== undefined) k.time(secs);
  now = k;
  edge().prepend(node);
  host.classList.remove('off');
  wake(app);
  return k;
}
