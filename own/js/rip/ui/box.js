// Every Lil Ripper you own, in its box: foam with a place for each, stickers in the lid for what you have done, room for more.
import { THREE } from '../../render.js';
import { el, btn, bond, headline } from './parts.js';
import { shell, tall, calm } from './shell.js';
import { Booth } from './people.js';
import { makeCase, COLS, ROWS } from './things.js';
import { COLOURS, lookList } from './logic.js';
import { ACHIEVEMENTS, RipperMesh, part, play, save, strengthOf } from './deps.js';
import { gauge, might } from './strength.js';
import { BOND, STICKERS, bondLevel } from '../words.js';
import { damp } from '../../util.js';

const PER = COLS * ROWS,
  VIEW = [[0, 1.62, 2.0], [0, 0.3, -0.12], 38, [-0.4, 0]],
  TALL = [[0, 2.35, 2.75], [0, -0.5, 0], 56, [0, 0]]; // prettier-ignore
/** what a core can do, in the order it opens: [kind, move, bond level that opens it] */
export const moves = (core) => {
  const c = part('core', core);
  return [
    ['Special', c.special, 1],
    ['Trait', c.trait, 2],
    ['Full special', c.signature, 3],
  ];
};
export const moveList = (r) => {
  const l = bondLevel(r.bond);
  return el('ul.moves', {}, moves(r.core).map(([kind, m, at]) => el('li' + (l >= at ? '' : '.shut'), {}, el('b', {}, m?.name || kind), el('span', {}, l >= at ? m?.line || '' : BOND[at].name)))); // prettier-ignore
};
export const dreamLine = (r) => {
  const d = save().dream?.(r.id);
  return d && el('p.dream' + (d.done ? '.done' : ''), {}, el('b', {}, 'Dream'), ' ', d.line, d.need > 1 && !d.done ? el('i', {}, ` ${d.n}/${d.need}`) : ''); // prettier-ignore
};

