// The game on a telephone, on its own page or in the frame of frame.js (?frame). shell.js loads it. On a computer only the last part does anything.
import { open as speaker, parts } from '../fx/speaker.js';
import { onPadActivity } from './pad.js';
let frame = null;
try {
  frame = window.frameElement?.id === 'game' ? window.parent : null;
} catch {}
/** the page whose address and fullscreen count */
export const outer = frame || globalThis.window;
export const phone = !!frame || !!globalThis.document?.documentElement?.classList?.contains('phone');

if (frame) {
  // the address outside follows the one inside: loading the page again leads back to the same room
  const put = history.replaceState.bind(history);
  history.replaceState = (state, t, url) => {
    put(state, t, url);
    const u = new URL(location.href);
    u.searchParams.delete('framed');
    frame.history.replaceState(frame.history.state, '', u.href);
  };
}
if (phone) {
  // no zooming with two fingers. Safari asks only here
  addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  // Names and codes are written with our own letters (shell.js), which turn with everything else: the telephone's keyboard would come
  // from the wrong side and cover all of it. It comes for whatever gets the focus and can be written in, so ask it not to before that
  const focus = HTMLElement.prototype.focus;
  HTMLInputElement.prototype.focus = function (o) {
    paper(this);
    return focus.call(this, o);
  };
  for (const t of ['touchstart', 'pointerdown', 'mousedown']) addEventListener(t, (e) => paper(e.target), true);
}
const WRITE = /^(text|search|url|email|tel|password)$/;
/** is this a field for our letters? From now on the keyboard stays away from it */
export function paper(e) {
  if (!phone || e?.tagName !== 'INPUT' || !WRITE.test(e.type) || e.disabled) return false;
  if (!e.readOnly) (e.readOnly = true), (e.dataset.paper = '');
  return 'paper' in e.dataset;
}

// ---------- as large as the glass ----------
/** opened from the home screen: there is no browser around it */
const app =
  !!outer &&
  (outer.navigator.standalone || outer.matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches);
let asking = false,
  left = false; // whoever left it themselves is only asked again by Play
/** all of the glass, and lying on its side for good. Only while a finger has just pressed something. iPhones have neither */
export function fill(again) {
  const d = phone && outer.document;
  if (!d || d.fullscreenElement || !d.fullscreenEnabled || asking || (left && !again)) return;
  asking = true;
  d.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .then(() => ((left = false), outer.screen.orientation?.lock?.('landscape')))
    .catch(() => {})
    .finally(() => (asking = false));
}
if (phone) {
  outer.document.addEventListener('fullscreenchange', () => (left = !outer.document.fullscreenElement));
  addEventListener('click', (e) => e.target.closest?.('button') && fill());
}
const IOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  TOLD = 'rip-home-screen';
/** on an iPhone in the browser, once: how it gets rid of the bars. Say it early: the app does not see what was won in the browser */
export function homeScreen() {
  if (!phone || app || !IOS) return false;
  try {
    if (localStorage.getItem(TOLD)) return false;
    localStorage.setItem(TOLD, '1');
    return true;
  } catch {
    return false;
  }
}

// ---------- back from a call, or from another app ----------
const watchedContexts = new WeakSet();
const watchAudioState = (ctx) => {
  if (!ctx || watchedContexts.has(ctx) || typeof ctx.addEventListener !== 'function') return;
  watchedContexts.add(ctx);
  ctx.addEventListener('statechange', () => {
    if (document.visibilityState === 'hidden' || !woken) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume?.().catch(() => {});
    }
  });
};
/** an iPhone calls it 'interrupted' after a call, and only 'suspended' is woken up elsewhere */
const wake = () => {
  if (document.visibilityState === 'hidden' || !woken) return;
  const a = parts() || speaker();
  if (a?.A) {
    watchAudioState(a.A);
    if (a.A.state !== 'running') a.A.resume?.().catch(() => {});
  }
};
// held upright: ask for it to be turned, once. Whoever wants to go on like that touches it away
if (phone && !frame) {
  const say = document.createElement('div');
  say.id = 'turn';
  say.innerHTML = '<i></i><b>Turn your phone</b>';
  say.addEventListener('click', () => say.remove());
  document.body.append(say);
}
let woken = false; // nothing may sound before something was pressed
for (const t of ['touchend', 'pointerup', 'keydown'])
  addEventListener(t, () => ((woken = true), wake()), { passive: true });
onPadActivity(() => ((woken = true), wake()));
for (const t of ['pageshow', 'focus']) addEventListener(t, wake);
document.addEventListener('visibilitychange', wake);
try {
  globalThis.navigator?.mediaDevices?.addEventListener?.('devicechange', wake);
} catch {}
/** the graphics card has thrown the picture away. Most of it can only be painted anew from the beginning, so do that, and lead back to the room */
document.querySelector('#c')?.addEventListener('webglcontextlost', () => {
  const load = document.querySelector('#load');
  if (load) (load.querySelector('p').textContent = 'One moment'), load.classList.remove('gone');
  const again = async () => {
    const u = new URL(location.href),
      room = await import('../net/screen.js').then((m) => m.current()?.code).catch(() => '');
    window.rip?.save?.flush?.();
    if (room) u.searchParams.set('room', room);
    history.replaceState(null, '', u);
    location.reload();
  };
  // behind another app there is no new picture to be had: wait until somebody looks
  if (document.visibilityState !== 'hidden') setTimeout(again, 400);
  else document.addEventListener('visibilitychange', () => setTimeout(again, 400), { once: true });
});
