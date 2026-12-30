// The very first time: who are you, which Lil Ripper, paint it, name it, and off it goes. Nothing is kept before the name is.
import { THREE } from '../../render.js';
import { el, btn, from } from './parts.js';
import { homeSheet } from './home.js';
import { shell, tall, calm } from './shell.js';
import { Person, Top, Booth, faces, copy } from './people.js';
import { painter } from './painter.js';
import { SHOUTS } from './logic.js';
import { part, play, save, creature, rivals, RipperMesh } from './deps.js';
// not through deps.js: right after a release a browser may still have the old one, without this name in it
import { STARTERS } from '../parts/catalogue.js';
import { LINE, FAMILIES, SIGS, personOf } from '../../cast/index.js';
import { shout, deep, callout } from '../../ui/shout.js';
import { capsule } from '../../ui/shapes.js';
import { trick } from '../fx/sound.js';
import { parts, Take } from '../fx/speaker.js';
import { damp, clamp } from '../../util.js';
import { blank } from '../words.js';
import { fetchFilm } from '../intro/film.js';
import { maker } from '../maker/maker.js';
import { MADE } from '../progress/save.js';
import { isMade } from '../../cast/made.js';
import { isOffensiveName } from '../../cast/names.js';
import { CAST } from '../edition.js';

const CORES = STARTERS,
  X = [-0.8, 0, 0.8]; // where the three stand
/** what they hold up: a Lil Ripper of their own, as in the cup */
const theirs = (p) => rivals?.rivalOf?.(p.id)?.ripper || { ...blank(), paint: { ...blank().paint, a: p.colour } };
//             from               look at          lens  sideways
const VIEWS = {
  who: [[0, 1.15, 3.55], [0, 1.02, 0], 36, 0.06],
  picked: [[0, 1.2, 3.7], [0, 1.24, 0], 46, 0],
  whoTall: [[0, 1.1, 3.75], [0, 0.62, 0], 58, 0],
  core: [[0, 0.68, 2.25], [0, 0.2, 0], 34, 0],
  coreTall: [[0, 1.2, 3.7], [0, 0.1, 0], 62, 0],
  make: [[0, 0.44, 1.0], [0, 0.085, 0], 27, -0.42],
  // somebody is being made: they stand on the left, all of them or only the head
  whole: [[0, 1.05, 3.9], [0, 0.93, 0], 36, -0.42],
  // a special is played out in the bowl: all of it, from the side and from above
  clip: [[0, 2.3, 3.95], [0, 0.12, 0], 40, -0.46],
  head: [[0, 1.5, 1.75], [0, 1.44, 0], 27, -0.44],
  makeTall: [[0, 0.6, 1.3], [0, -0.08, 0], 36, 0],
  go: [[0, 0.34, 1.02], [0, 0.2, 0], 36, 0],
}; // prettier-ignore

