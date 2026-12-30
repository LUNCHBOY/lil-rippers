// The workbench: one Lil Ripper, large. Turn it, try parts, paint it, name it, polish it. This is where it gets to know you.
import { THREE } from '../../render.js';
import { el, from as made, btn, bond, purse, pic, headline } from './parts.js';
import { coin } from '../../ui/shapes.js';
import { shell, tall, calm } from './shell.js';
import { wardrobe } from './painter.js';
import { makeBench, makeCloth } from './things.js';
import { isLook } from './looks.js';
import { trail } from '../fx/trails.js';
import { gauge, might, badge, rise } from './strength.js';
import { studs } from './studs.js';
import { WORN, RipperMesh, part, partMesh, partThumb, play, save, strengthOf } from './deps.js'; // prettier-ignore
import { TIERS } from '../parts/strength.js';
import { CORD, SLOTS, bondLevel } from '../words.js';
import { isOffensiveName } from '../../cast/names.js';
import { clamp, damp } from '../../util.js';

const VIEW = [[0, 1.2, 1.12], [0, 0.975, 0], 33, [-0.36, 0]],
  WIDE = [[0.08, 1.26, 1.2], [0.08, 0.95, 0], 36, [-0.36, 0]], // the cord lies beside it
  TALL = [[0, 1.38, 1.5], [0, 0.72, 0], 40, [0, 0]],
  RUB = 2.4; // how far the cloth goes until it shines, in heights of the screen
const any = (l) => l?.[Math.floor(Math.random() * l.length)] || '',
  FIT = ['crown', 'core', 'weight', 'tip', 'cord'],
  WORD = Object.fromEntries([...SLOTS, CORD].map((s) => [s.id, s.name]));

