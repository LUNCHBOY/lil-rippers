// Verifies standard fixed-orientation 3rd-person spring-arm camera for Lil Rippers roam mode:
// - strictly fixed orientation (o.yaw === s.yaw, o.pitch === s.pitch, o.roll === 0)
// - camera stays on the player's fixed line behind the character (no lateral orbit, no overhead pop)
// - never clips into walls/ceilings and pulls in/out smoothly
// - roam.js does not orbit the camera sideways on NPC talk
// - hands.js drops initial post-pointer-lock mouse warps and > 300px spikes
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { Rig, sized } from '../game/js/camrig.js';
import { T } from '../game/js/tuning.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack } from '../game/js/sim/input.js';
import { damp } from '../game/js/util.js';
import * as M from '../game/js/rip/roam/sim.js';
import { headroom, lend, stoop, under } from '../game/js/rip/roam/indoor.js';
import { Hands } from '../game/js/rip/roam/hands.js';

const box = (x0, y0, z0, x1, y1, z1, s = 'wall') => ({
  t: 'box',
  s,
  c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
  h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
});

function makeState(overrides = {}) {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: -0.02,
    aim: false,
    power: 0,
    speed: 0,
    run: T.move.run,
    sprint: T.move.sprint,
    air: false,
    top: null,
    hand: 1,
    low: 0,
    tall: 1.74,
    arm: 1,
    wall: null,
    up: null,
    ball: null,
    ...overrides,
  };
}

function makeRoom({ ceilingY = 3.2, stairs = false } = {}) {
  const col = [
    box(-6, -0.3, -6, 6, 0, 12, 'floor'),
    box(-2.2, 0, -2.2, 2.2, ceilingY, -2.0, 'wall'), // back wall at z = -2.0
    box(-2.2, 0, -2.2, -2.0, ceilingY, 10, 'wall'), // left wall at x = -2.0
    box(2.0, 0, -2.2, 2.2, ceilingY, 10, 'wall'), // right wall at x = 2.0
    box(-2.2, 0, 10, 2.2, ceilingY, 10.2, 'wall'), // far wall at z = 10
    box(-2.2, ceilingY, -2.2, 2.2, ceilingY + 0.2, 10.2, 'ceiling'),
  ];
  if (stairs) {
    // 14 steps climbing along +z from z = 1.0 to z = 4.92, rising to y = 2.464
    for (let i = 0; i < 14; i++) {
      col.push(box(-2.0, 0, 1.0 + i * 0.28, 2.0, (i + 1) * 0.176, 1.28 + i * 0.28, 'floor'));
    }
    col.push(box(-2.0, 0, 4.92, 2.0, 14 * 0.176, 10.0, 'floor'));
  }
  const place = {
    surf: { wall: { mat: 'plaster' }, ceiling: { mat: 'plaster' }, floor: { mat: 'wood' } },
    more: [],
    dyn: [],
    col,
  };
  const phys = new Physics(place, []);
  const near = (x, y, z) => phys.near(x, y, z, 0, 'view', true);
  const sight = (x, y, z) => under(phys.near(x, y, z, 0, 'sight', true));
  const rig = new Rig(near, sight);
  rig.rooted = true;
  return { place, phys, near, rig };
}

function assertFixedCameraFrame(o, s, near, label, { checkOverhead = true, expectedAnchorY = null } = {}) {
  assert.equal(o.yaw, s.yaw, `${label}: yaw must stay strictly fixed to player yaw`);
  assert.equal(o.pitch, s.pitch, `${label}: pitch must stay strictly fixed to player pitch`);
  assert.equal(o.roll, 0, `${label}: roll must stay 0`);

  const d = near(o.x, o.y, o.z).d;
  assert.ok(d > 0.05, `${label}: camera clipped wall/ceiling (d=${d.toFixed(4)})`);

  // Lateral offset from the character's aim plane (right vector rx = -cos(yaw), rz = sin(yaw))
  const rx = -Math.cos(s.yaw);
  const rz = Math.sin(s.yaw);
  const lateral = Math.abs((o.x - s.x) * rx + (o.z - s.z) * rz);
  assert.ok(lateral <= 0.05, `${label}: camera orbited sideways off aim plane (lateral=${lateral.toFixed(4)}m)`);

  // Camera must stay behind character along -fx, -fz (not teleported in front)
  const sy = Math.sin(s.yaw);
  const cy = Math.cos(s.yaw);
  const along = (o.x - s.x) * sy + (o.z - s.z) * cy;
  assert.ok(along <= 0.12, `${label}: camera moved in front of character (along=${along.toFixed(4)}m)`);

  if (checkOverhead && expectedAnchorY !== null) {
    const horizDist = Math.hypot(o.x - s.x, o.z - s.z);
    const cp = Math.cos(s.pitch);
    const sp = Math.sin(s.pitch);
    const boomDist = cp > 0.1 ? horizDist / cp : 0;
    const expectedY = expectedAnchorY - sp * boomDist;
    assert.ok(
      o.y - expectedY <= 0.08,
      `${label}: camera popped overhead (o.y=${o.y.toFixed(3)}, expectedY=${expectedY.toFixed(3)})`,
    );
  }
}

