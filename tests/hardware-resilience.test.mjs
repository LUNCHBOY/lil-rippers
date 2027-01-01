import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module, { createRequire, registerHooks } from 'node:module';
import { Hands as BattleHands } from '../game/js/rip/stage/input.js';

const require = createRequire(import.meta.url);
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'electron') return {};
  return origLoad.call(this, request, parent, isMain);
};
let mainMod;
try {
  mainMod = require('../steam/main.cjs');
} finally {
  Module._load = origLoad;
}
const read = (rel) => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

const threeVendorUrl = new URL('../game/vendor/three.module.min.js', import.meta.url).href;

// Wrap real vendored three.js and mock only WebGLRenderer so render.js, shadows.js, and ahead.js
// exercise genuine Three.js classes without needing a real GPU context.
const threeStub = `
export * from ${JSON.stringify(threeVendorUrl)};
export class WebGLRenderer {
  constructor({ canvas }) {
    const cfg = globalThis.__mockRendererConfig;
    this.domElement = canvas;
    this.capabilities = { ...cfg.capabilities };
    this._gl = cfg.gl;
    this.shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    this.info = { autoReset: true, reset() {}, programs: [] };
    this.pixelRatio = 1;
    this.width = 0;
    this.height = 0;
    this._rt = null;
  }
  getContext() { return this._gl; }
  setPixelRatio(p) { this.pixelRatio = p; }
  setSize(w, h) { this.width = w; this.height = h; }
  setRenderTarget(rt) { this._rt = rt; }
  getRenderTarget() { return this._rt; }
  render() { globalThis.__mockRenderCalls = (globalThis.__mockRenderCalls || 0) + 1; }
}
`;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'three') {
      return { url: 'data:text/javascript,' + encodeURIComponent(threeStub), shortCircuit: true };
    }
    return next(specifier, context);
  },
});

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
      for (const fn of [...(map.get(t) || [])]) fn(ev);
    },
  };
}

function makeCanvas(w = 1280, h = 720) {
  const target = makeTarget();
  return {
    ...target,
    clientWidth: w,
    clientHeight: h,
    width: w,
    height: h,
    getContext: () => ({
      drawImage() {},
      fillRect() {},
      createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4) }),
      putImageData() {},
    }),
  };
}

async function withDom(fn, { width = 1280, height = 720, dpr = 1 } = {}) {
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    innerWidth: globalThis.innerWidth,
    innerHeight: globalThis.innerHeight,
    devicePixelRatio: globalThis.devicePixelRatio,
    matchMedia: globalThis.matchMedia,
    location: globalThis.location,
  };
  const win = makeTarget();
  const doc = makeTarget();
  doc.hidden = false;
  doc.visibilityState = 'visible';
  doc.body = { classList: { contains: () => false } };
  doc.documentElement = { classList: { contains: () => false } };
  doc.createElement = () => makeCanvas(1, 1);

  const lsMap = new Map();
  const ls = {
    getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
    setItem: (k, v) => lsMap.set(k, String(v)),
    removeItem: (k) => lsMap.delete(k),
  };

  globalThis.window = win;
  globalThis.document = doc;
  globalThis.localStorage = ls;
  globalThis.addEventListener = win.addEventListener.bind(win);
  globalThis.removeEventListener = win.removeEventListener.bind(win);
  globalThis.innerWidth = width;
  globalThis.innerHeight = height;
  globalThis.devicePixelRatio = dpr;
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.location = { hostname: 'game', search: '' };

  try {
    return await fn({ win, doc, ls });
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
}

