// The tour while you walk about in a region: whom you still have to beat, the hero on the way to the bowl, the creature that hides, and what a
// battle has brought. It draws into roam's layer and puts what can be used into place.touch.
//
//   const t = join(app, roam, { result, city })     roam: its screen (me view folk layer). city: another place plays this city, for scenes
//   t.update(dt)   t.leave()
//   attach(app, o)                                  the same for a roam that does not do that by itself
//
// place.seat(id), place.met(id) and place.hero are read by folk: how strong somebody is by now, whom you have talked with, is the hero there.
// place.riplord = { state: 'early' | 'ready' | 'beaten', page(), battle(crowd) } too: folk walks the Riplord about, this says how far you are and
// runs the battle. `state` changes on the same object while you are there. The alley has journal marks but no city tally.
import { THREE } from '../../render.js';
import { el, from } from '../../ui/el.js';
import { calm } from '../ui/shell.js';
import { play } from '../ui/deps.js';
import { isCity, isRegion, region } from './cities.js';
import { entryOf } from './creatures.js';
import { load, tour } from './index.js';
import { DOT, STAR, TALK, errandPin } from './mark.js';
import { Stroll, way } from './path.js';
import { styled } from './style.js';
const V = new THREE.Vector3(),
  R3 = new THREE.Vector3(),
  { abs, hypot, min, max, sin, cos, atan2 } = Math,
  FAR = 26,
  RED = ['#f2552c', '#b3203f'],
  PALE = ['#fff1d6', '#d9b8b0'];