test('rig.rooted: backing into a wall keeps strictly fixed orientation, no overhead pop, smooth boom', () => {
  const { near, rig } = makeRoom({ ceilingY: 3.5 });
  const s = makeState({ x: 0, y: 0, z: 2.0, yaw: 0, pitch: 0 });
  rig.snap();

  let prev = null;
  let minDist = Infinity;
  let maxDist = 0;
  let maxJump = 0;

  // Back toward the z = -2.0 wall, pause against it, then walk forward away from it
  for (let i = 0; i < 360; i++) {
    const vz = i < 140 ? -1.8 : i < 200 ? 0 : 1.8;
    s.vz = vz;
    s.speed = Math.abs(vz);
    s.z = Math.max(-1.62, Math.min(2.5, s.z + vz * TICK));

    const o = rig.update(TICK, s);
    const anchorY = s.y + T.camera.high * sized(s.tall).up;
    assertFixedCameraFrame(o, s, near, `back-wall frame ${i}`, { expectedAnchorY: anchorY });

    const boomDist = Math.hypot(o.x - s.x, o.z - s.z);
    minDist = Math.min(minDist, boomDist);
    maxDist = Math.max(maxDist, boomDist);

    if (prev) {
      const jump = Math.hypot(
        o.x - prev.ox - (s.x - prev.sx),
        o.y - prev.oy - (s.y - prev.sy),
        o.z - prev.oz - (s.z - prev.sz),
      );
      maxJump = Math.max(maxJump, jump);
    }
    prev = { ox: o.x, oy: o.y, oz: o.z, sx: s.x, sy: s.y, sz: s.z };
  }

  assert.ok(minDist < 0.35, `boom should pull in close to wall (minDist=${minDist.toFixed(3)})`);
  assert.ok(maxDist > 2.4, `boom should pull back out in open room (maxDist=${maxDist.toFixed(3)})`);
  assert.ok(maxJump < 0.25, `boom pull-in/out must be smooth without violent jumps (maxJump=${maxJump.toFixed(3)})`);
});

test('rig.rooted: turning 360 degrees in a tight corner never orbits, tilts, or clips', () => {
  const { near, rig } = makeRoom({ ceilingY: 3.0 });

  for (const pitch of [0, -0.35, 0.35]) {
    for (const indoorK of [0, 1]) {
      const s = makeState({ x: -1.55, y: 0, z: -1.55, yaw: 0, pitch });
      rig.snap();
      let prev = null;
      let maxJump = 0;

      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        s.yaw = (i / steps) * Math.PI * 2;
        const o = lend(indoorK, () => rig.update(TICK, s));
        const high = (T.camera.high + (1.42 - T.camera.high) * indoorK) * sized(s.tall).up;
        assertFixedCameraFrame(o, s, near, `corner pitch=${pitch} k=${indoorK} i=${i}`, {
          expectedAnchorY: s.y + high,
        });

        if (prev) {
          const jump = Math.hypot(o.x - prev.x, o.y - prev.y, o.z - prev.z);
          maxJump = Math.max(maxJump, jump);
        }
        prev = { x: o.x, y: o.y, z: o.z };
      }

      assert.ok(
        maxJump < (indoorK ? 0.5 : 0.65),
        `tight corner 360 spin should be smooth (pitch=${pitch}, k=${indoorK}, maxJump=${maxJump.toFixed(3)})`,
      );
    }
  }
});