test('ease.js: chosen() reads window.desktop.saveStore, clampSamples & clampShadow clamp safely', async () => {
  const { chosen, clampSamples, clampShadow, decide } = await import('../game/js/paint/ease.js');
  const { SAVE } = await import('../game/js/rip/edition.js');

  await withDom(({ win, ls }) => {
    // Fallback to localStorage when desktop.saveStore is absent
    ls.setItem(SAVE, JSON.stringify({ data: { settings: { picture: 'full' } } }));
    assert.equal(chosen(), 'full');

    // Desktop saveStore takes precedence over localStorage
    const store = new Map([[SAVE, JSON.stringify({ data: { settings: { picture: 'light' } } })]]);
    win.desktop = {
      isDesktop: true,
      saveStore: { getItem: (k) => (store.has(k) ? store.get(k) : null) },
    };
    assert.equal(chosen(), 'light');

    // Corrupt JSON fails gracefully to null
    store.set(SAVE, '{bad json');
    assert.equal(chosen(), null);
  });

  // clampSamples
  assert.equal(clampSamples(4, 4), 4);
  assert.equal(clampSamples(4, 8), 4);
  assert.equal(clampSamples(4, 2), 2);
  assert.equal(clampSamples(4, 0), 0);
  assert.equal(clampSamples(4, undefined), 4);
  assert.equal(clampSamples(-2, 4), 0);

  // clampShadow
  assert.equal(clampShadow(3072, 4096), 3072);
  assert.equal(clampShadow(3072, 2048), 2048);
  assert.equal(clampShadow(1536, 2048), 1536);
  assert.equal(clampShadow(256, 2048), 512);
  assert.equal(clampShadow(1024, 256), 256);
  assert.equal(clampShadow(3072, undefined), 3072);

  // decide backward compatibility
  assert.equal(decide('light', false, 1440, true), true);
  assert.equal(decide('auto', true, 720, true), false);
});

test('shadows.js: clamps far shadow map against maxTextureSize without degrading capable GPUs', async () => {
  await withDom(async () => {
    const { Shadows } = await import('../game/js/paint/shadows.js');
    const { L } = await import('../game/js/paint/light.js');
    const THREE = await import('three');

    // Limited GPU: maxTextureSize = 2048 clamps 3072 far map down to 2048
    const low = new Shadows(new THREE.Scene(), 2048);
    assert.equal(low.nearN, 1536);
    assert.equal(low.farN, 2048);
    assert.equal(low.overN, 1024);
    assert.equal(low.farSun.shadow.mapSize.x, 2048);
    assert.equal(low.farSun.shadow.map.width, 2048);
    assert.ok(Math.abs(L.uShBox.value.y - 120 / 2048) < 1e-6);

    // Capable GPU: maxTextureSize = 4096 keeps full 3072 far map untouched
    const high = new Shadows(new THREE.Scene(), 4096);
    assert.equal(high.nearN, 1536);
    assert.equal(high.farN, 3072);
    assert.equal(high.overN, 1024);
    assert.equal(high.farSun.shadow.mapSize.x, 3072);
  });
});

