// A small game of a place: 20 to 60 seconds, one button and a stick, understood without reading.
//
//   L.game(id, { at, r, words, start(api) })       start may give back step(dt), or { step(dt), end() }. end() comes however the game was left
//   api.hands   { mx, mz, dx, dy, held, hit, let, device }     hands.js, play(): one button for everything. x, y are mx, mz
//   api.t       seconds since it began      api.left   seconds on the clock      api.points   the score
//   api.root    a Group at the world's origin. What hangs in it is taken out and let go at the end
//   api.score(n)              sets it, and shows it          api.time(s, f)   a clock from s down. At zero f(), without f: done(api.won, points)
//   api.say(text | null)      the one line, beside the button               api.camera(from, to, fov, secs)   [x, y, z] each. Without arguments: back
//   api.freeze(false)         they may walk. In the beginning they stand still
//   api.pose(name, o)         folk/doing.js, or null while there is none    api.sound(name, o)   api.play(kind, at)   the place's own sounds
//   api.done(won, score)      it is over. won: the secret is found, or was already          api.me, api.screen, api.kit
import { THREE } from '../../../render.js';
const STOP = ['no', 'Stop'],
  GOODBYE = 0.9; // seconds one still sees what became of it
export class Game {
  constructor(kit, id, o) {
    Object.assign(this, { kit, id, o, name: 'game', on: false, api: null, a: null, line: ['use', ''], still: true });
    this.touch = kit.offer(id, o.words || 'Play', o.at, o.r || 1.3, () => this.begin());
  }
  begin() {
    const { kit, id, o } = this,
      { screen } = kit;
    if (!screen || this.on) return;
    const root = new THREE.Group(),
      game = this,
      hands = screen.parts.hands;
    root.name = `game ${id}`;
    kit.group.add(root);
    this.on = this.still = true;
    this.text = null;
    this.bye = 0;
    this.clock = null;
    this.tally = null;
    this.eye = null;
    hands.play(true);
    this.a = hands.act;
    this.a.hit = this.a.let = this.a.held = false;
    const best = kit.store.best(id) ?? undefined;
    this.api = {
      t: 0,
      left: 0,
      points: 0,
      won: false,
      hands: hands.act,
      root,
      kit,
      screen,
      me: screen.me,
      score(n) {
        this.points = n;
        (game.tally ||= kit.tally({ secs: game.clock ? this.left : undefined, best })).score(n);
      },
      time(s, f) {
        this.left = s;
        game.clock = f || (() => this.done(this.won, this.points));
        (game.tally ||= kit.tally({ secs: s, best })).time(s);
      },
      say: (text) => (game.text = text || null),
      camera(from, to, fov, secs = 0.5) {
        const was = game.eye;
        game.eye = from
          ? screen.view.rig.request({ from, look: to, fov, blend: { in: Math.max(0.001, secs), out: 0.45 }, maxTime: 1e6, priority: 3 }) // prettier-ignore
          : null;
        if (!from) was?.end(secs);
      },
      freeze: (on) => (game.still = on !== false),
      pose: (name, q) => screen.body.act(name, q),
      sound: (name, q) => kit.sound(name, q),
      play: (kind, at, reach, vol) => kit.noise?.(kind, at, reach, vol),
      done: (won, score) => game.done(won, score),
    };
    screen.take(this);
    const back = o.start(this.api);
    this.run = typeof back === 'function' ? back : back?.step?.bind(back);
    this.last = back?.end?.bind(back);
  }
  /** before the body moves: true when it shall stand still */
  hands(a) {
    this.a = a;
    return this.still;
  }
  press(what) {
    if (what === 'no' || what === 'pause') this.quit();
    return true; // everything else belongs to the game
  }
  hint() {
    if (this.bye || !this.api) return null;
    this.line[1] = this.text;
    // the one line. When it has gone, or there is none, it says how one gets away
    return this.text ? this.line : this.api.t > 2 ? STOP : null;
  }
  step(dt) {
    if (!this.on) return;
    const { api } = this;
    if (this.bye) {
      if ((this.bye -= dt) <= 0) return this.quit();
      this.run?.(dt);
      return;
    }
    api.t += dt;
    if (this.clock) {
      api.left = Math.max(0, api.left - dt);
      this.tally.time(api.left, api.left < 5);
      if (!api.left) {
        const f = this.clock;
        this.clock = null;
        f();
      }
    }
    this.run?.(dt);
  }
  done(won, score = this.api.points) {
    if (this.bye || !this.on) return;
    const { kit, id, o } = this;
    this.clock = null;
    this.bye = GOODBYE;
    this.api.over = true;
    if (score) kit.store.best(id, score);
    this.tally?.end(!!won);
    this.tally = null;
    if (won) {
      if (!kit.won(id, o.show || o.at)) kit.sound('won');
    } else kit.sound('late');
  }
  /** back to walking, whatever state it was in */
  quit() {
    this.kit.screen?.free(this);
    this.end();
  }
  end() {
    if (!this.on) return;
    const { kit, api } = this,
      { screen } = kit;
    this.on = false;
    this.last?.();
    this.tally?.close();
    this.eye?.end(0.45);
    screen?.body?.act(null);
    screen?.parts?.hands?.play(false);
    api.root.removeFromParent();
    api.root.traverse((m) => {
      if (m.geometry && !m.userData.keep) m.geometry.dispose();
    });
    this.api = this.run = this.last = this.eye = this.tally = null;
  }
  leave() {
    this.end();
  }
}
