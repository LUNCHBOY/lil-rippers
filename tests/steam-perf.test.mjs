// Verification for Workstream 4: Performance, Shaders & Memory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

// ---- 1. Bresenham 60Hz frame-debt accumulator math (exact logic from game/js/rip/main.js)
const mainSrc = read('game/js/rip/main.js');
assert.ok(mainSrc.includes('app.ready = true;'), 'main.js must preserve literal app.ready = true;');
assert.ok(mainSrc.includes('app.lastRafAt = t;'), 'main.js must update app.lastRafAt every frame tick');
assert.ok(mainSrc.includes('allowDev && q.get(\'screen\')'), 'main.js must gate ?screen= behind allowDev');
assert.ok(mainSrc.includes('m.lightMap.dispose()'), 'main.js forget() must dispose lightMaps');
assert.ok(mainSrc.includes("import('./progress/steam.js')"), 'main.js must dynamically import ./progress/steam.js');
assert.ok(mainSrc.includes('onJoinRoom'), 'main.js must register window.desktop.onJoinRoom');
assert.ok(mainSrc.includes('debt + 0.5 < PACE'), 'main.js must use Bresenham frame-debt pacer');

function makePacer() {
  const PACE = 1000 / 60;
  let prev = 0,
    lastDraw = 0,
    debt = 0;
  const dts = [];
  const tick = (t) => {
    const raw = prev ? t - prev : PACE;
    prev = t;
    if (raw > 250) {
      debt = PACE;
      lastDraw = 0;
    } else {
      debt += Math.max(0, raw);
    }
    if (debt + 0.5 < PACE) return false;
    const dt = lastDraw ? Math.min(0.05, Math.max(0, (t - lastDraw) / 1000)) : 1 / 60;
    lastDraw = t;
    debt -= PACE;
    if (debt > PACE) debt = PACE;
    dts.push(dt);
    return true;
  };
  return { tick, dts };
}

// Simulate 10 seconds across all target display refresh rates (including 90Hz Steam Deck OLED)
for (const hz of [60, 75, 90, 120, 144, 165, 240]) {
  const p = makePacer();
  const stepMs = 1000 / hz;
  const seconds = 10;
  const n = Math.floor(seconds * hz);
  for (let i = 0; i < n; i++) p.tick(i * stepMs);
  const fps = p.dts.length / seconds;
  assert.ok(
    Math.abs(fps - 60) < 0.35,
    `${hz}Hz expected ~60.0 FPS, got ${fps.toFixed(2)} FPS (${p.dts.length} frames in ${seconds}s)`,
  );
  const simTime = p.dts.reduce((a, b) => a + b, 0);
  assert.ok(
    Math.abs(simTime - seconds) < 0.08,
    `${hz}Hz simTime drift too high: ${simTime.toFixed(3)}s vs ${seconds}s`,
  );
}

// Jitter recovery (+-0.4ms) at 60Hz and 90Hz
{
  let s = 1337;
  const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296 - 0.5);
  for (const hz of [60, 90, 144]) {
    const p = makePacer();
    const stepMs = 1000 / hz;
    const seconds = 10;
    const n = Math.floor(seconds * hz);
    for (let i = 0; i < n; i++) p.tick(i * stepMs + rand() * 0.8);
    const fps = p.dts.length / seconds;
    assert.ok(
      fps >= 58.5 && fps <= 61.5,
      `${hz}Hz jittered expected ~60 FPS, got ${fps.toFixed(2)} FPS`,
    );
  }
}

// Tab resume clamping: a 5-second background gap must NOT spiral or emit dt > 0.05
{
  const p = makePacer();
  for (let i = 0; i < 10; i++) p.tick(i * (1000 / 60));
  const before = p.dts.length;
  assert.equal(p.tick(5200), true, 'resume frame must render immediately');
  assert.ok(p.dts[p.dts.length - 1] <= 0.05, 'resume dt must clamp to <= 0.05s');
  // Next tick 1/60s later renders normally (no burst of catch-up frames)
  assert.equal(p.tick(5200 + 1000 / 60), true);
  assert.equal(p.dts.length - before, 2);
  assert.equal(p.tick(5200 + 1000 / 60 + 5), false, 'no back-to-back catch-up frame after tab resume');
}