export default (app) => {
  let P,
    booth,
    step = '',
    folk = new Map(),
    now = null,
    turn = 0,
    swing = 0,
    trio = [],
    top = null,
    pal = null, // its creature, cheering
    going = 0,
    opening,
    next = 'home',
    swap = false, // somebody who has played already changes who they are
    seen = '', // which view it is
    M = null, // the maker while it is open (maker/maker.js)
    say = null;
  const me = { who: null, core: STARTERS[0], ripper: null, named: false };
  const view = (id, cut) => {
    let [p, l, f, side] = VIEWS[(tall() && VIEWS[id + 'Tall'] && id + 'Tall') || id];
    seen = id;
    if (id === 'head' && now) {
      // as high as this head is: a small child has theirs somewhere else
      const y = now.f.by.head.getWorldPosition(new THREE.Vector3()).y - app.square.y + 0.02;
      p = [p[0], y + 0.06, p[2]];
      l = [l[0], y, l[2]];
    }
    P.eye.to(p, l, f, cut, [side, 0]);
  };
  const show = (name, node, focus, back) => {
    step = name;
    P.root.className = 'pg start ' + name;
    P.root.replaceChildren(node);
    P.on = { turn: (r) => ((turn += r), (swing = 2.5)) };
    P.backTo = back;
    P.start(focus);
  };
  /** dragging anywhere on the picture turns what stands there */
  const glass = () => {
    let x = null;
    return el('div.glass', {
      onpointerdown(e) {
        x = e.clientX;
        this.setPointerCapture(e.pointerId);
      },
      onpointermove(e) {
        if (x === null) return;
        turn += (e.clientX - x) * 0.011;
        swing = 2.5;
        x = e.clientX;
      },
      onpointerup: () => (x = null),
      onpointercancel: () => (x = null),
    });
  };
  const clear = () => {
    if (now) (now.root.visible = false), now.held && (now.held.root.visible = false);
    now = null;
    for (const q of trio) q.top.dispose(), q.pet.dispose ? q.pet.dispose() : q.pet.root.removeFromParent();
    trio = [];
    top?.dispose();
    pal?.dispose ? pal.dispose() : pal?.root.removeFromParent();
    top = pal = null;
    turn = 0;
  };

  // ---- who are you
  const home = () => (swap ? app.go('hub', { at: 'home' }) : app.go('title')),
    mine = () => (save().data.made || []).filter(isMade).map(personOf);
  function who() {
    clear();
    M?.leave();
    M = null;
    // whoever was made here has a tab of their own, in front
    const own = mine(),
      others = CAST ? FAMILIES : [], // edition.js
      TABS = own.length ? [{ id: 'yours', label: 'Yours', cast: own }, ...others] : others;
    if (!TABS.length) return make();
    view('who', true);
    let at = null, // who stands there
      tab = Math.max(0, TABS.findIndex((f) => f.cast.includes(me.who))), // prettier-ignore
      late = 0;
    const big = el('div.big', { 'aria-hidden': 'true' }),
      what = el('p.what'),
      // more than fit at once: the list scrolls, and an arrow says where there are more
      list = el('ol.names.long', { 'aria-label': 'Players', onscroll: () => ends() }),
      arrow = (way, d) =>
        el('span.more.' + way, {
          'aria-hidden': 'true',
          onclick: () => list.scrollBy({ top: list.clientHeight * (way === 'up' ? -0.7 : 0.7), behavior: calm() ? 'auto' : 'smooth' }),
          html: `<svg viewBox="0 0 40 22"><path d="${d}"/></svg>`,
        }),
      up = arrow('up', 'M4 18 20 5 36 18'),
      down = arrow('down', 'M4 4 20 17 36 4'),
      ends = () => {
        const above = list.scrollTop > 4,
          below = list.scrollTop + list.clientHeight < list.scrollHeight - 4;
        for (const e of [list, up]) e.classList.toggle('above', above);
        for (const e of [list, down]) e.classList.toggle('below', below);
      },
      row = (p) => {
        const b = el(
          'button',
          { type: 'button', style: { '--c': p.colour, '--d': deep(p.colour) } },
          el('span.face', {}, from(capsule([p.colour, deep(p.colour)]))),
          el('span.nm', {}, p.name),
        );
        b.onfocus = () => look(p);
        b.onpointerdown = () => (b.was = at === p);
        b.onclick = (e) => (e.detail && !b.was ? look(p) : pick());
        return [p, b];
      },
      // a family each: whoever belongs to two families has a row in both
      rows = TABS.map((f) => new Map(f.cast.map(row))),
      tabs = TABS.map((f, i) => btn(f.label, () => family(i), '', { role: 'tab', 'aria-selected': 'false' })),
      family = (i, p = me.who) => {
        if (going) return;
        tab = i;
        tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
        list.replaceChildren(...[...rows[i].values()].map((b) => el('li', {}, b)));
        list.scrollTop = 0;
        look(rows[i].has(p) ? p : TABS[i].cast[0]);
        mark();
        ends();
      },
      mark = () => rows[tab].forEach((b, p) => b.setAttribute('aria-current', String(p === at)));
    const stand = (p) => {
      if (step !== 'who' || at !== p) return;
      if (now) now.root.visible = now.held.root.visible = false;
      now = folk.get(p.id);
      if (!now) folk.set(p.id, (now = new Person(app, p, 'show').hold(new RipperMesh(app.R, theirs(p)))));
      now.at(0, 0, 0);
      now.held.root.visible = true;
      turn = 0.5;
      swing = 0;
    };
    function look(p) {
      if (p === at) return;
      if (at) play('tick');
      me.who = at = p;
      booth.tint(p.colour);
      mark();
      edit.hidden = drop.hidden = !p.made;
      // whoever you are now stays
      if (swap && p.id === save().data.who) drop.hidden = true;
      sure = false;
      drop.textContent = 'Remove';
      big.innerHTML = shout(p.name, { color: p.colour, deep: deep(p.colour) });
      what.innerHTML = `<b>${SIGS[p.sig]}</b>${SHOUTS[p.sig] || ''}`;
      P.root.style.setProperty('--c', p.colour);
      clearTimeout(late);
      if (folk.has(p.id)) return stand(p);
      if (now) now.root.visible = now.held.root.visible = false; // flicking on past somebody who is not built yet
      now = null;
      late = setTimeout(stand, 60, p);
    }
    function pick() {
      if (going) return;
      if (now?.who !== at) stand(at);
      const p = me.who;
      going = 1.5;
      view('picked');
      P.root.classList.add('done');
      now.f.throwNow();
      now.held.root.visible = false;
      play('pick');
      if (parts()) trick(p.sig, new Take(parts(), 0.4));
      say = callout(SIGS[p.sig], p.colour, { secs: 1.25, host: app.ui });
      self.after = () => (swap ? become(p.id) : core());
    }
    /** no room for another one: which one goes is up to them */
    function full() {
      play('deny');
      // the oldest one stands there next, with Remove beside them. Who you are now has none
      const old = own.findLast((p) => !swap || p.id !== save().data.who),
        ok = btn('Okay', () => {
          P.close();
          family(0, old);
          rows[0].get(old)?.focus();
          rows[0].get(old)?.scrollIntoView({ block: 'nearest' });
          ends();
        }, '.hot'); // prettier-ignore
      P.open(
        el(
          'div.sheet.ask',
          { role: 'alertdialog', 'aria-label': 'You’re full' },
          el('h2', {}, 'You’re full'),
          el('p', {}, `You’ve made ${own.length} characters, and that’s all that fit. Remove one to make another.`),
          el('div.go', {}, ok),
        ),
        { focus: ok, word: '' },
      );
    }
    const edit = btn('Change', () => !going && (play('pick'), make(at.id)));
    let sure = false;
    const drop = btn('Remove', () => {
      if (going) return;
      if (!sure) return (sure = true), play('tick'), void (drop.textContent = 'Really remove?');
      play('back');
      save().dropMade(at.id);
      folk.get(at.id)?.dispose();
      folk.delete(at.id);
      if (now && !folk.has(at.id)) now = null;
      me.who = CAST ? LINE[0] : null;
      who();
    }, '.txt'); // prettier-ignore
    step = 'who'; // whoever is looked at first may stand up at once
    family(tab);
    show(
      'who',
      el('div.fill', {}, glass(), el('div.ftabs', { role: 'tablist', 'aria-label': 'Families', hidden: TABS.length < 2 }, tabs), list, up, down, el('div.tag', {}, big, what, el('div.own', {}, edit, drop)), el('div.go', {}, btn('Pick', pick, '.hot.big'), btn('New character', () => !going && (own.length < MADE ? (play('pick'), make()) : full()), '.new'))),
      rows[tab].get(me.who),
      home,
    );
    rows[tab].get(at).scrollIntoView({ block: 'nearest' });
    ends();
    faces(app, CAST ? [...own, ...LINE] : own, (p, c) => {
      for (const r of rows) {
        const f = r.get(p)?.querySelector('.face');
        f?.classList.add('drawn');
        f?.replaceChildren(copy(c));
      }
    });
  }

  // ---- somebody new, or one of those changed
  function make(from = '') {
    clear();
    let body = null, // the one on the floor while they are made
      want = null,
      wait = 0;
    const stand = (p) => {
      want = p;
      wait = p ? (body ? 0.09 : 0.01) : 0;
      if (!p && body) body.root.visible = false;
    };
    const end = () => {
        M?.leave();
        M = null;
        now = null;
        body?.dispose();
        body = null;
      },
      m = maker({
        app,
        show,
        view: (id) => view(id),
        glass,
        turned: () => turn,
        stand,
        tint: (c) => booth.tint(c),
        deep: (on) => (booth.g.position.z = app.square.z - (on ? 2.4 : 1.25)),
        from,
        back: () => (end(), CAST || mine().length ? who() : home()),
        done(id) {
          end();
          folk.get(from)?.dispose();
          folk.delete(from);
          me.who = personOf(id);
          who();
        },
      });
    M = {
      leave: m.leave,
      end,
      update(dt) {
        m.update(dt);
        if (!want || (wait -= dt) > 0) return;
        const p = want;
        want = null;
        // who is changed keeps standing there; only a new size or another way to stand needs a new one
        const was = body;
        if (was && was.who.look.body.height === p.look.body.height && was.who.hand === p.hand && was.who.moves === p.moves) was.dress(p);
        else {
          body = new Person(app, p, 'show').at(0, 0, 0);
          was?.dispose();
        }
        body.root.visible = true;
        now = body;
        if (seen === 'head') body.update(0), body.root.updateWorldMatrix(true, true), view('head');
      },
    };
  }
  /** somebody who plays already: nothing else changes */
  function become(id) {
    save().first(id);
    app.go('hub', { at: 'home' });
  }

  // ---- which one
  function core() {
    clear();
    folk.forEach((p) => p.dispose()); // nobody needs sixteen people from here on
    folk.clear();
    view('core', true);
    let at = -1;
    const cols = CORES.map((id, i) => {
      const c = part('core', id),
        t = new Top(app, { ...blank(), core: id, ...(c.paint && { paint: c.paint }) })
          .at(X[i] + 0.17, 0.12)
          .go(0, true),
        q = creature(app.R, id);
      t.wander = 0;
      q.root.position.set(app.square.x + X[i] - 0.16, app.square.y, app.square.z - 0.02);
      q.root.rotation.y = 0.25;
      app.scene.add(q.root);
      trio.push({ top: t, pet: q, c, hop: 0 });
      const b = el(
        'button.one.bare',
        { type: 'button', onclick: () => take(i) },
        el('b.nm.slab', {}, c.name),
        el('span', {}, c.starter),
      );
      b.onfocus = b.onpointerenter = () => look(i);
      return b;
    });
    function look(i) {
      if (at === i || step !== 'core') return;
      if (at >= 0) play('tick');
      at = i;
      cols.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
      trio.forEach((q, k) => q.top.go(k === i ? 1 : 0));
      trio[i].hop = 0.5;
      trio.forEach((q, k) => q.pet.act?.(k === i ? 'happy' : 'idle'));
      booth.tint(trio[i].c.paint?.a || '#f2552c');
    }
    function take(i) {
      play('equip');
      const c = part('core', CORES[i]);
      if (me.core !== c.id || !me.ripper)
        me.ripper = {
          ...blank(),
          core: c.id,
          name: c.names?.[0] || 'Pickle',
          ...(c.paint && { paint: { ...c.paint } }),
        };
      me.core = c.id;
      paint();
    }
    show('core', el('div.fill', {}, el('h2', {}, 'Pick one'), el('div.three', {}, cols)), cols[CORES.indexOf(me.core)], who); // prettier-ignore
    look(CORES.indexOf(me.core));
  }
  /** the one you are making stands in the middle */
  function bench() {
    if (top) return;
    clear();
    top = new Top(app, me.ripper).at(0, 0).go(0, true);
    top.wander = 0;
    booth.tint(me.ripper.paint.a);
  }

  // ---- paint it
  function paint() {
    bench();
    view('make');
    const p = painter({
      paint: me.ripper.paint,
      onChange(q) {
        me.ripper.paint = q;
        top.m.set(me.ripper);
        booth.tint(q.a);
        turn += 0.5; // a little push, so that you see it is new
      },
    });
    show(
      'make paint',
      el(
        'div.fill',
        {},
        glass(),
        el('div.panel', {}, el('h2', {}, 'Paint'), p.root, el('div.go', {}, btn('Next', () => (play('pick'), name()), '.hot.big'), btn('Surprise me', () => p.surprise()))), // prettier-ignore
      ),
      p.first,
      core,
    );
    P.on.alt = () => p.surprise();
  }

  // ---- name it
  function name() {
    bench();
    view('make');
    const box = el('input', { type: 'text', maxLength: 16, value: me.named ? me.ripper.name : '', placeholder: 'Name', 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }), // prettier-ignore
      warn = el('p.trouble', { role: 'alert', hidden: true }, 'Pick another name.'),
      submit = () => {
        if (isOffensiveName(box.value)) {
          warn.hidden = false;
          ok.disabled = true;
          return play('deny');
        }
        if (me.named) done();
      },
      ok = btn('Done', submit, '.hot.big'),
      all = part('core', me.core).names || ['Pickle', 'Biscuit', 'Contessa', 'Socks'],
      put = (n) => {
        box.value = n;
        box.dispatchEvent(new Event('input'));
        play('tick');
      };
    box.oninput = () => {
      const bad = isOffensiveName(box.value);
      warn.hidden = !bad;
      me.named = !bad && !!box.value.trim();
      ok.disabled = bad || !me.named;
      if (me.named) me.ripper.name = box.value.trim();
    };
    box.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    const initBad = isOffensiveName(box.value);
    warn.hidden = !initBad;
    ok.disabled = initBad || !me.named;
    show(
      'make name',
      el(
        'div.fill',
        {},
        glass(),
        el('div.panel', {}, el('h2', {}, 'Name'), box, warn, el('div.chips', {}, all.slice(0, 6).map((n) => btn(n, () => put(n)))), el('div.go', {}, ok)), // prettier-ignore
      ),
      box,
      paint,
    );
  }

  // ---- and off it goes
  /** named: it is kept, and before you go where you were going there are the film of what is to come and the tutorial battle */
  function done() {
    keep();
    if (going) self.after = () => app.go('opening', { next });
  }
  function keep() {
    if (going) return;
    const S = save();
    // Decode during the naming celebration. Only the first Ripper gets an opening.
    if (!S.data.rippers.length) opening = parts()?.music.prepareOpening();
    S.first(me.who.id, me.ripper);
    // somebody new: the tutorial battle, the house, the journal and the way out come again. Starting over keeps the settings, and these are in them
    for (const k of ['lesson', 'battle', 'house', 'journal', 'door']) delete S.data.settings.learned?.[k];
    me.ripper = S.active() || me.ripper;
    play('name');
    show('off', el('div.fill', { onclick: () => (going = 0.01) }), null, null);
    P.backTo = () => {};
    P.start(app.ui);
    view('go');
    top.go(1);
    top.wander = 0.02;
    booth.party(me.ripper.paint.a);
    pal = creature(app.R, me.core);
    pal.root.position.set(app.square.x - 0.36, app.square.y, app.square.z - 0.1);
    pal.root.rotation.y = 0.5;
    app.scene.add(pal.root);
    pal.act?.('happy');
    say = callout(me.ripper.name, me.ripper.paint.a, { secs: 2.5, host: app.ui });
    say.low = true;
    going = calm() ? 1.6 : 2.7;
    self.after = () => (next === 'server' ? app.go('online', { shared: true }) : next === 'online' || next === 'ranked' ? app.go(next) : app.go('hub', { at: 'home' }));
  }

  const V = new THREE.Vector3();
  const self = {
    after: null,
    async enter(o = {}) {
      next = o.next || 'home';
      swap = !!o.change && save().data.rippers.length > 0;
      if (swap) me.who = personOf(save().data.who);
      fetchFilm().catch((e) => console.warn(e.message)); // it follows when all of this is done, and should be there by then
      P = shell(app, 'start', { back: () => !going && P.backTo?.(), word: () => (!going && P.backTo ? 'Back' : '') });
      P.eye.k = 5;
      booth = new Booth(app);
      if (o.who) me.who = personOf(o.who);
      if (o.core) me.core = o.core;
      if (o.step && o.step !== 'who') {
        me.who ||= LINE[0];
        const c = part('core', me.core);
        me.ripper = {
          ...blank(),
          core: c.id,
          name: c.names?.[0] || 'Pickle',
          ...(c.paint && { paint: { ...c.paint } }),
        };
      }
      ({ core, paint, name })[o.step]?.() ?? (o.step && o.step !== 'who' ? 0 : who());
      homeSheet(P);
      booth.tint((step === 'who' ? me.who?.colour : me.ripper?.paint.a) || '#f2552c', true);
    },
    update(dt) {
      booth?.update(dt);
      M?.update(dt);
      const T = (self.t = (self.t || 0) + dt);
      swing = Math.max(0, swing - dt);
      if (now) {
        // a slow swing to both sides, so the face is always there. Dragging goes all the way round
        if (going) turn = damp(turn, 0, 9, dt);
        else if (!swing) turn = damp(turn, calm() ? 0 : Math.sin(T * 0.6) * 0.3, 3, dt);
        now.root.rotation.y = turn;
        now.update(dt);
      }
      trio.forEach((q, i) => {
        q.hop = Math.max(0, q.hop - dt);
        q.pet.root.position.y =
          app.square.y + (calm() ? 0 : Math.abs(Math.sin(q.hop * Math.PI * 4)) * 0.09 * clamp(q.hop * 3));
        q.pet.update(dt);
        q.top.update(dt);
      });
      if (top) {
        top.update(dt);
        top.m.root.rotation.y = turn;
      }
      if (pal) {
        pal.update(dt);
        if (!calm()) pal.root.position.y = app.square.y + Math.abs(Math.sin(T * 7)) * 0.07;
      }
      if (say) {
        const p = now ? V.set(app.square.x, app.square.y + now.height + 0.1, app.square.z) : V.set(app.square.x, app.square.y + 0.4, app.square.z); // prettier-ignore
        const q = app.R.project(p);
        say.put(q.x * innerWidth, q.y * innerHeight, innerHeight * (say.low ? 0.12 : 0.13));
      }
      if (going && (going -= dt) <= 0) {
        going = 0;
        say?.end();
        say = null;
        const f = self.after;
        self.after = null;
        if (opening) {
          parts()?.music.playOpening(opening);
          opening = null;
        }
        f?.();
      }
    },
    leave() {
      P?.leave();
      M?.end();
      M = null;
      clear();
      folk.forEach((p) => p.dispose());
      booth?.dispose();
    },
  };
  return self;
};
