// The battle screen: where everybody's work becomes one moment.
//
//   app.go('battle', { seats: [{ person (id, or a whole one), ripper, cord, name }, x2], me: 0 | 1 | -1, onEnd(result), session, title, skill, seed, watchers, next })
//   session     rip/net's, or none: then it is this computer against a computer player (skill 0..1, style, seed)
//   me          -1: only watching.   both seats may be bots
//   onEnd       called once, with the result, when the card is put away. Without it: back to the hub
//   lesson      true: its first rounds teach (lesson.js), false: never. Without it: when this is the first battle, on this computer only. It is all one
//               battle: what is taught goes on into the same round, and that round counts
//   riplord     { place, region, name, colour, person }: a Riplord is the other one, and has an entrance (fx/entrance.js). seen: a short one
//   forfeit     what leaving costs, a line under "Leave?"
//   next        the word on the card's button when there is no "Again" (a cup). again: false takes "Again" away
//
// Each frame: hands -> session -> where the two are -> people, cues, effects -> camera -> HUD. Drawing never changes the battle.
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { CAST } from '../../cast/index.js';
import { NEIGHBOURS } from '../folk/neighbours.js';
import { whole, shoutOf } from './who.js';
import { SIGS } from '../../cast/index.js';
import { heightOf } from '../../net/cast.js';
import { el } from '../../ui/el.js';
import { shell } from '../ui/shell.js';
import { openSettings } from '../ui/settings.js';
import { padPressed } from '../ui/pad.js';
import { BOWL, BTN, PHASE, RIPPER, SAMPLES, STAND } from '../words.js';
import * as parts from '../parts/catalogue.js';
import { Local } from '../sim/local.js';
import { Bowl, MARK } from '../arena/bowl.js';
import { NAMES } from '../arena/names.js';
import { BattleCam } from './camera.js';
import { T, define } from '../../tuning.js';
import { clamp } from '../../util.js';
import { apart } from '../fx/clinch.js';
import { BigRipper, Watcher } from './people.js';
import { Cues, Edge, Push, Stars } from './cues.js';
import { Grind } from './grind.js';
import { still } from './thumbs.js';
import { can } from './keys.js';
import { Hands, rumble } from './input.js';
import { Hud } from './hud.js';
import { Card } from './card.js';
import { Tally } from './tally.js';
import { Lesson, fit as planFor } from './lesson.js';
import { RipperMesh, part, creature } from '../model/ripper.js';
import { BattleFX } from '../fx/index.js';
import { play as sound } from '../fx/sound.js';
import { Bot } from '../cup/bot.js';
import { forFun, practice } from '../cup/rivals.js';
import { packRun } from '../net/wire.js';
import { print } from '../net/print.js';
import { keepsReceipts, syncAccount } from '../net/ladder.js';
import { isRegion } from '../tour/cities.js';
/** yours is always the warm one */
export const MINE = '#f2552c',
  THEIRS = '#3f4bd1';
define('ripShot', 'The rip, as you see it', {
  close: [0.0105, 0.003, 0.03, 'The ring closes, at the end', 'm/tick'],
  tip: [0.1, 0, 0.3, 'The arrow is longer for every m/s', 's'],
  nudge: [0.1, 0, 0.7, 'Yours tilts so far with the stick at once. The rest is how far it really has tipped over', 'rad'],
  least: [0.24, 0.1, 0.6, 'And at least so long', 'm'],
}); // prettier-ignore
const HP = { now: 1, was: 1, low: false },
  { abs, exp, max, min, hypot } = Math,
  V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  H = [new THREE.Vector3(), new THREE.Vector3()];