// ---- 2. skin.js rip-fur emits discard strictly after fwidth (inside dithering_fragment)
{
  const src = read('game/js/rip/model/skin.js');
  const colorIdx = src.indexOf('#include <color_fragment>');
  const ditherIdx = src.indexOf('#include <dithering_fragment>');
  assert.ok(colorIdx > 0 && ditherIdx > colorIdx, 'skin.js must hook both color_fragment and dithering_fragment');
  const colorBlock = src.slice(colorIdx, src.indexOf('#include <opaque_fragment>'));
  const ditherBlock = src.slice(ditherIdx);
  assert.ok(!colorBlock.includes('discard'), 'skin.js must NOT discard inside color_fragment');
  assert.ok(ditherBlock.includes('rlHole > .5) discard;'), 'skin.js rip-fur must discard inside dithering_fragment');
  assert.ok(ditherBlock.includes('rlGone > .5) discard;'), 'skin.js sweep must discard inside dithering_fragment');
}

// ---- 3. glsl.js K_BRUSHED guard, brush.js willReadFrequently, stage.css bt-shiver, show.js bounds, booth.js LRU
{
  const glsl = read('game/js/paint/glsl.js');
  const kStart = glsl.lastIndexOf('#ifdef K_BRUSHED');
  const kEnd = glsl.indexOf('#endif', kStart);
  const kBlock = glsl.slice(kStart, kEnd);
  const guardAt = kBlock.indexOf('if (most > .001)');
  assert.ok(guardAt > 0, 'K_BRUSHED must guard on if (most > .001)');
  assert.ok(kBlock.indexOf('dFdx(rbVp)') > guardAt, 'dFdx must be inside if (most > .001)');
  assert.ok(kBlock.indexOf('dFdy(rbVp)') > guardAt, 'dFdy must be inside if (most > .001)');
  assert.ok(kBlock.indexOf('textureGrad(uSheet') > guardAt, 'textureGrad(uSheet) must be inside if (most > .001)');
  assert.ok(kBlock.indexOf('rbBlob(') > guardAt, 'rbBlob must be inside if (most > .001)');

  const brush = read('game/js/paint/brush.js');
  assert.ok(!brush.includes('willReadFrequently'), 'brush.js must drop unused willReadFrequently: true');

  const css = read('game/css/rip/stage.css');
  assert.ok(css.includes('@keyframes bt-shiver{from{transform:translateX(-2px)}to{transform:translateX(2px)}}'), 'bt-shiver must use transform: translateX');
  assert.ok(!css.includes('margin:0 0 0 -2px'), 'bt-shiver must not animate margin');

  const show = read('game/js/rip/cities/sailport/show.js');
  assert.ok(show.includes('new THREE.Sphere(new THREE.Vector3(0, 4.5, 0), 18)'), 'show.js must define shared (0, 4.5, 0), r=18 sphere');
  assert.ok(show.includes('mesh.frustumCulled = true;'), 'show.js must enable frustumCulled');
  assert.ok(!show.includes('mesh.frustumCulled = false;'), 'show.js must not disable frustumCulled');

  const booth = read('game/js/rip/fx/booth.js');
  assert.ok(booth.includes('CACHE_MAX = 4'), 'booth.js must cap LRU cache at 4 entries');
  assert.ok(booth.includes('old.sheet.dispose()'), 'booth.js must dispose evicted sheets');

  const sea = read('game/js/rip/cities/malibu/sea.js');
  assert.ok(sea.includes('intersectsBox(oceanBox)'), 'sea.js must frustum-cull wave texture uploads');

  const roamBody = read('game/js/rip/roam/body.js');
  assert.ok(roamBody.includes('new Shade(1)'), 'roam/body.js must attach Shade proxy');
  assert.ok(roamBody.includes('m.castShadow = false'), 'roam/body.js must disable castShadow on high-poly skinned meshes');

  const paintSrc = read('game/js/paint.js');
  const paintCode = paintSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(!paintCode.includes('vViewPosition'), 'paint.js must not reference undeclared vViewPosition');
  assert.ok(paintCode.includes('mat3(viewMatrix) * cross(dFdx(rbVw), dFdy(rbVw))'), 'paint.js FLAT_SHADED must derive normal from rbVw');
}

