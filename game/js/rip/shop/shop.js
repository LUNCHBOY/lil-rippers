// Top Shelf, the shop: a room, somebody happy in it, five shelves. Screen 'shop'.
//
//   app.go('shop', { slot, id, back: 'hub' })     opens at a shelf or a part. back: the screen the door leads to
import { clamp } from '../../util.js';
import { shell, legend, calm } from '../ui/shell.js';
import { el, btn, from, purse, stats, esc } from '../ui/parts.js';
import { coin } from '../../ui/shapes.js';
import { RARITY, blank } from '../words.js';
import { define, T } from '../../tuning.js';
import { PARTS, ACHIEVEMENTS, RipperMesh, statsOf, partThumb, play, save as saveOf } from './deps.js';
import { Room, SHELVES, SIZE } from './room.js';
import { shopLight } from './light.js';
import { Pom } from './pom.js';
import { Stock, Show, Capsule } from './goods.js';
import { SLOTS, RARE, compare, cords, keyOf, news, opens, shown, stateOf, talker } from './logic.js';
import { V } from './kit.js';

define('shop', 'Shop', {
  walk: [1.7, 0.3, 4, 'Walking in', 's'],
  fov: [34, 20, 60, 'Lens at the counter', '°'],
  sway: [0.05, 0, 0.3, 'Camera follows the mouse', 'm'],
});
/** far from the home, on the same level: shadows are drawn from above */
const AT = V(300, 0, 0),
  POM = V(0.62, 0, -0.56);
const VIEW = {
  door: [V(0.3, 1.62, 4.05), V(0, 1.3, 0), 50],
  counter: [V(0.06, 1.46, 3.02), V(0.04, 1.2, 0), 0],
  close: [V(0.06, 1.42, 2.45), V(0.16, 1.26, 0), 0],
  pom: [V(0.42, 1.52, 2.5), V(0.46, 1.42, 0), 0],
  whole: [V(0.04, 1.38, 2.3), V(0.12, 1.22, 0), 0],
};

