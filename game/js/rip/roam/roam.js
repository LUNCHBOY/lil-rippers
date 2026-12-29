// Walking about: the player's own body in whatever place app.visit gives, with the engine's movement and camera, the one hint, doors and pause.
//
//   app.go('roam', { at: 'alley', door })      in front of that door, looking out of it
//   app.go('roam', { at, stand: { x, y, z, yaw } })     exactly there (after a battle)
//   app.go('roam')                                      where you last were: in front of the door you went through, or exactly where you stood
//   app.go('roam', { door })                            the same: what the other screens say when they are left. The door counts only when you
//                                                       have not been anywhere yet. Nobody is moved because of a page they looked at
//   app.go('roam', { at, beside: { x, y, z, yaw } })     next to somebody, facing them (net: mates.js)
//   app.screen.me   { x, y, z, yaw, vx, vz, move, person, way }     you, small and plain. Walker (walker.js) draws one of these
//
// body.js the simulation of you    view.js the camera    hands.js keys, mouse, controller, thumbs    near.js what is meant (maths)
// walker.js draws anybody who walks    wipe.js between two places
// hint.js the hint    note.js coins and who is active, when they changed    buddy.js your Lil Ripper on the belt    ground.js steps and dust
// secrets/ what is hidden in a place, its small games and what one rides on. One of those may take the hands: screen.take(hold), screen.free(hold),
//          and something that carries you: screen.mount(ride). A hold has { hands(a) -> true: stand still, press(what) -> true: mine, hint(), end() }
// Pause is the ui agent's menu over the picture (ui/menu.js): battle, cup, box, shop, online, settings
import { personOf } from '../../cast/index.js';
import { el } from '../../ui/el.js';
import { BTN } from '../../sim/input.js';
import { MOVE } from '../../sim/state.js';
import { canUp } from '../../sim/mover.js';
import { angleDiff } from '../../util.js';
import { save, play } from '../ui/deps.js';
import { CITIES } from '../screens.js';
import { dress } from '../ui/shell.js';
import { beside as foe } from '../ui/strength.js';
import { openMenu } from '../ui/menu.js';
import { Body } from './body.js';
import { View } from './view.js';
import { Hands } from './hands.js';
import { Hint } from './hint.js';
import { Buddy } from './buddy.js';
import { Note } from './note.js';
import { Ground } from './ground.js';
import { awake, fit, meant, KEEP, WANTED, before, openView, whereTo } from './near.js';
import { wipe } from './wipe.js';
import { keep, rooms, warm } from './ahead.js';
import { Turning } from './mine.js';
import * as mates from './mates.js';
import { current, onsay } from '../net/screen.js';
/** what a door says. A door may bring its own `name` */
const WORDS = {
    shop: 'Shop',
    home: 'Home',
    cup: 'Cup',
    online: 'Ranked & rooms',
    alley: 'Out',
    bench: 'Bench',
    box: 'Box',
    leave: 'Leave',
  },
  /** the colour of the stroke that takes you there */
  COLOUR = {
    shop: '#f2552c',
    home: '#ffd56b',
    cup: '#3f4bd1',
    online: '#8fe3cf',
    alley: '#ff7a59',
    bench: '#8fe3cf',
    box: '#e8447a',
  };
