import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  activePads,
  currentPadKind,
  isValidPad,
  onPadKind,
  padKind,
  padPressed,
  resetPadsForTest,
  rumblePad,
  setPadKindForTest,
  setRumbleEnabled,
} from '../game/js/rip/ui/pad.js';
import { draw } from '../game/js/ui/glyphs.js';
import { CONTROLS, ROAM_CONTROLS } from '../game/js/rip/ui/logic.js';
import { Hands as BattleHands } from '../game/js/rip/stage/input.js';
import { Hands as RoamHands } from '../game/js/rip/roam/hands.js';

const read = (rel) => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

function makePad({
  index = 0,
  id = 'Xbox Controller',
  mapping = 'standard',
  connected = true,
  buttonCount = 16,
  axes = [0, 0, 0, 0],
  pressed = [],
  values = {},
  onRumble = null,
} = {}) {
  const buttons = Array.from({ length: buttonCount }, (_, i) => ({
    pressed: pressed.includes(i),
    value: values[i] ?? (pressed.includes(i) ? 1 : 0),
  }));
  return {
    index,
    id,
    mapping,
    connected,
    buttons,
    axes,
    vibrationActuator: onRumble ? { playEffect: onRumble } : undefined,
  };
}

function makeTarget() {
  const map = new Map();
  return {
    addEventListener(t, fn) {
      if (!map.has(t)) map.set(t, new Set());
      map.get(t).add(fn);
    },
    removeEventListener(t, fn) {
      map.get(t)?.delete(fn);
    },
    dispatch(t, ev = {}) {
      for (const fn of map.get(t) || []) fn(ev);
    },
  };
}

function withDomGlobals(fn) {
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    matchMedia: globalThis.matchMedia,
    innerHeight: globalThis.innerHeight,
    innerWidth: globalThis.innerWidth,
  };
  const win = makeTarget();
  const doc = makeTarget();
  doc.hidden = false;
  doc.activeElement = null;
  doc.body = { classList: { contains: () => false } };
  doc.documentElement = { classList: { contains: () => false } };
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.addEventListener = win.addEventListener.bind(win);
  globalThis.removeEventListener = win.removeEventListener.bind(win);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  try {
    return fn({ win, doc });
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
}

test('filters non-gamepad HID devices and promotes active DualSense ahead of idle Xbox', () => {
  resetPadsForTest();
  const keyboardImpostor = makePad({
    index: 0,
    id: 'HID Keyboard Device (Vendor: 1234)',
    mapping: '',
  });
  const idleXbox = makePad({ index: 0, id: 'Xbox Wireless Controller (Vendor: 045e)' });
  const activePs = makePad({
    index: 1,
    id: 'DualSense Wireless Controller (Vendor: 054c Product: 0ce6)',
    pressed: [0],
  });

  assert.equal(isValidPad(keyboardImpostor), false);
  assert.equal(isValidPad(idleXbox), true);
  assert.equal(isValidPad(activePs), true);
  assert.equal(padKind(idleXbox.id), 'xbox');
  assert.equal(padKind(activePs.id), 'ps');
  assert.equal(padKind('Nintendo Switch Pro Controller (057e)'), 'nintendo');

  const events = [];
  const off = onPadKind((k) => events.push(k));
  try {
    const out = activePads([keyboardImpostor, idleXbox, activePs]);
    assert.equal(out.length, 2);
    assert.equal(out[0], activePs);
    assert.equal(out[1], idleXbox);
    assert.equal(currentPadKind(), 'ps');
    assert.deepEqual(events, ['ps']);
  } finally {
    off();
    resetPadsForTest();
  }
});

test('analog trigger threshold trips at 0.35 for triggers 6/7 only', () => {
  const pad = makePad({
    values: { 0: 0.4, 6: 0.4, 7: 0.4 },
  });
  assert.equal(padPressed(pad, 0), false);
  assert.equal(padPressed(pad, 6), true);
  assert.equal(padPressed(pad, 7), true);

  const light = makePad({
    values: { 6: 0.2, 7: 0.2, 0: 0.6 },
  });
  assert.equal(padPressed(light, 6), false);
  assert.equal(padPressed(light, 7), false);
  assert.equal(padPressed(light, 0), true);
});

