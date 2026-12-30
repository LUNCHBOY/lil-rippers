// The people of the alley. The town decides which neighbours and cast members are present.
//
//   const folk = new Folk(app, place, { me })         me: the id of whoever is being played, or roam.me
//   folk.update(dt, player)                           every frame. player: { x, y, z, yaw, vx, vz }
//   folk.near(player, look, wants) -> { who, words, act, f } | null   the one thing to offer now. who: their id. act: 'talk' or 'battle'
//                                                     look: the way the picture looks. wants(id): the journal still asks for them. f: near.js, meant
//   folk.talk(who) -> { lines, battle }               they say it themselves, beside their head. battle: a seat for the battle screen, or null
//   folk.battle(who, { seat })                        off to the public bowl, and afterwards back to where you stand now
//   folk.solid                                        [{ x, y, z, r }] whoever stands near you
//   folk.leave()                                      everybody away
//
// day.js     who is where, when. From a seed and the clock alone: every computer sees the same      habits.js  what everybody likes to do
// person.js  one of them, drawn        acts.js  what they do, as poses      props.js  what they hold      faces.js  why nobody looks evil
// shade.js   shadows of those further off
// duel.js    the battle at the bowl    slip.js  what they say               words.js  the lines           neighbours.js wears.js  who they are
//
// What hangs on you (they step aside, look, talk, remember) is only on this computer. Somebody you hold up is late afterwards, and catches up.
import { THREE } from '../../render.js';
import { CAST, personOf } from '../../cast/index.js';
import { heightOf } from '../../net/cast.js';
import { Build } from '../shop/kit.js';
import { Day } from './day.js';
import { way } from './way.js';
import { wipe } from '../roam/wipe.js';
import { meant, KEEP, WANTED } from '../roam/near.js';
import { Shade } from './shade.js';
import { CatDay } from './catday.js';
import { Gather } from './gather.js';
import { ALLEY, townOf, seatOf, lineOf } from './town.js';
import { atHome } from '../cup/rivals.js';
import { Person } from './person.js';
import { paints } from './joined.js';
import { Duel } from './duel.js';
import { Slip } from './slip.js';
import { cat } from './props.js';
import { AFOOT, BUSY, HOLDS } from './acts.js';
import { AGAIN, CHAMP, BABY as BA } from './words.js';
import { BABY } from './habits.js';
const { hypot, atan2, sin, cos, min, max, exp, abs, floor, PI } = Math,
  SEED = 7,
  SPEND = 1.9, // ms a picture for new poses
  AHEAD = 2.3, // so far ahead they see you standing in their way
  BERTH = 0.72, // and so far beside you they walk past
  NEAR = 0.62, // nobody stands or walks closer to you than that
  REACH = 1.9, // so near you can talk to them
  HELD = 0.35, // so much whoever you talk with is ahead of the others (near.js, meant)
  MISSED = 20, // seconds
  CHEWED = 4, // so far into acts.js, slurp, they sit up between two mouthfuls
  ASIDE = 14, // out of the picture and so far away: they are looked after only now and then
  NAP = 0.2, // seconds between two of those times
  PAGE = 1.6, // so long after their line the Riplord opens the journal
  CHEER = 7, // seconds of it when the Riplord has been beaten
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  WATCHING = new Set(['watch', 'cheer', 'babble', 'plop', 'coach', 'floor']),
  // nobody drops these to wave
  STILL = new Set(['idle', 'peer', 'warm', 'read', 'lean', 'nodlean', 'watch', 'cheer', 'keep', 'coach', 'groove', 'hide', 'stretch', 'chat']); // prettier-ignore
