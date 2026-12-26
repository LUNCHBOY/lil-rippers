// Hands while walking about: keyboard, mouse, controller and thumbs in, numbers for the body out. The feel is the engine's (controls.js, T.look).
//
//   const h = new Hands(app, { view, press(what), layer })
//   h.read(dt)       -> { b, mx, mz }  what the body does now. Also turns the view
//   press('use' | 'ripper' | 'pause' | 'no' | 'friends')     a button for the screen itself
//   h.play(true)     a small game has the hands: the view stands still, h.act = { mx, mz, dx, dy, held, hit, let, device } says what they do.
//                    One button for everything: E, Enter, Space, mouse, A, X, or a thumb on the right half
//   h.live           false while a sheet is open: nothing moves, nothing is pressed
//   h.device         'keys' | 'mouse' | 'pad' | 'touch', whatever was used last
//   h.locked         the mouse belongs to the view. It is asked for by a click, never by itself. h.free() gives it back
//
// Keys   W A S D run · arrows or mouse look · Space jump (hold: higher) · Shift sprint · Q or Z slide, crouch · E use · F your Lil Ripper
//        · Esc pause · Tab friends
// Pad    left stick run · right stick look · A jump · B slide · X use · Y your Lil Ripper · ZL or left stick click sprint · Start pause, View friends.
//        R jumps too: then the thumb can stay on the view
//
// What a hand does to the keys is not always what the browser says. Three things from the newest Risky Business (main.js):
//   a late "still held" of a key that was let go does not count · a key that stops repeating was let go · after a click, which can swallow
//   the release of a key, the key pressed last has to show that it is still there
import { BTN } from '../../sim/input.js';
import { stick, stickTurn } from '../../controls.js';
import { T } from '../../tuning.js';
import { el } from '../../ui/el.js';
/** what to show for each: [keyboard, controller], in the words of ui/glyphs.js */
export const SHOW = { run: ['W A S D', 'Left stick'], look: ['Click', 'Right stick'], jump: ['Space', 'A'], sprint: ['Shift', 'ZL'], slide: ['Q', 'B'], use: ['E', 'X'], ripper: ['F', 'Y'], no: ['Q', 'B'], pause: ['Esc', '+'], up: ['Space', 'A'], let: ['Q', 'B'] }; // prettier-ignore
const KEYS = {
    KeyE: 'use',
    Enter: 'use',
    KeyF: 'ripper',
    Escape: 'pause',
    KeyQ: 'no',
    KeyZ: 'no',
    Tab: 'friends',
  },
  PAD = { 2: 'use', 3: 'ripper', 9: 'pause', 1: 'no', 8: 'friends' },
  ONE = new Set(['KeyE', 'Enter', 'Space']),
  MINE = new Set(['Space', 'Tab', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']),
  WAYS = /^Key[WASD]$/,
  AGAINST = { KeyW: 'KeyS', KeyS: 'KeyW', KeyA: 'KeyD', KeyD: 'KeyA' };
export class Hands {
  constructor(app, { view, press, layer }) {
    Object.assign(this, {
      app,
      view,
      live: true,
      device: matchMedia('(pointer:coarse) and (hover:none)').matches ? 'touch' : 'keys',
      locked: false,
      arT: 0,
      padWas: [],
      leaving: false,
    });
    this.press = press;
    this.down = new Set();
    this.pulse = 0;
    this.out = { b: 0, mx: 0, mz: 0 };
    this.run = { x: 0, z: 0, on: false, far: false };
    this.act = { mx: 0, mz: 0, x: 0, y: 0, dx: 0, dy: 0, held: false, hit: false, let: false, use: false, jump: false, slide: false, sprint: false, device: this.device }; // prettier-ignore
    this.game = this.mouse = this.finger = this.tap = this.loose = this.button = this.wasHeld = false;
    this.mine = view; // whose view it is. In a game somebody else catches what turns it
    this.catcher = {
      turn: (x, y) => ((this.act.sx += x * T.look.mouse), (this.act.sy += y * T.look.mouse)),
      spin: (x, y) => ((this.act.sx -= x), (this.act.sy -= y)),
    };
    this.act.sx = this.act.sy = 0;
    this.looked = 0; // how far a mouse that is not captured has turned the view, in counts
    this.dash = false; // left stick clicked: sprint until it is let go
    this.at = null; // where a mouse that is not captured was last
    // the key pressed last. n: how often it has repeated, wait: how long it takes to begin with that, due: it has to be heard of by then,
    // gone: we let it go ourselves, sure: false once it turned out that this keyboard does not repeat
    this.beat = { code: '', t: 0, n: 0, wait: 500, due: 0, gone: '', sure: true };
    this.off = [];
    this.cv = app.R.r.domElement;
    const on = (t, f, e = window, o) => (
      e.addEventListener(t, f, o), this.off.push(() => e.removeEventListener(t, f, o))
    );
    on('keydown', (e) => {
      if (!this.live || e.ctrlKey || e.metaKey || e.altKey || e.target?.tagName === 'INPUT') return;
      if (MINE.has(e.code)) e.preventDefault();
      const b = this.beat,
        now = performance.now();
      if (e.repeat && b.gone === e.code) this.down.add(e.code); // it was held after all: go on
      if (e.repeat && !this.down.has(e.code)) return;
      if (!e.repeat) (b.code = e.code), (b.n = 0);
      else if (b.code === e.code && !b.n++) b.wait = Math.min(2000, Math.max(250, now - b.t));
      b.t = now;
      b.due = 0;
      b.gone = '';
      b.lock = false;
      if (e.repeat) return;
      this.device = 'keys';
      this.down.delete(AGAINST[e.code]);
      this.down.add(e.code);
      if (ONE.has(e.code)) this.tap = true;
      if (e.code === 'Space') this.pulse |= BTN.JUMP; // a tap shorter than one step of the game counts too
      if (KEYS[e.code]) this.press(KEYS[e.code]);
    });
    on('keyup', (e) => {
      const b = this.beat;
      this.down.delete(e.code);
      this.gone();
      b.n = 0; // letting go of one key can stop another from repeating
      if (e.code === b.code) b.due = 0;
      // it was held all the time and only did not repeat: here silence means nothing, so never ask again
      if (e.code === b.gone && !b.lock) b.sure = false;
      b.gone = '';
      b.lock = false;
      if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') drop();
    });
    const drop = () => this.down.clear();
    for (const t of ['mousedown', 'mouseup']) on(t, () => this.doubt());
    on('mouseup', () => ((this.mouse = false), this.gone()));
    on('blur', drop);
    on('visibilitychange', drop, document);
    on('mousemove', (e) => {
      // Chrome sometimes reports one wild jump just after the cursor is captured
      if (!this.live || Math.abs(e.movementX) + Math.abs(e.movementY) > 900) return;
      if (this.device === 'touch') return;
      if (this.locked) {
        this.device = 'mouse';
        this.view.turn(e.movementX, e.movementY);
        return;
      }
      // not captured: it turns the view all the same
      const was = this.at;
      this.at = [e.clientX, e.clientY];
      if (!was) return;
      this.looked += Math.abs(this.at[0] - was[0]);
      this.view.turn((this.at[0] - was[0]) * 1.6, (this.at[1] - was[1]) * 1.6);
    });
    on('mousedown', (e) => {
      e.preventDefault(); // no dragging or selecting: that keeps the keyboard to itself
      if (document.activeElement !== document.body) document.activeElement?.blur?.();
      if (!this.live) return;
      if (this.game && e.button === 0) this.mouse = this.tap = true;
      if (this.locked) this.press('use');
      else this.lock();
    }, this.cv); // prettier-ignore
    on('contextmenu', (e) => e.preventDefault(), this.cv);
    on('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.cv;
      this.at = null;
      if (this.locked) {
        // the click may have swallowed a release. Whoever still holds the key is running again with its next repeat
        const b = this.beat;
        if (WAYS.test(b.code) && this.down.has(b.code)) (b.gone = b.code), (b.lock = true);
        for (const c of [...this.down]) if (WAYS.test(c)) this.down.delete(c);
      } else drop();
      if (this.locked && !this.live) document.exitPointerLock();
      // Esc: the browser takes it for itself, and gives the mouse back
      if (was && !this.locked && this.live && !this.leaving) this.press('pause');
      this.leaving = false;
    }, document); // prettier-ignore
    this.thumbs(layer);
  }
  lock() {
    if (this.locked || this.device === 'touch' || matchMedia('(pointer:coarse)').matches) return;
    try {
      // the raw hand movement, without the speeding up that the system adds for its own cursor
      this.cv.requestPointerLock?.(/Mac/.test(navigator.platform) ? {} : { unadjustedMovement: true })?.catch?.((e) => {
        if (e.name === 'NotSupportedError') this.cv.requestPointerLock()?.catch?.(() => {});
      });
    } catch {
      // then without
    }
  }
  /** a click: from now on the key has to show that it is still there. Shift and the like never repeat, so they are not asked */
  doubt() {
    const b = this.beat;
    if (!b.sure || !/^(Key|Arrow)/.test(b.code) || !this.down.has(b.code)) return;
    b.due = Math.max(performance.now() + 200, b.n ? 0 : b.t + b.wait + 150);
  }
  /** did a key fall silent that should have been heard of? Then it was let go */
  watch(now = performance.now()) {
    const b = this.beat,
      asked = b.due && now > b.due;
    if (!asked && !(b.n > 2 && now - b.t > 700)) return;
    // the others were down during the same click, and nothing more would be heard of them either
    if (asked) for (const c of [...this.down]) if (/^(Key[WASD]|Arrow)/.test(c)) this.down.delete(c);
    this.down.delete(b.code);
    b.gone = b.code;
    b.due = b.n = 0;
  }
  free() {
    if (!this.locked) return;
    this.leaving = true;
    document.exitPointerLock();
  }
  /** fingers: the left half is a stick that comes to where you touch, the right half turns the view: 260 px are half a turn. A finger that lands turns
   *  nothing. The one on Jump may stay there and turn the view as well */
  thumbs(layer) {
    if (!layer) return;
    const base = el('i.base'),
      nub = el('i.nub'),
      jump = el('button.jump', { type: 'button', tabIndex: -1 }, 'Jump'),
      slide = el('button.slide', { type: 'button', tabIndex: -1 }, 'Slide'),
      menu = el('button.menu', { type: 'button', tabIndex: -1, 'aria-label': 'Pause' }, 'II'),
      pad = (this.pad = el('div.thumbs', { hidden: this.device !== 'touch' }, base, nub, slide, jump, menu)),
      put = (e, x, y) => (e.style.transform = `translate(${x}px,${y}px)`);
    layer.append(pad);
    let go = null,
      look = null;
    const show = (e) => {
      if (e.pointerType === 'mouse' || !this.live) return false;
      this.device = 'touch';
      return true;
    };
    const start = (e) => {
      if (!show(e)) return;
      // the first finger on the glass: whatever we still believe to be held has been let go without anybody telling us
      if (e.isPrimary) up(go), up(look);
      const b = e.target.closest?.('button,.tap');
      // in a game its one line, "Hold, then let go", is where a thumb goes first: that is the button too
      if (b && b !== jump && !(this.game && b.matches('.tap'))) return;
      e.preventDefault();
      if (e.clientX < innerWidth * 0.45 && !go && !b) {
        go = { id: e.pointerId, x: e.clientX, y: e.clientY };
        put(base, go.x, go.y);
        put(nub, go.x, go.y);
        pad.classList.add('on');
      } else if (((this.finger = this.tap = true), !look))
        look = { id: e.pointerId, x: e.clientX, y: e.clientY, new: true };
    };
    const move = (e) => {
      // a real mouse after all
      if (e.pointerType === 'mouse' && this.device === 'touch' && !go && !look && e.movementX) this.device = 'keys';
      if (go?.id === e.pointerId) {
        const R = T.look.thumb;
        let dx = e.clientX - go.x,
          dy = e.clientY - go.y;
        const l = Math.hypot(dx, dy),
          far = R * 1.45;
        if (l > far) {
          // the stick follows a thumb that wanders off
          go.x += dx * (1 - far / l);
          go.y += dy * (1 - far / l);
          dx *= far / l;
          dy *= far / l;
          put(base, go.x, go.y);
        }
        put(nub, go.x + dx, go.y + dy);
        const [x, y] = stick(dx / R, dy / R, T.look.runCurve, 0.12, 0.95);
        this.run.x = x;
        this.run.z = -y;
        this.run.far = l > R * 1.25;
      } else if (look?.id === e.pointerId) {
        let k = T.look.touch / T.look.mouse;
        // phones keep the first few points of a stroke to themselves and then hand them over all at once: that would be a jerk
        const l = Math.hypot(e.clientX - look.x, e.clientY - look.y);
        if (look.new && l) k *= Math.max(0, l - 20) / l;
        look.new &&= !l;
        this.view.turn((e.clientX - look.x) * k, (e.clientY - look.y) * k * 0.6);
        look.x = e.clientX;
        look.y = e.clientY;
      }
    };
    const up = (e) => {
      if (!e) return;
      const id = e.pointerId ?? e.id;
      if (go?.id === id) {
        go = null;
        this.run.x = this.run.z = 0;
        this.run.far = false;
        pad.classList.remove('on');
        base.style.transform = nub.style.transform = '';
      }
      if (look?.id === id) (look = null), (this.finger = false), this.gone();
    };
    for (const [t, f] of [
      ['pointerdown', start],
      ['pointermove', move],
      ['pointerup', up],
      ['pointercancel', up],
    ]) {
      // prettier-ignore
      addEventListener(t, f);
      this.off.push(() => removeEventListener(t, f));
    }
    // the page has no use for these fingers: without this a phone may take one away in the middle of a stroke, to scroll or to go back
    const ours = (e) => this.live && !e.target.closest?.('button,input,.tap') && e.cancelable && e.preventDefault();
    for (const t of ['touchstart', 'touchmove']) {
      addEventListener(t, ours, { passive: false });
      this.off.push(() => removeEventListener(t, ours));
    }
    const hold = (b, code) => {
      b.onpointerdown = (e) => (e.preventDefault(), this.down.add(code), code === 'Space' && (this.pulse |= BTN.JUMP));
      b.onpointerup = b.onpointercancel = b.onpointerleave = () => this.down.delete(code);
    };
    hold(jump, 'Space');
    hold(slide, 'KeyZ');
    menu.onclick = () => this.press('pause');
  }
  /** a game takes the hands, or gives them back */
  play(on) {
    if (this.game === !!on) return;
    this.game = !!on;
    this.view = on ? this.catcher : this.mine;
    this.pad?.classList.toggle('game', this.game);
    this.mouse = this.finger = this.tap = false;
    // what is held now was meant for whatever came before
    this.wasHeld = true;
    this.act.sx = this.act.sy = 0;
  }
  /** something new begins: what is held now does not count for it */
  fresh() {
    this.wasHeld = true;
    this.tap = false;
  }
  /** the one button, by keys, mouse or thumb: is it down? */
  one() {
    const k = this.down;
    return k.has('KeyE') || k.has('Enter') || k.has('Space') || (this.game && (this.mouse || this.finger));
  }
  /** something was let go. Pressed again before the next picture it would look as if it had been held all the time */
  gone() {
    if (!this.one()) this.loose = true;
  }
  /** the same hands, for a game or for something that is steered */
  tell(o) {
    const a = this.act,
      live = this.live,
      one = this.one() || this.button,
      // let go and pressed again between two pictures: this one sees that it was let go, the next one the new press
      again = this.wasHeld && this.tap && this.loose && one,
      held = live && !again && !!(one || this.tap || o.held);
    a.mx = a.x = o.mx;
    a.mz = a.y = o.mz;
    a.dx = a.sx;
    a.dy = a.sy;
    a.sx = a.sy = 0;
    a.hit = held && (!this.wasHeld || (this.tap && !one));
    a.let = !held && this.wasHeld;
    a.held = held;
    a.use = held;
    a.jump = !!(o.b & BTN.JUMP);
    a.slide = !!(o.b & BTN.SLIDE);
    a.sprint = !!(o.b & BTN.SPRINT);
    a.device = this.device;
    this.wasHeld = held;
    this.tap = again;
    this.loose = false;
    return a;
  }
  read(dt) {
    const o = this.out,
      k = this.down,
      K = (c) => (k.has(c) ? 1 : 0);
    if (!document.hidden) this.watch();
    if (this.pad && this.pad.hidden !== (this.device !== 'touch')) this.pad.hidden = this.device !== 'touch';
    o.b = o.mx = o.mz = 0;
    if (!this.live) {
      this.gamepad(dt, o); // so that a button let go meanwhile is not pressed again
      o.b = o.mx = o.mz = this.pulse = 0;
      return o;
    }
    o.mx = K('KeyD') - K('KeyA') + this.run.x;
    o.mz = K('KeyW') - K('KeyS') + this.run.z;
    if (K('ShiftLeft') || K('ShiftRight') || this.run.far) o.b |= BTN.SPRINT;
    if (K('KeyQ') || K('KeyZ')) o.b |= BTN.SLIDE;
    if (K('Space')) o.b |= BTN.JUMP;
    // the view with the keys alone: it starts slowly
    const x = K('ArrowRight') - K('ArrowLeft'),
      y = K('ArrowDown') - K('ArrowUp');
    this.arT = x || y ? Math.min(1, (this.arT || 0.25) + dt * 1.6) : 0;
    if (x || y) this.view.turn(x * 760 * this.arT * dt, y * 520 * this.arT * dt);
    this.gamepad(dt, o);
    const l = Math.hypot(o.mx, o.mz);
    if (l > 1) (o.mx /= l), (o.mz /= l);
    o.b |= this.pulse;
    return o;
  }
  /** the sheet has closed. What is still held down was meant for it: that counts again only after it has been let go */
  wake() {
    this.live = true;
    this.at = null;
    this.down.clear();
    this.pulse = 0;
    this.held = true;
    if (this.device === 'mouse') this.lock();
  }
  /** a whole step of the game has seen the taps */
  seen() {
    this.pulse = 0;
  }
  gamepad(dt, o) {
    const g = this.app.pads()[0],
      was = this.padWas;
    this.button = false;
    if (!g) return void (this.held = this.dash = false);
    const on = (i) => !!g.buttons[i]?.pressed,
      [lx = 0, ly = 0, rx = 0, ry = 0] = g.axes,
      a = stick(lx, ly, T.look.runCurve),
      c = stick(rx, ry, T.look.lookCurve);
    if (this.held) {
      if (g.buttons.some((q) => q.pressed)) return;
      this.held = false;
    }
    let any = a[0] || a[1] || c[0] || c[1];
    for (let i = 0; i < 12; i++) {
      const d = on(i);
      if (d) any = 1;
      if (d && !was[i] && this.live) {
        if (i === 0 || i === 5) this.pulse |= BTN.JUMP;
        if (i === 10) this.dash = !this.dash;
        if (PAD[i]) this.press(PAD[i]);
      }
      was[i] = d;
    }
    this.button = on(0) || on(2);
    if (any) this.device = 'pad';
    if (!this.live) return;
    o.mx += a[0];
    o.mz -= a[1];
    if (!a[0] && !a[1]) this.dash = false;
    if (on(0) || on(5)) o.b |= BTN.JUMP;
    if (on(1)) o.b |= BTN.SLIDE;
    if (on(6) || this.dash) o.b |= BTN.SPRINT;
    if (c[0] || c[1]) {
      const t = stickTurn(c[0], c[1], dt, false);
      this.view.spin(-t[0], -t[1] * (T.look.invert ? -1 : 1));
    }
  }
  /** the controller trembles, if one is in your hands: strong and weak motor 0..1, milliseconds */
  rumble(a, b, ms) {
    if (this.device !== 'pad') return;
    this.app.pads()[0]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: b })?.catch?.(() => {}); // prettier-ignore
  }
  dispose() {
    this.free();
    for (const f of this.off) f();
    this.pad?.remove();
  }
}