/** the set stays built after the first visit: its shaders take two seconds to make, and the graphics card forgets them with the things */
let made = null;
function build(R) {
  const room = new Room(R, PARTS),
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
    say = talker(),
    all = (slot, id) => PARTS[slot].find((p) => p.id === id);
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
    shelf = 0,
    cur = null, // the part being looked at
    trying = false,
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
  const chip = (r) => `<span class="rarity slab ${r}">${r[0].toUpperCase() + r.slice(1)}</span>`;
  const price = (n) => `<span class="money">${coin()}<b>${n}</b></span>`;
  const btns = () => ui.card.querySelector('.do');
  function page() {
    ui.purse = purse(d.coins);
    ui.card = el('section.ware', { 'aria-live': 'polite' });
    ui.tabs = el(
      'div.shelves',
      { role: 'tablist', 'aria-label': 'Shelves' },
      SHELVES.map(
        (s, i) =>
        el('button', { type: 'button', role: 'tab', tabIndex: -1, 'aria-selected': 'false', onclick: () => turn(i) }, s.name), // prettier-ignore
      ),
    );
    ui.row = el('div.things', { role: 'group' });
    ui.say = el('p.say', { 'aria-live': 'polite' });
    ui.keys = legend([
      ['Q E', 'LB RB', 'Shelf'],
      ['R', 'Y', 'Try'],
      ['Esc', 'B', 'Leave'],
    ]);
    ui.dim = el('div.dim');
    P.root.append(ui.dim, ui.card, el('div.tray', {}, ui.tabs, ui.row), ui.purse, ui.say, ui.keys);
  }
  function coins() {
    const n = purse(d.coins);
    ui.purse.replaceWith(n);
    ui.purse = n;
    n.classList.add('hop');
  }
  /** the row of small pictures */
  function thumbs() {
    const slot = SHELVES[shelf].slot;
    list = PARTS[slot];
    ui.row.setAttribute('aria-label', SHELVES[shelf].name);
    ui.row.replaceChildren(
      ...list.map((p) => {
        const st = stateOf(S, p),
          n = d.owned[slot]?.[p.id] || 0,
          b = el('button.it', {
            type: 'button',
            data: { id: p.id },
            'aria-label': st === 'locked' ? `Locked. ${opens(p, ACHIEVEMENTS, d).line}` : `${p.name}, ${p.price}`,
          });
        const c = partThumb(R, slot, p.id, 144, { dark: st === 'locked' });
        b.append(
          c,
          from(
            st === 'locked'
              ? '<i class="no"></i>'
              : st === 'owned'
                ? '<i>Yours</i>'
                : `<i class="${st === 'coins' ? 'poor' : ''}">${p.price}</i>`,
          ),
        );
        if (fresh.includes(p)) b.append(el('em', {}, 'New'));
        else if (n > 0 && st !== 'owned') b.append(el('em.n', { title: 'You have' }, String(n)));
        b.onfocus = () => mode === 'look' && pick(p);
        // a second press goes to the price
        b.onclick = (e) => {
          if (mode !== 'look') return;
          b.focus();
          pick(p);
          if (!e.detail) btns()?.querySelector('button')?.focus();
        };
        return b;
      }),
    );
    [...ui.tabs.children].forEach((b, i) => {
      b.setAttribute('aria-selected', i === shelf);
      b.classList.toggle('new', fresh.some((p) => p.slot === SHELVES[i].slot)); // prettier-ignore
    });
  }
  const mark = () => {
    for (const b of ui.row.children) b.setAttribute('aria-current', b.dataset.id === cur?.id);
  };
  const thumbOf = (p) => [...ui.row.children].find((b) => b.dataset.id === p?.id);

  function card() {
    const p = cur,
      st = stateOf(S, p),
      mine = S.active(),
      n = [];
    if (st === 'locked') {
      const o = opens(p, ACHIEVEMENTS, d);
      n.push(
        el('h2', {}, '?'),
        from(`<div>${chip(p.rarity)}</div>`),
        el('p.how', {}, o.line),
        o.at &&
          from(`<div class="far"><span class="bar"><i style="transform:scaleX(${o.at[0] / o.at[1]})"></i></span><b>${o.at[0]} / ${o.at[1]}</b></div>`), // prettier-ignore
      );
    } else {
      n.push(
        el('h2' + (p.name.length > 10 ? '.long' : ''), {}, p.name),
        from(`<div>${chip(p.rarity)}</div>`),
        el('p', {}, p.line),
      );
      if (p.slot === 'core')
        n.push(
          from(`<dl class="moves"><dt>Trait</dt><dd>${esc(p.trait.name)}</dd><dt>Special</dt><dd>${esc(p.special.name)}</dd><dt>Full special</dt><dd>${esc(p.signature.name)}</dd></dl>`), // prettier-ignore
        );
      const c = compare(statsOf, mine, p, blank());
      if (c) {
        if (c.was) n.push(el('p.on', {}, 'On ', el('b', {}, mine.name)));
        n.push(stats(c.now, c.was));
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
      if (st === 'owned') buyIt.textContent = d.cord === p.id ? 'In use' : 'Use it';
      else buyIt.append(from(`<span>Buy</span>`), from(price(p.price)));
      if (st === 'owned') buyIt.onclick = () => use();
      n.push(
        el('div.do', {}, buyIt, p.slot !== 'cord' && mine && btn(trying ? 'Off' : 'Try', tryOn, '.try')),
        st === 'coins' && el('p.need', {}, `${p.price - d.coins} short`),
        st === 'full' && el('p.need', {}, 'Your box is full'),
      );
    }
    ui.card.className = 'ware' + (st === 'locked' ? ' shut' : '');
    ui.card.replaceChildren(...n.filter(Boolean));
    wide = ui.card.offsetWidth;
  }

  // ---------- looking
  function turn(i, id, quiet) {
    if (busy || mode !== 'look') return;
    i = (i + SHELVES.length) % SHELVES.length;
    if (i !== shelf || id) {
      const right = (i - shelf + SHELVES.length) % SHELVES.length <= 2;
      shelf = i;
      room.turn(i);
      if (!quiet) {
        play('tick');
        pom.watch(null);
        pom.act(right ? 'pushR' : 'pushL');
        looks = 0;
      }
    }
    thumbs();
    const p = (id && all(SHELVES[i].slot, id)) || list[0];
    pick(p, true);
    thumbOf(p)?.focus({ preventScroll: true });
  }
  function pick(p, slow) {
    if (busy || (cur === p && !trying)) return;
    if (cur) stock.hide(cur.slot, cur.id, false);
    cur = p;
    trying = false;
    const locked = stateOf(S, p) === 'locked',
      h = room.stock(p.slot, p.id);
    h.getWorldPosition(head).sub(AT);
    if (slow) head.x = clamp(head.x, -1.2, 1.2);
    head.y += 0.1;
    show.inHand = false;
    show.part(p.slot, p.id, { dark: locked, from: head });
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
      else if (RARE.includes(p.rarity) && !marvelled.has(key)) pom.act('gasp', say('rare'));
      else pom.act('lean', looks % 5 === 2 ? say('look') : '');
      marvelled.add(key);
      later(2.1, () => mineNow === looks && pom.watch(null));
    });
  }
  function tryOn() {
    if (busy || !cur || cur.slot === 'cord' || stateOf(S, cur) === 'locked' || !S.active()) return;
    trying = !trying;
    play(trying ? 'equip' : 'back');
    if (trying) {
      const a = S.active();
      show.whole(cur.slot === 'core' ? { ...blank(), core: cur.id, paint: { ...cur.paint } } : { ...a, [cur.slot]: cur.id }); // prettier-ignore
      pom.act('lean', say('fit'));
      pom.watch(standAt);
    } else show.part(cur.slot, cur.id);
    const b = document.activeElement?.classList.contains('try');
    card();
    if (b) ui.card.querySelector('.try')?.focus();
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
    if (trying) (trying = false), show.part(p.slot, p.id);
    P.root.classList.add('quiet');
    const core = p.slot === 'core';
    glide(core ? VIEW.whole : VIEW.close, 0.7);
    pom.watch(standAt);
    pom.act('clap', say('sold'));
    show.rate = 2.4;
    if (core) ui.dim.classList.add('on');
    later(0.45, () =>
      caps.shut(
        p.rarity,
        () => {
          play('pick');
          show.root.visible = false;
        },
        () => {
          play('open');
          show.root.visible = true;
          show.rate = 0.7;
          if (core) {
            show.creature(p.id);
            pom.act('gasp', say('born'));
          } else {
            // up it goes, and back on the counter for you
            show.bump(6);
            pom.act('raise');
            later(0.12, () => (show.inHand = true));
            later(1.55, () => ((show.inHand = false), show.bump(3)));
          }
          later(core ? 0.75 : 0.95, () => (core ? named(r.ripper) : after(p)));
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
    thumbs();
    mark();
    const p = cur;
    cur = null;
    pick(p);
    thumbOf(p)?.focus({ preventScroll: true });
  }
  function after(p) {
    mode = 'after';
    P.root.classList.remove('quiet');
    P.root.classList.add('only');
    const mine = S.active(),
      cord = p.slot === 'cord',
      a = btn(cord ? 'Use it now' : 'Fit now', () => use(p), '.hot.big'),
      b = btn('Keep looking', end);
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
    ui.card.replaceChildren(el('p.on', {}, 'Fitted'), el('h2', {}, S.active().name), stats(statsOf(S.active())), el('div.do', {}, btn('Keep looking', end, '.hot'))); // prettier-ignore
    ui.card.querySelector('button').focus();
  }
  /** somebody new. It has a name already, change it or not */
  function named(ripper) {
    mode = 'name';
    P.root.classList.remove('quiet');
    P.root.classList.add('only');
    const i = el('input', { type: 'text', maxLength: 14, value: ripper.name, 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }), // prettier-ignore
      done = (go) => {
        if (mode !== 'name') return;
        const n = S.rename(ripper.id, i.value) || ripper.name;
        play('name');
        mode = 'after';
        show.whole(S.of ? S.of(ripper.id) : ripper);
        show.bump(6);
        caps.burst();
        pom.act('clap', `${n}!`);
        const take = btn('Take along', () => (S.use?.(ripper.id), play('equip'), end()), '.hot.big');
        ui.card.replaceChildren(el('p.on', {}, 'New'), el('h2', {}, n), stats(statsOf(ripper)), el('div.do', {}, take, btn('To the box', end))); // prettier-ignore
        take.focus();
      };
    i.onkeydown = (e) => {
      if (e.key === 'Enter') e.preventDefault(), done(); // in braces: a handler that returns false swallows the letter
    };
    ui.card.className = 'ware bought';
    ui.card.replaceChildren(el('p.on', {}, 'A new ' + cur.name), el('h2', {}, 'Name'), i, el('div.do', {}, btn('OK', done, '.hot.big'))); // prettier-ignore
    i.focus();
    i.select();
  }

  // ---------- coming and going
  function open(o) {
    if (mode !== 'in') return;
    mode = 'look';
    P.root.classList.remove('quiet');
    const kept = fresh[0];
    if (kept && !o.id) {
      shown(d, fresh);
      S.touch('shop');
      shelf = SLOTS.indexOf(kept.slot);
      room.turn(shelf);
      thumbs();
      cur = kept;
      mark();
      busy = true;
      stock.hide(kept.slot, kept.id, true);
      P.root.classList.add('quiet', 'hushed');
      pom.act('fetch', say('kept'));
      glide(VIEW.pom, 0.9);
      pom.watch(null);
      show.root.visible = false;
      later(1.35, () => {
        show.part(kept.slot, kept.id);
        show.hand = 1;
        show.inHand = true;
        show.root.visible = true;
        show.bump(5);
        play('open');
      });
      later(3.5, () => {
        show.inHand = false;
        busy = false;
        glide(VIEW.counter, 0.8);
        P.root.classList.remove('quiet', 'hushed');
        card();
        pom.watch(standAt);
        pom.act('lean');
        marvelled.add(keyOf(kept));
        thumbOf(kept)?.focus({ preventScroll: true });
      });
      return;
    }
    const i = Math.max(0, SLOTS.indexOf(o.slot));
    shelf = i;
    turn(i, o.id || (PARTS[SLOTS[i]].find((p) => !d.owned[p.slot]?.[p.id] && !stateOf(S, p)) || PARTS[SLOTS[i]][0]).id, true); // prettier-ignore
  }
  function go(where) {
    if (mode === 'out') return;
    mode = 'out';
    busy = true;
    P.root.classList.add('quiet');
    pom.watch(null);
    pom.act('bye', say('bye'));
    glide(VIEW.door, 1.35);
    later(1.25, () => P.root.classList.add('shut'));
    later(1.5, () => app.go(where, { door: 'shop' }));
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
      room.stock(p.slot, p.id).getWorldPosition(head);
      head.y += 0.1;
      R.project(head, scr);
      const q = Math.hypot(scr.x - e.clientX / innerWidth, (scr.y - e.clientY / innerHeight) / cam.aspect);
      if (q < near) (near = q), (best = p);
    }
    if (best) thumbOf(best)?.focus({ preventScroll: true }), pick(best);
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
          if (ui.card.contains(document.activeElement)) return thumbOf(cur)?.focus();
          go(o.back || 'hub');
        },
      });
      P.eye.update = () => {}; // this room has a camera of its own
      P.on = { page: (s) => (turn(shelf + s), true), alt: tryOn };
      page();
      P.root.classList.add('quiet', 'shut');
      ({ room, pom, show, stock, caps } = made ||= build(R));
      scene.add(room.root, pom.root);
      room.root.updateMatrixWorld(true);
      undo = shopLight(R, AT.toArray(), [[-SIZE.x, 0, SIZE.back], [SIZE.x, SIZE.h, SIZE.front]], [0, 2.3, 0.4]); // prettier-ignore
      fresh = news(PARTS, d, RARITY);
      for (const s of SLOTS)
        for (const p of PARTS[s]) {
          stock.put(s, p.id, stateOf(S, p) === 'locked');
          stock.hide(s, p.id, false);
        }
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
    update(dt) {
      if (!ready) return;
      t += dt;
      for (let i = 0; i < soon.length; i++)
        if (soon[i][0] <= t) {
          const [f] = soon.splice(i--, 1);
          f[1]();
          if (!room) return;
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
      ui.keys?.done?.();
      P?.leave();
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