test('render.js: HalfFloat fallback, MSAA & maxDim clamping, 50% resolution, and WebGL context loss/recovery', async () => {
  await withDom(async ({ win }) => {
    const logged = [];
    const store = new Map();
    const { SAVE } = await import('../game/js/rip/edition.js');
    store.set(SAVE, JSON.stringify({ data: { settings: { sharp: 0.5 } } }));
    win.desktop = {
      isDesktop: true,
      saveStore: { getItem: (k) => (store.has(k) ? store.get(k) : null) },
      logError: (msg) => logged.push(msg),
    };

    const THREE = await import('three');
    const { Renderer } = await import('../game/js/render.js');
    const { T } = await import('../game/js/tuning.js');

    // 1. GPU without EXT_color_buffer_float/half_float falls back to UnsignedByteType,
    // clamps MSAA to maxSamples=2, clamps 50% resolution cleanly
    globalThis.__mockRendererConfig = {
      capabilities: { isWebGL2: true, maxSamples: 2, maxTextureSize: 2048, maxRenderbufferSize: 2048 },
      gl: { getExtension: () => null },
    };
    globalThis.__mockRenderCalls = 0;

    const canvas = makeCanvas(1280, 720);
    const R = new Renderer(canvas);
    assert.equal(R.rt.texture.type, THREE.UnsignedByteType, 'falls back to UnsignedByteType when float RT extensions missing');
    assert.equal(R.b1.texture.type, THREE.UnsignedByteType);
    assert.equal(R.b2.texture.type, THREE.UnsignedByteType);
    assert.equal(R.rt.samples, 2, 'clamps MSAA samples to capabilities.maxSamples');
    assert.equal(T.grade.sharp, 0.5, 'SHARP_SET accepts saved 0.5 (50%) resolution');
    assert.equal(R.rt.width, 640, '50% resolution halves render target width');
    assert.equal(R.rt.height, 360, '50% resolution halves render target height');
    assert.equal(R.shadows.farN, 2048, 'Renderer passes maxTextureSize into Shadows');

    // 2. Oversized ultrawide / 5K canvas + 1.25 sharp clamps both backbuffer and rt within maxDim (2048)
    T.grade.sharp = 1.25;
    canvas.clientWidth = 5120;
    canvas.clientHeight = 1440;
    R.size();
    assert.ok(R.W <= 2048 && R.H <= 2048, `backbuffer ${R.W}x${R.H} exceeds maxDim 2048`);
    assert.ok(R.rt.width <= 2048 && R.rt.height <= 2048, `rt ${R.rt.width}x${R.rt.height} exceeds maxDim 2048`);

    // 3. WebGL context loss stops draw calls; context restore recovers cleanly
    R.render(1 / 60);
    const callsBeforeLoss = globalThis.__mockRenderCalls;
    assert.ok(callsBeforeLoss > 0, 'normal frame issues draw calls');

    let prevented = false;
    canvas.dispatch('webglcontextlost', { preventDefault: () => (prevented = true) });
    assert.equal(prevented, true, 'webglcontextlost must call preventDefault()');
    assert.equal(R.lost, true);
    assert.ok(logged.includes('webgl: context lost'));

    R.render(1 / 60);
    assert.equal(globalThis.__mockRenderCalls, callsBeforeLoss, 'render() must skip all GL calls while context is lost');

    R.r.shadowMap.needsUpdate = false;
    canvas.dispatch('webglcontextrestored');
    assert.equal(R.lost, false);
    assert.equal(R.r.shadowMap.needsUpdate, true, 'context restore marks shadowMap.needsUpdate');
    assert.ok(logged.includes('webgl: context restored'));

    R.render(1 / 60);
    assert.ok(globalThis.__mockRenderCalls > callsBeforeLoss, 'rendering resumes after context restore');

    // 4. Capable GPU with EXT_color_buffer_float keeps HalfFloatType & full 4x MSAA
    globalThis.__mockRendererConfig = {
      capabilities: { isWebGL2: true, maxSamples: 4, maxTextureSize: 8192, maxRenderbufferSize: 8192 },
      gl: { getExtension: (ext) => (ext === 'EXT_color_buffer_float' ? {} : null) },
    };
    const canvas2 = makeCanvas(1920, 1080);
    const R2 = new Renderer(canvas2);
    assert.equal(R2.rt.texture.type, THREE.HalfFloatType);
    assert.equal(R2.rt.samples, 4);

    // 5. Headless/mock gl without getExtension defaults to HalfFloatType
    globalThis.__mockRendererConfig = {
      capabilities: { isWebGL2: true, maxSamples: 4, maxTextureSize: 4096, maxRenderbufferSize: 4096 },
      gl: {},
    };
    const R3 = new Renderer(makeCanvas(1280, 720));
    assert.equal(R3.rt.texture.type, THREE.HalfFloatType);
  });
});

