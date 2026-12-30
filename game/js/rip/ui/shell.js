// What every page has in common: arrows, controller and Escape; which device is in your hands; the camera; text size.
//
//   const P = shell(app, 'hub', { back() {} })      puts a <div class="pg hub"> in app.ui. Call it in enter()
//   P.root                                          fill it, then P.start(element to focus)
//   P.open(node, { back })  P.close()               a page on top of it. What is under it sleeps
//   The way back is drawn here, bottom left, for every page and sheet that has a `back`: nobody draws one of their own.
//     word: what it says, 'Back' if missing, '' for none. It may be a function. "Back" loses nothing; "Leave" gives up a room or a battle
//     P.tips = [[keys, pad, word], ...]             what else can be pressed on this page, beside it. inner: '' (no way back drawn on its sheets)
//   P.on = { page(step), turn(radians), alt(), start() }     Q E and shoulder buttons, right stick, R or Y, Start. Each may be missing
//   P.eye.to([x, y, z], [x, y, z], fov, now)        the camera glides there. Places are relative to app.square; it stays inside app.room
import { THREE } from '../../render.js';
import { move, page, stops } from '../../ui/nav.js';
import { draw } from '../../ui/glyphs.js';
import { el } from '../../ui/el.js';
import { damp } from '../../util.js';
import { play, save } from './deps.js';
import { unlockAudio } from '../fx/speaker.js';
import { TROUBLE, trouble } from './logic.js';
import { paper, phone } from './phone.js';
import { currentPadKind, onPadKind, padPressed, setRumbleEnabled } from './pad.js';
import { T } from '../../tuning.js';

const H = document.documentElement;
/** what is in your hands: 'mouse', 'keys', 'pad' or 'touch' */
export let hands = 'keys';
const heard = new Set();
onPadKind(() => heard.forEach((f) => f()));
function hold(k) {
  if (hands === k) return;
  hands = k;
  for (const q of ['mouse', 'keys', 'pad', 'touch']) document.body.classList.toggle(q, q === k);
  heard.forEach((f) => f());
}
document.body.classList.add('keys');
if (phone) hold('touch');
let lit = false;
let mx = 0;
addEventListener('pointermove', (e) => e.pointerType === 'mouse' && Math.abs(e.movementX + e.movementY) + mx++ % 2 > 1 && hold('mouse'), true); // prettier-ignore
addEventListener('pointerdown', (e) => hold(e.pointerType === 'mouse' ? 'mouse' : 'touch'), true);

/** text size and less movement, from the save */
export function dress() {
  const s = save().data.settings || {};
  H.style.setProperty('--z', s.text || 1);
  H.classList.toggle('bigtext', (s.text || 1) > 1);
  H.classList.toggle('calm', !!s.calm);
  setRumbleEnabled(s.rumble !== false);
  if (T.look) T.look.invert = !!s.invert;
}
export const calm = () => H.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
/** higher than wide, or as good as */
export const tall = () => innerWidth < innerHeight * 1.05;

/** a key or a button as a small picture */
const cap = (k, p) =>
  draw(
    (hands === 'pad' ? p : k)
      .split(' ')
      .map((q) => `<kbd>${q}</kbd>`)
      .join(''),
    hands === 'pad' ? 'pad' : 'keys',
  );
const tipsOf = (l) => (l || []).map(([k, p, t]) => `<span>${cap(k, p)}${t}</span>`).join('');
/** which key or button does it, as small pictures. what: [[keys, pad, word], ...]. On a page of shell() that is P.tips; this is for a note that lies over
 *  everything. done(): it is gone */