test('multi-vendor glyphs render xbox, ps SVGs, nintendo swap, and multi-badge combos', () => {
  try {
    setPadKindForTest('xbox');
    assert.equal(draw('<kbd>A</kbd>', 'pad'), '<kbd class="gp face">A</kbd>');
    assert.equal(draw('<kbd>ZL</kbd>', 'pad'), '<kbd class="gp sh">LT</kbd>');
    assert.equal(draw('<kbd>ZR</kbd>', 'pad'), '<kbd class="gp sh">RT</kbd>');
    assert.equal(draw('<kbd>+</kbd>', 'pad'), '<kbd class="gp">Menu</kbd>');
    assert.equal(draw('<kbd>−</kbd>', 'pad'), '<kbd class="gp">View</kbd>');
    assert.equal(
      draw('<kbd>A R</kbd>', 'pad'),
      '<kbd class="gp face">A</kbd><kbd class="gp sh">RB</kbd>',
    );

    setPadKindForTest('ps');
    const psA = draw('<kbd>A</kbd>', 'pad');
    assert.match(psA, /<kbd class="gp face ps"><svg viewBox="0 0 24 24"/);
    assert.match(psA, /<span class="sr">Cross<\/span>/);
    assert.match(draw('<kbd>B</kbd>', 'pad'), /<span class="sr">Circle<\/span>/);
    assert.match(draw('<kbd>X</kbd>', 'pad'), /<span class="sr">Square<\/span>/);
    assert.match(draw('<kbd>Y</kbd>', 'pad'), /<span class="sr">Triangle<\/span>/);
    assert.equal(draw('<kbd>L</kbd>', 'pad'), '<kbd class="gp sh">L1</kbd>');
    assert.equal(draw('<kbd>ZR</kbd>', 'pad'), '<kbd class="gp sh">R2</kbd>');
    assert.equal(draw('<kbd>+</kbd>', 'pad'), '<kbd class="gp">Options</kbd>');
    assert.equal(draw('<kbd>−</kbd>', 'pad'), '<kbd class="gp">Create</kbd>');
    const psCombo = draw('<kbd>A R</kbd>', 'pad');
    assert.match(psCombo, /<span class="sr">Cross<\/span>/);
    assert.match(psCombo, /<kbd class="gp sh">R1<\/kbd>/);

    setPadKindForTest('nintendo');
    assert.equal(draw('<kbd>A</kbd>', 'pad'), '<kbd class="gp face">B</kbd>');
    assert.equal(draw('<kbd>B</kbd>', 'pad'), '<kbd class="gp face">A</kbd>');
    assert.equal(draw('<kbd>X</kbd>', 'pad'), '<kbd class="gp face">Y</kbd>');
    assert.equal(draw('<kbd>Y</kbd>', 'pad'), '<kbd class="gp face">X</kbd>');
    assert.equal(draw('<kbd>ZL</kbd>', 'pad'), '<kbd class="gp sh">ZL</kbd>');
    assert.equal(draw('<kbd>+</kbd>', 'pad'), '<kbd class="gp face">+</kbd>');
    assert.equal(draw('<kbd>−</kbd>', 'pad'), '<kbd class="gp face">−</kbd>');
  } finally {
    resetPadsForTest();
  }
});

test('controller disconnect auto-pauses in both Battle and Roam', () => {
  withDomGlobals(({ win }) => {
    let pads = [makePad({ index: 0, id: 'Xbox Controller' })];
    const battleHands = new BattleHands({ keys: new Set(), pads: () => pads });
    battleHands.device = 'pad';
    battleHands.live = true;
    pads = [];
    win.dispatch('gamepaddisconnected');
    assert.equal(battleHands.paused(), true);
    battleHands.dispose();

    const pressed = [];
    const cv = makeTarget();
    pads = [makePad({ index: 0, id: 'Xbox Controller' })];
    const roamHands = new RoamHands(
      { R: { r: { domElement: cv } }, pads: () => pads },
      { view: { turn() {}, spin() {} }, press: (w) => pressed.push(w) },
    );
    roamHands.device = 'pad';
    roamHands.live = true;
    pads = [];
    win.dispatch('gamepaddisconnected');
    assert.deepEqual(pressed, ['pause']);
    roamHands.dispose();
  });
});

