// Controller filtering, active-pad promotion, vendor family detection, and rumble.
// Pure JS (Node-safe): callers may pass raw gamepad arrays in tests.
const PS_RE = /054c|dualsense|dualshock|playstation|ps[345]|sony|wireless controller/i;
const NINTENDO_RE = /057e|pro controller|joy-con|nintendo|switch/i;
const NON_PAD_RE = /keyboard|mouse|keypad|footpedal|spacemouse/i;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let activeIndex = null;
let kind = 'xbox';
let rumbleEnabled = true;
const listeners = new Set();
const activityListeners = new Set();

function notify(next) {
  if (next === kind) return;
  kind = next;
  for (const fn of listeners) fn(kind);
}

function notifyActivity(pad) {
  for (const fn of [...activityListeners]) {
    try {
      fn(pad);
    } catch {}
  }
}

/** Reject disconnected devices, tiny button/axis counts, and non-standard HID keyboard/mouse impostors. */
export function isValidPad(g) {
  return (
    !!g &&
    g.connected !== false &&
    (g.buttons?.length || 0) >= 8 &&
    (g.axes?.length || 0) >= 2 &&
    !(g.mapping !== 'standard' && NON_PAD_RE.test(g.id || ''))
  );
}

/** Analog-aware button press check (triggers 6/7 trip earlier than digital face buttons). */
export function padPressed(g, i) {
  const b = g?.buttons?.[i];
  if (!b) return false;
  return !!(b.pressed || b.value > (i === 6 || i === 7 ? 0.35 : 0.5));
}

/** Vendor family for button glyphs: 'ps' | 'nintendo' | 'xbox'. */
export function padKind(id) {
  const s = id || '';
  if (/xbox|045e|xinput/i.test(s)) return 'xbox';
  if (PS_RE.test(s)) return 'ps';
  if (NINTENDO_RE.test(s)) return 'nintendo';
  return 'xbox';
}

function hasButtonInput(g) {
  return g.buttons.some((_, i) => padPressed(g, i));
}

function hasLiveInput(g) {
  if (hasButtonInput(g)) return true;
  if (Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > 0.3) return true;
  if (Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.3) return true;
  return false;
}

/** Return valid connected pads with the most recently used pad promoted to [0]. */
export function activePads(raw) {
  const src = raw ?? globalThis.navigator?.getGamepads?.() ?? [];
  const valid = [];
  for (const g of src) if (isValidPad(g)) valid.push(g);
  if (!valid.length) return valid;

  const live = valid.find((g) => g.index === activeIndex && hasLiveInput(g)) || valid.find(hasLiveInput);
  if (live) {
    activeIndex = live.index;
    notify(padKind(live.id));
    if (hasButtonInput(live)) notifyActivity(live);
  }

  valid.sort((a, b) => {
    const aa = a.index === activeIndex ? 1 : 0;
    const ba = b.index === activeIndex ? 1 : 0;
    if (aa !== ba) return ba - aa;
    const as = a.mapping === 'standard' ? 1 : 0;
    const bs = b.mapping === 'standard' ? 1 : 0;
    if (as !== bs) return bs - as;
    return (a.index ?? 0) - (b.index ?? 0);
  });

  if (activeIndex === null) notify(padKind(valid[0].id));
  return valid;
}

export const currentPadKind = () => kind;
export const onPadKind = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const onPadActivity = (fn) => (activityListeners.add(fn), () => activityListeners.delete(fn));
export const setPadKindForTest = (k) => notify(k);
export function resetPadsForTest() {
  activeIndex = null;
  kind = 'xbox';
  rumbleEnabled = true;
}

export function setRumbleEnabled(on) {
  rumbleEnabled = on !== false;
}

export function canRumble(raw) {
  return rumbleEnabled && typeof activePads(raw)[0]?.vibrationActuator?.playEffect === 'function';
}

export function rumblePad(strong = 0, weak = 0, ms = 0, raw) {
  if (!rumbleEnabled) return;
  try {
    const p = activePads(raw)[0];
    p?.vibrationActuator
      ?.playEffect?.('dual-rumble', {
        duration: clamp(ms, 0, 1000),
        strongMagnitude: clamp(strong, 0, 1),
        weakMagnitude: clamp(weak, 0, 1),
      })
      ?.catch?.(() => {});
    if (
      globalThis.document?.documentElement?.classList?.contains('phone') &&
      globalThis.navigator?.userActivation?.hasBeenActive
    ) {
      globalThis.navigator?.vibrate?.(ms * 0.3);
    }
  } catch {}
}