export function legend(what) {
  const n = el('p.legend', { 'aria-hidden': 'true' }),
    show = () => (n.innerHTML = tipsOf(what));
  show();
  heard.add(show);
  n.done = () => heard.delete(show);
  return n;
}
/** the one way back, and what else can be pressed. up(word, tips) draws it again when something about it has changed */
function wayBack(go) {
  const b = el('button.goback', { type: 'button', onclick: go }),
    more = el('p.legend', { 'aria-hidden': 'true' }),
    node = el('div.waybar', { hidden: true }, b, more);
  let was = '';
  return {
    node,
    up(word, tips) {
      const now = [hands, currentPadKind(), word, tips?.join('|')].join();
      if (now === was) return;
      was = now;
      node.hidden = !word;
      b.setAttribute('aria-label', word || 'Back');
      b.innerHTML = (hands === 'touch' ? '<i>‹</i>' : cap('Esc', 'B')) + `<span>${word || ''}</span>`;
      more.innerHTML = tipsOf(tips);
    },
  };
}

let told = 0; // seconds a broken save has been on the picture
const A = new THREE.Vector3(),
  EDGE = 0.25;
class Eye {
  constructor(app) {
    this.app = app;
    this.p = new THREE.Vector3();
    this.l = new THREE.Vector3();
    this.P = new THREE.Vector3();
    this.L = new THREE.Vector3();
    this.fov = this.F = 40;
    this.k = 4;
    this.shift = [0, 0]; // where the middle of the picture goes, in halves of the screen: the page covers one side
    this.S = [0, 0];
  }
  to(p, l, fov = 40, now, shift = [0, 0]) {
    const s = this.app.square;
    this.P.set(s.x + p[0], s.y + p[1], s.z + p[2]);
    this.L.set(s.x + l[0], s.y + l[1], s.z + l[2]);
    this.F = fov;
    this.S = shift;
    const r = this.app.room;
    if (r) this.P.clamp(A.copy(r.min).addScalar(EDGE), r.max.clone().addScalar(-EDGE));
    if (now || calm()) {
      this.p.copy(this.P);
      this.l.copy(this.L);
      this.fov = fov;
      this.shift = [...shift];
    }
  }
  update(dt) {
    const { k, app } = this,
      c = app.cam;
    for (const [a, b] of [
      [this.p, this.P],
      [this.l, this.L],
    ])
      a.lerp(b, 1 - Math.exp(-k * dt));
    this.fov = damp(this.fov, this.F, k, dt);
    this.shift = this.shift.map((v, i) => damp(v, this.S[i], k, dt));
    c.near = 0.05;
    c.position.copy(this.p);
    // turn the camera a little instead of cutting the picture: the renderer sets up the projection itself
    // a picture less wide than 16:9 shows as much from left to right, and more above and below
    const wide = innerWidth / innerHeight,
      h = Math.tan((this.fov * Math.PI) / 360) * (tall() ? 1 : Math.max(1, 1.76 / wide)),
      w = h * wide;
    c.up.set(0, 1, 0);
    c.lookAt(this.l);
    c.rotateY(Math.atan(w * this.shift[0]));
    c.rotateX(-Math.atan(h * this.shift[1]));
    app.R.setLens((Math.atan(h) * 360) / Math.PI, 0);
  }
}