test('rig.rooted: low ceiling maintains fixed orientation, clearance, and zero overhead pop', () => {
  for (const ceilingY of [2.0, 1.75]) {
    const { phys, near, rig } = makeRoom({ ceilingY });
    const s = makeState({ x: 0, y: 0, z: 1.0, yaw: 0, pitch: -0.05 });
    rig.snap();
    let prev = null;
    let maxJump = 0;

    // Back into wall under low ceiling, then turn 360°
    for (let i = 0; i < 240; i++) {
      if (i < 100) {
        s.vz = -1.6;
        s.speed = 1.6;
        s.z = Math.max(-1.55, s.z + s.vz * TICK);
      } else {
        s.vz = 0;
        s.speed = 0;
        s.yaw = ((i - 100) / 140) * Math.PI * 2;
      }
      const up = headroom(phys, s, s.yaw);
      s.low = damp(s.low, stoop(up, s.tall, 1), 9, TICK);

      const o = lend(1, () => rig.update(TICK, s));
      assertFixedCameraFrame(o, s, near, `low-ceiling(${ceilingY}) frame ${i}`, { checkOverhead: false });
      assert.ok(o.y < ceilingY - 0.05, `camera stayed under low ceiling (${o.y.toFixed(3)} < ${ceilingY - 0.05})`);

      if (prev) {
        const jump = Math.hypot(
          o.x - prev.ox - (s.x - prev.sx),
          o.y - prev.oy - (s.y - prev.sy),
          o.z - prev.oz - (s.z - prev.sz),
        );
        maxJump = Math.max(maxJump, jump);
      }
      prev = { ox: o.x, oy: o.y, oz: o.z, sx: s.x, sy: s.y, sz: s.z };
    }

    assert.ok(maxJump < 0.45, `low ceiling motion must be smooth (ceilingY=${ceilingY}, maxJump=${maxJump.toFixed(3)})`);
  }
});

test('rig.rooted: climbing and descending stairs stays fixed-orientation and smooth', () => {
  const { place, phys, near, rig } = makeRoom({ ceilingY: 5.5, stairs: true });
  const sim = M.simOf(place, phys, { person: 'p04' });
  const p = sim.players[0];
  Object.assign(p, { x: 0, y: 0, z: -0.5 });

  const s = makeState({ tall: p.tall, yaw: 0, pitch: -0.05 });
  rig.snap();

  let prev = null;
  let maxJump = 0;
  let maxY = 0;

  // Walk straight up the stairs (+z), then turn around and walk back down (-z)
  for (let phase = 0; phase < 2; phase++) {
    const yaw = phase === 0 ? 0 : Math.PI;
    for (let i = 0; i < 200; i++) {
      sim.step([pack({ b: 0, mx: 0, mz: 0.8, yaw, pitch: 0 })]);
      Object.assign(s, {
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx + p.mvx,
        vz: p.vz + p.mvz,
        yaw,
        speed: Math.hypot(p.vx, p.vz),
      });
      s.vy = p.mode === 0 ? p.slope * s.speed : p.vy;
      maxY = Math.max(maxY, p.y);

      const o = lend(1, () => rig.update(TICK, s));
      assertFixedCameraFrame(o, s, near, `stairs phase=${phase} i=${i}`, { checkOverhead: false });

      if (prev && i > 0) {
        const jump = Math.hypot(
          o.x - prev.ox - (s.x - prev.sx),
          o.y - prev.oy - (s.y - prev.sy),
          o.z - prev.oz - (s.z - prev.sz),
        );
        maxJump = Math.max(maxJump, jump);
      }
      prev = { ox: o.x, oy: o.y, oz: o.z, sx: s.x, sy: s.y, sz: s.z };
    }
  }
  M.forget(sim);

  assert.ok(maxY > 2.0, `player should have climbed the stairs (maxY=${maxY.toFixed(2)})`);
  assert.ok(maxJump < 0.35, `stair traversal camera must be smooth (maxJump=${maxJump.toFixed(3)})`);
});

test('rig.rooted: anchor-on-player-side pull clamp prevents anchor lagging behind a climbed wall', () => {
  const col = [
    box(-6, -0.3, -6, 6, 0, 6, 'floor'),
    box(-4, 0, -0.1, 4, 2.5, 0.1, 'wall'), // thin dividing wall at z = 0
  ];
  const phys = new Physics({ surf: { wall: { mat: 'plaster' }, floor: { mat: 'wood' } }, more: [], dyn: [], col }, []);
  const near = (x, y, z) => phys.near(x, y, z, 0, 'view', true);
  const rig = new Rig(near, near);
  rig.rooted = true;

  // Player starts on -z side
  const s = makeState({ x: 0, y: 0, z: -0.6, vx: 0, vz: 2, yaw: 0, pitch: 0 });
  rig.snap();
  rig.update(TICK, s);

  // Player crosses to +z side (e.g., after vaulting/mantling over wall), while spring px/pz is still on -z side
  s.z = 0.6;
  s.vz = 0;
  const o = rig.update(TICK, s);
  assert.equal(o.yaw, s.yaw);
  assert.equal(o.pitch, s.pitch);
  assert.ok(o.z > 0.1, `camera must stay on player's side of wall (o.z=${o.z.toFixed(3)})`);
  assert.ok(near(o.x, o.y, o.z).d > 0.05, 'camera must not clip inside wall');
});