test('stage/input.js: syncPadTimer runs 0 timers when unplugged/paused/hidden/disposed', async () => {
  await withDom(({ win, doc }) => {
    const prevSetInterval = globalThis.setInterval;
    const prevClearInterval = globalThis.clearInterval;
    let nextId = 1;
    const active = new Map();
    globalThis.setInterval = (fn, ms) => {
      const id = nextId++;
      active.set(id, { fn, ms });
      return id;
    };
    globalThis.clearInterval = (id) => {
      active.delete(id);
    };

    try {
      let pads = [];
      const h = new BattleHands({ keys: new Set(), pads: () => pads });

      // Unplugged: 0 timers
      assert.equal(active.size, 0, 'no polling interval when no controller is connected');
      assert.equal(h._padTimer, 0);

      // Connect controller: starts 6ms timer
      pads = [{ index: 0, connected: true, buttons: [], axes: [0, 0] }];
      win.dispatch('gamepadconnected');
      assert.equal(active.size, 1, 'starts polling interval on gamepadconnected');
      assert.equal([...active.values()][0].ms, 6);

      // Pause (live = false): clears timer
      h.live = false;
      assert.equal(active.size, 0, 'clears timer when live = false');
      assert.equal(h._padTimer, 0);

      // Resume (live = true): restarts timer
      h.live = true;
      assert.equal(active.size, 1, 'restarts timer when live = true');

      // Document hidden: clears timer
      doc.hidden = true;
      doc.dispatch('visibilitychange');
      assert.equal(active.size, 0, 'clears timer when document.hidden = true');

      // Document visible again: restarts timer
      doc.hidden = false;
      doc.dispatch('visibilitychange');
      assert.equal(active.size, 1, 'restarts timer when document becomes visible');

      // Controller disconnects: clears timer
      pads = [];
      win.dispatch('gamepaddisconnected');
      assert.equal(active.size, 0, 'clears timer on gamepaddisconnected');

      // Reconnect then dispose: clears timer and never restarts
      pads = [{ index: 0, connected: true, buttons: [], axes: [0, 0] }];
      win.dispatch('gamepadconnected');
      assert.equal(active.size, 1);
      h.dispose();
      assert.equal(active.size, 0, 'dispose() clears pad timer');
      h.live = true;
      assert.equal(active.size, 0, 'disposed Hands never restarts pad timer');
    } finally {
      globalThis.setInterval = prevSetInterval;
      globalThis.clearInterval = prevClearInterval;
    }
  });
});