const TYPING = (e) => e && (e.tagName === 'INPUT' ? !/range|checkbox|radio/.test(e.type) : e.tagName === 'TEXTAREA');
const toggleFullscreen = () => {
  if (window.desktop?.toggleFullscreen) return void window.desktop.toggleFullscreen();
  if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
  else document.documentElement.requestFullscreen?.().catch?.(() => {});
};
if (globalThis.addEventListener) {
  addEventListener('keydown', (e) => {
    if (e.repeat || TYPING(document.activeElement)) return;
    if (
      e.code === 'F11' ||
      (e.altKey && (e.code === 'Enter' || e.key === 'Enter')) ||
      (e.metaKey && e.key === 'Enter') ||
      (e.metaKey && e.ctrlKey && e.code === 'KeyF')
    ) {
      e.preventDefault();
      toggleFullscreen();
    }
  });
}
const DIR = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
export function shell(app, name, o = {}) {
  // by a link the first page comes before the first picture. People drawn then would be black: their shadows are not there yet
  if (!lit) (lit = true), app.R.render(0);
  dress();
  const root = el('div.pg.' + name),
    eye = new Eye(app),
    layers = [{ node: root, back: o.back, word: o.word }],
    top = () => layers[layers.length - 1];
  if (o.over)
    app.ui.append(root); // over a screen that goes on: its page and its camera stay
  else app.ui.replaceChildren(root);
  // these have no button that leads back, and a finger has no Escape
  const x = el('button.corner', { type: 'button', 'aria-label': 'Back', onclick: () => P.back(), html: '<svg viewBox="0 0 20 20"><path d="M3 3 17 17M17 3 3 17"/></svg>' }); // prettier-ignore
  if (/^(start|box|bench|shop)$/.test(name)) app.ui.append(x);
  const bar = wayBack(() => P.back()),
    drawBack = () => {
      const { back, word = 'Back' } = top(),
        w = back ? (typeof word === 'function' ? word() : word) : '';
      top().node.classList.toggle('backed', !!w);
      bar.up(w, layers.length < 2 ? P.tips : null);
      if (bar.node.parentNode !== app.ui || bar.node.nextSibling) app.ui.append(bar.node); // above whatever was opened last
    };
  const focus = (e) => {
    if (!e) return;
    e.focus({ preventScroll: true });
    e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };
  const go = (dx, dy) => {
    const n = top().node,
      was = document.activeElement,
      now = move(n, dx, dy);
    if (now && now !== was) play('tick');
  };
  const P = {
    root,
    eye,
    on: {},
    get node() {
      return top().node;
    },
    start: (e) => (drawBack(), focus(e || stops(root)[0])),
    focus,
    open(node, q = {}) {
      const under = top();
      under.was = document.activeElement;
      under.node.inert = true;
      layers.push({ node, back: q.back || (() => P.close()), on: q.on, word: q.word ?? o.inner });
      app.ui.append(node);
      drawBack();
      focus(q.focus || node.querySelector('[autofocus]') || stops(node)[0]);
    },
    close() {
      if (layers.length < 2) return;
      layers.pop().node.remove();
      top().node.inert = false;
      drawBack();
      focus(top().was);
    },
    back() {
      const b = top().back;
      if (b) play('back'), b();
    },
    leave() {
      removeEventListener('keydown', key);
      removeEventListener('click', write);
      x.remove();
      bar.node.remove();
      stop();
      if (o.over) layers.forEach((l) => l.node.remove()), note.remove();
      heard.delete(o.hands);
    },
  };
  if (o.hands) heard.add(o.hands);
  const call = (k, ...a) => (top().on || P.on)[k]?.(...a);
  const key = (e) => {
    if (!root.isConnected) return removeEventListener('keydown', key);
    if (e.repeat && /Enter|Space/.test(e.code) && !TYPING(document.activeElement)) return e.preventDefault(); // held down it must not press what comes next
    if (e.code === 'F11' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('#load:not(.gone)')) return;
    const typing = TYPING(document.activeElement);
    if (e.code !== 'Tab') hold('keys');
    if (e.code === 'Escape') return e.preventDefault(), e.repeat || P.back();
    if (typing && (e.code.startsWith('Key') || /Left|Right/.test(e.code))) return;
    const d = DIR[e.code];
    if (d) return e.preventDefault(), call('move', ...d) || go(...d);
    if (typing || e.repeat) return;
    if (e.code === 'KeyQ' || e.code === 'KeyE') {
      const s = e.code === 'KeyQ' ? -1 : 1;
      return call('page', s) || (page(top().node, s) && play('tick'));
    }
    if (e.code === 'KeyR') call('alt');
  };
  addEventListener('keydown', key);
  // a finger on something to write in, on a telephone
  const write = (e) => {
    if (!root.isConnected) return removeEventListener('click', write);
    if (paper(e.target) && top().node.contains(e.target)) letters(P, e.target);
  };
  addEventListener('click', write);

  // ---- the controller, read every frame
  const note = el('p.trouble', { role: 'status', hidden: true });
  let look = 0;
  // what is held down now was meant for the page before
  const held = app.pads()[0],
    far = (i) => Math.abs(held?.axes[i] || 0) > 0.55;
  let was = held?.buttons.map((_, i) => padPressed(held, i)) || [],
    stuck = far(0) || far(1) || was.slice(12, 16).some(Boolean),
    wait = 0,
    dir = '';
  const stop = app.each((dt) => {
    for (const g of app.pads()) {
      const b = g.buttons.map((_, i) => padPressed(g, i)),
        hit = (i) => b[i] && !was[i],
        [x = 0, y = 0, rx = 0] = g.axes,
        dx = b[14] || x < -0.55 ? -1 : b[15] || x > 0.55 ? 1 : 0,
        dy = b[12] || y < -0.55 ? -1 : b[13] || y > 0.55 ? 1 : 0;
      if (b.some(Boolean) || dx || dy || Math.abs(rx) > 0.3) hold('pad');
      if (b.some((v, i) => v && !was[i])) unlockAudio();
      const d = dx || dy ? (Math.abs(x) > Math.abs(y) || b[14] || b[15] ? [dx, 0] : [0, dy]) : null;
      if (!d) (dir = ''), (stuck = false);
      else if (stuck);
      else if (dir !== d.join() || (wait -= dt) <= 0) {
        wait = dir === d.join() ? 0.12 : 0.38;
        dir = d.join();
        call('move', ...d) || go(...d);
      }
      const a = document.activeElement;
      if (hit(0)) {
        if (TYPING(a)) letters(P, a);
        else if (top().node.contains(a)) a.click();
        else go(0, 1);
      }
      if (hit(1)) P.back();
      if (hit(3)) call('alt');
      if (hit(9)) call('start');
      if (hit(4) || hit(5)) {
        const s = hit(4) ? -1 : 1;
        call('page', s) || (page(top().node, s) && play('tick'));
      }
      if (Math.abs(rx) > 0.15) call('turn', rx * dt * 3.2);
      was = b;
      break;
    }
    drawBack();
    if ((look -= dt) <= 0) {
      look = 1;
      let s = trouble(save());
      if (s === TROUBLE.broken && ++told > 14) s = ''; // long enough to read. Settings keep it
      if (s && !note.isConnected) app.ui.append(note);
      if (note.textContent !== s) note.textContent = s;
      note.hidden = !s;
    }
    if (!o.over) eye.update(dt);
  });
  return P;
}
/** typing with a controller or on a telephone: the letters on a sheet of paper */
export function letters(P, input) {
  let caps = null;
  const digits = input.inputMode === 'numeric',
    out = el('b.said'),
    b = (t, f, cls = '', extra = {}) => el('button' + cls, { type: 'button', onclick: f, 'aria-label': t, ...extra }, t),
    upper = () => (caps === null ? !input.value || / $/.test(input.value) : caps),
    put = (t) => {
      input.value = (input.value + t).slice(0, input.maxLength > 0 ? input.maxLength : 99);
      say();
      play('tick');
      // that was the last letter of a code, and the page has gone on
      if (!input.isConnected && node.isConnected) P.close();
    },
    keys = [...(digits ? '1234567890' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZÑÉ’-')].map((c) =>
      b(c, () => put(digits ? c : upper() ? c : c.toLowerCase())),
    ),
    caseBtn = digits
      ? ''
      : b(
          'Aa',
          () => {
            caps = caps === true ? false : true;
            sync();
            play('tick');
          },
          '',
          { 'aria-pressed': 'false', 'aria-label': 'Toggle case' },
        ),
    sync = () => {
      if (digits) return;
      const u = upper();
      keys.forEach((k) => {
        const ch = k.getAttribute('aria-label');
        if (ch !== '’' && ch !== '-') k.textContent = u ? ch : ch.toLowerCase();
      });
      caseBtn.setAttribute('aria-pressed', String(caps === true));
    },
    say = () => {
      out.textContent = input.value || ' ';
      sync();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    },
    node = el(
      'div.letters',
      {},
      out,
      el('div.abc', {}, keys),
      el(
        'div.row',
        {},
        caseBtn,
        digits ? '' : b('Space', () => put(' ')),
        b('Rub out', () => ((input.value = input.value.slice(0, -1)), say())),
        b('Done', () => P.close(), '.hot'),
      ),
    );
  say();
  P.open(node, { word: '' }); // Done is the way back
}