/** the list of friends is ui's */
const openFriends = () => import('../ui/friends.js').then((m) => m.openFriends).catch(() => null);
/** where you were, for as long as the page is open. stand: { x, y, z, yaw, view: [yaw, pitch] } */
export const last = { at: null, door: null, stand: null };
/** the places whose paints and people are ready */
const seen = new WeakSet();
export default (app) => {
  let S = null,
    dead = false,
    opened = false, // the stroke we came under is off the picture, or on its way. Until then it is ours; a later one belongs to whoever put it there
    doing = '', // '' walking, 'going' through a door, 'menu' lies over it, 'out': you look at your Lil Ripper, 'off' to a battle
    wanted = null, // what the hint is about: { kind: 'door' | 'touch' | 'folk' | 'mate', id, words, it }
    shy = null, // the door you have just come out of: it keeps quiet until you leave it or turn round to it
    walked = 0,
    idle = 0,
    still = 0,
    tip = '';
  const out = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 },
    offer = { kind: '', id: '', words: '', it: null, act: '' };
  const screen = {
    get me() {
      return S?.body.me;
    },
    get body() {
      return S?.body;
    },
    get view() {
      return S?.view;
    },
    get folk() {
      return S?.folk;
    },
    /** [[id, door], ..] the ones that lead somewhere */
    get doors() {
      return S?.doors;
    },
    /** the small helpers, for whoever measures */
    get parts() {
      return S;
    },
    get layer() {
      return S?.layer;
    },
    get town() {
      return S?.town;
    },
    /** a game or a course begins: from now on it is asked first. Whatever was on is over */
    take(h) {
      if (!S || S.hold === h) return;
      const was = S.hold;
      S.hold = h;
      was?.end();
      S.hint.show(null);
      S.hands.fresh();
    },
    free(h) {
      if (!S || S.hold !== h) return;
      S.hold = null;
      idle = 0;
      S.hands.fresh();
    },
    /** something carries you, or (null, it) no longer */
    mount(r, old) {
      if (!S || (!r && old && S.ride !== old)) return;
      const was = S.ride;
      S.ride = r;
      if (r && was && was !== r) was.alight(true);
      S.hint.show(null);
      S.hands.fresh();
      idle = 0;
    },
    /** scenes may put a function here that says what the hands do */
    steer: null,
    get near() {
      return wanted;
    },
    async enter(o = {}) {
      try {
        await screen.come(o);
      } catch (e) {
        // what went wrong is written on the page: it must not be painted over
        if (!dead) wipe.gone();
        throw e;
      }
    },
    async come(o) {
      const data = save().data;
      if (!save().active?.()) return app.go('start');
      wipe.with = () => {
        const r = save().active?.();
        return r ? Turning.of(app, r).card() : null;
      };
      dress();
      if (!wipe.on && !app.hold) await wipe.shut(app);
      else wipe.cover();
      if (dead) return;
      // a door that is only named by the page you come from does not move you
      const came = o.at || !last.at ? o.door : null,
        at = whereTo(o, last);
      if (app.place?.name !== at)
        try {
          await app.visit(at, o.spot);
        } catch (e) {
          if (at === 'home') throw e;
          console.warn(`${at}:`, e.message);
          await app.visit('home');
        }
      if (dead) return;
      const place = app.place;
      // in a friend's city without a ticket of your own: you may look at everything, and nothing is written down
      place.guest = CITIES.includes(place.name) && !!mates.closed?.(app, place.name);
      if (place.secrets) place.secrets.sleep = place.guest;
      const fresh = !seen.has(place),
        same = last.at === place.name,
        layer = el('div.roam'),
        learned = (data.settings.learned ||= {}),
        person = personOf(data.who);
      app.ui.replaceChildren(layer);
      keep(app.R);
      // unseen until everything is there, or the pictures under the stroke ask for one shader after the other
      place.group.visible = !fresh;
      const body = new Body(app, person),
        view = new View(app),
        hint = new Hint(layer, learned, press),
        doors = Object.entries(place.doors || {}).filter(([, d]) => d.go);
      S = {
        body,
        view,
        hint,
        doors,
        place,
        layer,
        name: save().active().name,
        folk: null,
        solid: [],
      };
      // whoever battles: how strong they are, beside how strong you are
      hint.beside = (id) => {
        const p = S?.folk?.of?.(id);
        return foe(app, p ? S.folk.seat(p) : place.seat?.(id));
      };
      S.hands = new Hands(app, { view, press, layer });
      S.buddy = new Buddy(app, body, view, save().active());
      S.ground = new Ground(app, body, S.hands);
      S.note = new Note(app, layer, save());
      // in a room with friends: they walk about here too
      if (current()) {
        S.mates = new mates.Mates(app, place, layer, current(), { me: body.me });
        S.mates.onnew = (person) => S?.folk?.without?.(person);
        onsay((text) => S?.mates?.say(text));
      }
      // where you stand
      const id = came || (!o.stand && same ? last.door : null),
        door = doors.find(([k]) => k === id)?.[1],
        spot =
          (o.beside && mates.beside?.(app, o.beside)) ||
          o.stand ||
          (door && before(door)) ||
          (same && last.stand) ||
          place.spawn ||
          place.spots.main;
      body.put(spot.x, spot.y ?? app.phys.ground(spot.x, 1.5, spot.z, 0, 'crew'), spot.z, spot.yaw || 0);
      if (door) shy = id;
      // exactly where you stood: then the picture is the one you left, too
      const was = same && last.stand,
        kept = was && Math.hypot(spot.x - was.x, spot.z - was.z) < 0.05 && was.view;
      last.at = place.name;
      last.door = last.stand = null;
      const me = body.me;
      if (kept) [view.yaw, view.pitch] = kept;
      else view.yaw = openView(me.yaw, (a) => app.phys.ray(me.x, me.y + 1.2, me.z, Math.sin(a), 0, Math.cos(a), 12, 0, 0.1, 'view')); // prettier-ignore
      app.focus.visible = true;
      place.secrets?.enter(screen);
      if ((CITIES.includes(place.name) || place.name === 'alley') && !place.guest)
        import('../tour/town.js')
          .then((m) => {
            if (!dead) S.town = m.join(app, screen, o);
          })
          .catch((e) => console.warn('no tour yet:', e.message));
      const people = import('../folk/folk.js')
        .then((m) => {
          if (dead || (view.house && !place.folk)) return;
          S.folk = new (m.default || m.Folk)(app, place, { me });
          for (const q of S.mates?.by.values() || []) if (q.w) S.folk.without(q.w.who);
        })
        .catch((e) => console.warn('no folk yet:', e.message));
      screen.update(1e-3);
      if (fresh) {
        await first(people);
        if (dead) return;
        seen.add(place);
      }
      S.buddy.rehearse(true);
      S.first = 3;
      if (!fresh && navigator.userActivation?.isActive) S.hands.lock();
      opened = true;
      wipe.open(app);
      // the first time at home, a moment after the stroke has gone. Scenes hold the clock: there only when it is asked for
      S.hello = place.name === 'home' && (o.welcome || due()) ? 0.7 : 0;
      // whoever is out of the house has found the front door
      if (place.name !== 'home' && learned.door === 0) (learned.door = 1), save().touch?.();
    },
    update(dt) {
      if (!S || !(dt > 0)) return;
      const { body, view, hands, place, folk } = S,
        me = body.me,
        h = screen.steer?.(dt) || hands.read(dt);
      out.b = h.b;
      out.mx = h.mx;
      out.mz = h.mz;
      out.yaw = view.yaw;
      out.pitch = view.pitch;
      const { hold, ride } = S,
        a = hold || ride ? hands.tell(h) : null;
      if (hold?.hands(a)) out.b = out.mx = out.mz = 0;
      // in water one wades: the place says how well one gets on there
      const wade = !ride && place.wade?.(me.x, me.z, me.y);
      if (wade < 1) {
        out.mx *= wade;
        out.mz *= wade;
        if (wade < 0.7) out.b &= ~BTN.SPRINT;
      }
      if (doing === 'going') steer(S.to);
      if (doing === 'out' && (h.mx || h.mz || h.b & BTN.JUMP)) S.buddy.away();
      if (doing === 'out') {
        out.b = out.mx = out.mz = 0;
        if (!S.buddy.out) doing = '';
      }
      if (S.aside && (h.mx || h.mz || h.b & BTN.JUMP)) {
        S.aside.end(0.4);
        S.aside = null;
      }
      if (S.first && !--S.first) S.buddy.rehearse(false);
      // the pictures for the stroke, when they are missing: one now and then, while you stand still
      if (!h.mx && !h.mz && body.p.mode === MOVE.GROUND && Math.hypot(me.vx, me.vz) < 0.1 && ++still % 12 === 0) Turning.of(app, save().active()).more(); // prettier-ignore
      if (doing !== 'menu') {
        body.solid = folk?.solid || S.solid;
        if (ride) ride.carry(dt, a, screen), hands.seen();
        else if (body.step(dt, out)) hands.seen();
        walked += Math.hypot(me.vx, me.vz) * dt;
      }
      place.update?.(dt, app.cam.position);
      try {
        folk?.update(dt, me);
      } catch (e) {
        // the walk goes on without them
        console.error(e);
        S.folk = null;
        if (wanted?.kind === 'folk') wanted = null;
      }
      if (!S.folk) S.solid.length = 0;
      S.mates?.update(dt, S.folk?.solid || S.solid);
      if (doing !== 'menu') place.secrets?.update(dt);
      if (!S) return; // a game may lead somewhere else
      if (doing !== 'menu') {
        S.buddy.update(dt);
        S.ground.update(dt);
        S.note.update(dt);
        view.follow(dt, body.a, body.p, S.buddy.toy.root);
        if (S.folk) view.others(S.folk.people, dt, me);
      }
      app.focus.position.copy(body.a.pos);
      if (doing) return void (doing === 'out' && S.hint.show(null));
      if (S.hello && !wipe.on && !S.hold && !S.ride && (S.hello -= dt) <= 0) return void welcome();
      S.town?.update(dt);
      if (S.hold || S.ride) {
        const q = S.hold?.hint() || (!S.hold && S.ride?.hint());
        wanted = null;
        if (q) S.hint.show(q[0], q[1], hands.device, '', true);
        else S.hint.show(null);
        return;
      }
      look();
      say(dt, h);
    },
    leave() {
      dead = true;
      // left while it was still being made
      if (app.place) app.place.group.visible = true;
      if (!opened) wipe.gone(); // still on the way in: nobody would open it. The next screen puts its own there after this
      if (!S) return;
      S.hold?.end();
      S.hold = null;
      S.place.secrets?.leave();
      const me = S.body.me;
      last.stand = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, view: [S.view.yaw, S.view.pitch] };
      const m = S.menu;
      S.menu = null;
      m?.close();
      S.town?.leave();
      S.mates?.dispose();
      onsay(null);
      S.buddy.dispose();
      S.ground.dispose();
      if (S.folk) S.view.shown(S.folk.people);
      S.folk?.leave();
      S.hands.dispose();
      S.view.dispose();
      S.body.dispose();
      S.layer.remove();
      S = null;
    },
  };
  /** nobody has been here yet: people and paints while the stroke still covers it, so that nothing has to be made while you run */
  async function first(people) {
    const { place, body, hands } = S;
    doing = 'wait';
    hands.live = false;
    const show = (on) => [place.group, S.folk?.root, body.a.root].forEach((q) => q && (q.visible = on));
    show(false);
    await people;
    if (dead) return;
    show(false);
    const { folk } = S,
      t = performance.now();
    while (folk?.wanted?.length && performance.now() - t < 2500) {
      // nothing moves here but the stroke, and that does without us
      for (const u = performance.now(); folk.wanted.length && performance.now() - u < 150; ) folk.arrive(body.me);
      await new Promise((ok) => setTimeout(ok));
      if (dead) return;
    }
    rooms(place);
    await warm(app, [place.group, folk?.root, body.a.root, S.ground.mesh]);
    if (dead) return;
    show(true);
    doing = '';
    hands.wake();
  }
  /** the way through a door: a step towards it by itself */
  function steer(d) {
    const me = S.body.me,
      a = Math.atan2(d.x - me.x, d.z - me.z);
    out.b = BTN.FACE;
    out.mx = 0;
    out.yaw = Math.hypot(d.x - me.x, d.z - me.z) > 0.3 ? a : d.yaw + Math.PI;
    out.mz =
      Math.hypot(d.x - me.x, d.z - me.z) > (d.thing ? 0.9 : 0.35) && Math.abs(angleDiff(me.yaw, a)) < 1 ? 0.38 : 0;
  }
  /** the one thing that is meant right now */
  function look() {
    const me = S.body.me,
      { place, folk } = S;
    let best = Infinity,
      kind = '';
    const is = (k, id) => wanted?.kind === k && wanted.id === id,
      take = (k, id, it, words, f) => {
        if (f >= best) return;
        best = f;
        kind = offer.kind = k;
        offer.id = id;
        offer.it = it;
        offer.words = words;
        offer.act = '';
      };
    for (const [id, d] of S.doors) {
      const f = fit(me, d.x, d.y || 0, d.z, d.r || 1.3, is('door', id));
      if (shy === id) {
        if (awake(me, d)) shy = null;
        else continue;
      }
      take('door', id, d, d.name || WORDS[id] || id, f);
    }
    // people beside each other: all of them are measured the same way, whoever they belong to, and only the one you look at is left
    let who = S.folk && folk.near(me, S.view.yaw, S.town?.wants),
      pal = S.mates?.near((x, y, z, r, was) => fit(me, x, y, z, r, was), wanted?.kind === 'mate' ? wanted.id : 0);
    const people = (k, id, p, r) => meant(me, S.view.yaw, p.x, p.z, r) - (is(k, id) ? KEEP : 0) - (S.town?.wants?.(id) ? WANTED : 0),
      friend = pal && !pal.calls && pal.act !== 'watch' && S.mates.by.get(pal.id)?.s;
    // a dog has no f: it gives way to anybody
    if (who && friend) people('mate', pal.id, friend, 1.9) < (who.f ?? Infinity) ? (who = null) : (pal = null);
    for (const t of place.touch || []) {
      let f = fit(me, t.x, t.y - 0.6, t.z, t.r || 1.1, is('touch', t.id)) + 0.1;
      if (t.foe) {
        const m = Math.abs(t.y - 0.6 - me.y) > 1 ? Infinity : people('touch', t.id, t, t.r);
        if (m === Infinity || (who && m >= (who.f ?? Infinity))) continue;
        who = null;
        f = Math.min(1.2, f); // looked at is enough, even with your back half turned
      }
      take('touch', t.id, t, t.words || '', f);
    }
    if (who) {
      // somebody who passes by does not take a door out of your hand. Whoever you are talking with stays the one you mean
      const them = folk.of?.(who.who),
        p = them?.s,
        // in a crowd one has to know who that is
        name = them?.me?.name,
        words = name ? `${who.words}${who.words === 'Talk' ? ' to' : ''} ${name}` : who.words,
        f =
          who.act === 'battle' || !p
            ? -0.3
            : Math.min(1.2, fit(me, p.x, p.y || 0, p.z, 1.6, is('folk', who.who)) + 0.25);
      take('folk', who.who, who, words, f);
      if (kind === 'folk') offer.act = who.act;
    }
    if (pal) {
      take('mate', pal.id, pal, pal.words, pal.f);
      if (kind === 'mate') offer.act = pal.wait ? 'wait' : pal.act || '';
    }
    wanted = kind ? offer : null;
  }
  /** the hint, or, when nothing is near and you seem to be waiting, one thing you have not done yet */
  function say(dt, h) {
    const { hint, hands, body } = S,
      moving = h.mx || h.mz;
    if (walked > 5 && !hint.known('run')) hint.used('run');
    if (h.b & BTN.JUMP && !S.jumped) hint.used('jump');
    S.jumped = !!(h.b & BTN.JUMP);
    // both hands are on an edge: only that counts
    const hang = body.p.mode === MOVE.HANG;
    if (S.hung && !hang) hint.used(body.p.mode === MOVE.MANTLE ? 'up' : 'let');
    S.hung = hang;
    if (hang) {
      idle = 0;
      return canUp(body.sim, body.p) ? hint.show('up', 'Up', hands.device) : hint.show('let', 'Let go', hands.device);
    }
    if (h.b & BTN.SPRINT && moving && body.p.mode === 0) hint.used('sprint');
    if (wanted)
      return void ((idle = 0),
      hint.show('use', wanted.words, hands.device, wanted.kind === 'folk' ? wanted.id : wanted.it?.foe, wanted.kind === 'touch'));
    idle += dt;
    const next = !hint.known('run') ? 'run' : hands.device !== 'pad' && hands.device !== 'touch' && !hands.locked && !hint.known('look') ? 'look' : !hint.known('jump') ? 'jump' : !hint.known('sprint') ? 'sprint' : walked > 30 && !hint.known('ripper') ? 'ripper' : ''; // prettier-ignore
    if (hands.locked) hint.used('look');
    if (next !== tip) (tip = next), (idle = Math.min(idle, 0));
    if (tip && idle > (tip === 'run' ? 0.8 : 2.5))
      hint.show(tip, { run: 'Run', look: 'Look', jump: 'Jump', sprint: 'Sprint', ripper: S.name }[tip], hands.device); // prettier-ignore
    else hint.show(null);
  }
  async function go(id, d) {
    doing = 'going';
    S.to = d;
    S.hint.show(null);
    play('open');
    last.door = id;
    const t0 = d.open && app.each((dt) => d.open(Math.min(1, (S.slid = (S.slid || 0) + dt / 0.32)))),
      [name, o] = d.go;
    let n = 0;
    await new Promise((ok) => {
      const stop = app.each((dt) => (n += dt) > (d.thing ? 0.06 : 0.1) && (stop(), ok()));
    });
    if (dead) return;
    await wipe.shut(app, COLOUR[id] || '#b9a5e8');
    if (dead) return;
    t0?.();
    await app.go(name, { ...o });
    d.open?.(0);
    wipe.open(app);
  }
  async function battle(id) {
    doing = 'off';
    S.hint.show(null);
    play('pick');
    await wipe.shut(app, '#f2552c');
    if (dead) return;
    await S.folk.battle(id);
    wipe.open(app);
  }
  /** seen from behind you hide whoever you talk to: the camera steps to the side with more room, until you move on */
  function beside(id) {
    const at = S.folk.of?.(id)?.s,
      { me, a } = S.body,
      { phys } = app;
    if (!at || S.aside?.alive) return;
    const x = (me.x + at.x) / 2,
      z = (me.z + at.z) / 2,
      y = me.y + 0.35 + 0.55 * Math.max(a.tall, 1.2),
      to = Math.atan2(at.x - me.x, at.z - me.z);
    let best = 0,
      yaw = 0;
    // still a little from behind you, so that the picture does not turn round
    for (const t of [Math.PI - 1.05, Math.PI + 1.05, Math.PI - 1.45, Math.PI + 1.45]) {
      const w = to + t,
        off = Math.abs(angleDiff(S.view.yaw + Math.PI, w)),
        d = Math.min(2.5, phys.ray(x, y, z, Math.sin(w), 0, Math.cos(w), 3, phys.now, 0.2, 'view')) - off * 0.35;
      if (d > best) (best = d), (yaw = w);
    }
    if (best < 0.9) return;
    const far = Math.min(2.5, phys.ray(x, y, z, Math.sin(yaw), 0, Math.cos(yaw), 3, phys.now, 0.2, 'view'));
    S.aside = S.view.rig.request({ from: { x: x + Math.sin(yaw) * far, y: y + 0.1, z: z + Math.cos(yaw) * far }, look: { x, y: y - 0.12, z }, fov: 52, blend: { in: 0.45, out: 0.45 }, maxTime: 7, priority: 1 }); // prettier-ignore
  }
  function press(what) {
    if (!S || doing === 'going' || doing === 'off') return;
    if (doing !== 'menu' && S.hold?.press(what)) return;
    if (what === 'pause') return menu();
    if (what === 'friends') return menu(true);
    if (!doing && S.ride) return void S.ride.press(what);
    if (what === 'ripper' && doing !== 'menu' && !S.hold) {
      if (S.buddy.take()) (doing = S.buddy.out ? 'out' : ''), S.hint.used('ripper') && save().touch?.(), play('open');
      return;
    }
    if (doing) return;
    if (what !== 'use' || !wanted) return;
    if (S.hint.used('use')) save().touch?.();
    const { kind, id, it, act } = wanted;
    if (kind === 'door') go(id, it);
    else if (kind === 'touch') it.act?.();
    else if (kind === 'mate' && act === 'watch') play('pick'), S.mates.watch?.(id);
    else if (kind === 'mate') act === 'wait' || (play('pick'), S.mates.dare(id));
    else if (act === 'battle') battle(id);
    else {
      // that may have been the word that starts a battle: no camera then
      if (!S.folk.talk(id)?.off) beside(id);
    }
  }
  async function menu(friends) {
    if (doing === 'menu') return;
    // without a room there is nobody to list: the menu then, at the way in
    const alone = friends && !current?.(),
      sheet = (friends && !alone && (await openFriends())) || openMenu;
    if (!S || doing === 'menu' || doing === 'going' || doing === 'off') return;
    // the door you stand at has the focus
    lay(sheet, { door: alone ? 'online' : wanted?.kind === 'door' ? wanted.id : undefined });
  }
  /** something is still to be said at home: the welcome, and after it (and the journal) that the journey begins at the front door */
  const due = () => {
    const l = save().data.settings.learned || {};
    return S.place.name === 'home' && !app.hold && (!l.house || l.door === 0);
  };
  /** what the house is for, and the journey: each once */
  async function welcome() {
    S.hello = 0;
    const { openWelcome, openLeave } = await import('../ui/welcome.js');
    // somebody was quicker with a door or the menu: then a little later
    if (S && doing) return void (S.hello = 0.7);
    if (S) lay(save().data.settings.learned?.door === 0 ? openLeave : openWelcome);
  }
  /** a sheet over the picture: the walk waits until it is closed */
  function lay(sheet, o = {}) {
    if (doing === 'out') S.buddy.away();
    doing = 'menu';
    S.ground.hush();
    S.hands.live = false;
    S.hands.free();
    S.hint.show(null);
    S.layer.classList.add('under');
    S.menu = sheet(app, {
      ...o,
      onClose() {
        if (!S?.menu) return;
        S.menu = null;
        doing = '';
        S.layer.classList.remove('under');
        S.hands.wake();
        if (due()) S.hello = 0.7; // the welcome was put away without the journal
      },
    });
  }
  return screen;
};