/** what stays between two visits: bodies take a while to make, and a battle must not wipe the alley */
const kept = { bodies: {}, days: {}, back: null, n: {}, fought: null };
export default class Folk {
  constructor(app, place, { me, now } = {}) {
    this.app = app;
    this.place = place;
    this.me = personOf(me?.person?.id || me?.person || me?.id || me || app.save?.data?.who).id;
    this.eyes = 0.9 * heightOf(personOf(this.me));
    this.now = now ?? Date.now() / 1000;
    const town = (this.town = townOf(place, this.me, this.now)),
      at = place.spots?.[town.spot] || null,
      who = [
        ...CAST.filter((p) => p.id !== this.me && (town.cast === true || town.cast.includes(p.id))),
        ...town.people,
      ];
    // bodies of places you have left. Those of the alley stay, you always come back there
    for (const id in kept.bodies)
      if (id[0] !== 'p' && !ALLEY.people.some((p) => p.id === id) && !who.some((p) => p.id === id)) kept.bodies[id].dispose(), delete kept.bodies[id]; // prettier-ignore
    this.day = kept.days[place.name + this.me + (town.key || '')] ||= new Day({ seed: SEED, people: who.map((p) => p.id), seats: place.seats, stands: [...(place.stands?.length ? place.stands : SPARE), ...(town.stands || [])], paths: place.paths, bowl: at, habits: town, clear: town.tight && app.phys?.ray ? way(app.phys) : null }); // prettier-ignore
    this.root = new THREE.Group();
    this.root.name = 'folk';
    this.root.matrixAutoUpdate = false; // it stays where it is. Otherwise three.js takes it as moved for every picture, and all who are hidden with it
    app.scene.add(this.root);
    this.people = [];
    this.by = {};
    this.of = this.of.bind(this);
    this.wanted = who;
    this.solid = [];
    this.guests = null; // whoever a place brings along by itself and nobody may walk through: [{ x, y, z, r }]
    this.slip = new Slip(app);
    this.talking = null;
    this.waved = new Set();
    this.wait = 0;
    this.first = 0;
    this.shade = new Shade(26);
    this.root.add(this.shade.mesh);
    this.purse = { left: 0, made: 0, cost: 0.45 };
    if (at) {
      this.duel = new Duel(app.R, at, !town.bowl);
      this.root.add(this.duel.root);
    }
    if (at && town.cat && who.some((p) => p.id === town.cat)) {
      this.cat = cat();
      this.catday = new CatDay(this.day, town.cat);
      this.root.add(this.cat.root);
    }
    const stool = this.day.places['bikes-keeper'];
    if (stool) {
      const b = new Build().cyl(0.15, 0.17, 0.04, '#d8472f', [0, 0.28, 0], { n: 18 });
      for (let i = 0; i < 3; i++) b.cyl(0.014, 0.014, 0.28, '#3b3040', [sin(i * 2.1) * 0.11, 0.14, cos(i * 2.1) * 0.11], { n: 7 }); // prettier-ignore
      this.stool = b.mesh({ brush: 0.4 });
      this.stool.position.set(stool.x - sin(stool.yaw) * 0.04, stool.y || 0, stool.z - cos(stool.yaw) * 0.04);
      this.root.add(this.stool);
    }
    // only here are they loaded at all
    if (town.dogs) import('./dogs.js').then((m) => this.root.parent && (this.dogs = new m.Dogs(this, place))).catch((e) => ((this.dogless = true), console.warn('no dogs:', e.message))); // prettier-ignore
    // straight from a battle: the other one is still there
    this.back = kept.back;
    kept.back = null;
    // and from the Riplord's: everybody still stands round the bowl
    this.lord = town.riplord?.id || null;
    this.state = '';
    this.age = 0;
    if (this.lord && at && kept.fought === place.name) this.come(true), (this.state = 'ready');
    kept.fought = null;
  }
  /** a friend walks about as this person: then nobody else here looks like them */
  without(id) {
    this.wanted = this.wanted.filter((p) => p.id !== id);
    const p = this.by[id];
    if (!p) return;
    p.root.removeFromParent();
    this.people = this.people.filter((q) => q !== p);
    delete this.by[id];
    if (this.talking?.p === p) this.talking = null;
  }
  /** somebody of here battles a friend at the bowl, and roam draws them meanwhile. Their entry, or null when nobody here has that id */
  lend(id) {
    const who = this.by[id]?.me || this.wanted.find((p) => p.id === id) || null;
    if (who) this.without(id);
    return who;
  }
  /** a game of a place wants somebody beside it: they walk over and stay, until stage(id, null). Who is not about, or far away, stays away.
   * at: { x, y, z, yaw }, left out: where they already stand. act: from acts.js */
  stage(id, at, act = 'watch') {
    const p = this.by[id];
    if (!p) return null;
    if (at === null) p.staged = null;
    else if (at ? hypot(p.s.x - at.x, p.s.z - at.z) < 6 : p.staged) p.staged = { ...p.staged, y: 0, ...at, id: 'staged', act, t0: this.now }; // prettier-ignore
    return p.staged;
  }
  /** and back into their day */
  give(id) {
    if (!this.day.people.includes(id)) return;
    const who = this.town.people.find((p) => p.id === id) || CAST.find((p) => p.id === id);
    if (who && !this.by[id] && !this.wanted.includes(who)) this.wanted.push(who);
  }
  of(who) {
    return this.by[who?.id || who] || this.dogs?.of(who);
  }
  /** what they remember of you: 'w' you won, 'l' you lost */
  get memory() {
    const s = this.app.save?.data?.settings;
    return s ? (s.folk ||= {}) : {};
  }
  join(who) {
    const p = (kept.bodies[who.id] ||= new Person(this.app.R, who, this.app.phys));
    p.state = { x: 0, z: 0 };
    p.behind = 0;
    p.ox = p.oz = p.px = p.pz = p.turn = 0;
    p.spot = null;
    p.react = 0;
    p.stirAt = 9;
    p.stir = 0;
    p.look = null;
    p.first = p.leans = false;
    p.new = true;
    p.phys = this.app.phys;
    p.cut();
    this.root.add(p.root);
    if (!wipe.on) paints(this.app.R, p.root); // before that roam does it for all of them
    this.people.push(p);
    this.by[p.id] = p;
    const b = this.back;
    if (b?.who === p.id) {
      p.behind = max(0, this.now - b.now);
      p.react = b.result ? 5.5 : 0;
      p.reactT = 0;
      p.won = b.result ? !b.result.won : false;
      p.turned = b.stand;
      this.back = null;
      if (b.result) this.memory[p.id] = b.result.won ? 'w' : 'l';
      this.app.save?.touch?.();
    }
    return p;
  }
  /** quickly while the stroke of paint still covers the picture (roam waits for it there: first()). Otherwise the nearest first, and only now and then one:
   *  a body takes 20 to 50 ms to make, and whoever is running must not feel it */
  arrive(player) {
    const t0 = performance.now(),
      covered = wipe.on,
      b = this.back?.who;
    if (!covered && (this.beat = (this.beat || 0) + 1) % 9 !== 1) return;
    for (const w of this.wanted) (w.o_ ||= {}), (w.d_ = w.id === b ? -1 : hypot(this.day.where(w.id, this.now, w.o_).x - player.x, w.o_.z - player.z)); // prettier-ignore
    this.wanted.sort((a, c) => a.d_ - c.d_);
    // roam waits as long as somebody is missing. The last one waits for the dogs, so that they are ready, too, before the picture opens
    const last = covered && this.town.dogs && !this.dogs?.list.length && !this.dogless ? 1 : 0;
    if (this.wanted.length <= last) return;
    do this.join(this.wanted.shift()).join();
    while (covered && this.wanted.length > last && performance.now() - t0 < 60);
    if (covered && !this.wanted.length) this.warm();
  }
  /** the paints for their joined meshes: the graphics card starts on all of those together */
  warm() {
    for (const p of this.people) p.one?.each(() => paints(this.app.R, p.one.mesh));
  }
  update(dt, player) {
    if (!(dt > 0)) return;
    this.now += dt;
    const { app, day, duel } = this,
      cam = app.cam,
      you = player || FAR;
    this.you = you;
    if (this.wanted.length) this.arrive(you);
    const t = this.talking;
    if (t) {
      t.t -= dt;
      if (t.t < 0 || hypot(t.p.s.x - you.x, t.p.s.z - you.z) > 2.7) this.talking = null;
    }
    this.eye = { x: you.x, y: (you.y || 0) + this.eyes, z: you.z };
    if (this.lord) this.riplord_(dt, you);
    const shake = max(duel ? this.stirred(dt) : 0, this.lord ? this.cheer(dt) : 0);
    this.solid.length = 0;
    if (this.guests) this.solid.push(...this.guests);
    // where the bowl is ours nothing else stops you
    if (duel?.bowl) this.solid.push((this.round ||= { x: duel.at.x, y: duel.at.y || 0, z: duel.at.z, r: 1.2 }));
    for (const p of this.people) this.turn(p, dt, you, shake);
    this.part(dt, you);
    // another one begins every time: nobody is always the last to get a turn
    const l = this.people,
      n = l.length;
    this.peek(cam);
    // as many new poses as fit in SPEND here, on this computer. Whoever stands next to you comes first and always gets one
    const purse = this.purse;
    purse.left = max(1, min(8, SPEND / purse.cost));
    purse.made = 0;
    purse.sewn = false;
    const from = performance.now();
    // (by five; where that would come back to the same one again and again, by seven)
    this.first = (this.first + (n % 5 ? 5 : 7)) % (n || 1);
    for (let i = 0; i < n; i++) l[(this.first + i) % n].draw(dt, cam, purse);
    // slowly, so that one hiccup changes nothing
    if (purse.made) purse.cost += (min(3, (performance.now() - from) / purse.made) - purse.cost) * 0.04;
    this.shades();
    this.dogs?.update(dt, you, shake, cam);
    if (this.cat) this.pet(dt, cam);
    this.slip.update(dt, this.people, player && this.eye, heightOf(personOf(this.me)) / 1.68);
  }
  /** who is behind a house? One of them a picture. Whoever is hidden is not drawn and hardly costs anything */
  peek(cam) {
    const l = this.people,
      phys = this.app.phys,
      p = l[(this.peeked = ((this.peeked || 0) + 1) % (l.length || 1))];
    if (!p || !phys?.ray) return;
    const e = cam.position,
      x = p.s.x - e.x,
      y = p.s.y + p.high - 0.1 - e.y,
      z = p.s.z - e.z,
      d = hypot(x, z) || 1;
    if (d < 7) return void (p.hid = false);
    // the head, and a good step to each side of it: whoever comes round a corner is there before you see them
    let hid = true;
    for (let i = -1; i < 2 && hid; i++) {
      const a = x + (z / d) * 0.75 * i,
        b = z - (x / d) * 0.75 * i,
        far = hypot(a, y, b);
      hid = phys.ray(e.x, e.y, e.z, a / far, y / far, b / far, far, phys.now || 0, 0, 'sight') < far - 0.9;
    }
    p.hid = hid;
  }
  /** the two who are nearest cast shadows of their own */
  shades() {
    let a = null,
      b = null;
    for (const p of this.people) {
      if (!p.seen || p.far > 7) continue;
      if (!a || p.far < a.far) (b = a), (a = p);
      else if (!b || p.far < b.far) b = p;
    }
    this.shade.begin();
    for (const p of this.people) {
      p.sharp = p === a || p === b;
      // also of those just outside the picture: their shadow may be in it
      const under = p.seat > 0 ? p.back * 0.7 : 0; // under them, not under their feet
      if (!p.dark && p.far < 20 && !p.hid)
        this.shade.add(p.s.x - sin(p.s.yaw) * under, p.s.y, p.s.z - cos(p.s.yaw) * under, p.s.yaw, p.high, p.tall);
    }
    this.shade.end();
  }
  stirred(dt) {
    const { duel, app } = this,
      e = app.cam.position;
    if (this.place.hero || this.place.friends || this.gather) return duel.rest(), 0;
    duel.update(dt, this.now, this.day, (id) => {
      const p = this.by[id];
      return p && p.what === 'duel' ? p : p && !this.day.where(id, this.now, (p.d_ ||= {})).walk && p.behind < 2 ? p : undefined; // prettier-ignore
    }, hypot(e.x - duel.at.x, e.z - duel.at.z)); // prettier-ignore
    return duel.stirred;
  }
  /** whoever is far away and out of the picture is asked only a few times a second where they are: a long place must not cost more than a small one */
  turn(p, dt, you, shake) {
    p.idle = !p.seen && p.far > ASIDE && !p.new && p.react <= 0 && this.talking?.p !== p && hypot(p.s.x - you.x, p.s.z - you.z) > ASIDE;
    if (!p.idle) return this.one(p, dt + (p.nap || 0), you, shake), void (p.nap = 0);
    // not all of them in the same picture
    if ((p.nap = (p.nap || 0) + dt) < NAP + (p.n % 5) * 0.01) return;
    dt = p.nap;
    p.nap = 0;
    p.new = true;
    this.one(p, dt, you, 0);
  }
  /** where they are now: at the bowl for the Riplord, or in the middle of their day */
  whereOf(p) {
    const now = this.now - p.behind,
      o = p.where || (p.where = {}),
      g = this.gather,
      s = p.staged;
    if (s) return Object.assign(this.day.where(p.id, now, o), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, walk: false, act: s.act, t: this.now - s.t0, place: s, stop: s }); // prettier-ignore
    if (g?.ends && !p.seen && p.far > 9 && g.on[p.id]) g.skip(p.id), (p.new = true);
    return g?.where(p.id, now, o) || this.day.where(p.id, now, o);
  }
  /** what a round says about how something is done there: ['wheel', 'potter', 90, { with: { bench: 0.6 } }] */
  with(p, at, act) {
    return this.town.rounds[p.id]?.find(([w, a]) => a === act && (w === at.id || w === at.tag))?.[3]?.with;
  }
  // ---- the Riplord. place.riplord { state, page(), battle(crowd) } is the tour's; until it is there they are early
  get riplord() {
    const p = this.lord && this.by[this.lord];
    return p ? { p, at: p.s, state: this.state || 'early' } : null;
  }
  come(here) {
    const { phys } = this.app,
      small = (id) => heightOf(this.town.people.find((p) => p.id === id) || personOf(id)) < 1.45;
    this.gather = new Gather(this.day, {
      lord: this.lord,
      now: this.now,
      here,
      small,
      unseen: (id) => !this.by[id]?.seen && !(this.by[id]?.far < 9),
      free: (x, y, z) => !phys?.near || (phys.near(x, y + 0.7, z, phys.now || 0, 'crew').d > 0.27 && abs((phys.ground(x, y + 0.5, z, 0, 'crew') ?? -9) - y) < 0.12), // prettier-ignore
    });
  }
  riplord_(dt, you) {
    const { place, gather } = this,
      r = place.riplord,
      state = r?.state || this.state || 'early';
    this.age += dt;
    if (state !== this.state) {
      const was = this.state;
      this.state = state;
      if (state === 'ready' && !gather && this.day.bowl) {
        // while the picture is still closed they are there already
        const here = wipe.on || this.age < 0.6;
        this.come(here);
        if (here) for (const p of this.people) p.new = true;
        this.greeted = false;
      } else if (state !== 'ready' && gather) {
        if (was === 'ready' && state === 'beaten') this.joy = CHEER;
        else gather.end(this.now);
      }
    }
    if (gather) {
      // you come up to them: they are glad about it, once
      if (state === 'ready' && !this.greeted && hypot(you.x - this.day.bowl.x, you.z - this.day.bowl.z) < 5.5) (this.greeted = true), (this.joy = 2.4); // prettier-ignore
      if (state !== 'ready' && !(this.joy > 0)) gather.end(this.now);
      if (gather.ends && gather.over()) this.gather = null;
    }
    // the line is over: the page of the journal, where one sees what is missing
    if (this.page > 0 && (this.page -= dt) <= 0 && this.talking?.p.id === this.lord) r?.page?.();
  }
  /** how much those round the bowl cheer now */
  cheer(dt) {
    if (!(this.joy > 0)) return 0;
    const beat = floor(this.joy / 2.3);
    this.joy -= dt;
    return floor(this.joy / 2.3) !== beat || !this.loud ? ((this.loud = true), 1) : ((this.loud = this.joy > 0), 0);
  }
  ask(p) {
    const l = p.me,
      k = (kept.n[p.id] = (kept.n[p.id] ?? -1) + 1),
      r = this.place.riplord,
      again = this.talking?.p === p,
      state = this.state || 'early';
    if (again && state !== 'early' && r?.battle) {
      kept.fought = this.gather ? this.place.name : null;
      r.battle(this.crowd(p));
      return { lines: [], battle: null, off: true };
    }
    const lines = state === 'early' ? [l.early[k % l.early.length]] : [state === 'ready' ? l.ready : l.beaten];
    this.talking = { p, t: 7 };
    p.greet = 0;
    this.slip.say(p, lines, 3.2);
    this.page = state === 'early' ? PAGE : 0;
    return { lines, battle: null };
  }
  /** everybody who watches a battle of the Riplord, those you know best first */
  crowd(but) {
    const l = this.town.people,
      at = (p) => (l.indexOf(p.me) + 1 || 99);
    return this.people.filter((q) => q !== but && q.id !== BABY).sort((a, b) => at(a) - at(b)).map((q) => (q.id[0] === 'p' ? q.id : q.me)); // prettier-ignore
  }
  /** one of them: where, what, and what they look at */
  one(p, dt, you, shake) {
    const o = this.whereOf(p),
      // you were away with them for a whole battle: the one at the bowl went on without them
      missed = o.act === 'duel' && p.behind > MISSED,
      // whoever is at the bowl answers over their shoulder, and the battle goes on
      fights = o.act === 'duel' && !o.walk && !missed && !this.place.hero && !this.place.friends,
      held = (this.talking?.p === p && !fights) || p.react > 0 || (this.talking && p.where?.stop?.mate === this.talking.p.id && p.what === 'chat'); // prettier-ignore
    // held up, and quick about the rest of it afterwards
    if (held || p.stuck) p.behind += dt;
    else if (p.behind > 0) {
      if (!p.seen && p.far > 9) (p.behind = 0), (p.new = true);
      else p.behind = max(0, p.behind - dt * (o.walk ? 0.3 : o.act === 'duel' && !missed ? 0 : 2.2));
    }
    const d = hypot(p.s.x - you.x, p.s.z - you.z),
      talking = this.talking?.p === p,
      up = p.react > 0 && o.place.seat; // they got up for it
    let x = o.x,
      z = o.z,
      yaw = o.yaw;
    // whoever sits stands in front of the seat with both feet, and only their hips go back to it. Where a table is in the way they
    // come from the side, and slide in
    const on = o.place.seat && !o.walk && p.id !== BABY,
      at = on && this.day.front(o.place),
      // on the ground their feet are as near as their legs are short
      back = on && !this.day.aside(o.place) ? (o.place.h > 0.1 ? hypot(at[0] - x, at[2] - z) : 0.27 * p.tall) : 0;
    if (up) (x = at[0]), (z = at[2]);
    else (x += sin(yaw) * back), (z += cos(yaw) * back);
    // from a seat to the first step, and round whatever was put right: never a jump
    if (p.new) (p.ox = p.oz = 0), p.cut();
    else {
      const jx = p.bx - x,
        jz = p.bz - z;
      if (jx * jx + jz * jz > 0.012 && !(p.behind > 0 && jx * jx + jz * jz > 4)) (p.ox += jx), (p.oz += jz);
      const k = exp(-dt * (on ? 3.5 : 5.5));
      p.ox *= k;
      p.oz *= k;
    }
    p.bx = x;
    p.bz = z;
    // turned to you while you talk, as far as what they sit on allows
    const free = !o.place.seat || up,
      face = p.react > 0 && p.turned && d > 4 ? p.turned : you,
      want = ((talking && !fights) || p.react > 0) && free && !o.walk ? wrap(atan2(face.x - p.s.x, face.z - p.s.z) - yaw) : 0;
    p.turn += wrap(want - p.turn) * min(1, dt * 6);
    yaw += p.turn;
    let nx = x + p.ox + p.px,
      nz = z + p.oz + p.pz;
    // whoever steps aside does not step into the bowl
    const w = this.duel?.at,
      r = w && o.walk ? hypot(nx - w.x, nz - w.z) : 9;
    if (r < 1.9 && r > 0.01) (nx = w.x + ((nx - w.x) / r) * 1.9), (nz = w.z + ((nz - w.z) / r) * 1.9);
    const vx = p.new ? 0 : (nx - p.s.x) / dt,
      vz = p.new ? 0 : (nz - p.s.z) / dt,
      v = hypot(vx, vz),
      cut = v > 4.5 ? 4.5 / v : 1;
    p.go(nx, o.y, nz, yaw, vx * cut, vz * cut);
    // what they do
    // the hero of a city is at the bowl: whoever was about to play there steps back and watches
    p.yields = (this.place.hero || this.place.friends) && o.act === 'duel';
    let act = o.walk ? null : p.yields ? 'watch' : missed ? 'idle' : o.act,
      time = o.t;
    if (p.react > 0) {
      p.reactT += dt;
      p.react -= dt;
      act = p.won ? 'joy' : 'bravo';
      time = p.reactT;
      if (p.reactT > 0.5 && !p.said) (p.said = true), this.slip.say(p, [lineOf(p.me, p.won ? 'won' : 'lost', this.now | 0)], 3); // prettier-ignore
      if (p.react <= 0) p.said = false;
    } else if (talking && act === 'slurp') {
      // the bowl stays in their hands, and nothing goes into the mouth
      time = CHEWED / (0.93 + 0.016 * p.n);
    } else if (talking && act === 'incense') {
      time = 0; // the sticks are still
    } else if (talking && !fights) {
      if (o.place.seat) act = o.act === 'cane' || o.act === 'mind' ? o.act : 'sit';
      else if (!HOLDS[o.act] && o.act !== 'keep') act = 'idle';
      if (o.walk) act = 'idle';
    } else if (p.greet > 0) {
      p.greet -= dt;
      act = 'wave';
      time = 2.3 - p.greet;
    }
    if (!o.place.seat) act = AFOOT[act] || act;
    const there = back > 0 || p.ox * p.ox + p.oz * p.oz < 0.02,
      low = act === 'plop' ? 0.02 : on && !up && there ? max(0.03, o.place.h) : 0;
    if (p.as !== act || p.asAt !== o.place.id) (p.as = act), (p.asAt = o.place.id), (p.with = this.with(p, o.place, act)); // prettier-ignore
    p.act(act, { t: time, left: o.left, goes: o.goes && !held, seat: low, back, first: !!o.stop?.first });
    // how far behind them the wall is that they lean on
    if ((act === 'lean' || act === 'nodlean') !== p.leans) {
      p.leans = !p.leans;
      const { phys } = this.app,
        far = p.leans && phys?.ray ? phys.ray(x, o.y + 1, z, -sin(o.yaw), 0, -cos(o.yaw), 1, phys.now || 0, 0, 'sight') : 1; // prettier-ignore
      p.wall = far < 0.7 ? far : 0;
    }
    // the bowl: they cheer, not all in the same moment
    if (shake > 0.5 && WATCHING.has(act) && p.stirAt > 1.4) (p.stirAt = -((p.n * 7) % 10) * 0.035), (p.stirK = shake);
    p.stirAt += dt;
    const u = p.stirAt;
    p.stir = u > 0 && u < 2.2 ? (p.stirK || 1) * min(1, u / 0.12) * min(1, (2.2 - u) / 0.7) : 0;
    // the eyes: you, or whom they talk to
    const mate = act === 'chat' && this.by[o.stop?.mate];
    p.look = null;
    p.turns = talking && (!fights || p.talkT > 0); // they look up from what they do
    if ((talking && p.turns) || p.react > 0 || p.greet > 0 || (d < 3.6 && !BUSY.has(act))) p.look = this.eye;
    else if (mate) p.look = mate.top((p.mateEye ||= new THREE.Vector3())).setY(p.mateEye.y - 0.14);
    // whoever knows you says hello, once, one after the other
    this.wait -= dt / this.people.length;
    if (
      d < (p.id === this.lord ? 9 : 6.5) &&
      d > 2.2 &&
      p.seen &&
      !this.waved.has(p.id) &&
      this.wait <= 0 &&
      STILL.has(act) &&
      (this.memory[p.id] || p.id === this.lord)
    ) {
      const a = abs(wrap(atan2(you.x - p.s.x, you.z - p.s.z) - yaw));
      if (a < 1.3) this.waved.add(p.id), (p.greet = 2.3), (this.wait = 2.5);
    }
    if (d < 3 && !o.walk) {
      const r = (p.ring ||= { x: 0, y: 0, z: 0, r: 0.24 });
      r.x = nx - sin(yaw) * back * 0.5;
      r.y = o.y;
      r.z = nz - cos(yaw) * back * 0.5;
      this.solid.push(r);
    }
    p.new = false;
  }
  /** they step aside: for you, and those who walk for each other */
  part(dt, you) {
    const l = this.people,
      ease = 1 - exp(-dt * 6);
    for (const p of l) (p.wx = 0), (p.wz = 0);
    for (let i = 0; i < l.length; i++) {
      const p = l[i],
        walks = p.where.walk,
        w = this.duel?.at;
      if (p.idle) continue;
      if (p.yields && w) {
        const d = hypot(p.bx - w.x, p.bz - w.z) || 1;
        p.wx += ((p.bx - w.x) / d) * 1.1;
        p.wz += ((p.bz - w.z) / d) * 1.1;
        continue;
      }
      if (p.where.place.seat && !walks) continue;
      if (walks) this.around(p, you);
      else p.side = 0;
      this.elsewhere(p, you, walks);
      if (!walks) {
        // somebody was held up, and still stands where they wanted to be
        for (let j = 0; j < l.length; j++) {
          const q = l[j];
          if (j !== i && !q.where.walk && !q.where.place.seat && (q.behind > p.behind || (q.behind === p.behind && j < i)) && p.id !== BABY && q.id !== BABY && q.where.place !== p.where.place ? hypot(p.bx - q.s.x, p.bz - q.s.z) < 0.3 : j !== i && q.where.place === p.where.place && q.behind > p.behind) this.beside(p, q); // prettier-ignore
        }
        continue;
      }
      for (let j = 0; j < l.length; j++) if (j !== i && l[j].id !== BABY) this.shove(p, l[j].s.x, l[j].s.z, l[j].s.y, 0.8, l[j].where.walk ? 0.3 : 0.5); // prettier-ignore
    }
    for (const p of l) {
      if (p.idle) continue;
      p.px += (p.wx - p.px) * ease;
      p.pz += (p.wz - p.pz) * ease;
      if (!p.where.place.seat || p.where.walk) this.keepOff(p, you, dt);
    }
  }
  /** you stand where they want to stop, or where they stand: then they take a spot beside you */
  elsewhere(p, you, walks) {
    const to = walks ? p.where.to : null;
    if (walks && (!to || to.seat)) return void (p.dodge = null);
    const x = to ? to.x : p.bx,
      z = to ? to.z : p.bz,
      left = to ? hypot(p.bx - x, p.bz - z) : 0,
      d = hypot(you.x - x, you.z - z);
    if (left > 1.8 || d > (p.dodge ? 0.8 : 0.66) || abs((you.y || 0) - p.s.y) > 1.2) return void (p.dodge = null);
    if (!p.dodge || hypot(p.dodge.x - you.x, p.dodge.z - you.z) < NEAR) p.dodge = this.spare(p, you, x, z);
    if (!p.dodge) return;
    const u = max(0, 1 - left / 1.8),
      k = u * u * (3 - 2 * u);
    p.wx += (p.dodge.x - x - p.wx) * k;
    p.wz += (p.dodge.z - z - p.wz) * k;
  }
  /** a free spot at arm's length from you, as near as possible to where they wanted to be */
  spare(p, you, x, z) {
    // on their own side of you, when it is all the same
    if (hypot(x - you.x, z - you.z) < 0.15) (x = p.s.x), (z = p.s.z);
    const a0 = atan2(x - you.x, z - you.z),
      { phys } = this.app,
      w = this.duel?.at;
    for (let i = 0; i < 9; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.62,
        q = { x: you.x + sin(a) * 0.78, z: you.z + cos(a) * 0.78 };
      if (phys?.near && phys.near(q.x, p.s.y + 0.7, q.z, phys.now || 0, 'crew').d < 0.24) continue;
      if (w && hypot(q.x - w.x, q.z - w.z) < 1.5) continue;
      if (this.people.some((o) => o !== p && hypot(o.s.x - q.x, o.s.z - q.z) < 0.5)) continue;
      return q;
    }
    return null;
  }
  /** and if they come too close all the same, they give way: straight back, or past a wall. With no room at all they wait */
  keepOff(p, you, dt) {
    const x = p.bx + p.ox + p.px,
      z = p.bz + p.oz + p.pz,
      dx = x - you.x,
      dz = z - you.z,
      d = hypot(dx, dz);
    p.stuck = false;
    if (d >= NEAR || abs((you.y || 0) - p.s.y) > 1.2) return;
    // faster than px fades (part), or they lean in again
    const go = min(NEAR - d, 4.5 * dt),
      a0 = d < 1e-3 ? p.s.yaw + PI : atan2(dx, dz),
      { phys } = this.app,
      w = this.duel?.at;
    for (const turn of AWAY) {
      const a = a0 + turn,
        mx = sin(a) * go,
        mz = cos(a) * go;
      // looked at a little further on, or they stop in front of the wall and shiver
      if (phys?.near && phys.near(x + mx * 1.5, p.s.y + 0.7, z + mz * 1.5, phys.now || 0, 'crew').d < 0.2) continue;
      if (w && p.where.walk && hypot(x + mx - w.x, z + mz - w.z) < 1.9) continue;
      p.px += mx;
      p.pz += mz;
      return;
    }
    p.stuck = p.where.walk;
  }
  /** whoever walks sees you two metres ahead, picks the side that is free, and stays on it until they are past */
  around(p, you) {
    const s = sin(p.where.yaw),
      c = cos(p.where.yaw),
      x = you.x - p.bx - p.ox,
      z = you.z - p.bz - p.oz,
      ahead = x * s + z * c,
      left = x * c - z * s; // you, seen from their way
    if (ahead > AHEAD || ahead < -0.7 || abs(left) > BERTH || abs((you.y || 0) - p.s.y) > 1.2) return void (p.side = 0);
    if (!p.side) {
      p.side = left > 0 ? -1 : 1;
      if (!this.free(you, p, p.side) && this.free(you, p, -p.side)) p.side *= -1;
    }
    const k = min(1, (AHEAD - ahead) / 1.1) * min(1, (ahead + 0.7) / 0.4),
      go = (left + p.side * BERTH) * k;
    p.wx += c * go;
    p.wz -= s * go;
  }
  /** is there room beside you, on that side of their way? */
  free(you, p, side) {
    const phys = this.app.phys,
      x = you.x + cos(p.where.yaw) * side * BERTH,
      z = you.z - sin(p.where.yaw) * side * BERTH;
    return !phys?.near || phys.near(x, (you.y || 0) + 0.7, z, phys.now || 0, 'crew').d > 0.24;
  }
  /** a full step to the right of them, and there it stays as long as they are there */
  beside(p, q) {
    p.wx += cos(q.where.yaw) * 0.72 - (p.bx - q.bx);
    p.wz += -sin(q.where.yaw) * 0.72 - (p.bz - q.bz);
  }
  shove(p, x, z, y, r, most) {
    const dx = p.bx + p.ox - x,
      dz = p.bz + p.oz - z,
      d = hypot(dx, dz);
    if (d >= r || abs(p.s.y - y) > 1.2) return;
    // to the side of the way they go, not back and forth
    const s = sin(p.where.yaw),
      c = cos(p.where.yaw),
      side = dx * c - dz * s >= -0.02 ? 1 : -1,
      k = (1 - d / r) * most * 1.6,
      far = hypot(p.wx + c * side * k, p.wz - s * side * k);
    if (far > 0.8) return;
    p.wx += c * side * k;
    p.wz -= s * side * k;
  }
  pet(dt, cam) {
    const o = this.catday.where(this.now, (this.cato ||= {}));
    if (!o) return;
    const r = this.cat.root,
      far = hypot(o.x - cam.position.x, o.z - cam.position.z);
    r.visible = far < 28;
    if (!r.visible) return;
    r.position.set(o.x, o.y, o.z);
    this.cy = this.cy === undefined ? o.yaw : this.cy + wrap(o.yaw - this.cy) * min(1, dt * 9);
    r.rotation.y = this.cy;
    this.ck = (this.ck || 0) + (min(1, o.run * 2.5) - (this.ck || 0)) * min(1, dt * 11);
    this.cat.legs(this.ck, this.now % 1000, o.d || 0);
  }
  /** is there a wall between the two faces? Over a counter you can talk */
  walled(a, p) {
    const phys = this.app.phys;
    if (!phys?.ray) return false;
    const y0 = (a.y || 0) + max(1.35, this.eyes),
      x = p.s.x - a.x,
      y = p.s.y + max(0.6, p.high - 0.1 * p.tall) - y0,
      z = p.s.z - a.z,
      d = hypot(x, y, z) || 1;
    return phys.ray(a.x, y0, a.z, x / d, y / d, z / d, d, phys.now || 0, 0, 'crew') < d - 0.3;
  }
  near(player, look = player.yaw, wants) {
    const t = this.talking,
      // whoever you are talking with stays the one you mean, until you walk on or look at somebody else
      from = t && (t.from ||= { x: player.x, z: player.z }),
      stays = t && hypot(player.x - from.x, player.z - from.z) < 0.35;
    let best = null,
      least = Infinity;
    for (const p of this.people) {
      if (abs(p.s.y - (player.y || 0)) > 1 || p.react > 0) continue;
      const held = stays && t.p === p,
        was = this.aim === p;
      let f = meant(player, look, p.s.x, p.s.z, REACH, held ? 1.3 : was ? 1.1 : 1);
      if (f === Infinity) continue;
      if (held) f -= HELD;
      if (was) f -= KEEP;
      if (wants?.(p.id)) f -= WANTED;
      // somebody behind a wall does not stand in the way of the others
      if (f < least && !this.walled(player, p)) (least = f), (best = p);
    }
    this.aim = best;
    if (!best) return this.dogs?.near(player) || null;
    const o = (this.offer ||= {}),
      open = t?.p === best && !!seatOf(best.me);
    o.who = best.id;
    o.f = least;
    if (best.id === this.lord) {
      // both by way of talk(): the wipe, the entrance and the battle itself are the tour's
      o.words = this.talking?.p === best && (this.state || 'early') !== 'early' && this.place.riplord?.battle ? 'Battle' : 'Talk';
      o.act = 'talk';
      return o;
    }
    o.words = open ? 'Battle' : 'Talk';
    o.act = open ? 'battle' : 'talk';
    return o;
  }
  talk(who) {
    if (this.dogs?.of(who)) return this.dogs.stroke(who), { lines: [], battle: null };
    const p = this.of(who);
    if (!p) return { lines: [], battle: null };
    if (p.id === this.lord) return this.ask(p);
    this.place.met?.(p.id);
    const k = (kept.n[p.id] = (kept.n[p.id] ?? -1) + 1),
      pick = (l) => l[k % l.length],
      was = this.memory[p.id];
    let lines;
    if (was && k % 2 === 0 && this.seat(p)) lines = pick(AGAIN[was]);
    else if (this.town.words[p.id]) lines = pick(this.town.words[p.id]);
    else if (p.id === BABY) lines = pick(BA);
    else if (this.duel?.last?.won === p.id && p.what === 'duel') lines = pick(CHAMP);
    else lines = [lineOf(p.me, this.town.easy ? 'cup' : 'hi', k)]; // at home nobody warns you how strong they are
    this.talking = { p, t: 7 };
    p.greet = 0;
    this.slip.say(p, lines, 3.2);
    return { lines, battle: this.seat(p) };
  }
  /** who sits down with you. The tour makes people you have beaten a little stronger (place.seat) */
  seat(p) {
    if (!p.me) return null; // a dog: nobody to battle
    if (this.town.easy) return { ...atHome(p.id, this.app.save?.active?.()), name: p.me.name };
    return this.place.seat?.(p.id) || seatOf(p.me);
  }
  battle(who, o = {}) {
    const p = this.of(who);
    if (!p || !this.seat(p)) return;
    const { app, you, me } = this,
      now = this.now - p.behind,
      stand = o.back || { x: you.x, y: you.y, z: you.z, yaw: you.yaw },
      home = (result) => {
        kept.back = { who: p.id, now, stand, result };
        return app.go('roam', { at: this.place.name, stand, result });
      },
      // whoever stands round the bowl comes along
      watchers = this.people
        .filter((q) => q !== p && (this.town.gather ? q.id !== BABY : WATCHING.has(q.what)))
        .map((q) => (q.id[0] === 'p' ? q.id : q.me));
    return app.go('battle', {
      at: this.place.name,
      spot: this.town.spot || 'main',
      seats: [{ person: me, cord: app.save?.data.cord }, o.seat || this.seat(p)],
      watchers,
      onEnd: home,
      onLeave: () => home(null),
    });
  }
  leave() {
    // the bodies stay for the next time
    for (const p of this.people) p.root.removeFromParent();
    this.people = [];
    this.by = {};
    this.slip.dispose();
    this.shade.dispose();
    this.duel?.dispose();
    this.dogs?.leave();
    this.cat?.dispose();
    this.stool?.geometry.dispose();
    this.root.removeFromParent();
  }
}
/** for a place without seats and stands of its own */
const AWAY = [0, 0.8, -0.8, 1.45, -1.45];
const SPARE = [[-1.6, -1.8, 0.4], [1.8, -2, -0.4], [3, 1, -1.4], [-2.6, 0.6, 1.4], [0.4, 2.4, 3]].map(([x, z, yaw], i) => ({ id: 'spare' + i, tag: 'idle', x, y: 0, z, yaw })), // prettier-ignore
  FAR = { x: 999, y: 0, z: 999, yaw: 0 };
export { Folk };