test('roam/ahead.js: no synchronous blocking Turning loop; turnAhead steps incrementally via RAF', async () => {
  const src = read('game/js/rip/roam/ahead.js');
  assert.doesNotMatch(src, /while\s*\(\s*turning\??\.more\(\)\s*\)/, 'ahead.js must not block synchronously on turning.more()');
  assert.match(src, /turnAhead\(/);

  const { turnAhead } = await import('../game/js/rip/roam/ahead.js');

  await withDom(({ doc }) => {
    const prevRaf = globalThis.requestAnimationFrame;
    const queue = [];
    globalThis.requestAnimationFrame = (cb) => queue.push(cb);
    try {
      let n = 0;
      const turning = {
        get done() {
          return n >= 5;
        },
        more() {
          if (n >= 5) return false;
          n++;
          return true;
        },
      };

      turnAhead(turning);
      assert.equal(n, 0, 'does not run synchronously on call');
      assert.equal(queue.length, 1);

      // Tick 1: at most 2 frames
      queue.shift()();
      assert.equal(n, 2);
      assert.equal(queue.length, 1);

      // Hidden tab skips work but stays scheduled
      doc.hidden = true;
      queue.shift()();
      assert.equal(n, 2);
      assert.equal(queue.length, 1);

      // Visible again: ticks 2 more (4) then final 1 (5) and stops
      doc.hidden = false;
      queue.shift()();
      assert.equal(n, 4);
      assert.equal(queue.length, 1);

      queue.shift()();
      assert.equal(n, 5);
      assert.equal(turning.done, true);
      assert.equal(queue.length, 0, 'stops scheduling RAF once turning.done');
    } finally {
      if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
      else globalThis.requestAnimationFrame = prevRaf;
    }
  });
});

test('settings.js: offers 50% Resolution option and Picture restart notice', () => {
  const src = read('game/js/rip/ui/settings.js');
  assert.match(src, /\[\s*0\.5\s*,\s*'50%'\s*\]/, 'SHARP must include [0.5, "50%"]');
  assert.match(src, /Restart to apply Picture quality\./, 'settings.js must include Picture restart status notice');
  assert.match(src, /role:\s*'status'/, 'Picture restart notice must use role="status"');
  assert.match(src, /choice\('Picture',\s*'picture',\s*PICTURES,\s*'auto',/, 'Picture choice must reveal status note on change');
});

test('steam/main.cjs: clampWindowBounds, non-PII hardware summary, and child-process-gone hook', () => {
  const primary = { workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
  const secondary = { workArea: { x: 1920, y: 0, width: 2560, height: 1400 } };

  // 1. Disconnected secondary monitor -> off-screen window centered onto primary
  const offscreen = mainMod.clampWindowBounds({ x: 2100, y: 120, width: 1280, height: 720 }, [primary]);
  assert.deepEqual(offscreen, { x: 320, y: 160, width: 1280, height: 720 });

  // 2. Valid secondary monitor -> position and size preserved
  const onSecond = mainMod.clampWindowBounds({ x: 2100, y: 120, width: 1600, height: 900 }, [primary, secondary]);
  assert.deepEqual(onSecond, { x: 2100, y: 120, width: 1600, height: 900 });

  // 3. Tiny window clamped up to minimum 640x400
  const tiny = mainMod.clampWindowBounds({ x: 100, y: 100, width: 200, height: 150 }, [primary]);
  assert.deepEqual(tiny, { x: 100, y: 100, width: 640, height: 400 });

  // 4. Huge window clamped down to display workArea
  const huge = mainMod.clampWindowBounds({ x: 0, y: 0, width: 5000, height: 3000 }, [primary]);
  assert.deepEqual(huge, { x: 0, y: 0, width: 1920, height: 1040 });

  // 5. Barely peeking window (<120px visible on right edge) recentered on primary
  const peeking = mainMod.clampWindowBounds({ x: 1850, y: 100, width: 1280, height: 720 }, [primary]);
  assert.deepEqual(peeking, { x: 320, y: 160, width: 1280, height: 720 });

  // 6. Missing position centers onto primary
  const noPos = mainMod.clampWindowBounds({ width: 1280, height: 720 }, [primary]);
  assert.deepEqual(noPos, { x: 320, y: 160, width: 1280, height: 720 });

  // 7. Non-PII hardware summary format
  const summary = mainMod.formatHardwareSummary({
    osRef: {
      platform: () => 'win32',
      arch: () => 'x64',
      cpus: () => Array(8).fill({}),
      totalmem: () => 16 * 1073741824,
    },
    screenRef: {
      getAllDisplays: () => [
        { size: { width: 1920, height: 1080 }, scaleFactor: 1 },
        { size: { width: 2560, height: 1440 }, scaleFactor: 1.5 },
      ],
    },
    appRef: {
      getGPUFeatureStatus: () => ({ webgl2: 'enabled' }),
    },
  });
  assert.equal(summary, 'os=win32/x64 cpus=8 ram=16GB displays=[1920x1080@1x,2560x1440@1.5x] webgl2=enabled');

  // 8. Static check: child-process-gone logged, startup hardware logged, zero PII os calls
  const mainSrc = read('steam/main.cjs');
  assert.match(mainSrc, /app\.on\('child-process-gone'/);
  assert.match(mainSrc, /formatHardwareSummary\(\)/);
  assert.doesNotMatch(mainSrc, /os\.hostname\s*\(/, 'must never log os.hostname()');
  assert.doesNotMatch(mainSrc, /os\.userInfo\s*\(/, 'must never log os.userInfo()');
  assert.doesNotMatch(mainSrc, /os\.homedir\s*\(/, 'must never log os.homedir()');
});
