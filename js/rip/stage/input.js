// Hands: keyboard, mouse, controller and fingers in, { b, x, z } in the bowl's coordinates out.
//
//   const h = new Hands(app);  h.read({ phase, heading, from })  -> { b, x, z }     once a frame.   h.dispose()
//   point     [right, up] what the mouse says before the rip, when it shows where to land (battle.js)
//   heading   { x, z } which way "up" is on the picture (camera.js)
//   from      { x, y } where your Lil Ripper is on the screen, in pixels: a mouse leans it towards the pointer
//   h.device  'keys' | 'mouse' | 'pad' | 'touch', whatever was used last.   h.paused(): Escape or Start was pressed since the last look
//   h.extra   { b, x, y } added to the rest
//   h.shows(verb)   it is pressed, or was a moment ago: a quick tap is seen as well.   'lean' is the stick, whatever moves it
//   h.thumbs  the buttons for fingers (thumbs.js).   h.thumb   the finger on the stick: { x, y, dx, dy }, or null
// Fingers: before the rip any of them holds the cord, wherever it is: dragging aims, letting go rips. In the fight one on the left half is the stick,
// one on the right the button it is on, Dash when it is on none. It may slide from Dash to Guard and back.
//   rumble(strong, light, ms)   in the controller, and in a telephone
import { BTN, PHASE } from '../words.js';
import { packInput } from '../sim/input.js';
import { padPressed, rumblePad } from '../ui/pad.js';
/** the same table the settings show (rip/ui/settings.js CONTROLS) */
export const KEYS = {
  Space: 'main',
  Enter: 'main',
  ShiftLeft: 'guard',
  ShiftRight: 'guard',
  KeyE: 'special',
  KeyQ: 'special', // where the full one used to be
  KeyF: 'shout',
};
const PAD = { 0: 'main', 1: 'guard', 2: 'special', 3: 'special', 5: 'shout', 7: 'main', 6: 'guard' },
  MOUSE = { 0: 'main', 2: 'guard' },
  BIT = { guard: BTN.GUARD, special: BTN.SPECIAL, shout: BTN.SHOUT },
  FULL = 45, // px: so far from where it came down a thumb leans all the way
  AIM = 70, // and the one that holds the cord aims all the way
  DEAD = 0.08, // what a worn stick says by itself. From there on it counts from nothing, without a step
  SEEN = 0.12; // a tap is seen for so long, s
const NO = [0, 0],
  WAY = { KeyD: [1, 0], ArrowRight: [1, 0], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] }; // prettier-ignore