test('roam.js does not call beside(id) on talk', () => {
  const src = fs.readFileSync(new URL('../game/js/rip/roam/roam.js', import.meta.url), 'utf8');
  const pressIdx = src.indexOf('function press(what)');
  assert.ok(pressIdx > 0, 'press(what) must exist in roam.js');
  const pressBody = src.slice(pressIdx, src.indexOf('async function menu', pressIdx));
  assert.match(pressBody, /S\.folk\.talk\(id\)/, 'press(use) must still call S.folk.talk(id)');
  assert.doesNotMatch(pressBody, /beside\s*\(/, 'press(use) must NOT call beside(id) to swing camera on talk');
});

test('hands.js drops first 2 mousemove events after pointer lock and drops > 300px spikes', () => {
  const makeTarget = () => {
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
  };

  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    matchMedia: globalThis.matchMedia,
    innerWidth: globalThis.innerWidth,
    innerHeight: globalThis.innerHeight,
  };

  const win = makeTarget();
  const doc = makeTarget();
  const cv = makeTarget();
  doc.hidden = false;
  doc.pointerLockElement = null;
  doc.exitPointerLock = () => {
    doc.pointerLockElement = null;
  };
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.addEventListener = win.addEventListener.bind(win);
  globalThis.removeEventListener = win.removeEventListener.bind(win);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;

  try {
    const turns = [];
    const view = {
      turn(dx, dy) {
        turns.push([dx, dy]);
      },
      spin() {},
    };
    const app = { R: { r: { domElement: cv } }, pads: () => [] };
    const hands = new Hands(app, { view, press: () => {}, layer: null });

    assert.equal(hands.lockIgnore, 0);

    // Acquire pointer lock
    doc.pointerLockElement = cv;
    doc.dispatch('pointerlockchange');
    assert.equal(hands.locked, true);
    assert.equal(hands.lockIgnore, 2);

    // First 2 events after acquiring pointer lock are ignored (Chrome warp spikes)
    win.dispatch('mousemove', { movementX: 450, movementY: -220 });
    win.dispatch('mousemove', { movementX: 120, movementY: -40 });
    assert.deepEqual(turns, [], 'first 2 post-lock mousemove events must be dropped');
    assert.equal(hands.lockIgnore, 0);

    // 3rd event (normal movement) passes through
    win.dispatch('mousemove', { movementX: 25, movementY: -10 });
    assert.deepEqual(turns, [[25, -10]], 'normal movement after lockIgnore must turn camera');

    // > 300px single-event spikes are dropped
    win.dispatch('mousemove', { movementX: 250, movementY: 60 }); // 310 > 300
    win.dispatch('mousemove', { movementX: -301, movementY: 0 }); // 301 > 300
    assert.deepEqual(turns, [[25, -10]], '> 300px mouse spikes must be dropped');

    // Fast normal flick <= 300px passes through
    win.dispatch('mousemove', { movementX: 180, movementY: -60 }); // 240 <= 300
    assert.deepEqual(
      turns,
      [
        [25, -10],
        [180, -60],
      ],
      'fast normal flick <= 300px must pass through',
    );

    // Release and re-acquire pointer lock: lockIgnore resets to 2 again
    doc.pointerLockElement = null;
    hands.leaving = true;
    doc.dispatch('pointerlockchange');
    assert.equal(hands.locked, false);

    doc.pointerLockElement = cv;
    doc.dispatch('pointerlockchange');
    assert.equal(hands.locked, true);
    assert.equal(hands.lockIgnore, 2);

    win.dispatch('mousemove', { movementX: 200, movementY: 0 });
    win.dispatch('mousemove', { movementX: 50, movementY: 0 });
    win.dispatch('mousemove', { movementX: 12, movementY: 4 });
    assert.deepEqual(
      turns,
      [
        [25, -10],
        [180, -60],
        [12, 4],
      ],
      're-acquiring pointer lock must ignore first 2 events again',
    );

    hands.dispose();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
});