export default (app) => {
  let P,
    booth,
    kase,
    S,
    list,
    tray = 0,
    trays = 1,
    at = -1,
    t = 0,
    wells = [],
    host,
    sheet,
    back; // [screen, opts]: the page that opened it. Without one you walk on
  const V = new THREE.Vector3(),
    W = new THREE.Vector3(),
    OUT = new THREE.Vector3();
  let dirty = true,
    pw = 0,
    ph = 0,
    pcx = NaN,
    pcy = NaN,
    pcz = NaN,
    pqx = NaN,
    pqy = NaN,
    pqz = NaN,
    pqw = NaN,
    pfov = NaN,
    pasp = NaN;
  const empty = () => wells.forEach((w) => w.m?.dispose());
  function fill(n, i = 0) {
    empty();
    tray = (n + trays) % trays;
    at = -1;
    const d = S.data;
    wells = kase.wells.map((p, k) => {
      const r = list[tray * PER + k],
        w = { p, r, up: 0, spin: 0, a: 0.35 + Math.sin(k * 5) * 0.3 };
      if (r) {
        w.m = new RipperMesh(app.R, r);
        kase.root.add(w.m.root);
      }
      w.b = el('button.well.bare' + (r?.id === d.active ? '.on' : ''), {
        type: 'button',
        'aria-label': r ? r.name : 'Empty',
      });
      if (r) w.b.append(might(strengthOf(r)));
      w.b.onfocus = w.b.onpointerenter = () => look(k);
      w.b.onclick = () => (
        look(k), r ? P.focus(sheet.querySelector('button')) : list.length ? shop() : app.go('start')
      );
      return w;
    });
    host.replaceChildren(...wells.map((w) => w.b));
    place();
    look(i, true);
    return wells[i].b;
  }
  const shop = () => app.go('shop', { back: ['box', { back }] });
  function look(k, quiet) {
    if (k === at) return;
    at = k;
    if (!quiet) play('tick');
    const r = wells[k].r;
    wells.forEach((w, i) => w.b.setAttribute('aria-current', String(i === k)));
    booth.tint(r?.paint.a || '#7a74b8');
    if (!r) {
      sheet.replaceChildren(
        el('h2.long', {}, 'Room'),
        el(
          'div.go',
          {},
          list.length
            ? btn('Shop', () => (play('pick'), shop()), '.hot')
            : btn('Start', () => (play('pick'), app.go('start')), '.hot'),
        ),
      );
      return;
    }
    const on = r.id === S.data.active,
      use = btn(on ? 'Equipped' : 'Equip', () => {
        if (r.id === S.data.active) return;
        S.use ? S.use(r.id) : ((S.data.active = r.id), S.touch());
        play('equip');
        wells[k].spin = 1.4;
        wells.forEach((w) => w.b.classList.toggle('on', w.r?.id === r.id));
        use.textContent = 'Equipped';
        use.disabled = true;
        P.focus(bench);
      }),
      bench = btn('Bench', () => (play('pick'), app.go('bench', { id: r.id, back: ['box', { id: r.id, back }] })), '.hot');
    use.disabled = on;
    sheet.replaceChildren(
      headline(r.name),
      el('div.line', {}, bond(r.bond), (r.wins || r.losses) ? el('span.record', { 'aria-label': `${r.wins} won, ${r.losses} lost` }, el('b', {}, `${r.wins}/${r.wins + r.losses}`), ' won') : ''), // prettier-ignore
      gauge(r),
      moveList(r),
      dreamLine(r) || '',
      el('div.go', {}, bench, use),
    );
  }
  /** the buttons lie exactly over the places in the foam */
  function place() {
    const c = app.cam;
    dirty = false;
    pw = innerWidth;
    ph = innerHeight;
    pcx = c.position.x;
    pcy = c.position.y;
    pcz = c.position.z;
    pqx = c.quaternion.x;
    pqy = c.quaternion.y;
    pqz = c.quaternion.z;
    pqw = c.quaternion.w;
    pfov = c.fov;
    pasp = c.aspect;
    const s = kase.root.position;
    for (const { p, b } of wells) {
      const q = app.R.project(
          V.copy(p)
            .add(s)
            .setY(s.y + kase.top + 0.05),
          OUT,
        ),
        x = q.x,
        y = q.y,
        e = app.R.project(W.copy(p).add(s).setY(s.y + kase.top + 0.05).setX(s.x + p.x + 0.165), OUT), // prettier-ignore
        r = Math.abs(e.x - x) * pw;
      b.style.cssText = `left:${(x * pw).toFixed(1)}px;top:${(y * ph).toFixed(1)}px;width:${(r * 2).toFixed(1)}px;height:${(r * 1.7).toFixed(1)}px`;
    }
  }
  return {
    enter({ id, back: to } = {}) {
      back = to;
      S = save();
      list = [...S.data.rippers];
      trays = Math.max(1, Math.ceil((list.length + 1) / PER));
      P = shell(app, 'box', { back: () => app.go(...(back || ['hub', { door: 'box' }])) });
      booth = new Booth(app);
      const got = Object.keys(S.data.achievements || {}),
        // none of those that are still a secret; the crests of the Riplords that were beaten come after them
        ids = lookList('sticker').filter((q) => q.id !== 'none' && !q.secret && !q.given).map((q) => q.id), // prettier-ignore
        crests = STICKERS.filter((q) => q.startsWith('crest') && S.owned('sticker', q));
      // the first sticker is that of your first Lil Ripper, the others are for what you have done
      const own = list[0]?.paint,
        sticker = (a) => {
          const n = Math.max(0, ACHIEVEMENTS.findIndex((q) => q.id === a)); // prettier-ignore
          return { id: ids[n % ids.length], colour: COLOURS[(n * 3) % 10] };
        };
      kase = makeCase([...(own ? [{ id: own.sticker === 'none' ? 'star' : own.sticker, colour: own.a }] : []), ...got.map(sticker), ...crests.map((q, i) => ({ id: q, colour: COLOURS[(i * 3 + 1) % 10] }))]); // prettier-ignore
      kase.root.position.set(app.square.x, app.square.y, app.square.z);
      app.scene.add(kase.root);
      host = el('div.wells');
      sheet = el('div.panel');
      const flip = (n) => (play('tick'), P.focus(fill(tray + n)), (count.textContent = `${tray + 1}/${trays}`), true),
        count = el('b', {}, `1/${trays}`);
      P.root.append(host, sheet, trays > 1 ? el('div.trays', {}, btn('‹', () => flip(-1), '', { 'aria-label': 'Before' }), count, btn('›', () => flip(1), '', { 'aria-label': 'Next' })) : ''); // prettier-ignore
      P.root.classList.add('make');
      if (trays > 1) P.on = { page: flip };
      const [p, l, f, sh] = tall() ? TALL : VIEW;
      P.eye.to(p, l, f, true, sh);
      const n = Math.max(0, list.findIndex((r) => r.id === (id || S.data.active))); // prettier-ignore
      const b = fill(Math.floor(n / PER), n % PER);
      count.textContent = `${tray + 1}/${trays}`;
      booth.tint(list[n]?.paint.a || '#7a74b8', true);
      P.start(b);
    },
    update(dt) {
      if (!kase) return;
      t += dt;
      booth.update(dt);
      wells.forEach((w, i) => {
        if (!w.m) return;
        const on = i === at;
        w.up = damp(w.up, on ? 1 : 0, on ? 9 : 14, dt);
        w.spin = Math.max(0, w.spin - dt);
        w.a = damp(w.a, w.spin ? w.a + 9 : on && !calm() ? 0.25 + Math.sin(t * 0.9) * 0.45 : 0.3, 4, dt);
        w.m.root.position.copy(w.p);
        w.m.root.position.y += w.up * 0.13 + (on && !calm() ? Math.sin(t * 2.2) * 0.006 : 0);
        w.m.root.rotation.x = w.up * 0.42; // it leans back, so you see its face from above
        w.m.mood(on ? '' : 'sleepy');
        w.m.idle(on && !calm());
        w.m.pose({ angle: w.a, spin: 0 });
        w.m.update(dt);
      });
      const c = app.cam;
      if (
        dirty ||
        pw !== innerWidth ||
        ph !== innerHeight ||
        pcx !== c.position.x ||
        pcy !== c.position.y ||
        pcz !== c.position.z ||
        pqx !== c.quaternion.x ||
        pqy !== c.quaternion.y ||
        pqz !== c.quaternion.z ||
        pqw !== c.quaternion.w ||
        pfov !== c.fov ||
        pasp !== c.aspect
      )
        place();
    },
    leave() {
      P?.leave();
      empty();
      kase?.dispose();
      booth?.dispose();
    },
  };
};