/** what to show for each verb: [keyboard, controller] in the words of ui/glyphs.js */
export const SHOW = { main: ['Space', 'A'], guard: ['Shift', 'B'], special: ['E', 'X'], shout: ['F', 'R'], aim: ['W A S D', 'Left stick'], lean: ['W A S D', 'Left stick'] }; // prettier-ignore
export function rumble(a, b, ms) {
  rumblePad(a, b, ms);
}
export class Hands {
  constructor(app) {
    this.app = app;
    // what was in the hands on the way here, so that the first hint is already the right one
    const has = (c) => document.body.classList.contains(c);
    this.device = has('pad') ? 'pad' : document.documentElement.classList.contains('phone') ? 'touch' : 'keys';
    this.tap = new Set(); // pressed since the last read, even if let go again already: a quick tap must count
    this.held = new Set();
    this.seen = { main: -9, guard: -9, special: -9, shout: -9, lean: -9 };
    this.last = { x: 0, y: 0 }; // of two keys that pull against each other the later one counts
    this.way = { on: false, x: 0, y: 0, l: 1, hx: 0, hz: 0 };
    this.pads = new Set(); // pad buttons that are down
    this.mouse = { x: 0, y: 0, at: -9, far: 0, down: new Set() };
    this.fingers = new Map(); // id -> { x, y, dx, dy, verb }: 'cord', 'stick', or what its button does
    this.thumbs = this.thumb = this.cord = null;
    this.ripped = false;
    this.t = 0;
    this.esc = false;
    this.used = false;
    this.lock = false; // the main button must be let go once before it means something new
    this.phase = -1;
    this.extra = { b: 0, x: 0, y: 0 };
    this.was = [];
    this.plugged = this.app.pads().length > 0;
    this._live = true;
    this._padTimer = 0;
    this._disposed = false;
    this.off = [];
    const on = (t, f, el = window, o) => (
      el.addEventListener(t, f, o), this.off.push(() => el.removeEventListener(t, f, o))
    );
    on('keydown', (e) => {
      if (!e.repeat) this.hot = this.used = true;
      if (e.code === 'Escape' && !e.repeat) this.esc = true;
      const k = KEYS[e.code];
      if (k || /^Arrow|^Key[WASD]$/.test(e.code)) {
        this.device = 'keys';
        if (this.live) e.preventDefault();
      }
      if (k && !e.repeat) this.tap.add(k);
      const [x, y] = WAY[e.code] || NO;
      if (x) this.last.x = x;
      if (y) this.last.y = y;
    });
    // a controller has no events: looked at between the pictures too, so that the quickest tap is not missed
    on('gamepadconnected', () => {
      this.plugged = this.app.pads().length > 0;
      this.syncPadTimer();
    });
    on('gamepaddisconnected', () => {
      this.plugged = this.app.pads().length > 0;
      this.syncPadTimer();
      if (this.live && this.device === 'pad' && !this.plugged) this.esc = true;
    });
    on('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId);
      if (f) this.slide(f, e.clientX, e.clientY);
      const by = Math.abs(e.movementX) + Math.abs(e.movementY);
      if (e.pointerType !== 'mouse' || by < 1) return;
      // before the rip a mouse that is really moved wants to aim. One that is only pushed does not
      this.mouse.far = this.t - this.mouse.at < 0.4 ? this.mouse.far + by : by;
      if (this.live && this.phase <= PHASE.RIP && this.mouse.far > 90) this.device = 'mouse';
      Object.assign(this.mouse, { x: e.clientX, y: e.clientY, at: this.t });
    });
    on('pointerdown', (e) => {
      this.hot = this.used = true;
      if (this.live && e.pointerType !== 'mouse' && !e.target.closest?.('button')) return this.finger(e);
      const k = MOUSE[e.button];
      if (!this.live || e.pointerType !== 'mouse' || !k || e.target.closest?.('button')) return;
      this.device = 'mouse';
      Object.assign(this.mouse, { x: e.clientX, y: e.clientY, at: this.t });
      this.mouse.down.add(k);
      this.tap.add(k);
    });
    on('pointerup', (e) => (this.fingers.delete(e.pointerId), this.mouse.down.delete(MOUSE[e.button])));
    // the browser took it away, nobody has let go: a cord stays in the hand until the next finger comes and lets go of it
    on('pointercancel', (e) => {
      const f = this.fingers.get(e.pointerId);
      this.fingers.delete(e.pointerId);
      if (f?.verb === 'cord') this.fingers.set('lost', f);
    });
    on('contextmenu', (e) => this.live && e.preventDefault());
    const none = () => (this.mouse.down.clear(), this.fingers.clear());
    on('blur', () => {
      none();
      if (this.live && !this.app.hold && (this.used || this.device === 'pad')) this.esc = true;
    });
    on('visibilitychange', () => {
      none();
      this.syncPadTimer();
      if (this.live && document.hidden && !this.app.hold) this.esc = true;
    }, document);
    const offOverlay = globalThis.window?.desktop?.onOverlayPause?.(() => {
      none();
      if (this.live) this.esc = true;
    });
    if (offOverlay) this.off.push(offOverlay);
    // nothing of what fingers do here is for the page: no scrolling, zooming, selecting, no menu, no swipe back from the edge
    const ours = (e) => this.live && !e.target.closest?.('button') && e.cancelable && e.preventDefault(),
      hard = { passive: false };
    for (const t of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) on(t, ours, window, hard);
    // no finger on the glass, so none is held, whatever we have been told or not
    on('touchend', (e) => {
      if (!e.touches.length) for (const id of this.fingers.keys()) if (id !== 'lost') this.fingers.delete(id);
    });
    this.live = true; // false while a card or a sheet is open
    this.syncPadTimer();
  }
  get live() {
    return this._live;
  }
  set live(v) {
    this._live = !!v;
    this.syncPadTimer();
  }
  syncPadTimer() {
    const want = !this._disposed && this.plugged && this._live && !globalThis.document?.hidden;
    if (want && !this._padTimer) this._padTimer = setInterval(() => this.plugged && this.pad(), 6);
    else if (!want && this._padTimer) {
      clearInterval(this._padTimer);
      this._padTimer = 0;
    }
  }
  finger(e) {
    this.device = 'touch';
    const x = e.clientX,
      y = e.clientY,
      cord = this.phase <= PHASE.RIP && !this.ripped,
      verb = cord ? 'cord' : x < innerWidth * 0.5 ? 'stick' : this.thumbs?.hit(x, y) || 'main';
    // the first finger on the glass: no other one is held, whatever we have been told or not
    if (e.isPrimary) for (const id of [...this.fingers.keys()]) if (id !== 'lost') this.fingers.delete(id);
    if (cord) this.fingers.delete('lost');
    if (verb !== 'stick') this.tap.add(cord ? 'main' : verb);
    this.fingers.set(e.pointerId, { x, y, dx: 0, dy: 0, verb });
  }
  slide(f, x, y) {
    f.dx = x - f.x;
    f.dy = f.y - y;
    if (f.verb === 'stick') {
      // the stick comes along when the thumb goes further: the way back is never longer than the way there
      const l = Math.hypot(f.dx, f.dy);
      if (l > FULL) {
        const k = FULL / l;
        f.dx *= k;
        f.dy *= k;
        f.x = x - f.dx;
        f.y = y + f.dy;
      }
    } else if (f.verb === 'main' || f.verb === 'guard') {
      const to = this.thumbs?.hit(x, y);
      if ((to === 'main' || to === 'guard') && to !== f.verb) this.tap.add((f.verb = to));
    }
  }
  paused() {
    const e = this.esc;
    this.esc = false;
    return e;
  }
  /** any button at all since the last look, not one that is still down from before */
  any() {
    let n = 0;
    for (const g of this.app.pads()) for (let i = 0; i < g.buttons.length; i++) n += +padPressed(g, i);
    const yes = this.hot || n > (this.many ?? n);
    this.many = n;
    this.hot = false;
    return yes;
  }
  /** x: right, y: up, in the picture. -1..1 */
  stick(from, point) {
    const k = this.app.keys,
      on = (...c) => c.some((q) => k.has(q));
    const r = on('KeyD', 'ArrowRight'),
      l = on('KeyA', 'ArrowLeft'),
      u = on('KeyW', 'ArrowUp'),
      d = on('KeyS', 'ArrowDown');
    let x = r && l ? this.last.x : r - l,
      y = u && d ? this.last.y : u - d;
    if (x || y) return [x, y];
    for (const g of this.app.pads()) {
      const [a = 0, b = 0] = g.axes,
        l = Math.hypot(a, b),
        p = (i) => +padPressed(g, i);
      x = p(15) - p(14);
      y = p(12) - p(13);
      if (x || y) return (this.device = 'pad'), [x, y];
      // only a real push says that this is what is in the hands now
      if (l > 0.35) this.device = 'pad';
      if (l > DEAD && this.device === 'pad') {
        const s = Math.min(1, (l - DEAD) / (0.86 - DEAD)) / l;
        return [a * s, -b * s];
      }
    }
    const f = this.thumb || this.cord;
    if (f) {
      const k = 1 / Math.max(f === this.cord ? AIM : FULL, Math.hypot(f.dx, f.dy));
      return [f.dx * k, f.dy * k];
    }
    // the mouse only while it is the thing in use: a pointer lying about must not steer
    const m = this.mouse;
    if (from && (this.device === 'mouse' || m.down.size)) {
      if (point) return point;
      const dx = m.x - from.x,
        dy = from.y - m.y,
        // from the first pixel on, and all of it a hand's breadth away
        r = Math.max(innerHeight * 0.16, Math.hypot(dx, dy));
      return [dx / r, dy / r];
    }
    return [this.extra.x, this.extra.y];
  }
  /** what a controller holds down now. Whatever was not down at the last look is a tap */
  pad() {
    const g = this.app.pads()[0];
    const was = this.plugged;
    this.plugged = !!g;
    if (was !== this.plugged) this.syncPadTimer();
    if (!g) return void this.pads.clear();
    for (const i in PAD) {
      const down = padPressed(g, +i);
      if (down && !this.pads.has(i)) {
        this.pads.add(i);
        this.tap.add(PAD[i]);
        this.device = 'pad';
        this.used = true;
      } else if (!down) this.pads.delete(i);
    }
    return g;
  }
  shows(verb) {
    return this.t - this.seen[verb] < SEEN;
  }
  read({ phase, ripped = false, heading, from, point, dt = 1 / 60 }) {
    this.t += dt;
    const h = this.held;
    h.clear();
    for (const c in KEYS) if (this.app.keys.has(c)) h.add(KEYS[c]);
    for (const k of this.mouse.down) h.add(k);
    this.ripped = ripped;
    this.thumb = this.cord = null;
    let dash = false;
    for (const f of this.fingers.values()) {
      if (f.verb === 'stick') this.thumb = f;
      else if (f.verb !== 'cord') h.add(f.verb), (dash ||= f.verb === 'main');
      else if (phase <= PHASE.RIP && !ripped) h.add('main'), (this.cord ||= f);
    }
    if (ripped) this.fingers.delete('lost');
    const g = this.pad();
    if (g) {
      const s = padPressed(g, 9);
      if (s && !this.start) this.esc = true;
      this.start = s;
    }
    for (const i of this.pads) h.add(PAD[i]);
    // whoever still holds the cord button when the fight begins does not dash with it. Whoever presses it just then does
    if (phase !== this.phase) {
      if (phase === PHASE.FIGHT && h.has('main') && !dash && !this.tap.has('main')) this.lock = true;
      this.phase = phase;
    }
    if (!h.has('main') || this.tap.has('main')) this.lock = false;
    let b = this.extra.b;
    for (const k of this.tap) h.add(k);
    for (const k of h) {
      this.seen[k] = this.t;
      if (k === 'main') {
        if (!this.lock) b |= phase <= PHASE.RIP ? BTN.RIP : BTN.DASH;
      } else b |= BIT[k];
    }
    this.tap.clear();
    if (!this.live) return packInput({ b: 0, x: 0, z: 0 });
    const [x, y] = this.stick(from, point);
    if (x * x + y * y > 0.06) this.seen.lean = this.t;
    // right of the way you look, seen from above. The picture may swing: a direction that is held goes on meaning what it meant when it was taken
    const w = this.way,
      l = Math.hypot(x, y),
      steady = this.device !== 'mouse' && l > 0.3;
    if (!steady || !w.on || (x * w.x + y * w.y) / (l * w.l) < 0.8) {
      w.on = steady;
      w.x = x;
      w.y = y;
      w.l = l;
      w.hx = heading.x;
      w.hz = heading.z;
    }
    return packInput({ b, x: -w.hz * x + w.hx * y, z: w.hx * x + w.hz * y });
  }
  dispose() {
    this._disposed = true;
    this.syncPadTimer();
    for (const f of this.off) f();
  }
}
