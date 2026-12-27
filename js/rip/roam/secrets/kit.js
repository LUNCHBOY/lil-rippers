// The secrets of a place, and what one rides on in it: L.find, L.climb, L.gather, L.course, L.ride. docs/notes/secrets.md has an example
// of each, docs/SECRETS.md the why. A found secret gives nothing: it opens one thing in the shop.
//
//   const L = new Secrets({ app, name, group, touch, model, play })      cities/kit/life.js and the alley do this for you
//     name    of the place      group   where things are hung      touch   the place's list of things to touch
//     model   (draw) => Group, for `draw(out)`. Left out: only `node` can be used      play   (kind, at, reach, vol), the place's own sounds
//   place.secrets = L            roam calls L.enter(screen), L.update(dt), L.leave(). In a battle and under a menu nothing here moves
//   L.sleep = true               a guest in somebody else's city: everything is there, nothing counts, nothing is written
//   L.rides                      Map id -> Ride, for friends (ride.js)
import { play as sound } from '../../ui/deps.js';
import { secret } from '../../secrets/index.js';
import { Store } from './store.js';
import { Moment } from './moment.js';
import { Course } from './course.js';
import { Ride } from './ride.js';
/** the calls a place gets */
export const CALLS = ['find', 'climb', 'gather', 'course', 'ride'];
const { hypot, abs } = Math;
const NONE = { count() {}, time() {}, score() {}, end() {}, close() {}, goal() {}, note() {}, controls() {}, mark() {} };
export class Secrets {
  constructor({ app, name, group, touch, model, play }) {
    Object.assign(this, { app, name, group, touch: touch || [], model, noise: play });
    this.store = new Store(this);
    this.moment = new Moment(group);
    this.list = []; // everything that wants to be asked every picture: { step(dt, me, screen) }
    this.rides = new Map();
    this.screen = null;
    this.sleep = false;
    this.t = 0;
    // the card at the edge and the small clock and count are ui's. Without them the game goes on
    import('../../ui/found.js').then((m) => (this.ui = m)).catch(() => {}); // prettier-ignore
  }
  // ---- what the kinds use
  /** something to touch. It says `words` when you are near */
  offer(id, words, [x, y, z], r, act) {
    const t = { id, words, x, y, z, r, act };
    this.touch.push(t);
    return t;
  }
  unoffer(t) {
    const i = this.touch.indexOf(t);
    if (i >= 0) this.touch.splice(i, 1);
  }
  /** a thing of its own in the world from draw(out, i), or null */
  thing(draw, i, at, yaw = 0) {
    if (!draw || !this.model) return null;
    const g = this.model((out) => draw(out, i));
    g.position.set(at[0], at[1], at[2]);
    g.rotation.y = yaw;
    this.group.add(g);
    return g;
  }
  /** one of the game's sounds (fx/sound.js): found piece gate ready late step finish won, and those of buttons. o: { n } for piece and gate */
  sound(name, o) {
    sound(name, o);
  }
  tally(o) {
    return this.ui?.tally?.(this.app, o) || NONE;
  }
  /** the body is glad. On a ride it has its hands full */
  cheer(name = 'pump', secs = 1.2) {
    const b = this.screen?.body;
    if (b && !b.me.pose) b.a.emote(name, secs);
  }
  /** Found! at: where the show is. Only the first time there is one; says whether it was */
  won(id, at) {
    const f = this.store.find(id);
    if (!f.first) return false;
    this.show(at, f.item);
    return true;
  }
  /** the found moment: a show in the world, a sound, the card */
  show(at, item) {
    this.moment.big(at);
    this.sound('found');
    this.cheer('big', 1.4);
    this.screen?.parts?.hands?.rumble(0.35, 0.5, 220);
    if (item) this.ui?.foundCard?.(this.app, item);
    this.ui?.opened?.(this.app);
  }
  // ---- the kinds
  /** touch it. act(first) every time, so that it stays something to play with */
  find(id, { at, r = 1.2, words = 'Look', act, show }) {
    known(id, 'find');
    return this.offer(id, words, at, r, () => {
      act?.(!this.store.has(id));
      this.won(id, show || at);
    });
  }
  /** stand there, on both feet */
  climb(id, { at, r = 0.9, act }) {
    known(id, 'climb');
    const [x, y, z] = at;
    this.list.push({
      id,
      step: (dt, me) => {
        if (me.move !== 0 || me.ride || hypot(me.x - x, me.z - z) > r || abs(me.y - y) > 0.6) return;
        if (!this.store.has(id) && this.won(id, [x, me.y + 0.2, z])) act?.(true);
      },
    });
  }
  /** five of something. Walk through them, or reach for them when they have `words`. got(i, node, now): it is taken. lost(i, node): it lies there
   *  again. A place outlives the game that is played in it: whoever erases everything and begins again finds all five, without loading the page */
  gather(id, { at, r = 0.9, draw, node, got, lost, keep = false, words }) {
    known(id, 'gather');
    const L = this,
      had = L.store.bits(id),
      items = at.map((p, i) => ({
        p,
        i,
        g: L.thing(draw, i, p, p[3] || 0),
        gone: !!(had & (1 << i)),
        t: 1,
        touch: null,
      }));
    let tally = null;
    const take = (q) => {
      if (q.gone) return;
      q.gone = true;
      q.t = 0;
      if (q.g) q.rest ||= [q.g.position.clone(), q.g.rotation.clone(), q.g.scale.clone()]; // before it hops
      const { have, n, first, item } = L.store.bit(id, q.i, items.length);
      got?.(q.i, q.g, true);
      tally?.close();
      // Picking something up mid-race must not replace the clock and route.
      if (!L.screen?.parts?.hold && !L.screen?.parts?.ride) {
        tally = L.tally({ n, have: have - 1 });
        tally.count(have);
      }
      if (first) L.show(q.p, item);
      else L.sound('piece', { n: have }), L.moment.small(q.p);
    };
    const offer = (q) => (q.touch ||= L.offer(`${id}.${q.i}`, words, q.p, r + 0.3, () => take(q)));
    for (const q of items) {
      if (q.gone && q.g && !keep) q.g.visible = false;
      if (q.gone && q.g) got?.(q.i, q.g, false);
      if (words && !q.gone) offer(q);
    }
    // the save says which are taken, always: it can become another one while the place stands (erased, brought back, another tab, a friend's city)
    const agree = () => {
      const mask = L.store.bits(id);
      for (const q of items) {
        const is = !!(mask & (1 << q.i));
        if (is === q.gone) continue;
        q.gone = is;
        q.t = 1;
        if (is) {
          if (q.g && !keep) q.g.visible = false;
          if (q.g) got?.(q.i, q.g, false);
          continue;
        }
        if (q.g) {
          if (q.rest) q.g.position.copy(q.rest[0]), q.g.rotation.copy(q.rest[1]), q.g.scale.copy(q.rest[2]);
          q.g.visible = true;
        }
        lost?.(q.i, q.g);
        if (words) offer(q);
      }
    };
    L.list.push({
      id,
      items,
      step(dt, me) {
        agree();
        for (let i = 0; i < items.length; i++) {
          const q = items[i];
          // things that are made late, as in the house
          if (!q.g && node && (q.g = node(i)) && q.gone) {
            if (!keep) q.g.visible = false;
            got?.(i, q.g, false);
          }
          if (q.gone) {
            if (q.touch) L.unoffer(q.touch), (q.touch = null);
            if (keep || !q.g?.visible) continue;
            // it hops up, turns and is gone
            q.t += dt;
            if (q.t > 0.45) q.g.visible = false;
            else {
              q.g.position.y += dt * 2.4 * (1 - q.t / 0.45);
              q.g.rotation.y += dt * 16;
              q.g.scale.setScalar(Math.max(0.01, 1 + q.t - (q.t / 0.45) ** 4 * 1.4));
            }
          } else if (!words && hypot(me.x - q.p[0], me.z - q.p[2]) < r && me.y - q.p[1] < 1 && q.p[1] - me.y < 2.1)
            take(q);
        }
      },
    });
    return items;
  }
  course(id, o) {
    known(id, 'course');
    const c = new Course(this, id, o);
    this.list.push(c);
    return c;
  }
  ride(id, o) {
    const r = new Ride(this, id, o);
    this.rides.set(id, r);
    this.list.push(r);
    return r;
  }
  // ---- roam
  enter(screen) {
    this.screen = screen;
  }
  update(dt) {
    const { screen } = this,
      me = screen?.me;
    if (!me || !(dt > 0)) return;
    this.t += dt;
    for (let i = 0; i < this.list.length; i++) this.list[i].step(dt, me, screen);
    this.moment.step(dt, me);
  }
  leave() {
    for (const q of this.list) q.leave?.();
    this.moment.clear();
    this.screen = null;
  }
}
/** a spelling mistake should be seen while one builds, not when somebody plays */
function known(id, kind) {
  const s = secret(id);
  if (!s) console.warn(`secrets: nobody knows ${id}`);
  else if (s.kind !== kind) console.warn(`secrets: ${id} is a ${s.kind}, not a ${kind}`);
}