export default (app) => {
  let P,
    S,
    r,
    m,
    bench,
    cloth,
    cord = null,
    turn = 0.3,
    idle = 0,
    t = 0,
    tab = 'parts',
    slot = 'crown',
    look = 'colour', // which of its looks is open
    run = null, // the trail on the table, and whose paint it has
    wake = null,
    trial = null,
    drag = null,
    marks = null, // the studs on its parts, one for each step
    puff = null, // the part that has just got better: { m, t }
    wheel = null, // its strength, top left
    pop = null, // the part that is on its way in, and the old one on its way out
    hop = 0,
    mood = '',
    moodT = 0,
    rub = -1, // 0..1 while polishing, -1 when not
    panel,
    bubble,
    head,
    polish,
    back = null, // [screen, opts]: the page that opened it
    sayT = 0,
    wide = 0; // of what it says, in pixels
  const mouse = new THREE.Vector2(),
    ray = new THREE.Raycaster(),
    flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    V = new THREE.Vector3(),
    foot = new THREE.Vector3(),
    C = new THREE.Vector3(),
    stars = [];
  const core = () => part('core', r.core);
  function say(line, secs = 2.6) {
    if (!line) return;
    bubble.firstChild.textContent = line;
    bubble.classList.remove('in');
    void bubble.offsetWidth;
    bubble.classList.add('in');
    sayT = secs;
    wide = bubble.firstChild.offsetWidth;
  }
  function feel(name, secs = 1.4) {
    mood = name;
    moodT = secs;
  }
  /** how it is, since the last battle: it wants a polish then, so that is how we know there was one */
  const since = () => (!S.canCare?.(r.id) ? 'hungry' : S.data.stats?.streak > 0 ? 'happy' : 'lost');

  // ---- the top left: who it is
  function title() {
    wheel = might(strengthOf(r));
    head.replaceChildren(headline(r.name), el('div.sums', {}, wheel, bond(r.bond, false)));
    const can = S.canCare?.(r.id);
    polish.hidden = !can; // it shines already
  }

  // ---- parts
  /** the old part hops off to the side, the new one clicks in */
  function swap(s, id) {
    if (s === 'cord') {
      cord?.userData.dispose?.();
      cord = partMesh(app.R, 'cord', id);
      cord.position.set(app.square.x + 0.33, app.square.y + bench.top + 0.05, app.square.z + 0.14);
      cord.rotation.set(-0.5, 0.5, 0);
      app.scene.add(cord);
      return;
    }
    const mesh = m.parts?.[s];
    pop?.old.removeFromParent();
    if (mesh) mesh.position.set(0, 0, 0);
    if (mesh && !calm()) {
      const old = new THREE.Mesh(mesh.geometry, mesh.material);
      old.rotation.copy(mesh.rotation);
      m.body.add(old);
      pop = { old, mesh, s, t: 0 };
    } else pop = null;
    m.set({ ...r, [s]: id });
    marks?.put(m.parts?.[s], s, S.step(s, id).level);
    if (!calm()) m.glance(s === 'crown');
  }
  const worn = (s) => (s === 'cord' ? S.data.cord : r[s]);
  function parts() {
    const box = el('div.slots', { role: 'radiogroup', 'aria-label': 'Part' }),
      shelf = el('div.rack'),
      info = el('div.info'),
      fit = btn('Equip', () => take(), '.hot'),
      up = btn('', () => upgrade(), '.hot.up'),
      act = el('div.go'),
      shop = btn('Shop', () => (play('pick'), app.go('shop', { back: ['bench', { id: r.id, slot, back }] }))),
      cost = el('span.cost'),
      name = el('p.what2'),
      face = (s, id, dark) => pic(partThumb(app.R, s, id, 120, { dark, paint: s === 'cord' ? undefined : s === 'core' ? undefined : r.paint })); // prettier-ignore
    let now = worn(slot),
      cards = [];
    const heads = FIT.map((s) => {
      const b = el('button.slot.bare', { type: 'button', role: 'radio', onclick: () => open(s, true) }, face(s, worn(s)), el('span', {}, WORD[s])); // prettier-ignore
      b.onfocus = () => document.body.matches('.keys,.pad') && open(s);
      return b;
    });
    box.append(...heads);
    const redraw = () => {
      const { line, ...p } = part(slot, now);
      name.title = line || '';
      const mine = worn(slot),
        by =
          now !== mine && slot !== 'cord' && S.free?.(slot, now) < 1
            ? S.data.rippers.find((q) => q[slot] === now)
            : null;
      name.replaceChildren(el('b', {}, p.name), Number.isInteger(p.step) ? badge(S.offer(p).rarity) : '', ' ', p.line || '', by ? el('i', {}, ` On ${by.name}.`) : ''); // prettier-ignore
      // what is worn can get better, what is not can be fitted: one place for the button, whichever it is
      const q = now === mine ? S.step(slot, now) : null,
        shut = q && ['top', 'missing'].includes(q.why),
        next = q && TIERS[q.level + 1];
      info.replaceChildren(['cord', 'core'].includes(slot) ? '' : now !== mine ? gauge(S.wear(r, slot, now), r) : q && !shut ? gauge(S.better(r, slot), r) : gauge(r)); // prettier-ignore
      if (q) {
        up.classList.toggle('poor', q.why === 'coins');
        up.replaceChildren('→ ' + (next?.label || '') + ' ', made(`<span class="money">${coin()}<b>${q.price}</b></span>`));
        const message = q.why === 'missing' ? '' : q.why === 'top' ? 'Max rarity'
          : `${q.price - S.data.coins} short`;
        cost.replaceChildren(q.why ? el('b', {}, message) : purse(S.data.coins));
      }
      const want = q && !shut ? [up, cost] : q ? [cost] : [fit],
        had = act.contains(document.activeElement) && document.activeElement;
      if (q?.why === 'region') {
        up.classList.add('poor');
        cost.replaceChildren(el('b', {}, q.line));
      }
      if (want.some((b, i) => act.children[i] !== b) || act.children.length !== want.length + 1) {
        act.replaceChildren(...want, shop);
        if (had && P.root.isConnected) P.focus(had.isConnected ? had : cards.find((c) => c.dataset.id === now) || shop); // whoever goes on pressing after the last step must not end up in the shop
      }
      fit.textContent = now === mine ? 'Equipped' : by ? 'Trade' : 'Equip';
      fit.disabled = now === mine;
      cards.forEach((c) => {
        c.setAttribute('aria-current', String(c.dataset.id === now));
        c.classList.toggle('worn', c.dataset.id === mine);
      });
    };
    const attempt = (id) => {
      if (id === now) return;
      now = id;
      trial = id === worn(slot) ? null : [slot, id];
      play('tick');
      swap(slot, id);
      redraw();
    };
    function undo() {
      if (!trial) return;
      swap(trial[0], worn(trial[0]));
      trial = null;
    }
    function open(s, loud) {
      if (s === slot && cards.length) return;
      if (loud) play('tick');
      undo();
      slot = s;
      if (!tall()) P.eye.to(...(([p, l, f, sh]) => [p, l, f, false, sh])(s === 'cord' ? WIDE : VIEW));
      now = worn(s);
      if (s === 'cord') swap('cord', now);
      heads.forEach((b, i) => b.setAttribute('aria-checked', String(FIT[i] === s)));
      cards =
        s === 'core'
          ? []
          : WORN[s].filter((p) => S.owned?.(s, p.id) || p.id === now).map((p) => {
              const b = el('button.part.bare', { type: 'button', 'aria-label': p.name, data: { id: p.id } }, face(s, p.id));
              b.onpointerdown = () => (b.was = now === p.id);
              b.onfocus = () => attempt(p.id);
              b.onclick = (e) => (e.detail && !b.was ? attempt(p.id) : take());
              return b;
            }); // prettier-ignore
      shelf.replaceChildren(...cards);
      redraw();
    }
    function take() {
      if (now === worn(slot)) return;
      const was = strengthOf(r),
        q = S.fit(r.id, slot, now, { swap: true });
      if (q && q.ok === false) return play('deny');
      r = S.data.rippers.find((k) => k.id === r.id) || r;
      if (strengthOf(r) !== was) rise(wheel, was, strengthOf(r));
      trial = null;
      play('equip');
      m.land?.(0.8);
      feel('happy');
      if (slot !== 'cord') say(any(core().lines?.hungry), 1.8);
      const i = FIT.indexOf(slot);
      heads[i].firstChild.replaceWith(face(slot, now));
      redraw();
    }
    let row = 0; // how many in one go: each sounds a little higher
    function upgrade() {
      const was = strengthOf(r),
        q = S.improve(slot, now);
      if (!q?.ok) {
        play('deny');
        cost.classList.remove('no');
        void cost.offsetWidth;
        cost.classList.add('no');
        return;
      }
      r = S.data.rippers.find((k) => k.id === r.id) || r;
      play('equip');
      play('gate', { n: ++row });
      marks.put(m.parts?.[slot], slot, S.step(slot, now).level, true);
      if (m.parts?.[slot]) puff = { m: m.parts[slot], t: 0 };
      m.flash?.(0.2, '#ffd56b');
      hop = Math.max(hop, 0.6);
      feel('happy', 1.6);
      for (let i = 0; i < 5; i++) star();
      rise(wheel, was, strengthOf(r));
      redraw();
      info.classList.remove('got');
      void info.offsetWidth;
      info.classList.add('got');
    }
    const first = slot;
    slot = '';
    open(first);
    return { node: [box, shelf, name, info, act], first: heads[FIT.indexOf(first)], end: undo };
  }
  /** the trail of that paint runs round the Lil Ripper. null: none */
  function demo(q) {
    wake = q && q.trail !== 'none' ? q : null;
    if (!wake) return void run?.clear();
    const { x, y, z } = app.square,
      floor = y + bench.mat + 0.004;
    run ||= trail(app.scene, { cam: app.cam, scale: 0.5, floor });
    run.set(q.trail, q.a, q.b);
    foot.set(x, floor, z);
  }
  /** its paint, and the five things that are only for the eye. dress: what it has on now, or only tries */
  function colours() {
    const dress = (q) => {
      m.set({ ...r, paint: q || r.paint });
      m.land?.(0.35);
    };
    let p = null;
    p = wardrobe({
      app,
      S,
      paint: r.paint,
      slot: look,
      onChange(q) {
        S.paint(r.id, q);
        r = S.data.rippers.find((k) => k.id === r.id);
        dress();
        if (p?.slot === 'trail') demo(r.paint);
        feel('happy', 0.7);
      },
      onTry(q, s) {
        dress(q);
        // a trail is only seen when something runs: it goes round on the table while one looks for one
        demo(s === 'trail' || (p?.slot === 'trail' && !q) ? q || r.paint : null);
      },
      onOpen: (s) => demo(s === 'trail' ? r.paint : null),
    });
    return { node: p.root, first: p.first, alt: p.surprise, end: () => ((look = p.slot), p.end(), demo(null)) };
  }
  function naming() {
    const box = el('input', { type: 'text', maxLength: 16, value: r.name, 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }), // prettier-ignore
      warn = el('p.trouble', { role: 'alert', hidden: true }, 'Pick another name.'),
      ok = btn('Done', () => {
        if (isOffensiveName(box.value)) {
          warn.hidden = false;
          ok.disabled = true;
          return play('deny');
        }
        const n = S.rename(r.id, box.value);
        r = S.data.rippers.find((k) => k.id === r.id);
        box.value = n || r.name;
        warn.hidden = true;
        play('name');
        feel('happy');
        say(r.name + '!');
        title();
      }, '.hot'); // prettier-ignore
    box.oninput = () => {
      const bad = isOffensiveName(box.value);
      warn.hidden = !bad;
      ok.disabled = bad || !box.value.trim();
    };
    box.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isOffensiveName(box.value)) return (warn.hidden = false), (ok.disabled = true), play('deny');
        if (!ok.disabled) ok.click();
      }
    };
    const all = (core().names || []).slice(0, 6);
    return { node: [box, warn, el('div.chips', {}, all.map((n) => btn(n, () => ((box.value = n), box.oninput(), play('tick'))))), el('div.go', {}, ok)], first: box }; // prettier-ignore
  }
  const TABS = [
    ['parts', 'Parts', parts],
    ['paint', 'Paint', colours],
    ['name', 'Name', naming],
  ];
  let page = null;
  function show(id, focus) {
    page?.end?.();
    tab = id;
    const bar = el('div.btabs', { role: 'tablist' }, TABS.map(([k, n]) => btn(n, () => k !== tab && (play('tick'), show(k, 'tab')), '', { role: 'tab', 'aria-selected': String(k === id) }))); // prettier-ignore
    page = TABS.find(([k]) => k === id)[2]();
    panel.className = 'panel t-' + id;
    panel.replaceChildren(bar, ...page.node);
    P.on = { page: (n) => (show(TABS[(TABS.findIndex(([k]) => k === tab) + n + 3) % 3][0], 'in'), play('tick'), true), turn: (a) => ((turn += a), (idle = 0)), alt: () => (page.alt || start)() }; // prettier-ignore
    if (focus === 'tab') P.focus(bar.children[TABS.findIndex(([k]) => k === id)]);
    else if (focus) P.focus(page.first);
  }

  // ---- polishing, by hand
  function start() {
    if (rub >= 0 || !S.canCare?.(r.id)) return;
    page?.end?.();
    rub = 0;
    play('polish');
    P.root.classList.add('rubbing');
    C.set(app.square.x + 0.05, app.square.y + bench.mat + 0.11, app.square.z + 0.15);
    const bar = el('div.shine', { role: 'progressbar', 'aria-label': 'Polish' }, el('i')),
      pad = el('button.rubpad.bare', { type: 'button', 'aria-label': 'Polish' });
    pad.onclick = (e) => e.detail === 0 && work(0.07);
    const node = el('div.pg.over', {}, pad, bar);
    P.open(node, {
      focus: pad,
      back: stop,
      on: {
        move: (x, y) => ((C.x = app.square.x + clamp(C.x - app.square.x + x * 0.12, -0.13, 0.13)), (C.z = app.square.z + clamp(C.z - app.square.z + y * 0.12, 0.1, 0.19)), work(0.07), true), // prettier-ignore
        turn: (a) => work(Math.abs(a) * 0.25),
      },
    });
    P.bar = bar;
    let last = null;
    node.onpointermove = (e) => {
      if (e.pointerType !== 'mouse' && !e.pressure) return;
      ray.setFromCamera(mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), app.cam);
      flat.constant = -(app.square.y + bench.mat + 0.11);
      if (ray.ray.intersectPlane(flat, V)) C.set(clamp(V.x, app.square.x - 0.45, app.square.x + 0.45), V.y + 0.03, clamp(V.z, app.square.z - 0.25, app.square.z + 0.35)); // prettier-ignore
      const on = Math.hypot(C.x - app.square.x, C.z - app.square.z) < 0.2;
      if (last && on) work(Math.hypot(e.clientX - last[0], e.clientY - last[1]) / innerHeight / RUB);
      last = [e.clientX, e.clientY];
    };
  }
  let sang = 0;
  function work(k) {
    if (rub < 0 || !k) return;
    const was = rub;
    rub = Math.min(1, rub + Math.min(0.09, k));
    P.bar.firstChild.style.width = rub * 100 + '%';
    feel('happy', 0.5);
    if (Math.floor(rub * 12) > Math.floor(was * 12)) star();
    if (Math.floor(rub * 4) > sang) {
      sang = Math.floor(rub * 4);
      play('polish');
      if (sang < 4) say(core().lines?.polished?.[sang - 1], 1.5);
    }
    if (rub >= 1) done();
  }
  function done() {
    const got = S.care(r.id);
    r = S.data.rippers.find((k) => k.id === r.id);
    title(); // first: it takes the button away, and stop() then finds another place for the focus
    stop();
    m.flash?.(0.24, '#fff6e0');
    hop = 1;
    for (let i = 0; i < 6; i++) star();
    feel('happy', 2.6);
    head.classList.add('grew');
    setTimeout(() => head.classList.remove('grew'), 900);
    play(got?.bond?.opened ? 'open' : 'coin');
    say(got?.total ? `${got.dream ? 'Dream come true!' : 'Well done!'} +${got.total} coins` : got?.bond?.opened ? any(core().lines?.bond) : any(core().lines?.happy), 3);
  }
  function stop() {
    if (rub < 0) return;
    rub = -1;
    sang = 0;
    P.root.classList.remove('rubbing');
    P.close();
    if (tab === 'parts') show('parts');
    if (polish.hidden) P.focus(page.first);
  }
  /** a small star where it shines */
  function star() {
    const s = stars.find((q) => q.t <= 0);
    if (!s) return;
    const a = Math.random() * 6.3;
    s.t = 0.55;
    s.n.position.set(
      app.square.x + Math.cos(a) * 0.15,
      app.square.y + bench.mat + 0.08 + Math.random() * 0.12,
      app.square.z + Math.sin(a) * 0.15,
    );
  }
  const at = (e) => mouse.set(e.clientX, e.clientY);

  return {
    enter(o = {}) {
      S = save();
      r = S.data.rippers.find((q) => q.id === (o.id || S.data.active)) || S.data.rippers[0];
      if (!r) return app.go('start');
      back = o.back || [o.from || 'hub', { door: 'box', id: r.id }];
      if (o.slot) isLook(o.slot) ? ((look = o.slot), (o.tab = 'paint')) : (slot = o.slot);
      P = shell(app, 'bench', { back: () => app.go(...back) });
      const [p, l, f, sh] = tall() ? TALL : VIEW;
      P.eye.to(p, l, f, true, sh);
      const q = app.square;
      // in the tray: what you own and it does not wear
      const spare = ['crown', 'weight', 'tip'].flatMap((k) => WORN[k].filter((p) => p.id !== r[k] && (S.owned?.(k, p.id) || 0) > 0).slice(0, 2).map((p) => partMesh(app.R, k, p.id))); // prettier-ignore
      spare.splice(4).forEach((g) => g.userData.dispose?.());
      bench = makeBench(spare);
      bench.root.position.set(q.x, q.y, q.z);
      cloth = makeCloth();
      cloth.fold(1);
      app.scene.add(bench.root, cloth.root);
      m = new RipperMesh(app.R, r);
      app.scene.add(m.root);
      marks = studs(app.R);
      for (const s of ['crown', 'weight', 'tip']) marks.put(m.parts?.[s], s, S.step(s, r[s]).level);
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2,
          k = i % 2 ? 0.0045 : 0.021;
        pts.push(new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k));
      }
      const geo = new THREE.ShapeGeometry(new THREE.Shape(pts)),
        mat = new THREE.MeshBasicMaterial({ color: app.R.ink('#fff6e0'), fog: false });
      for (let i = 0; i < 14; i++) {
        const n = new THREE.Mesh(geo, mat);
        n.visible = false;
        app.scene.add(n);
        stars.push({ n, t: 0 });
      }
      head = el('div.idea');
      bubble = el('p.says', { role: 'status' }, el('span'));
      polish = btn('Polish', start, '.rubit');
      panel = el('div.panel');
      const glass = el('div.glass', {
        onpointerdown(e) {
          drag = { x: e.clientX, far: 0 };
          this.setPointerCapture(e.pointerId);
        },
        onpointermove(e) {
          at(e);
          if (!drag) return;
          turn += (e.clientX - drag.x) * 0.011;
          drag.far += Math.abs(e.clientX - drag.x);
          drag.x = e.clientX;
          idle = 0;
        },
        onpointerup() {
          // a poke
          if (drag && drag.far < 6 && !hop)
            (hop = 1), feel('happy', 1), play('tick'), say(any(core().lines?.[since()]), 2);
          drag = null;
        },
        onpointercancel: () => (drag = null),
      });
      mouse.set(innerWidth * 0.3, innerHeight * 0.6);
      P.root.classList.add('make');
      P.root.append(glass, head, polish, panel, bubble);
      P.root.addEventListener('pointermove', at);
      title();
      P.tips = [['Q E', 'LB RB', 'Tabs']];
      show(o.tab || 'parts', 'in');
      feel({ happy: 'happy', lost: 'sleepy', hungry: 'fierce' }[since()], 2.2);

      if (o.rub) start();
    },
    update(dt) {
      if (!m) return;
      t += dt;
      idle += dt;
      const q = app.square,
        base = q.y + bench.mat;
      hop = Math.max(0, hop - dt * 2.6);
      let y = Math.sin(Math.min(1, hop) * Math.PI) * 0.055 * (calm() ? 0 : 1);
      // the swap: under it things come from below, so it lifts for them
      if (pop) {
        const k = (pop.t += dt / 0.3),
          low = pop.s !== 'crown',
          way = low ? -1 : 1;
        if (low) y += Math.sin(clamp(k) * Math.PI) * 0.09;
        const o = pop.old;
        o.position.set(k * 0.3, way * Math.sin(clamp(k * 1.3) * Math.PI * 0.5) * (low ? 0.05 : 0.13), k * 0.05);
        o.scale.setScalar(Math.max(0.001, 1 - k * k));
        const u = clamp(k * 1.25 - 0.25);
        pop.mesh.position.y = way * (low ? 0.07 : 0.15) * (1 - u * u);
        if (k >= 1) {
          pop.mesh.position.set(0, 0, 0);
          o.removeFromParent();
          pop = null;
          m.land?.(0.55);
        }
      }
      // the part that has just got better swells for a moment
      if (puff) {
        puff.t += dt / 0.32;
        puff.m.scale.setScalar(1 + (calm() ? 0 : 0.2 * Math.sin(clamp(puff.t) * Math.PI)));
        if (puff.t >= 1) puff = null;
      }
      marks.update(dt);
      m.root.position.set(q.x, base + y, q.z);
      if (idle > 3.5 && !calm() && rub < 0) turn = damp(turn, Math.sin(t * 0.5) * 0.35, 1.5, dt);
      m.pose({ angle: turn, spin: 0 });
      if (wake) run.demo(dt, foot, 0.24);
      if (moodT > 0 && (moodT -= dt) <= 0) mood = '';
      m.mood?.(mood);
      const h = app.R.project(V.set(q.x, base + 0.17 + y, q.z)),
        hx = h.x * innerWidth,
        hy = h.y * innerHeight;
      m.look?.(clamp(((mouse.x - hx) / innerWidth) * 3, -1, 1), clamp(((hy - mouse.y) / innerHeight) * 3, -1, 1));
      // left alone it lives its own life. While it is polished, poked or turned it is all yours. A new part it looks at (glance)
      m.idle(!calm() && rub < 0 && !hop && !drag && !mood);
      m.update(dt);
      if (sayT > 0 && (sayT -= dt) <= 0) bubble.classList.remove('in');
      bubble.style.transform = `translate(${Math.min(hx + innerHeight * 0.14, innerWidth - wide - 8).toFixed(1)}px,${(hy + innerHeight * 0.03).toFixed(1)}px)`;
      // the cloth: in the hand while you polish, else beside it
      const c = cloth.root.position,
        k = 1 - Math.exp(-dt * (rub >= 0 ? 22 : 9));
      if (rub >= 0) V.copy(C);
      else V.set(q.x + 0.3, q.y + bench.top, q.z + (cord ? -0.12 : 0.12));
      c.lerp(V, idle === 0 && t < 0.1 ? 1 : k);
      cloth.fold(rub >= 0 ? 0 : 1, t);
      for (const s of stars) {
        s.n.visible = s.t > 0;
        if (s.t <= 0) continue;
        s.t -= dt;
        s.n.quaternion.copy(app.cam.quaternion);
        s.n.scale.setScalar(Math.max(0.01, Math.sin((s.t / 0.55) * Math.PI) * 1.3));
      }
    },
    leave() {
      page?.end?.();
      page = wake = null;
      marks?.dispose();
      marks = puff = null;
      run?.dispose();
      run = null;
      P?.leave();
      m?.dispose();
      bench?.dispose();
      cloth?.dispose();
      cord?.userData.dispose?.();
      cord?.removeFromParent();
      stars[0]?.n.geometry.dispose();
      stars[0]?.n.material.dispose();
      stars.forEach((s) => s.n.removeFromParent());
      stars.length = 0;
      m = cord = pop = null;
      rub = -1;
    },
  };
};