test('roam D-Pad fallback moves with normalized diagonals when left stick is centered', () => {
  withDomGlobals(() => {
    const cv = makeTarget();
    const dpadUpRight = makePad({ index: 0, pressed: [12, 15], axes: [0, 0, 0, 0] });
    const roamHands = new RoamHands(
      { R: { r: { domElement: cv } }, pads: () => [dpadUpRight] },
      { view: { turn() {}, spin() {} }, press: () => {} },
    );
    const diag = roamHands.read(1 / 60);
    assert.equal(roamHands.device, 'pad');
    assert.ok(Math.abs(diag.mx - Math.SQRT1_2) < 1e-6, `mx=${diag.mx}`);
    assert.ok(Math.abs(diag.mz - Math.SQRT1_2) < 1e-6, `mz=${diag.mz}`);
    assert.ok(Math.abs(Math.hypot(diag.mx, diag.mz) - 1) < 1e-6);

    const dpadLeft = makePad({ index: 0, pressed: [14], axes: [0, 0, 0, 0] });
    roamHands.app.pads = () => [dpadLeft];
    const left = roamHands.read(1 / 60);
    assert.equal(left.mx, -1);
    assert.equal(left.mz, 0);
    roamHands.dispose();
  });
});

test('rumble respects toggle and vibrates only activePads()[0]', () => {
  resetPadsForTest();
  const calls0 = [];
  const calls1 = [];
  const idleXbox = makePad({
    index: 0,
    id: 'Xbox Wireless Controller',
    onRumble: (type, opts) => (calls0.push({ type, opts }), Promise.resolve()),
  });
  const activePs = makePad({
    index: 1,
    id: 'DualSense Wireless Controller',
    pressed: [0],
    onRumble: (type, opts) => (calls1.push({ type, opts }), Promise.resolve()),
  });

  setRumbleEnabled(false);
  rumblePad(0.5, 0.8, 120, [idleXbox, activePs]);
  assert.equal(calls0.length, 0);
  assert.equal(calls1.length, 0);

  setRumbleEnabled(true);
  rumblePad(0.5, 0.8, 120, [idleXbox, activePs]);
  assert.equal(calls0.length, 0, 'idle secondary pad must not rumble');
  assert.equal(calls1.length, 1);
  assert.equal(calls1[0].type, 'dual-rumble');
  assert.deepEqual(calls1[0].opts, { duration: 120, strongMagnitude: 0.5, weakMagnitude: 0.8 });
  resetPadsForTest();
});

test('CSS hides cursor and suppresses hover in pad mode; wiring and receipts stay aligned', () => {
  const baseCss = read('game/css/rip/base.css');
  assert.match(baseCss, /body\.pad,body\.pad \*\{cursor:none!important\}/);
  assert.match(baseCss, /body:not\(\.pad\) button:hover/);
  assert.match(baseCss, /body:not\(\.pad\) button\.txt:hover/);

  const settings = read('game/js/rip/ui/settings.js');
  assert.match(settings, /flip\('Vibration',\s*'rumble',\s*true/);
  assert.match(settings, /flip\('Invert look',\s*'invert',\s*false/);
  assert.match(settings, /ROAM_CONTROLS/);

  const shell = read('game/js/rip/ui/shell.js');
  assert.match(shell, /setRumbleEnabled\(s\.rumble !== false\)/);
  assert.match(shell, /T\.look\.invert = !!s\.invert/);

  const battle = read('game/js/rip/stage/battle.js');
  assert.match(battle, /s\.initialSeat = me === 0 \? \{ person: shoutOf\(whole\(seats\[0\]\.person\)\)/);

  assert.equal(CONTROLS.length, 5);
  assert.equal(ROAM_CONTROLS.length, 9);
});