export function join(app, roam, { result = null, city } = {}) {
  const place = app.place,
    id = city || place.name;
  let S = null,
    dead = false;
  const mine = []; // what of place.touch is ours
  const offer = (t) => {
      mine.push(t);
      (place.touch ||= []).push(t);
      return t;
    },
    take = (t) => {
      const l = place.touch || [],
        i = l.indexOf(t);
      if (i >= 0) l.splice(i, 1);
    };
  async function begin() {
    await Promise.all([styled(), load(id)]);
    if (dead || !isRegion(id) || !roam.layer) return;
    const T = tour(app),
      // roam comes back with what happened at the bowl
      news = result ? T.after(result, id) : null,
      pips = el('div.townpips', { role: 'status' }),
      over = el('div.townmarks', { 'aria-hidden': 'true' });
    roam.layer.append(over, pips);
    S = { T, pips, over, marks: [], hero: null, card: null, t: 0, ask: 0 };
    if (id === 'alley') place.errands = new Map();
    place.met = (who) => {
      const met = T.meet(id, who);
      if (id === 'alley') return help(who, met);
      if (met) count();
    };
    if (isCity(id)) {
      place.seat = (who) => T.seat(id, who);
      hide();
    }
    fought();
    count(news);
    import('../ui/found.js').then((m) => dead || m.opened(app));
    const lord = riplord(),
      c = T.city(id);
    if (c.hero?.here && lord !== 'ready') bring(c.hero.who, !!news?.hero);
    if (news?.riplord) waits();
    else if (news?.charm) say('All five!', null, 3.4);
    else if (news?.first && !news.hero && c.left) say(c.left === 1 ? 'One more' : `${c.left} more`, null, 2.6);
  }
  // ---- the Riplord
  /** how far you are, put where folk reads it. -> the state */
  function riplord() {
    const { riplord: state } = S.T.page(id);
    if (!state) return '';
    if (!S.lord) S.lord = place.riplord = { state, page: journal, battle: (crowd) => battle(S.T.page(id).entries.at(-1).who, crowd) }; // prettier-ignore
    if (S.lord.state !== state || !S.told) {
      S.told = true;
      S.lord.state = state;
      count();
    }
    return state;
  }
  const waits = () => say(`${S.T.page(id).entries.at(-1).name} is waiting`, null, 4.2);
  /** the alley's own battles are run by folk. Whoever you have won against there counts here */
  function fought() {
    if (isCity(id)) return;
    const memory = app.save.data.settings?.folk || {};
    for (const l of S.T.city(id).locals) if (memory[l.id] === 'w') S.T.beat(id, l.id);
  }
  const back = () => ({ at: place.name, stand: { x: roam.me.x, y: roam.me.y, z: roam.me.z, yaw: roam.me.yaw } });
  async function journal() {
    if (S.off) return;
    S.off = true;
    const { wipe } = await import('../roam/wipe.js'),
      to = back();
    await wipe.shut(app, region(id).colour);
    if (!dead) await app.go('tour', { page: id, back: to });
  }
  function help(action, met = false) {
    const reply = S.T.help(action);
    if (met || reply?.changed) count();
    if (!reply?.changed) return reply;
    const entry = S.T.page(id).entries.find(e => e.id === reply.who);
    if (entry) {
      const next = entry.job.ready ? 'Return to ' + entry.name : entry.hint;
      say(reply.finished ? entry.name + ' · Quest complete' : next);
      S.card.classList.add('errand');
      play(reply.finished ? 'equip' : 'pick');
    }
    return reply;
  }
  /** small tops for the ones to beat, a star for the best one. The one just won jumps */
  function count(news) {
    const { T, pips, over } = S,
      c = T.city(id);
    pips.replaceChildren();
    over.replaceChildren();
    S.marks = [];
    const lord = S.lord?.state === 'ready' && T.page(id).entries.at(-1);
    if (lord) mark(lord.id, STAR('#ffd56b'), '.star');
    if (!isCity(id)) {
      pips.hidden = true;
      if (id !== 'alley') return;
      // Rebuild only our quest prompts. Stale callbacks cannot advance a different step.
      for (const t of mine.filter(t => t.quest)) {
        take(t);
        mine.splice(mine.indexOf(t), 1);
      }
      place.errands.clear();
      const locals = T.page(id).entries.filter(e => e.kind === 'local');
      for (const e of locals) for (const task of e.job?.tasks || []) {
        if (task.talk) {
          place.errands.set(task.talk, task.words);
          mark(task.talk, errandPin(e.id), '.task');
          continue;
        }
        const [x, y, z] = task.at;
        offer({ id: 'errand-' + task.key, quest: true, x, y: y + 0.6, z, r: 1.35,
          words: task.words, act: () => help(task.key) });
        mark(task.key, errandPin(e.id), '.task', { x, y, z });
      }
      for (const e of locals) {
        if (place.errands.has(e.id)) continue;
        if (e.job?.ready) mark(e.id, errandPin(e.id, true), '.task');
        else if (!e.done && !e.job?.started) mark(e.id, e.fights ? DOT(...RED) : TALK('#2f9d8f'));
      }
      return;
    }
    if (S.hero && !c.hero.beaten) mark('tour-hero', STAR('#ffd56b'), '.star');
    const won = c.locals.filter((l) => l.beaten).length;
    // three are enough for the hero. Afterwards all five are shown: there is a charm for them
    const n = won >= c.need ? c.locals.length : c.need;
    for (let i = 0; i < n; i++) {
      const p = from(DOT(...(i < won ? RED : PALE)));
      if (news?.first && news.who !== c.hero?.id && i === won - 1) p.classList.add('new');
      pips.append(p);
    }
    if (c.hero) {
      const p = from(STAR(c.hero.beaten ? '#ffd56b' : PALE[0]));
      if (c.hero.here && !c.hero.beaten) p.classList.add('here');
      pips.append(p);
    }
    pips.setAttribute('aria-label', c.hero?.here ? `${c.hero.name} is at the bowl` : `${c.left} to beat`);
    // nobody lives here yet, or everything is won: nothing to count
    pips.hidden = !c.locals.length || (c.all && !!c.stamp);
    for (const l of c.locals) if (!l.beaten) mark(l.id, DOT(...RED));
  }
  function mark(who, svg, cls = '', point = null) {
    const n = el('i' + cls, {}, from(svg));
    S.over.append(n);
    S.marks.push({ who, n, point, on: false });
  }
  /** big words for a moment, at the top, where nobody walks */
  function say(text, pic, secs = 3) {
    S.card?.remove();
    S.card = el('div.townsay', { role: 'status' }, pic || '', el('b.nm.slab', {}, text));
    S.t = secs;
    roam.layer.append(S.card);
  }
  // ---- the creature that hides
  function hide() {
    if (!place.hide || S.T.city(id).found) return;
    const h = place.hide,
      t = offer({ id: 'tour-hide', x: h.x, y: h.y, z: h.z, r: h.r || 1.4, words: h.words || 'Look' });
    t.act = async () => {
      const got = S.T.find(id);
      if (!got) return;
      take(t);
      h.act?.();
      play('open');
      const m = await import('./heads.js');
      if (dead) return;
      say(entryOf(got.creature).name, m.headOf(app, got.creature, true, 256), 4);
      play('equip');
    };
  }
  // ---- the hero
  async function bring(who, now) {
    const { Walker } = await import('../roam/walker.js');
    if (dead) return;
    const bowl = place.spots.yard || place.spots.main,
      stand = (place.stands || []).find((s) => s.tag === 'hero'),
      end = stand || { x: bowl.x + sin(bowl.yaw + 2.4) * 2.1, z: bowl.z + cos(bowl.yaw + 2.4) * 2.1 },
      // looking over the bowl at whoever comes
      yaw = stand?.yaw ?? atan2(bowl.x - end.x, bowl.z - end.z),
      come = now && place.heroAt,
      w = new Walker(who, app.phys),
      walk = new Stroll(come ? way(place.paths, place.heroAt, end) : [end]),
      s = { ...walk.s, y: app.phys.ground(walk.s.x, 1.5, walk.s.z, 0, 'crew') || 0, move: 0, person: who.id };
    if (!come) s.yaw = yaw;
    app.scene.add(w.root);
    S.hero = { who, w, walk, s, yaw, ring: { x: s.x, y: s.y, z: s.z, r: 0.26 }, wave: come ? 0.7 : 3 };
    S.hero.touch = offer({ id: 'tour-hero', x: s.x, y: s.y + 0.6, z: s.z, r: 1.9, words: `Battle ${who.name}`, foe: who.id, act: () => battle(who) }); // prettier-ignore
    place.hero = true;
    count();
    if (!come) return;
    say(who.name, null, 4.6);
    play('open');
    if (!calm()) look(s);
  }
  /** a moment of the camera: from beside the way, on the one who comes. Moving the view ends it, as always */
  function look(s) {
    const { view } = roam,
      eye = view?.rig;
    if (!eye) return;
    const y = s.y + 1.35;
    let best = 0,
      at = null;
    for (const a of [0.35, -0.35, 0.8, -0.8]) {
      const w = s.yaw + a,
        d = min(5.5, app.phys.ray(s.x, y, s.z, sin(w), 0, cos(w), 6, app.phys.now, 0.2, 'view'));
      if (d > best + 0.4) (best = d), (at = w);
    }
    if (best < 1.6) return;
    S.shot = { x: s.x + sin(at) * best * 0.92, y: y + 0.1, z: s.z + cos(at) * best * 0.92, l: { x: s.x, y: y - 0.1, z: s.z } }; // prettier-ignore
    // from far away it is a cut: a flight would go through houses and people
    const far = hypot(app.cam.position.x - S.shot.x, app.cam.position.z - S.shot.z) > 5;
    S.shot.q = eye.request({ from: S.shot, look: S.shot.l, fov: 44, blend: far ? { in: 0, out: 0 } : { in: 0.35, out: 0.7 }, maxTime: 3.6, priority: 2 }); // prettier-ignore
  }
  /** crowd: who watches, when folk knows it. A battle with the Riplord has an entrance: `riplord` tells the battle about it */
  async function battle(who, crowd) {
    if (S.off) return;
    S.off = true;
    play('pick');
    const { wipe } = await import('../roam/wipe.js'),
      { at, stand } = back(),
      T = S.T,
      lord = T.page(id).entries.find((e) => e.kind === 'riplord' && e.id === who.id),
      seat = T.seat(id, who.id),
      watchers = crowd || (S.T.city(id).locals || []).filter((l) => l.beaten).map((l) => l.who);
    await wipe.shut(app, region(id).colour);
    if (dead) return;
    const home = async (r) => {
      const news = r ? T.after(r, id) : null;
      // the best moment of the whole tour does not wait until you are back on your feet
      if (news?.stamp) return app.go('tour', { stamp: id, back: { at, stand } });
      if (news?.crest) return app.go('tour', { page: id, crest: true, back: { at, stand } });
      await app.go('roam', { at, stand });
      attach(app, { city });
    };
    await app.go('battle', {
      at,
      spot: place.spots.yard ? 'yard' : 'main',
      arena: place.arena || region(id).arena,
      seats: [{ person: app.save.data.who, cord: app.save.data.cord }, seat],
      watchers,
      ...(lord && { riplord: { place: id, region: region(id).name, name: who.name, line: who.card?.line || '', colour: region(id).colour, person: who } }), // prettier-ignore
      onEnd: home,
      onLeave: () => home(null),
    });
    wipe.open(app);
  }
  function away() {
    const { w, touch } = S.hero;
    take(touch);
    w.dispose();
    S.hero = null;
    place.hero = false;
    count();
    return null;
  }
  function step(dt) {
    const { me } = roam;
    if (!S || !me || !(dt > 0)) return;
    if (S.card && (S.t -= dt) < 0.3) {
      S.card.classList.add('off');
      if (S.t <= 0) S.card.remove(), (S.card = null);
    }
    // a secret found, a last neighbour greeted: it may happen while you walk about
    if ((S.ask -= dt) <= 0) {
      S.ask = 0.5;
      const was = S.lord?.state;
      if (riplord() === 'ready' && was === 'early') waits();
    }
    let h = S.hero;
    // the bowl is the Riplord's now. The other one goes as soon as nobody is looking
    if (h && S.lord?.state === 'ready') {
      const { x, z } = app.cam.position,
        d = hypot(h.s.x - x, h.s.z - z);
      R3.set(h.s.x, h.s.y + 1, h.s.z).project(app.cam);
      if (d > 30 || R3.z > 1 || abs(R3.x) > 1.3 || abs(R3.y) > 1.6) h = away();
    }
    if (h) {
      const { s, w, walk } = h,
        d = hypot(me.x - s.x, me.z - s.z);
      if (!walk.s.there) {
        // whoever stands in the way is waited for
        const ahead = d < 1.1 && sin(s.yaw) * (me.x - s.x) + cos(s.yaw) * (me.z - s.z) > 0;
        const q = walk.step(ahead ? 0 : dt, 1.75);
        s.x = q.x;
        s.z = q.z;
        s.vx = ahead ? 0 : q.vx;
        s.vz = ahead ? 0 : q.vz;
        s.yaw = q.yaw;
        s.y = app.phys.ground(s.x, s.y + 0.6, s.z, 0, 'crew') || s.y;
      } else {
        const to = d < 5 ? atan2(me.x - s.x, me.z - s.z) : h.yaw;
        s.vx = s.vz = 0;
        s.yaw += (((((to - s.yaw + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI) * (1 - Math.exp(-4 * dt));
      }
      if ((h.wave -= dt) <= 0 && d < 14) {
        h.wave = 9 + d;
        w.emote('wave', 1.6);
      }
      w.watch(d < 9 || S.shot?.q.alive ? (d < 9 ? me.head || { x: me.x, y: me.y + 1.4, z: me.z } : app.cam.position) : null); // prettier-ignore
      w.update(dt, s, app.cam);
      // the camera is with the hero: no hint about what you stand beside
      const shot = !!S.shot?.q.alive;
      if (shot !== S.away) roam.layer.classList.toggle('tshot', (S.away = shot));
      if (S.shot?.q.alive) (S.shot.l.x = s.x), (S.shot.l.y = s.y + 1.2), (S.shot.l.z = s.z);
      Object.assign(h.ring, { x: s.x, y: s.y, z: s.z });
      roam.folk?.solid?.push(h.ring);
      Object.assign(h.touch, { x: s.x, y: s.y + 0.6, z: s.z });
    }
    draw(me);
  }
  /** Keep the marker above the head even while the interaction prompt is visible. */
  function draw(me) {
    const { cam, R } = app;
    for (const m of S.marks) {
      const hero = m.who === 'tour-hero',
        person = hero ? S.hero?.w : roam.folk?.of?.(m.who),
        p = m.point || (hero ? S.hero?.s : person?.s);
      let on = false;
      if (p && Number.isFinite(p.x)) {
        const d = hypot(p.x - me.x, p.z - me.z),
          star = m.n.classList.contains('star'),
          head = (p.y || 0) + (m.point ? 0.7 : person.high || person.tall || 1.65);
        if (d < (star ? 60 : FAR)) {
          R.project(V.set(p.x, head + 0.2, p.z), V);
          on = V.z > 0 && V.x > 0.02 && V.x < 0.98 && V.y > 0.03 && V.y < 0.97;
          if (on && (m.look = (m.look || 0) - 1) <= 0) {
            // a house between: seldom asked, it does not change that quickly
            m.look = 12;
            const { x, y, z } = cam.position,
              dx = p.x - x,
              // Test the person, so a low awning above their head cannot hide the icon.
              dy = head - 0.1 - y,
              dz = p.z - z,
              l = hypot(dx, dy, dz) || 1;
            m.seen = app.phys.ray(x, y, z, dx / l, dy / l, dz / l, l, app.phys.now, 0, 'sight') > l - 0.5;
          }
          on &&= m.seen;
          if (on) {
            const k = max(0.75, min(1, 7 / d)) * (star ? 1.35 : 1);
            m.n.style.transform = `translate(${(V.x * innerWidth).toFixed(1)}px,${(V.y * innerHeight).toFixed(1)}px) scale(${k.toFixed(2)})`; // prettier-ignore
          }
        }
      }
      if (on !== m.on) m.n.classList.toggle('on', (m.on = on));
    }
  }
  begin().catch((e) => console.warn(`the tour in ${id}:`, e));
  return {
    update: step,
    get state() {
      return S;
    },
    leave() {
      dead = true;
      mine.forEach(take);
      place.errands = place.seat = place.met = place.riplord = null;
      place.hero = false;
      if (!S) return;
      S.shot?.q.end(0.01);
      S.hero?.w.dispose();
      roam.layer.classList.remove('tshot');
      for (const n of [S.pips, S.over, S.card]) n?.remove();
      S = null;
    },
  };
}
/** for a roam that does not know the tour yet: it goes when roam goes */
export function attach(app, o = {}) {
  const roam = app.screen;
  if (app.name !== 'roam' || !roam?.me || (!o.city && 'town' in roam) || !(o.city || isRegion(app.place?.name)))
    return null;
  const seen = { get me() { return roam.me; }, get view() { return roam.view; }, get folk() { return roam.folk; }, layer: roam.layer || app.ui.querySelector('.roam') }, // prettier-ignore
    t = join(app, seen, o),
    leave = roam.leave;
  app.each((dt) => app.ui.querySelector('.roam.under') || t.update(dt));
  roam.leave = () => {
    t.leave();
    leave.call(roam);
  };
  return t;
}