/** the thing you pull the cord out of, in the colour of its seat */
function launcher(app, cord, colour) {
  const g = new THREE.Group(),
    own = part(app.R, 'cord', cord, { a: colour, b: '#fff1d6', c: '#1e1b45', pattern: 'plain', sticker: 'none' });
  own.position.y = -0.055;
  g.add(own);
  g.userData.dispose = own.userData.dispose;
  return g;
}
// A tab opened before regional upgrades may already have the old catalogue.
// In that case keep the old skill adjustment, with no strength difference.
const power = seat => parts.strengthOf?.(seat.ripper, seat) ?? 0;
export default (app) => {
  let S = null;
  /** everything of one match. Again makes a new one */
  function open(o) {
    const me = o.me ?? 0,
      left = me === 1 ? 1 : 0,
      seats = [0, 1].map((i) => {
        const s = o.seats?.[i] || {},
          // one of the cast goes by their id, as everywhere. Anybody else comes whole
          who = whole(s.person || CAST[i * 7].id),
          person = CAST.includes(who) ? who.id : who;
        return { person, ripper: s.ripper || (i === me && app.save?.active?.()) || SAMPLES[i], cord: s.cord || 'string', name: s.name || who.name, skill: s.skill, style: s.style, gentle: s.gentle, dozy: s.dozy, soft: s.soft, strength: s.strength, region: s.region }; // prettier-ignore
      }),
      colours = left ? [THEIRS, MINE] : [MINE, THEIRS],
      seed = o.seed ?? o.session?.battle.seed ?? 1 + Math.floor(Math.random() * 1e9);
    let session = o.session;
    // "Again" reuses their seat after bond rewards may have raised your strength.
    if (!session && !o.cup && me >= 0 && seats[1 - me].region === 'home') {
      const family = seats[1 - me];
      Object.assign(family, practice(power(seats[me]) || family.strength));
    }
    if (!session) {
      const bots = {};
      for (const i of [0, 1])
        if (i !== me) {
          // for fun: as good as suits whoever plays (cup/rivals.js)
          const q = { skill: seats[i].skill ?? o.skill ?? 0.45 },
            f = me < 0 || seats[i].soft ? q : forFun(q, app.save?.data?.stats?.hand, power(seats[i]) - power(seats[me])); // prettier-ignore
          bots[i] = new Bot({ seat: i, seed: seed + i, skill: f.skill, gentle: seats[i].gentle ?? (f.gentle || 0), dozy: seats[i].dozy ?? (f.dozy || 0), style: seats[i].style || o.style }); // prettier-ignore
        }
      session = new Local({ seed, specs: seats.map((s) => parts.specOf(s.ripper, { ...s, person: shoutOf(whole(s.person)) })), rules: o.rules, arena: o.arena, me: me < 0 ? [] : [me], bots }); // prettier-ignore
    }
    // it takes the other one by the hand (lesson.js). With nobody there to take, there is none
    const theirs = me >= 0 && !session.online && session.bots?.[1 - me],
      lesson = o.teach && theirs ? (session.bots[1 - me] = new Lesson(me, theirs, { plan: planFor(session.battle.toWin), from: session.battle.round })) : null; // prettier-ignore
    const s = { o, lesson, me, left, seats, colours, session, ended: false, out: [1, 1], hung: [false, false], up: [0, 0], lead: 0, lx: 0, lz: 0, dt: 1 / 60, last: [{ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }] }; // prettier-ignore
    // Capture pre-battle snapshots before save.battle(result) or T.after() mutates them.
    s.seed = seed;
    s.usedLesson = !!lesson;
    s.hand = app.save?.data?.stats?.hand || 0;
    const foePlace = o.riplord?.place || seats[1 - left]?.region || seats[1]?.region || '';
    const foeId = o.riplord?.person?.id || seats[1]?.person?.id || (typeof seats[1]?.person === 'string' ? seats[1].person : '');
    s.rematch = (foePlace && foeId && app.save?.data?.tour?.cities?.[foePlace]?.beat?.[foeId]) || 0;
    s.initialSeat = me === 0 ? { person: shoutOf(whole(seats[0].person)), name: seats[0].name, cord: seats[0].cord, ripper: JSON.parse(JSON.stringify(seats[0].ripper)) } : null;
    s.land = session.battle.land; // the ground: rip/arena/shape.js
    s.bowl = new Bowl({ colours, arena: session.battle.arena });
    app.bowl.add(s.bowl.root);
    const inside = s.bowl.inside;
    s.rippers = seats.map((q) => {
      const m = new RipperMesh(app.R, q.ripper);
      inside.add(m.root);
      return m;
    });
    s.cues = new Cues(app.R, colours, s.land, me);
    inside.add(s.cues.mesh);
    s.push = new Push(app.R, s.land);
    inside.add(s.push.mesh);
    s.stars = seats.map(() => {
      const q = new Stars(app.R);
      inside.add(q.root);
      return q;
    });
    s.edges = colours.map((c) => {
      const e = new Edge(app.R, c);
      inside.add(e.mesh);
      return e;
    });
    const cord = paint({ color: '#fff1d6', kind: 'cloth', brush: 0 });
    s.people = seats.map((q, seat) => {
      const p = new BigRipper({ person: q.person, seat, colour: colours[seat], launcher: launcher(app, q.cord, colours[seat]), cord, eye: app.cam.position }); // prettier-ignore
      app.bowl.add(p.root);
      return p;
    });
    s.crowd = crowd(o, seats, seed, left ? -1 : 1).map((w, i) => {
      const p = new Watcher({ ...w, odd: i % 2, eye: app.cam.position });
      app.bowl.add(p.root);
      return p;
    });
    // who has whom beside them
    for (const back of [false, true]) {
      const row = s.crowd.filter((w) => w.back === back).sort((a, b) => a.a.pos.z - b.a.pos.z);
      row.forEach((w, i) => (w.next = row[i % 2 ? i - 1 : i + 1] || null));
    }
    // the creatures are ready long before one of them has a reason to jump out
    s.pets = seats.map((q) => {
      const c = creature(app.R, q.ripper.core, { paint: q.ripper.paint });
      c.root.visible = false;
      c.root.scale.setScalar(1.7); // knee high
      app.bowl.add(c.root);
      return c;
    });
    s.cam = new BattleCam({
      place: { x: app.square.x, y: app.square.y + s.bowl.lift, z: app.square.z, yaw: app.bowl.rotation.y },
      room: app.room,
      land: s.land,
      me,
      aspect: innerWidth / innerHeight,
    });
    s.fx = new BattleFX(app, { bowl: inside, rippers: s.rippers, seats, cam: s.cam, me, colours, people: s.people, riplord: !session.online && o.riplord, again: !!o.seen }); // prettier-ignore
    s.fx.numbers.battle = () => s.session.battle;
    s.grind = new Grind(s.fx, me);
    // while it is explained nobody's face cuts in. On a telephone they do as everywhere else, below the health (fx/faces.js)
    const { faces } = s.fx,
      ask = faces.ask;
    faces.ask = (...q) => !taught(s) && ask.apply(faces, q);
    s.eye = new THREE.Vector3(0, 1.4, 0); // the camera, in the bowl's coordinates
    const set = app.save?.data.settings || {},
      learned = (set.learned ||= {});
    s.hud = new Hud({ seats, left, colours, me, learned, title: lesson ? '' : o.title, ground: lesson ? null : NAMES[session.battle.arena], skip: () => skip(s), keys: set.controls !== false, calm: set.calm, pause: () => S && halt(S), own: (session.battle.kits || []).map((k) => SIGS[k.shout]) }); // prettier-ignore
    app.ui.replaceChildren(s.hud.root);
    if (lesson) s.hud.begin(lesson);
    s.tally = o.tally || new Tally(me);
    s.inputs = [{ b: 0, x: 0, z: 0 }, { b: 0, x: 0, z: 0 }]; // prettier-ignore
    s.offs = [session.on((e, sure) => heard(s, e, sure))];
    s.hands = new Hands(app);
    s.hands.thumbs = s.hud.thumbs;
    const fit = () => S === s && s.card && (s.cam.paper = s.card.free(app.ui));
    addEventListener('resize', fit);
    s.offs.push(() => removeEventListener('resize', fit));
    s.offs.push(still(() => S === s && !s.halt && s.hands.live && halt(s)));
    fresh(s);
    if (s.fx.entrance) s.cam.shot('wide', of(s, own(s)), true), s.hud.show(false);
    // o.sweep: a hall worth seeing. First a look round it from high up. Any button ends it
    s.sweep = o.sweep && !s.fx.calm ? 2.7 : 0;
    s.cam.grand = !!o.sweep;
    if (s.sweep && s.fx.entrance) s.fx.entrance.wait = true;
    if (s.sweep) s.cam.shot('hall', {}, true), s.hud.show(false), app.place?.heard?.({ type: 'come' });
    return (S = s); // only now: a match that is half built must never be played
  }
  /** who came to watch: on the far side, smaller ones in front of taller ones */
  function crowd(o, seats, seed, side) {
    const busy = seats.map((q) => whole(q.person).id),
      alley = (o.at || app.place?.name) === 'alley',
      want = (o.watchers || []).map(whole).filter((p) => !busy.includes(p.id) && !(alley && CAST.includes(p))),
      rest = (alley ? NEIGHBOURS : CAST).filter((p) => !busy.includes(p.id) && !want.some(w => w.id === p.id)),
      out = [];
    for (let i = 0, k = seed % 997; want.length < 4 && rest.length; i++) want.push(rest.splice((k = (k * 31 + 17) % 997) % rest.length, 1)[0]); // prettier-ignore
    // the grown-ups go down on their knees: nobody's head is in the way, or cut off
    const spot = [[0.5, -0.5], [0.52, 0.42], [0.56, -1.32], [0.56, 1.28]]; // prettier-ignore
    want
      .slice(0, 4)
      .sort((a, b) => heightOf(a) - heightOf(b))
      .forEach((person, i) => {
        const tall = heightOf(person);
        out.push({ person, x: side * (BOWL.r + spot[i][0]), z: spot[i][1], crouch: tall < 1.2 ? 0 : 1 + (i % 2), colour: '#f0b23e', odd: i % 2 }); // prettier-ignore
      });
    // o.behind: who stands in a second row, where there is room for one. The tallest in the middle, the small ones at its ends, where nobody is in front of them
    const front = out.map((q) => q.person.id);
    (o.behind || [])
      .map(whole)
      .filter((p) => !busy.includes(p.id) && !front.includes(p.id))
      .slice(0, innerWidth < 900 ? 4 : 8)
      .sort((a, b) => heightOf(b) - heightOf(a))
      .forEach((person, i) => {
        const k = (i % 2 ? -1 : 1) * Math.ceil(i / 2); // 0 -1 1 -2 2 ..
        out.push({ person, x: side * (BOWL.r + 1.55 + 0.32 * (i % 2) - 0.09 * k * k), z: k * 0.74 + 0.2, crouch: 0, colour: '#f0b23e', odd: i % 2, back: true }); // prettier-ignore
      });
    return out;
  }
  const own = (s) => (s.me < 0 ? 0 : s.me),
    of = (s, seat) => ({ seat, tall: s.people[seat].tall, step: s.people[seat].step });
  /** a new round: everybody has theirs in the launcher again */
  function fresh(s) {
    s.told = 0;
    s.word = null;
    for (const p of s.people) p.ready();
    for (const m of s.rippers) m.whole();
    for (let i = 0; i < 2; i++) {
      const m = s.rippers[i],
        yaw = s.people[i].a.yaw,
        me = s.last?.[i] || { x: 0, y: 0, z: i ? 1 : -1 },
        them = s.last?.[1 - i] || { x: 0, y: 0, z: i ? -1 : 1 };
      s.people[i].update(1e-4, me, them);
      s.people[i].hand(H[i]).y -= s.bowl.lift;
      m.root.position.copy(H[i]);
      m.ground(0, 0, 0, 0);
      m.stand();
      m.pose({ angle: yaw, spin: 0, tilt: 0, tiltX: 0, tiltZ: 0 });
      m.parts.crown.rotation.x = m.sweep.rotation.x = 0;
      m.update(1e-4);
    }
    s.ring = null;
    s.aimed = 0;
    s.hud.did.clear();
    s.done = null;
    s.off = 0;
    s.sudden = false;
    s.cam.wild = false;
    for (const w of s.crowd) w.lock(false), w.wild(false);
    s.cam.shot(s.me < 0 ? 'wide' : 'launch', of(s, own(s)), true);
    s.hud.show(true);
  }
  function heard(s, e, sure) {
    if (e.type === 'undo') return s.fx.undo(e.key);
    // what is only tried out is no part of how the battle went. One's own move is: it is gone
    if (sure !== false && !(taught(s) && /^(hit|hurt|guard|rip|dash)$/.test(e.type))) s.tally.on(e, s.session.battle);
    s.lesson?.on(e);
    // sure ones come a second time: they have been drawn already
    if (e.first === false) return;
    // the crown on the floor is drawn from the state, all the time (grind.js)
    if (!(e.type === 'scrape' && e.floor)) s.fx.on(e);
    app.place?.heard?.(e); // a hall full of people answers
    const [P, Q] = e.seat >= 0 ? [s.people[e.seat], s.people[1 - e.seat]] : [];
    switch (e.type) {
      case 'floor':
        if (e.id === 'post') s.bowl.hit(e.x, e.z);
        break;
      case 'rip':
        P.rip();
        if (e.seat === own(s)) s.off = 0.16; // one look at how it leaves the hand
        if (e.seat === s.me) {
          const g = e.grade || (e.perfect ? 'perfect' : 'good');
          // it stays on the screen until you have the hang of it, not until you have done it badly three times
          if (g !== 'early' && g !== 'late') s.hud.used('main');
          s.ring = { r: s.ringR, t: 0, good: e.perfect };
        }
        break;
      case 'fight':
        // it has been on its way since the rip: the first hit comes soon, and by then it stands still
        s.off = 0;
        if (s.cam.name !== 'battle') s.cam.shot('battle', {}, false, 1.7);
        break;
      case 'hit': {
        // `to` came off worse, `by` is the other one. Even: both did
        const by = e.by ?? e.seat,
          to = e.to ?? 1 - by,
          size = e.size ?? (e.force > 0.62 ? 3 : e.force > 0.35 ? 2 : 1);
        if (e.even) s.people[by].hurt(e.force * 0.8);
        else s.people[by].hit(e.force);
        s.people[to].hurt(e.force);
        if (!taught(s)) s.cam.hit(size, to, !!e.even, e.x, e.z);
        if (size > 1) react(s, by, e.even ? 'took' : 'dealt'), react(s, to, 'took');
        if (s.me >= 0) {
          // the hand feels which end of it you were on: a deep push for what you took, a short click for what you gave
          const took = e.even || to === s.me;
          rumble(took ? 0.22 * size : 0.08 * size, took ? 0.2 * size : 0.3 * size, took ? 60 + 50 * size : 50);
        }
        if (size > 1)
          for (const w of s.crowd) {
            if (size > 2) w.flinch(e.force * 1.3), w.grab(e.force * 1.4);
            else if (w.likes === by) w.happy(e.force * 1.8);
          }
        break;
      }
      case 'lock':
        s.cam.shot('lock', { x: e.x, z: e.z, nx: e.nx, nz: e.nz }, false, 2.4);
        for (const p of s.people) p.lock(true);
        for (const i of [0, 1]) react(s, i, 'lock');
        for (const w of s.crowd) w.lock(true), w.grab(1);
        break;
      case 'unlock':
        s.cam.shot('battle', {}, false, 1.3);
        s.cam.hit(3, 1 - e.seat, false, s.last[1 - e.seat].x, s.last[1 - e.seat].z);
        for (const p of s.people) p.lock(false);
        for (const w of s.crowd) w.lock(false), w.likes === e.seat ? w.leap() : w.flinch(0.9);
        P.hit(1);
        Q.hurt(1);
        react(s, e.seat, 'dealt');
        react(s, 1 - e.seat, 'took');
        break;
      case 'sudden':
        // one breath: in on both of them, everybody up, the words over their heads, and gone before it goes on
        s.sudden = true;
        s.cam.shot('sudden', {}, true, 1.6);
        for (const p of s.people) p.near();
        for (const w of s.crowd) w.wild(true);
        s.fx.letters.say('Sudden\u00a0\u00a0death', { y: 0.095, size: 0.15, colour: '#ffd56b', enter: 'stamp', life: 0.46, turn: -2, key: e.key }); // prettier-ignore
        break;
      case 'last':
        for (const w of s.crowd) w.last();
        break;
      case 'saved':
        for (const w of s.crowd) w.likes === e.seat ? w.leap() : w.gasp(0.7);
        break;
      case 'guard':
        // it held: the shield jumps out at whoever ran into it, more when it was perfect
        s.up[e.seat] = e.perfect ? 2.6 : 1.7;
        s.word = { seat: e.seat, text: !e.back ? '' : e.perfect ? 'Perfect' : 'Blocked', key: e.key };
        P.hit(e.perfect ? 0.8 : 0.5);
        if (e.seat === s.me && e.perfect) s.hud.used('guard');
        break;
      case 'dash':
        // it ducks and shoots: in the same picture as the press
        s.rippers[e.seat].land(0.75);
        if (e.seat === s.me) s.hud.used('dash');
        break;
      case 'raise':
        s.up[e.seat] = 1;
        s.people[e.seat].brace(0.5); // and whose it is braces with it
        break;
      case 'special':
      case 'sig':
      case 'shout':
        if (e.seat === s.me) s.hud.used(e.type);
        break;
      case 'edge':
        P.near();
        s.cam.edge(s.last[e.seat].x, s.last[e.seat].z);
        for (const w of s.crowd) w.gasp(0.9), w.likes === e.seat && w.grab(1);
        break;
      case 'finish': {
        // first it is seen from where it was seen all the time: no cut, both of them, the one that goes. Only then closer
        s.done = { t: 0, how: e.how, lost: e.seat, won: 1 - e.seat, step: 0, match: false, big: !!e.sudden };
        if (e.how !== 'spent') s.cam.hit(3, e.seat, false, s.last[e.seat].x, s.last[e.seat].z);
        P.sorry();
        Q.joy();
        s.crowd.forEach((w) => (w.lock(false), w.likes === e.seat && !e.sudden ? w.gasp(1) : w.leap(e.sudden ? 3 : 2)));
        // the hit everybody waited for gets more time than any other
        if (e.sudden && !s.session.online) s.slow = 0.5;
        break;
      }
      case 'point':
        // that was the match: time itself holds its breath
        if (s.done && e.total >= s.session.battle.toWin) {
          s.done.match = true;
          s.slow = s.session.online ? 0 : s.done.big ? 0.8 : 0.6;
        }
        break;
      case 'round':
        fresh(s);
        break;
      case 'end':
        over(s, e);
        break;
    }
  }
  /** one word at a time, whoever says it: the last one counts. fx has just drawn its own */
  function say(s, { seat, text, key }) {
    const N = s.fx.numbers;
    for (const q of N.all) if (q.on && !q.count) N.off(q);
    if (!text) return;
    N.say(seat, text, key, 0.07);
    for (const q of N.all) if (q.on && !q.count) q.life = 0.85;
  }
  /** the numbers over the word, the newest one lowest, and side by side with the other one's: none touches another */
  function stack(all) {
    const w = all.find((q) => q.on && !q.count);
    if (!w) return;
    const at = (q) => (q.root.style.transform = q.root.style.transform.replace(/^translate\([^)]*\)/, `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`)); // prettier-ignore
    const mine = all.filter((n) => n.on && n.count && n.seat === w.seat).sort((a, b) => b.n - a.n),
      need = mine.reduce((h, n) => h + n.h * 2 + 5, 8);
    if (w.y - w.h < need) (w.y = need + w.h), at(w);
    let foot = w.y - w.h;
    for (const n of all.filter((n) => n.on && n.count && n.seat !== w.seat).concat(mine)) {
      if (n.seat === w.seat) {
        n.y = foot - n.h - 5;
        foot = n.y - n.h;
        n.x = clamp(n.x, w.x - w.w * 0.5, w.x + w.w * 0.5);
      } else {
        const x = w.w + n.w + 8 - abs(n.x - w.x);
        if (x <= 0 || abs(n.y - w.y) >= w.h + n.h + 5) continue;
        n.x += n.x < w.x ? -x : x;
      }
      at(n);
    }
  }
  /** the head of a Lil Ripper, towards the other one or away from it */
  function react(s, i, what) {
    const a = s.last[i],
      b = s.last[1 - i];
    // both hang in the bowl, so its own coordinates are the right ones
    s.rippers[i].react(what, { x: b.x - a.x, z: b.z - a.z });
  }
  const me0 = (s, w) => (s.me < 0 ? w : s.me);
  function over(s, e) {
    s.ended = true;
    s.hands.live = false;
    const w = e.winner ?? e.seat;
    // whoever comes in now, or won because the other one left: straight to the good part
    if (!s.done) joy(s, (s.done = { t: 9, how: '', lost: 1 - w, won: w, step: 9, match: true }));
    const { o, me, seats, session } = s,
      result = s.tally.result(session.battle, seats, {
        online: !!session.online,
        arena: session.battle.arena,
        ...(o.finals !== undefined ? { finals: o.finals } : {}),
        ...(o.cup ? { cup: o.cup } : {}),
      });
    if (!T.ripTeach.reasons) result.why = null;
    let rewards = null;
    try {
      if (me >= 0) rewards = app.save?.battle(result) || null;
    } catch (err) {
      console.error(err);
    }
    result.rewards = rewards;
    if (keepsReceipts() && !session.online && me === 0 && !s.usedLesson && result.won && s.initialSeat && typeof session.packRuns === 'function') {
      let kind = '',
        place = '',
        foeId = '';
      if (o.riplord?.place && isRegion(o.riplord.place)) {
        kind = 'riplord';
        place = o.riplord.place;
        foeId = o.riplord.person?.id || `${place}-riplord`;
      } else if (isRegion(seats[1]?.region) && seats[1]?.region !== 'home') {
        kind = 'battle';
        place = seats[1].region;
        foeId = seats[1].person?.id || String(seats[1].person || '');
      }
      if (kind && place && foeId && app.save?.data?.settings) {
        try {
          const receipt = {
            kind,
            foeId,
            place,
            seed: s.seed,
            arena: session.battle.arena,
            print: print(),
            hand: s.hand,
            rematch: s.rematch,
            seat: s.initialSeat,
            runs: session.packRuns(packRun),
          };
          const keyOf = (r) => `${r.kind}:${r.place}:${r.foeId}:${r.seed}`;
          const list = (app.save.data.settings.receipts ||= []);
          const seen = new Set([keyOf(receipt)]);
          const next = [];
          for (const r of list) {
            if (!r || typeof r !== 'object') continue;
            const k = keyOf(r);
            if (seen.has(k)) continue;
            seen.add(k);
            next.push(r);
          }
          next.push(receipt);
          app.save.data.settings.receipts = next.slice(-32);
          app.save.touch?.();
          syncAccount(app.save).catch(() => {});
        } catch (err) {
          console.error(err);
        }
      }
    }
    app.save?.touch?.();
    const away = () => (o.onEnd ? o.onEnd(result) : app.go('hub')),
      again = !session.online && !o.cup && (!o.session || o.tally) && o.again !== false && me >= 0;
    s.card = new Card({
      result,
      rewards,
      seats,
      me,
      colours: s.colours,
      sound,
      next: o.next,
      done: away,
      again: again && (() => {
        const mine = app.save?.of?.(seats[me].ripper.id);
        close(S);
        const q = [...seats];
        if (mine) q[me] = { ...q[me], ripper: mine };
        open({ ...o, teach: false, seen: true, seed: undefined, session: o.tally ? undefined : o.session, tally: undefined, seats: q });
      }), // prettier-ignore
    });
  }
  /** the match is won. Everybody lets go: the winner, the two next to them, the creature, and at last the one who lost */
  function joy(s, d) {
    d.joy = 0;
    d.shot = '';
    s.hands.live = false;
    s.hud.show(false);
    const w = s.people[d.won],
      l = s.people[d.lost],
      z = d.won ? STAND : -STAND,
      far = s.left ? -1 : 1;
    w.joy(0.05);
    l.sorry();
    // the two who were nearest run round to the winner, the other two fall into each other's arms:
    // one on each side of them as we will see it, a step behind
    const near = s.crowd.filter((w) => !w.back).sort((a, b) => Math.abs(a.a.pos.z - z) - Math.abs(b.a.pos.z - z)),
      cs = s.cam.side,
      zs = Math.sign(z);
    d.friends = near.slice(0, 2);
    near.forEach((f, i) => {
      if (i < 2) {
        const k = i ? -0.98 : 1.02,
          x = -cs * (0.65 * k + 0.19),
          q = z + zs * (0.16 - 0.76 * k);
        f.put(x, q, Math.atan2(cs * 2.2 - x, zs * 0.1 - q));
        f.joy(i, 0.1);
      } else {
        const k = i === 2 ? 1 : -1;
        f.put(far * (BOWL.r + 0.55), -z * 0.12 + k * 0.25, -far * Math.PI * 0.5);
        // looking across the bowl, +z is on the left of somebody on its far side
        f.hug(-k * far, 0.05);
      }
    });
    // and the creature between them, a little in front
    s.pets[d.won].root.position.set(cs * 0.56, 0, z + zs * 0.16);
  }
  /** how much room somebody takes, from the shoes to the hands in the air */
  const room = (q, r, up) => ({ x: q.a.pos.x, z: q.a.pos.z, r: r * (q.tall / 1.7), lo: q.step, hi: q.step + q.tall * up });
  /** everybody round the bowl, for the picture of all of them */
  function everybody(s, d) {
    const all = [...s.people.map((q) => room(q, 0.5, 1.2)), ...s.crowd.map((q) => room(q, 0.5, 1.2))],
      { x, z } = s.pets[d.won].root.position;
    all.push({ x, z, r: 0.3, lo: 0, hi: 0.6 });
    return all;
  }
  /** the picture beside the card: whoever lost has come round, and the two stand side by side, with the creature of whoever won in front of them. Their
   * friends stand behind them where the paper leaves room for that. All of them whole, nobody else */
  function party(s, d, you) {
    const { w, h } = s.cam.paper,
      wide = (w * innerWidth) / (h * innerHeight) > 0.95,
      c = s.cam.lineup(you),
      at = (right, back) => [c.x + c.rx * right - c.cx * back, c.z + c.rz * right - c.cz * back],
      yaw = Math.atan2(c.cx, c.cz),
      all = [];
    for (const [i, right] of [[you, -0.46], [1 - you, 0.46]]) {
      const q = s.people[i];
      q.put(...at(right, 0), yaw);
      q.turn(null, true);
      all.push(room(q, 0.58, 1.36));
    }
    for (const w of s.crowd) {
      const k = d.friends.indexOf(w);
      w.root.visible = wide && k >= 0;
      if (!w.root.visible) continue;
      w.put(...at(k ? 0.98 : -0.98, 0.62), yaw);
      all.push(room(w, 0.6, 1.3));
    }
    const pet = s.pets[d.won].root;
    if (pet.visible) {
      const [x, z] = at(0, -0.42);
      pet.position.set(x, 0, z);
      pet.rotation.y = yaw;
      all.push({ x, z, r: 0.28, lo: 0, hi: 0.6 });
    }
    return { all, group: true };
  }
  /** nobody is cut in two by the edge of the picture: they are in it, or they are not there */
  function inFull(s) {
    for (const q of s.crowd) {
      const { x, z, r, lo, hi } = room(q, 0.5, 1.15),
        l = hypot(x - s.eye.x, z - s.eye.z) || 1,
        nx = ((z - s.eye.z) / l) * r,
        nz = (-(x - s.eye.x) / l) * r;
      q.root.visible = [-1, 1].every((k) =>
        [lo, hi].every((y) => {
          const [u, , far] = s.cam.see(x + nx * k, y, z + nz * k);
          return far > 0.3 && Math.abs(u) < 0.98;
        }),
      );
    }
  }
  /** what we see of it, and for how long. Seconds since it began */
  function show(s, d, dt) {
    const was = d.joy;
    d.joy += dt;
    const you = me0(s, d.won),
      cut = (name, seat) => {
        d.shot = name + seat;
        s.cam.shot(name, of(s, seat), true);
        s.cam.aspect = innerWidth / innerHeight;
        d.turned = false;
        d.fresh = true;
      },
      at = (t) => was < t && d.joy >= t;
    if (!d.shot) cut('joy', d.won);
    if (at(0.45)) {
      // out of the toy, over head and heels, and down beside the winner
      const c = s.pets[d.won];
      s.rippers[d.won].empty(true);
      c.root.rotation.y = Math.atan2(s.eye.x - c.root.position.x, s.eye.z - c.root.position.z);
      c.root.visible = true;
      c.pop(s.rippers[d.won].root.getWorldPosition(V));
    }
    // not once somebody has skipped ahead: the picture beside the card is the last one
    if (at(2.3) && !s.wait) {
      // whoever lost is not shown alone: they would stand in an empty picture
      cut('all', d.won);
      s.cam.o.all = everybody(s, d);
      s.people[d.lost].sorry();
    }
    if (at(2.6)) app.place?.heard?.({ type: 'won' });
    if (s.ended && (d.joy >= 4.2 || d.skip) && !s.wait) s.wait = 0.45;
    // room for the paper only when it is there: until then that half of the picture would be empty
    if (s.wait > 0 && s.wait <= dt) {
      s.cam.paper = s.card.free(app.ui);
      cut('end', you);
      Object.assign(s.cam.o, party(s, d, you));
    }
  }
  function halt(s) {
    if (s.halt || s.card) return;
    sound('back');
    // the same page as every other menu: arrows, controller and Escape come from there. Resume is its way back
    const P = shell(app, 'halt', { over: true, back: () => shut(), word: '' }),
      shut = () => {
        P.leave();
        s.halt = null;
        s.hands.paused(); // the Escape that closed it is not one that opens it
        s.hands.start = app.pads().some((g) => padPressed(g, 9)); // a held Start must not re-pause on the next frame
        s.hands.live = true;
      },
      b = (t, f, c = '') => el('button' + c, { type: 'button', onclick: () => (sound('pick'), f()) }, t);
    s.hands.live = false;
    s.halt = P;
    P.on = { start: () => P.node === P.root && shut() };
    P.root.append(...[el('h2', {}, s.session.online ? 'Still battling!' : 'Paused'), s.o.forfeit && el('p.forfeit', {}, s.o.forfeit), b('Resume', shut, '.hot'), taught(s) ? b('Skip practice', () => (shut(), skip(s))) : T.ripTeach.lesson > 0 && !s.session.online && s.me >= 0 && s.session.bots?.[1 - s.me] && s.session.battle.phase <= PHASE.FIGHT && b('How to play', () => (shut(), learn(s))), b('Settings', () => openSettings(P, { you: false })), b('Leave', () => leave(s))].filter(Boolean)); // prettier-ignore
    P.start();
  }
  /** something is being taught right now */
  const taught = (s) => !!s.lesson?.live;
  /** all of it, in the middle of a battle: this round begins again with it, the points stay as they were */
  function learn(s) {
    const { session, me } = s,
      b = session.battle;
    s.usedLesson = true;
    s.lesson?.free(b);
    b.setUp();
    b.go(PHASE.READY);
    b.keepOld();
    s.lesson = session.bots[1 - me] = new Lesson(me, s.lesson?.bot || session.bots[1 - me], { plan: planFor(1), from: b.round });
    s.hud.begin(s.lesson);
    s.fx.on({ type: 'round', seat: -1, tick: b.bag.tick, key: 'learn' + b.bag.tick });
    fresh(s);
    s.tally.why.fresh();
  }
  /** enough of it: the round goes on from here */
  function skip(s) {
    if (S !== s || !taught(s)) return;
    s.lesson.skip(s.session.battle);
  }
  /** the round is their own now: from here on it is written down, and nobody has to hear all that again */
  function theirNow(s) {
    s.tally.why.fresh();
    ((app.save?.data.settings || {}).learned ||= {}).lesson = 1;
    app.save?.touch?.();
  }
  function leave(s) {
    s.session.leave?.();
    if (s.o.onLeave) return s.o.onLeave();
    app.go('hub');
  }
  function close(s) {
    if (!s) return;
    app.cam.clearViewOffset();
    s.halt?.leave();
    for (const f of s.offs) f();
    s.hands?.dispose();
    s.hud.dispose();
    s.card?.dispose();
    s.fx.dispose();
    s.cues.dispose();
    s.push.dispose();
    for (const e of [...s.edges, ...s.stars]) e.dispose();
    for (const p of [...s.people, ...s.crowd]) p.dispose();
    for (const c of s.pets) c.dispose();
    for (const m of s.rippers) {
      m.root.removeFromParent();
      m.dispose();
    }
    s.bowl.dispose();
    if (S === s) S = null;
  }
  /** how far out the ring is, so many ticks before the moment to let go. Slowly at first and quickly in the end: near the band one tick is as
   * wide as in every round, and the band shows truly how much time there is */
  function radius(b, left) {
    const D = BOWL.r * 0.94 - MARK,
      p = max(1, (T.ripShot.close * b.beat) / D),
      v = left / b.beat;
    return max(0.05, MARK + D * (v > 0 ? 1 - (1 - min(1, v)) ** p : p * v));
  }
  const POINT = [0, 0];
  /** before the rip a mouse shows the place on the floor where yours shall land: what the stick would have to say for that, right and up */
  function pointed(s) {
    const b = s.session.battle,
      m = s.hands.mouse,
      p = b.land.spots[s.me],
      h = s.cam.heading;
    V.set((m.x / innerWidth) * 2 - 1, 1 - (m.y / innerHeight) * 2, 0.5).unproject(app.cam);
    app.bowl.worldToLocal(V);
    V.sub(s.eye);
    if (V.y > -0.01) V.y = -0.01; // over the horizon: as far as it goes
    const k = (s.bowl.lift + b.land.y(p.x, p.z) - s.eye.y) / V.y,
      x = clamp((s.eye.x + V.x * k - p.x) / (p.dx * T.ripCord.wide), -1, 1),
      far = s.eye.z + V.z * k - p.z,
      z = clamp(far / (p.dz * (far * p.z > 0 ? 1 : 0.5)), -1, 1);
    POINT[0] = -h.z * x + h.x * z;
    POINT[1] = h.x * x + h.z * z;
    return POINT;
  }
  /** what the stick says, on the floor at yours, in the same picture. And the other one is marked while a dash pressed now would go for them */
  function stick(s, b, dt) {
    const i = s.inputs[s.me],
      p = s.rippers[s.me].root.position,
      q = s.rippers[1 - s.me].root.position,
      r = b.rippers[s.me],
      on = b.phase === PHASE.FIGHT && !s.halt && !!r.alive && !!b.rippers[1 - s.me].alive && !s.rippers[s.me].bits;
    // it shines while a hit would meet the hard edge
    const v = s.session.view(s.me),
      best = on && !b.freeze && b.brace(s.me) > T.ripHit.isEdge;
    if (!b.freeze) s.best = best ? min(1, (s.best || 0) + dt / 0.05) : max(0, (s.best || 0) - dt / 0.08);
    s.push.put(p, q, i.x / 127, i.z / 127, !on ? 0 : can(b, s.me, 'lean') ? 1 : 0.35, v.lean, s.best, v.scrape, performance.now() / 1000); // prettier-ignore
    s.hud.feel(!on ? '' : v.scrape > 0.06 ? 'hot' : s.best > 0.5 ? 'best' : '');
    // where the dash goes is for the battle to say
    const l = taught(s) && s.lesson,
      dash = l && l.beat === 'do' && (l.step === 'dash' || l.step === 'lock'),
      to =
      (T.ripTeach.mark || dash) &&
      on &&
      !b.bag.lock &&
      (dash || hypot(i.x, i.z) > 40) &&
      (b.freeze ? s.aim > 0 : can(b, s.me, 'dash')) &&
      b.way?.(s.me, i).at;
    // the same corners round a place in the bowl: there you steer
    const goal = l?.goal;
    if (goal) s.goal = goal;
    s.aim = to || goal ? min(1, (s.aim || 0) + dt / 0.07) : max(0, (s.aim || 0) - dt / 0.07);
    if (!s.aim) s.goal = null;
    s.cues.mark(s.goal ? s.goal.x : q.x, s.goal ? s.goal.z : q.z, s.aim);
  }
  /** 0..1: the two are about to meet, so each shows how it stands with all of its body */
  function near(b) {
    const [r, o] = b.rippers,
      x = o.x - r.x,
      z = o.z - r.z,
      d = hypot(x, z) || 1,
      gap = max(0, d - RIPPER.r * (r.size + o.size)),
      come = ((r.vx - o.vx) * x + (r.vz - o.vz) * z) / d;
    return max(clamp((0.45 - gap) / 0.2), come > 0.3 ? clamp((0.55 - gap / come) / 0.2) : 0);
  }
  const SLOPE = { gx: 0, gz: 0 };
  const SHOT = { x: 0, z: 0, dx: 0, dz: 1, speed: 2 };
  /** where yours would land and which way it would go on */
  function shotOf(b, seat) {
    if (b.shot) return b.shot(seat);
    const r = b.rippers[seat],
      p = b.land.spots[seat];
    SHOT.x = p.x + r.aimX * p.dx;
    SHOT.z = p.z + r.aimZ * p.dz;
    const l = hypot(SHOT.x - r.x, SHOT.z - r.z) || 1;
    SHOT.dx = (SHOT.x - r.x) / l;
    SHOT.dz = (SHOT.z - r.z) / l;
    return SHOT;
  }
  /** the ring that closes on the band in the middle of the bowl, once, in three counts, and the line your shot will take */
  function ring(s, dt) {
    const b = s.session.battle,
      c = s.cues;
    if (s.ring) {
      // it stays where you let go, so you can see how close that was
      const q = s.ring;
      q.t += dt;
      const a = max(0, 1 - max(0, q.t - 0.35) / 0.25);
      c.ring(q.r, q.good ? 0.04 + 0.05 * exp(-q.t * 9) : 0.026, a, q.good ? '#ffd56b' : '#fff8e8');
      c.u.uBand.value.z = a;
      c.u.uBand.value.w = q.good ? 1 : 0;
      c.shotGone(1 - q.t / 0.16);
      return;
    }
    if (b.phase !== PHASE.RIP) return c.ring(0, 0, 0), c.band(0, 0, 0), c.shotGone(0);
    const i = own(s),
      me = b.rippers[i],
      left = b.beat - b.phaseT,
      wide = b.kits[i].cord.wide,
      come = taught(s) && s.lesson.launch ? 1 : min(1, b.phaseT / 14), // it waits there for the pull
      in_ = abs(left) <= wide,
      r = (s.ringR = radius(b, left - s.session.alpha)),
      lit = in_ ? (me.pull > 0.92 ? 1 : 0.5) : 0;
    c.band(radius(b, -wide - 0.5), radius(b, wide + 0.5), come, s.me < 0 ? 0 : lit);
    c.ring(r, 0.022 + 0.008 * me.pull, come, '#fff8e8');
    if (s.me < 0) return;
    // now! The hand knows it too
    if (in_ && !s.felt && me.pull > 0.05) rumble(0.3, 0.55, 90);
    s.felt = in_;
    const q = shotOf(b, i),
      h = H[i];
    let l = T.ripShot.least + T.ripShot.tip * (q.speed || 2);
    // the point stays in the bowl
    while (l > 0.22 && hypot(q.x + q.dx * l, q.z + q.dz * l) > BOWL.r * 0.93) l -= 0.02;
    c.shot(h.x, h.z, q.x, q.z, q.x + q.dx * l, q.z + q.dz * l, come, s.colours[i]);
  }
  /** what is drawn lies between the last two ticks, so up to one behind. Yours is drawn where it is now, and leans the way the stick says in the same
   * picture. Not into the other one: whoever is about to touch is shown touching when they do */
  function ahead(s, m, v, stopped) {
    const b = s.session.battle,
      r = b.rippers[s.me],
      o = b.rippers[1 - s.me],
      was = b.old?.[s.me],
      free = b.phase === PHASE.FIGHT && !b.freeze && !stopped && !v.cut && r.alive;
    s.lead += ((free ? clamp((hypot(r.x - o.x, r.z - o.z) - RIPPER.r * (r.size + o.size)) / 0.12) : 0) - s.lead) * 0.5;
    const p = m.root.position,
      R = s.land.R * 0.999;
    p.x += (r.vx / 60) * s.lead;
    p.z += (r.vz / 60) * s.lead;
    if (hypot(v.x, v.z) <= R) {
      // still in the bowl, so it is drawn in the bowl: past the lip the ground lies a metre lower, and the camera would rush after it
      const d = hypot(p.x, p.z);
      if (d > R) (p.x *= R / d), (p.z *= R / d);
      p.y += s.land.y(p.x, p.z) - s.land.y(v.x, v.z);
    }
    if (!free || !was) return;
    const a = s.session.alpha,
      i = s.inputs[s.me],
      k = 1 - exp(-0.92 * (s.dt * 60)), // three fifths of it in the first picture, all of it in the third
      // no more than the stick really does: nothing while dazed, held, blocking or helpless, a third while it dashes
      does = r.stun || r.hold || r.stuck || r.tuck || r.guardT || r.open ? 0 : (r.dashT ? 0.4 : 1) / 127,
      // how far the stick is in only says how quickly it tips
      far = hypot(i.x, i.z),
      full = far > T.ripMove.dead * 127 ? (127 / far) * does : 0,
      x = ((s.lx += (i.x * full - s.lx) * k) - was.leanX - (r.leanX - was.leanX) * a) * T.ripShot.nudge,
      z = ((s.lz += (i.z * full - s.lz) * k) - was.leanZ - (r.leanZ - was.leanZ) * a) * T.ripShot.nudge;
    v.tiltX += x;
    v.tiltZ += z;
    v.tilt = hypot(v.tiltX, v.tiltZ);
  }
  function update(dt) {
    const s = S;
    if (!s) return;
    s.dt = dt;
    const b = s.session.battle,
      held = s.halt && !s.session.online,
      sweeping = s.sweep > 0,
      coming = sweeping || !!s.fx.entrance?.on, // a Riplord comes in, and the battle waits
      stopped = held || coming;
    if (s.done?.joy > 0.5 && !s.card?.root.isConnected && s.hands.any()) s.done.skip = true;
    if (s.hands.paused() && !s.halt) halt(s);
    if (sweeping) {
      if (!held) s.sweep -= dt;
      if (s.hands.any() && s.sweep < 2.4) s.sweep = 0;
      if (s.sweep <= 0 && s.fx.entrance) s.fx.entrance.wait = false;
      if (s.sweep <= 0) s.fx.entrance?.on ? s.cam.shot('wide', of(s, own(s)), true) : (s.cam.shot('launch', of(s, own(s)), true), s.hud.show(true));
    } else if (coming) {
      const any = s.hands.any();
      if (!held) s.fx.entrance.update(dt, any);
      if (!s.fx.entrance.on) s.cam.shot('launch', of(s, own(s)), false, 1.6), s.hud.show(true);
    }
    if (!stopped) {
      if (s.me >= 0) {
        // where yours is on the screen, for the mouse
        app.bowl.localToWorld(V.copy(s.last[s.me]));
        const at = app.R.project(V, W);
        s.at = { x: at.x * innerWidth, y: at.y * innerHeight };
        const i = s.hands.read({ phase: b.phase, ripped: !!b.rippers[s.me].ripped, heading: s.cam.heading, from: s.at, point: b.phase <= PHASE.RIP && pointed(s), dt }); // prettier-ignore
        s.inputs[s.me] = i;
        if (b.phase === PHASE.RIP && !b.rippers[s.me].ripped && hypot(i.x, i.z) > 50 && (s.aimed += dt) > 0.3 && !s.hud.did.has('aim')) s.hud.used('aim'); // prettier-ignore
        if (b.phase === PHASE.FIGHT && hypot(i.x, i.z) > 60 && (s.leaned = (s.leaned || 0) + dt) > 0.7) (s.leaned = 0), s.hud.used('lean'); // prettier-ignore
      }
      // slow is what comes after the hit: the hit stop itself is long enough as it is
      if (s.off > 0 && (s.off -= dt) <= 0) s.cam.shot('battle', {}, false, 1.5);
      const slow = s.slow > 0 && !(b.freeze > 0);
      if (slow) s.slow -= dt;
      // what is being taught is all that works meanwhile
      if (s.lesson) s.lesson.right = { x: -s.cam.heading.z, z: s.cam.heading.x };
      if (s.lesson?.give && s.me >= 0) s.inputs[s.me] = s.lesson.give(s.inputs[s.me], b);
      const rate = slow ? 0.28 : s.lesson ? s.lesson.pace(s.inputs[s.me], b) : 1;
      if (!s.session.online) s.session.speed = rate;
      s.fx.graded = taught(s); // the strip says how the launch was
      if (s.me >= 0) s.tally.see(b);
      s.session.advance(dt, s.inputs);
      if (S !== s) return;
      const teaches = taught(s);
      if (s.taught && !teaches) theirNow(s);
      s.taught = teaches;
      dt *= rate;
    }
    // while they fight, nobody looks at the folds in the shadow of the two who play
    const plain = b.phase === PHASE.FIGHT;
    if (plain !== s.plain) (s.plain = plain), s.people.forEach((p) => p.shade.on(plain));
    s.bowl.see(b.phase === PHASE.READY || b.phase === PHASE.RIP ? 0 : b.floorT, stopped || b.freeze ? 0 : dt, !!b.resting);
    // people first: a Lil Ripper that has not been let go hangs in their hand
    const still = b.freeze > 0 && b.freezeBy > 0 ? 0.12 : 1,
      pd = held ? 0 : dt * still;
    for (let i = 0; i < 2; i++) {
      s.people[i].pull(b.rippers[i].pull);
      if (pd) s.people[i].update(pd, s.last[i], s.last[1 - i]);
    }
    for (let i = 0; i < 2; i++) {
      const v = s.session.view(i),
        r = b.rippers[i],
        m = s.rippers[i],
        L = s.last[i],
        hung = !r.ripped && b.phase <= PHASE.RIP;
      if (hung) {
        s.hung[i] = true;
        s.people[i].hand(H[i]).y -= s.bowl.lift;
        m.root.position.copy(H[i]);
        m.ground(0, 0, 0, 0);
        m.stand();
        m.pose({ angle: s.people[i].a.yaw, spin: 0, tilt: 0, tiltX: 0, tiltZ: 0 });
        m.parts.crown.rotation.x = m.sweep.rotation.x = 0;
        s.cues.under(i, v, 9, 0);
      } else {
        // out of the hand and into the simulation's path within a few frames. Somebody far away let go a moment before we hear of it, so theirs
        // is well on its way by then: more frames, and nobody sees it jump
        if (s.hung[i]) s.out[i] = 0;
        s.hung[i] = false;
        const far = s.session.online && s.me >= 0 && i !== s.me,
          k = (s.out[i] = min(1, s.out[i] + (stopped ? 0 : dt * still) / (far ? 0.3 : 0.12)));
        // in pieces it is no longer a spinning top: the pieces fly by themselves
        if (!m.bits) {
          m.root.position.set(v.x, v.y, v.z);
          if (i === s.me) ahead(s, m, v, stopped);
          if (b.bag.lock) {
            // bitten together: a tremble, and with the flash they spring apart. That is the moment to dash
            const q =
              0.05 *
              (i ? 1 : -1) *
              apart(b.bag.lock - b.bag.lockAt + (b.freeze ? 0 : s.session.alpha));
            m.root.position.x += b.bag.lockNX * q;
            m.root.position.z += b.bag.lockNZ * q;
          }
          if (k < 1) m.root.position.lerp(H[i], 1 - k * k * (3 - 2 * k));
          s.land.slope(v.x, v.z, SLOPE);
          m.ground(SLOPE.gx, SLOPE.gz, max(0, v.y - s.land.y(v.x, v.z)), v.scrape);
          m.pose(v);
          // how well it stands, seen before the hit: firm, off balance, dazed
          const q = b.rippers[i],
            w = b.rippers[1 - i];
          m.stand(b.phase === PHASE.FIGHT && q.alive ? b.brace(i) : -1, w.x - q.x, w.z - q.z, !!(q.stun || q.open), q.guardT ? 0 : near(b)); // prettier-ignore
        }
        const h = max(0, v.y - s.land.y(v.x, v.z));
        s.cues.under(i, v, h, b.phase === PHASE.END || !r.alive || hypot(v.x, v.z) > BOWL.r ? 0 : 1);
      }
      if (!s.size || s.size[i] !== v.size) m.root.scale.setScalar(v.size || 1);
      (s.size ||= [1, 1])[i] = v.size;
      L.x = m.root.position.x;
      L.y = m.root.position.y + s.bowl.lift + RIPPER.h / 2;
      L.z = m.root.position.z;
      if (!stopped) m.update(dt * still);
      if (!hung && !m.bits && r.alive && hypot(v.x, v.z) < BOWL.r) m.clear(s.land);
      if (!hung && !m.bits && b.phase === PHASE.FIGHT) s.grind.at(i, m.root, v, stopped || b.freeze ? 0 : dt);
      // a guard is seen at once, as a white shield. It stays for as long as it holds, a little quieter
      s.up[i] = r.guardT ? max(s.up[i] - dt * 5, 0.55) : max(0, s.up[i] - dt * 9);
      s.stars[i].put(m.root.position, s.eye, !hung && r.alive && !m.bits && b.phase === PHASE.FIGHT ? v.helpless : 0, performance.now() / 1000); // prettier-ignore
      s.edges[i].put(
        m.root,
        m.tilted,
        W.copy(s.eye).setY(0),
        !hung && !!r.alive && !m.bits && b.phase === PHASE.FIGHT,
        s.up[i],
      );
    }
    ring(s, stopped ? 0 : dt);
    if (s.me >= 0) stick(s, b, stopped ? 0 : dt);
    if (s.sudden && !s.done) {
      const g = b.bag.sudden || 0;
      if (g > T.ripSudden.breath && !s.cam.wild)
        (s.cam.wild = true), s.cam.name === 'sudden' && s.cam.shot('battle', {}, false, 2);
      // online it can turn out that it never came to that
      if (!g && b.phase === PHASE.FIGHT) {
        s.sudden = s.cam.wild = false;
        for (const w of s.crowd) w.wild(false);
        s.cam.shot('battle', {}, false, 1);
      }
    }
    if (pd) for (const w of s.crowd) w.update(pd, s.last[0], s.last[1]);
    if (s.me >= 0 && !s.ended && !taught(s) && b.phase >= PHASE.RIP) s.tally.frame(b.phase === PHASE.FIGHT && !stopped ? dt : 0, b.rippers[s.me].spin); // prettier-ignore
    if (!held) s.fx.update(dt, s.session);
    if (s.word) say(s, s.word), (s.word = null);
    stack(s.fx.numbers.all);
    // after a round: how it went, the one who did it, the one it happened to, and on. After the match: everything
    const d = s.done;
    if (d && !stopped) {
      d.t += dt;
      const f = s.cam.name === 'finish' && s.cam.o;
      // the picture goes with whoever lost, wherever they end up
      if (f) (f.x = s.last[d.lost].x), (f.y = s.last[d.lost].y), (f.z = s.last[d.lost].z);
      if (!d.near && d.t > (d.how === 'spent' ? 0.05 : d.how === 'out' ? 0.3 : 0.45) && d.step === 0 && d.joy === undefined) {
        d.near = true;
        const at = s.last[d.lost];
        s.cam.shot('finish', { seat: d.lost, x: at.x, y: at.y, z: at.z, away: d.how === 'out' }, false, 1.15);
      }
      if (d.joy !== undefined) show(s, d, dt);
      else if (d.match) d.t > 1.45 && joy(s, d);
      else if (d.step === 0 && d.t > 1.2) {
        d.step = 1;
        s.cam.shot('person', of(s, d.won), true);
        s.people[d.won].joy(0.1);
      } else if (d.step === 1 && d.t > 1.8) {
        d.step = 2;
        s.cam.shot('person', of(s, d.lost), true);
        s.people[d.lost].sorry(0.05);
      }
    }
    s.cam.aspect = innerWidth / innerHeight;
    s.cam.free = Math.max(0.55, 1 - (2 * (s.hud.thumbs?.side || 0)) / innerWidth); // the buttons for thumbs stand beside the bowl, not on it
    s.cam.quiet = !!(s.fx.cuts?.a || s.fx.faces?.a || s.fx.faces?.duel); // a face or a strip has the stage
    s.cam.update(held ? 0 : dt, s.last[0], s.last[1], taught(s) ? null : s.fx.shake);
    const c = app.cam,
      p = s.cam;
    c.near = 0.05;
    c.position.set(p.pos.x, p.pos.y, p.pos.z);
    c.up.set(0, 1, 0);
    c.lookAt(p.at.x, p.at.y, p.at.z);
    if (p.roll) c.rotateZ(p.roll);
    app.R.setLens(p.fov, 0);
    // beside the card the picture slides over into the part that is free
    if (p.shift.x || p.shift.y) c.setViewOffset(innerWidth, innerHeight, (-p.shift.x * innerWidth) / 2, (p.shift.y * innerHeight) / 2, innerWidth, innerHeight); // prettier-ignore
    else if (c.view) c.clearViewOffset();
    app.bowl.worldToLocal(s.eye.copy(c.position));
    if (d?.fresh) {
      d.fresh = false;
      // both of them look at us, not only whoever won
      if (s.cam.name === 'end' || s.cam.name === 'all') s.people[1 - s.cam.o.seat].turn(s.eye, true);
      if (s.cam.name !== 'end') inFull(s);
    }
    // whoever is in the picture alone turns to us
    if (d && s.cam.o.seat !== undefined && s.cam.name !== 'finish') {
      const p = s.people[s.cam.o.seat];
      p.turn(s.eye, d.shot !== undefined && !d.turned);
      d.turned = true;
    }
    if (d?.joy !== undefined) for (const c of s.pets) c.root.visible && c.update(stopped ? 0 : dt);
    // how it went, once the word for it has been read, until the next rip
    if (s.me >= 0) {
      const w = T.ripTeach.reasons && b.phase >= PHASE.POINT && !(s.lesson?.plan.length > 1 && !s.lesson.r) ? s.tally.why.round : null;
      s.told = d && w ? (s.told || 0) + (stopped ? 0 : dt) : b.phase === PHASE.READY ? s.told : 0;
      if (s.told > 0.55 && w) s.hud.why(w.line, w.won);
      else if (!s.told && b.phase !== PHASE.READY) s.hud.why('');
    }
    if (s.lesson?.goal) {
      // where the place to steer to is on the glass
      const { x, z } = s.lesson.goal,
        [u, v] = s.cam.see(x, s.land.y(x, z) + s.bowl.lift, z);
      s.cam.where.goal = { x: (u + 1) / 2, y: (1 - v) / 2, h: 0 };
    }
    // nothing is said over a big face
    if (s.lesson) s.hud.teach(s.lesson, b, s.hands.device, s.cam.where, !stopped && !s.done?.match && !s.fx.cuts.a && !s.fx.faces.duel);
    s.hud.update(b, s.hands, s.cam.quiet, stopped ? 0 : dt);
    // numbers and words of fx keep off the two Lil Rippers, and off these buttons too
    s.hud.keep(s.fx.numbers.disc);
    s.fx.numbers.strip = s.lesson ? s.hud.strip : null;
    s.hud.faced(!!(s.fx.cuts.a || s.fx.faces.duel));
    for (let i = 0; i < 2; i++) s.cues.health(i, s.hud.health(i, HP), performance.now() / 1000);
    s.cues.from(s.eye.x, s.eye.z);
    if (s.card) {
      if (s.wait > 0) {
        if ((s.wait -= dt) <= 0) {
          app.ui.append(s.card.root);
          s.card.start();
        }
      } else s.card.update(dt, app.pads());
    }
  }
  return {
    async enter(o) {
      const learned = app.save?.data.settings?.learned || {},
        mine = (o.me ?? 0) >= 0 && !o.session?.online,
        // whoever moves the clock by hand (tools) asks for it
        first = o.lesson ?? (T.ripTeach.lesson && !learned.lesson && !app.hold),
        s = open({ ...o, teach: !!(mine && first) });
      app.focus.position.set(app.square.x, app.square.y + 0.3, app.square.z);
      update(1e-4);
      await s.fx.warm?.();
      if (S !== s) return; // left in the meantime
      // the marks round the two only show once they fight: drawn once now, so that the first picture of the fight does not wait for them. This
      // picture is seen: they are a speck in it (cues.js), and hidden again after it
      const marks = [...s.edges, s.push].map((e) => e.mesh).concat(s.stars.map((q) => q.root)),
        were = marks.map((m) => m.visible);
      for (const m of marks) m.visible = true;
      app.R.render(1e-4, app.focus);
      marks.forEach((m, i) => (m.visible = were[i]));
    },
    update,
    leave() {
      close(S);
    },
    /** for tests */
    get now() {
      return S;
    },
  };
};
