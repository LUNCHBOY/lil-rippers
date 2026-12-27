// From one place to the next: one broad stroke of paint over the picture, and off again on the other side.
//
//   await wipe.shut(app, colour)      the paint comes. Resolves when nothing of the picture is left
//   wipe.open(app)                    and goes. Whoever opens need not have shut: then it starts shut
//   wipe.cover(colour)                shut at once, for a screen that has only just been entered
//   wipe.with = () => element | null  what stands on the stroke when it takes longer than half a second: your Lil Ripper (mine.js)
// It stands beside #ui, because app.go() empties that. It moves with the game's clock, and takes itself away. The way out
// goes on when the screen changes in the middle of it: app.each() ends there, so it has its own beat, except while a scene holds the clock.
import { dice } from '../../ui/shapes.js';
import { el } from '../../ui/el.js';
import { calm } from '../ui/shell.js';
const IN = 0.24,
  OUT = 0.36,
  W = 1600,
  H = 900;
/** the end of the stroke: broad fingers of the brush, long and short. dir 1: the dry end */
function edge(r, x, far) {
  const p = [];
  let y = -20;
  while (y < H + 20) {
    const h = 46 + r() * 92,
      e = x + far * (0.15 + r() * 0.85);
    p.push(
      `L${x + far * r() * 0.12} ${y}`,
      `C${e} ${y + h * 0.06} ${e} ${y + h * 0.9} ${x + far * r() * 0.12} ${y + h * 0.94}`,
    );
    y += h;
  }
  return p.join('');
}
function stroke(seed, from, to, colour) {
  const r = dice(seed);
  return `<path d="M${from} -20L${to} -20${edge(r, to, 150)}L${from} ${H + 20}Z" fill="${colour}"/>`;
}
let box = null,
  k = 0, // 0 nothing yet, 1 all of it, 2 gone
  stop = null,
  late = 0,
  born = 0;
const shown = () => performance.now() - born > 800;
function make(colour) {
  gone();
  born = performance.now();
  box = el('div.roam-wipe', { 'aria-hidden': 'true' });
  // leaning as everything here leans; a dry stroke of cream first, then the colour of where you go
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${stroke(71, -400, W + 130, '#fff1d6')}${stroke(29, -400, W - 20, colour)}</svg>`;
  // the browser shows it by itself, after half a second: by then nothing here may be able to
  let c = null;
  try {
    c = wipe.with?.();
  } catch (e) {
    console.warn('the stroke stays plain:', e.message);
  }
  if (c) box.append(c);
  document.body.append(box);
}
function gone() {
  stop?.();
  stop = null;
  clearTimeout(late);
  box?.remove();
  box = null;
}
function put() {
  if (!box) return;
  const s = box.firstChild.style,
    c = box.children[1];
  // it leaves before the stroke does
  if (c && k > 1) c.style.cssText = `animation:none;transform:scale(${shown() ? Math.max(0, 1 - (k - 1) * 2.6) : 0})`;
  if (calm()) {
    s.transform = 'none';
    s.opacity = k < 1 ? k : 2 - k;
    return;
  }
  const e = k < 1 ? 1 - (1 - k) ** 2.4 : 1 + (k - 1) ** 1.8;
  // the way out shows the other end of the same stroke
  s.transform = `skewX(-7deg) scaleX(${k > 1 ? -1.35 : 1.35}) translateX(${k > 1 ? -(e - 1) * 125 : (e - 1) * 125}%)`;
}
/** f(dt) for every picture, whatever screen is on. Returns what ends it */
function beat(app, f) {
  if (app.hold) return app.each(f);
  let id = 0,
    was = performance.now();
  const go = (t) => {
    id = requestAnimationFrame(go);
    f(Math.max(0, t - was) / 1000);
    was = t;
  };
  id = requestAnimationFrame(go);
  return () => cancelAnimationFrame(id);
}
export const wipe = {
  with: null,
  get on() {
    return !!box;
  },
  cover(colour = '#f2552c') {
    // one that is just leaving comes back
    stop?.();
    stop = null;
    clearTimeout(late);
    if (!box) make(colour);
    k = 1;
    put();
  },
  shut(app, colour = '#f2552c') {
    make(colour);
    k = 0;
    put();
    let full = 0;
    return new Promise((ok) => {
      stop = app.each((dt) => {
        k = Math.min(1, k + dt / IN);
        put();
        // one picture with all of it, before anybody begins to work
        if (k < 1 || !full++) return;
        stop?.();
        stop = null;
        ok();
      });
    });
  },
  open(app) {
    if (!box) return;
    stop?.();
    k = 1;
    // a scene that holds the clock and goes elsewhere: nobody calls us any more
    late = setTimeout(gone, 4000);
    let n = 0;
    stop = beat(app, (dt) => {
      if (n++ < 2) return; // the first pictures of a place are the slow ones
      k += Math.min(dt, 1 / 30) / OUT;
      if (k >= 2) gone();
      else put();
    });
  },
  gone,
};