// ---- 4. ease.js desktop touchscreen guard (pure function test)
{
  const hollow = `export class Texture {}`;
  registerHooks({
    resolve: (s, c, next) => {
      if (s === 'three') return { url: 'data:text/javascript,' + encodeURIComponent(hollow), shortCircuit: true };
      if (s.endsWith('/vision/run.js')) {
        return {
          url:
            'data:text/javascript,' +
            encodeURIComponent(`
              export const env = { wasm: {} };
              export const InferenceSession = {
                create: async () => ({
                  released: false,
                  run: async () => ({ image_embeds: { data: new Float32Array(4).fill(0.5) } }),
                  release: async () => { globalThis.__wearReleased = (globalThis.__wearReleased || 0) + 1; },
                }),
              };
              export class Tensor { constructor(t, d, s) { this.t = t; this.d = d; this.s = s; } }
            `),
          shortCircuit: true,
        };
      }
      if (s.endsWith('/vision/vision.js')) {
        return {
          url:
            'data:text/javascript,' +
            encodeURIComponent(`
              const mk = (name) => ({
                createFromOptions: async () => ({
                  close: () => { globalThis.__closedReaders.push(name); },
                }),
              });
              export const FaceLandmarker = mk('face');
              export const ImageSegmenter = mk('parts');
              export const PoseLandmarker = mk('pose');
            `),
          shortCircuit: true,
        };
      }
      if (s.endsWith('/render.js')) {
        return {
          url:
            'data:text/javascript,' +
            encodeURIComponent(`
              export const THREE = {
                Vector3: class { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} },
                Vector4: class {
                  constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w;}
                  set(x,y,z,w){this.x=x;this.y=y;this.z=z;this.w=w;return this;}
                  applyMatrix4(m){
                    const e=m.elements, x=this.x, y=this.y, z=this.z, w=this.w;
                    this.x=e[0]*x+e[4]*y+e[8]*z+e[12]*w;
                    this.y=e[1]*x+e[5]*y+e[9]*z+e[13]*w;
                    this.z=e[2]*x+e[6]*y+e[10]*z+e[14]*w;
                    this.w=e[3]*x+e[7]*y+e[11]*z+e[15]*w;
                    return this;
                  }
                },
                Matrix4: class {
                  constructor(){this.elements=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);}
                  multiplyMatrices(a,b){
                    const ae=a.elements, be=b.elements, te=this.elements;
                    for (let i=0;i<4;i++) for (let j=0;j<4;j++)
                      te[j*4+i]=ae[i]*be[j*4]+ae[4+i]*be[j*4+1]+ae[8+i]*be[j*4+2]+ae[12+i]*be[j*4+3];
                    return this;
                  }
                  lookAt(){}
                  makePerspective(){}
                },
                Box3: class {},
                Sphere: class {},
                BufferGeometry: class {},
                BufferAttribute: class {},
                Mesh: class {},
              };
            `),
          shortCircuit: true,
        };
      }
      return next(s, c);
    },
  });

  const { decide } = await import('../game/js/paint/ease.js');
  assert.equal(decide(null, true, 720, false), true, 'phone touch screen gets EASY');
  assert.equal(decide(null, true, 720, true), false, 'desktop touch PC never gets EASY on auto');
  assert.equal(decide('light', true, 1440, true), true, 'explicit light setting enables EASY on desktop');
  assert.equal(decide('full', true, 500, false), false, 'explicit full setting disables EASY on phone');

  // ---- 5. closeVision() closes all readers + wear ONNX session
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  globalThis.__closedReaders = [];
  globalThis.__wearReleased = 0;

  const seeMod = await import('../game/js/rip/maker/see.js');
  const wearMod = await import('../game/js/rip/maker/wear.js');
  assert.equal(typeof seeMod.closeVision, 'function', 'see.js must export closeVision()');
  assert.equal(typeof wearMod.closeWear, 'function', 'wear.js must export closeWear()');

  // Warm the ONNX session, verify closeVision() releases it cleanly
  await wearMod.ready();
  await seeMod.closeVision();
  assert.equal(globalThis.__wearReleased, 2, 'closeVision() must release both sessions of wear.js');
  // Calling closeVision() again is a safe no-op
  await seeMod.closeVision();
  assert.equal(globalThis.__wearReleased, 2, 'second closeVision() must not double-release');

  // ---- 6. met/zones.js zero-alloc bitmask seen() matches reference traversal across rooms & cameras
  const { ROOMS, DOORS, wallOf } = await import('../game/js/rip/cities/met/plan.js');
  const { seen, seenMasks, roomAt } = await import('../game/js/rip/cities/met/zones.js');
  const { THREE } = await import('../game/js/render.js');

  const GLASS = [
    'egypt',
    'far east',
    [
      [ROOMS.egypt.x1, 0, ROOMS.egypt.z0],
      [ROOMS.egypt.x1, 0, ROOMS.egypt.z1],
      [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z1],
      [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z0],
    ],
  ];
  const OPEN = [
    ...DOORS.map((d) => {
      const [a, b, axis, u, w, y, h] = d,
        k = wallOf(d);
      return [a, b, [[u, y], [w, y], [w, h], [u, h]].map(([p, q]) => (axis === 'x' ? [p, q, k] : [k, q, p]))];
    }),
    GLASS,
  ];
  const far = (k) => k.startsWith('far');
  const refSeen = (cam) => {
    const out = new Set(),
      near = new Set();
    const { x, y, z } = cam.position,
      me = roomAt(x, y, z);
    if (!me) return null;
    const M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const v = new THREE.Vector4();
    const through = (P, by) => {
      let a = 9, b = 9, c = -9, d = -9, behind = 0;
      for (const [px, py, pz] of P) {
        v.set(px, py, pz, 1).applyMatrix4(M);
        if (v.w < 0.9) {
          behind++;
          continue;
        }
        a = Math.min(a, v.x / v.w);
        b = Math.min(b, v.y / v.w);
        c = Math.max(c, v.x / v.w);
        d = Math.max(d, v.y / v.w);
      }
      if (behind === 4) return null;
      if (behind) return by;
      a = Math.max(a - 0.03, by[0]);
      b = Math.max(b - 0.03, by[1]);
      c = Math.min(c + 0.03, by[2]);
      d = Math.min(d + 0.03, by[3]);
      return a < c && b < d ? [a, b, c, d] : null;
    };
    const go = (room, by, path) => {
      out.add(room);
      if (path.length > 6) return;
      for (const [p, q, P] of OPEN) {
        const next = p === room ? q : q === room ? p : '';
        if (!next || path.includes(next)) continue;
        const k = through(P, by);
        if (k) go(next, k, [...path, next]);
      }
    };
    go(me, [-1, -1, 1, 1], [me]);
    for (const [p, q, P] of OPEN) {
      const other = p === me ? q : q === me ? p : '';
      if (!other) continue;
      const off = (k, c) => Math.max(Math.min(...P.map((o) => o[k])) - c, c - Math.max(...P.map((o) => o[k])), 0);
      if (Math.hypot(off(0, x), off(1, y), off(2, z)) < 1.3) go(other, [-1, -1, 1, 1], [me, other]);
    }
    if (out.has('egypt') || out.has('far south')) out.add('far south').add('far east');
    for (const [p, q] of OPEN) {
      if (out.has(p) && !far(q)) near.add(q);
      if (out.has(q)) near.add(p);
    }
    for (const k in ROOMS) if (k !== me && ROOMS[k].x0 === ROOMS[me].x0 && ROOMS[k].z0 === ROOMS[me].z0) near.add(k);
    return { out, near };
  };

  const makeCam = (x, y, z, yaw) => {
    const proj = new THREE.Matrix4();
    const f = 1 / Math.tan(Math.PI / 6);
    proj.elements.set([f / 1.6, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.001, -1, 0, 0, -0.1, 0]);
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const inv = new THREE.Matrix4();
    // view matrix for yaw around Y
    inv.elements.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -(c * x + s * z), -y, -(-s * x + c * z), 1]);
    return { position: { x, y, z }, projectionMatrix: proj, matrixWorldInverse: inv };
  };

  let checked = 0;
  for (const [name, r] of Object.entries(ROOMS)) {
    const cx = (r.x0 + r.x1) / 2,
      cz = (r.z0 + r.z1) / 2,
      cy = r.y + 1.6;
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7]) {
      const cam = makeCam(cx, cy, cz, yaw);
      const ref = refSeen(cam);
      const gotOut = new Set(),
        gotNear = new Set();
      const res = seen(cam, gotOut, gotNear);
      assert.ok(res && ref, `room ${name} should be inside`);
      assert.deepEqual([...gotOut].sort(), [...ref.out].sort(), `${name} yaw=${yaw} out mismatch`);
      assert.deepEqual([...gotNear].sort(), [...ref.near].sort(), `${name} yaw=${yaw} near mismatch`);
      assert.ok(Array.isArray(seenMasks(cam)), `${name} seenMasks returns [outMask, nearMask]`);
      checked++;
    }
  }
  // Outside returns null
  assert.equal(seen(makeCam(200, 1.6, 200, 0)), null);
  assert.equal(seenMasks(makeCam(200, 1.6, 200, 0)), null);
  assert.ok(checked >= 75, 'verified at least 75 room/camera combinations');
}

console.log('steam-perf: all checks passed');
