// What is hidden on the trail, all six (docs/notes/secrets.md). Where everything is stands in plan.js, HIDDEN.
import { HIDDEN as Q } from './plan.js';
import { C } from './look.js';
import { SEA, groundAt as H } from './ground.js';
import { mushroom, fern, sheet, W } from './trees.js';
import { HUE } from '../kit/draw.js';
import { hand } from './hand.js';
import { NEED, STONES, TARGET, TAP, tilt, pull, skips, cadence, steer } from './skip.js';
import { THREE } from '../../../render.js';
const { PI, sin, cos, min, max, abs, floor } = Math;
/** ferry(): sends the boat past, see life.js. drops(at): water flies up */
export function hidden(L, { ferry, splash }) {
  L.climb('seattle.tree', Q['seattle.tree']);
  L.course('seattle.run', { ...Q['seattle.run'], gates: Q['seattle.run'].gates.map(([x, z, r, y], i, a) => gateAt(x, z, r, a[i - 1] || Q['seattle.run'].from.filter((_, k) => k !== 1), a[i + 1], y)), words: 'Run before the rain', draw: gate }); // prettier-ignore
  L.game('seattle.stones', { ...Q['seattle.stones'], words: 'Skip a stone', start: (api) => stones(api, L, splash) });
  // they stay where they grow: whoever has looked at one finds a small flag of grass beside it
  const flags = [];
  L.gather('seattle.ferns', { ...Q['seattle.ferns'], words: 'Look closely', keep: true, draw: ring, got: (i, node, now) => ((flags[i] ||= now === false ? 0 : 1), node && (node.userData.hop = 1)) }); // prettier-ignore
  L.find('seattle.ferry', { ...Q['seattle.ferry'], words: 'Wait for the boat', act: ferry });
  const [x, y, z] = Q['seattle.glass'].at,
    float = L.put(glass, [x, y + 0.13, z]);
  let turn = 0;
  L.find('seattle.glass', {
    ...Q['seattle.glass'],
    words: 'Lift it out',
    act: () => ((turn = 2.4), splash([x, y + 0.1, z], 0.7), L.play('cups', [x, y, z], 10, 1)),
  });
  L.each((dt, t) => {
    turn = max(0, turn - dt);
    const up = turn > 0 ? sin((min(1, (2.4 - turn) / 0.5) * PI) / 2) * min(1, turn / 0.4) : 0;
    float.position.set(x + 0.05 * sin(t * 0.9), y + 0.13 + 0.02 * sin(t * 1.7) + up * 0.75, z + 0.04 * cos(t * 0.7));
    float.rotation.set(0.2 * sin(t * 0.8), t * 0.3 + up * 3, 0.16 * cos(t * 0.6));
  });
}
/** a gate with its feet on the ground, across the way one comes */
function gateAt(x, z, r, from, to, up) {
  const e = to || [x * 2 - from[0], z * 2 - from[1]],
    y = up ?? (x < -29 && z < -9 ? -7.2 : H(x, z));
  return [x, y, z, r, Math.atan2(e[0] - from[0], e[1] - from[1])];
}
const WET = ['#ffc83e', '#e8452c', '#2f9fa0', '#e8447a', '#4d5ae0', '#8fbf4a'];
/** two peeled sticks, a string of paper rain between them, a small umbrella on each */
function gate(out, i) {
  // Sink the beach poles into the sand beside the driftwood. On the fallen
  // cedar they lean out from the trunk, above the creek.
  const w = 1.0,
    height = Q['seattle.run'].gates[i][3],
    base = height > 0 ? 0.48 : w,
    depth = height > 0 ? 0.36 : height < 0 ? 1.25 : 0.38;
  for (const q of [-1, 1]) {
    out.rod([q * base, -depth, 0], [q * w * 0.96, 2.1, 0], 0.026, W(q > 0 ? C.madrona : C.alder, { seg: 7, r2: 0.02 }));
    const c = WET[(i + (q > 0)) % 6];
    for (let k = 0; k < 6; k++) {
      const [a, b] = [(k / 6) * 2 * PI, ((k + 1) / 6) * 2 * PI], x = q * w * 0.96, p = (t, r, y) => [x + cos(t) * r, y, sin(t) * r];
      out.poly([p(b, 0.27, 2.06), p(a, 0.27, 2.06), [x, 2.24, 0]], W(k % 2 ? c : HUE.cream, { two: 1 }));
    } // prettier-ignore
  }
  const at = (u) => [u * w * 0.95, 1.98 - 0.15 * (1 - u * u), 0];
  for (let k = 0; k < 8; k++) out.rod(at(k / 4 - 1), at((k + 1) / 4 - 1), 0.009, W(C.rope, { seg: 5 }));
  for (let k = 0; k < 9; k++) {
    const [x, y] = at((k - 4) / 4.7),
      l = 0.1 + 0.09 * ((k * 5 + i) % 3),
      D = [
        [0, 0.075],
        [0.035, 0.0],
        [0.032, -0.035],
        [0, -0.055],
        [-0.032, -0.035],
        [-0.035, 0.0],
      ]; // a drop
    out.rod([x, y, 0], [x, y - l, 0], 0.004, W(C.rope, { seg: 3, open: 1 }));
    for (const s of [1, -1]) out.poly((s > 0 ? [...D].reverse() : D).map(([u, v]) => [x + u, y - l - 0.07 + v, 0.004 * s]), W(k % 3 ? '#8fd0ee' : '#fff1d6')); // prettier-ignore
  }
}
/** five kinds, each in its own small ring */
const KINDS = [['#e8402f', 0.3, 1], ['#ffb03e', 0.2, 0], ['#8f6fc4', 0.2, 0], ['#5fb4bc', 0.17, 0], ['#fff1d6', 0.26, 0]]; // prettier-ignore
function ring(out, i) {
  const [c, k, dots] = KINDS[i],
    r = (n) => ((n * 0.618 + i * 0.37) % 1) - 0.5;
  mushroom(out, 0, 0, 0, k * 1.25, c, { dots, lean: 0.12 });
  for (let n = 0; n < 4; n++) { const a = n * 1.7 + i, q = 0.22 + 0.07 * r(n); mushroom(out, sin(a) * q, 0, cos(a) * q, k * (0.42 + 0.3 * (r(n + 3) + 0.5)), c, { dots, lean: 0.3 * r(n + 5) }); } // prettier-ignore
  fern(out, -0.36, -0.02, -0.3, 0.42, { fine: 1, n: 7, seed: i });
}
/** a ball of green glass that once held up a net, still in its cords. It came down the creek, nobody knows from where */
function glass(out) {
  const r = 0.15;
  out.ball([0, 0, 0], r, { m: 'glow', c: '#5fc4b0', s: null, seg: 16, rings: 11 });
  out.ball([0.0, 0.02, 0.0], r * 1.004, W('#8fe3cf', { seg: 9, rings: 3 }));
  // light in it: a window, a crescent
  sheet(out, [[-0.07, 0.075, 0.118], [-0.025, 0.09, 0.122], [-0.03, 0.045, 0.144], [-0.08, 0.035, 0.127]].map((v) => v.map((q) => q * 1.06)), Array(4).fill([0, 0.4, 0.9]), Array(4).fill([1, 1, 0.95]), [0, 2, 1, 0, 3, 2]); // prettier-ignore
  const P = (a, b) => [cos(a) * cos(b) * r * 1.03, sin(b) * r * 1.03, sin(a) * cos(b) * r * 1.03];
  for (let k = 0; k < 6; k++) for (let j = 0; j < 6; j++) for (const s of [1, -1]) { const a = (k / 6) * 2 * PI, q = (u) => P(a + s * u * 0.52, -PI / 2 + 0.25 + (u / 6) * (PI - 0.5)); out.rod(q(j), q(j + 1), 0.006, W(C.rope, { seg: 3, open: 1 })); } // prettier-ignore
}
/** a flat stone, wet on one side */
function pebble(out) {
  out.lathe(
    [0, -0.012, 0],
    [
      [0, 0],
      [0.04, 0.003],
      [0.055, 0.012],
      [0.042, 0.022],
      [0, 0.025],
    ],
    W('#8b8397', { seg: 11 }),
  );
  out.lathe(
    [0, 0.0135, 0],
    [
      [0.03, 0],
      [0, 0.001],
    ],
    W('#cfc6c4', { seg: 9 }),
  );
}
/**
 * Steer the wrist until the pebble lies flat between the marks. Release at the end of the backswing.
 */
function stones(api, L, splash) {
  const { root, me } = api,
    [x0, , z0] = [me.x, me.y, me.z],
    y0 = H(x0, z0),
    flying = L.map.model({ kind: 'c.piece', draw: pebble }),
    held = L.map.model({ kind: 'c.piece', draw: pebble }),
    rings = Array.from({ length: 14 }, () => { const m = L.map.model({ kind: 'c.piece', draw: circle }); m.visible = false; root.add(m); return { m, t: 9 }; }), // prettier-ignore
    target = api.kit.store.has('seattle.stones') ? TARGET + 1 : TARGET,
    round = cadence(),
    say = 'Hold to wind up',
    guide = new THREE.Group(),
    paint = new THREE.MeshBasicMaterial({ color: '#fff6dd' });
  // The white marks show level. Above the stone, a sliding bead shows power, independent of wrist angle.
  const bar = (w, h, x, y, c = paint) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.004), c);
    m.position.set(x, y, 0);
    guide.add(m);
    return m;
  };
  const dark = new THREE.MeshBasicMaterial({ color: '#243755' }),
    bead = bar(0.014, 0.027, 0, 0.081, new THREE.MeshBasicMaterial({ color: '#ff8f30' }));
  bead.position.z = 0.009;
  bar(0.254, 0.012, 0, 0.081, dark);
  bar(0.25, 0.003, 0, 0.081).position.z = 0.005;
  bar(0.005, 0.032, 0.124, 0.081, dark);
  bar(0.005, 0.032, 0.124, 0.081).position.z = 0.005;
  for (const side of [-1, 1]) {
    bar(0.063, 0.011, 0.117 * side, 0, dark);
    bar(0.058, 0.005, 0.117 * side, 0).position.z = 0.004;
  }
  guide.visible = false;
  root.add(flying, guide);
  // for whoever plays it without eyes (tools/scenes/seattle-secrets.mjs): how far the arm is back, how flat the stone lies
  root.userData.stone = () => ({ pull: pull(wind, stone), tilt: tilt(wind, stone, roll), left, best, ready: !air && wait < 0 });
  flying.visible = false;
  flying.scale.setScalar(2.1);
  held.scale.setScalar(1.41);
  // from behind. While one holds, close to the hand and nothing else of the body there: how the stone lies is what one has to see. It is a cut, there
  // and back: on the way the camera would go through them, and one would see them twice
  // (it looks at a point in the air: with one in the logs the camera believes a wall is before it, and gives up)
  const FAR = [x0 + 1.5, y0 + 2.05, z0 + 3.0, x0 + 0.42, y0 + 1.24, z0 - 2.4],
    from = {},
    to = {},
    put = (a) => ([from.x, from.y, from.z, to.x, to.y, to.z] = a),
    { view, body } = api.screen,
    only = hand(body.a, (draw) => L.map.model({ kind: 'c.piece', draw })),
    gone = [], // what is not drawn meanwhile
    near = (on) => {
      if (on !== only.root.visible) {
        only.root.visible = on;
        view.self = 0; // they are not to come back out of the fog
        if (on) for (const r of view.mine || []) r.visible && (gone.push(r), (r.visible = false));
        else for (const r of gone.splice(0)) r.visible = true;
      }
      guide.visible = on;
      if (!on) return put(FAR);
      const { x, y, z } = held.position;
      only.behind(held.position, 0.86 * tilt(wind, stone, roll));
      guide.position.copy(held.position);
      bead.position.x = -0.124 + 0.248 * pull(wind, stone);
      put([x, y + 0.18, z + 0.7, x, y - 0.012, z]);
    };
  only.root.visible = false;
  root.add(only.root);
  put(FAR);
  api.camera(() => from, () => to, () => (only.root.visible ? 30 : 50), 0.6); // prettier-ignore
  let d = null,
    left = STONES,
    best = 0,
    made = 0,
    stone = round(0),
    wind = 0, // seconds one has held
    free = false, // the press that began the game is over
    late = false, // the clock has run out: the stone that is on its way still counts
    roll = 0,
    air = null,
    wait = 0.5,
    n = 0;
  const pose = () => (d = api.pose('skip', { with: { wind: 0, thing: held } }));
  pose();
  api.goal(`Get ${NEED}+ skips on ${target} stones`, `${left} tries · Level the stone`);
  api.move('Tilt stone', 'A / D');
  api.say(say);
  api.score(0, `0/${target}`);
  api.time(36, () => (late = true));
  const ringAt = (x, z, k) => { const r = rings[n++ % rings.length]; r.t = 0; r.k = k; r.m.position.set(x, SEA + 0.05, z); r.m.visible = true; }; // prettier-ignore
  return {
    step(dt) {
      const h = api.hands;
      if (!h.held) free = true;
      for (const r of rings) if (r.t < 1.5) (r.t += dt), r.m.scale.setScalar(r.k * (0.3 + 1.5 * r.t)), (r.m.visible = r.t < 1.5); // prettier-ignore
      if (late && !air && !api.over) api.done(false, best, 'Time up');
      if (api.over && !air) return near(false);
      wait -= dt;
      if (!air && wait < 0 && left > 0) {
        if (h.held && free) {
          wind += dt;
          roll = steer(roll, h.mx, dt);
          api.note('Line up the edges with the marks');
          api.say('Release at right end');
        } else if (wind > TAP) {
          air = {
            k: -1,
            t: 0,
            count: skips(wind, stone, roll),
            x: x0,
            z: z0 - 0.4,
            y: y0 + 0.75,
            go: 0.16,
            tilt: tilt(wind, stone, roll),
            weak: pull(wind, stone) < 0.93,
          };
          d?.let?.();
          left--;
          wind = 0;
          api.say('Watch the skips');
          api.sound('whoosh', 'wings');
        } else wind = 0;
        if (d) d.with.wind = wind > 0 ? 0.25 + 0.75 * pull(wind, stone) : 0;
        held.rotation.set(0.15, 0, air ? air.tilt : tilt(wind, stone, roll));
      }
      near(wind > TAP && !late && !!held.parent);
      if (!air) return;
      if (air.go > 0) {
        if ((air.go -= dt) > 0) return;
        flying.visible = true;
        held.visible = false;
        next(air);
      }
      air.t += dt / air.secs;
      const u = min(1, air.t),
        a = -air.tilt * 0.54;
      flying.position.set(
        air.x + sin(a) * -air.long * u,
        air.y0 + (SEA + 0.06 - air.y0) * u + air.up * 4 * u * (1 - u),
        air.z - cos(a) * air.long * u,
      );
      flying.rotation.set(0.06, api.t * 24, air.tilt * 0.4);
      if (u < 1) return;
      air.x = flying.position.x;
      air.z = flying.position.z;
      const done = air.k + 1;
      api.note(`${done} ${done === 1 ? 'skip' : 'skips'} · ${left} left`);
      ringAt(air.x, air.z, max(0.6, 1.6 - done * 0.1));
      splash([air.x, SEA, air.z], max(0.35, 1 - done * 0.07));
      if (done >= air.count) {
        // it has had enough
        flying.visible = false;
        L.play('sink', [x0, y0, z0 - 3], 14, 1);
        best = max(air.count, best);
        if (air.count >= NEED) {
          made++;
          api.sound('gate', { n: made });
        }
        api.score(best, `${made}/${target}`);
        const tip = air.count >= NEED ? `${air.count} skips!` : air.weak ? 'Missed peak power' : 'Release flatter';
        air = null;
        wait = 0.45;
        held.visible = true;
        if (made >= target || made + left < target) return api.done(made >= target, best, `Longest throw · ${best} skips`);
        stone = round(STONES - left);
        roll = 0;
        pose();
        api.note(`${tip} · ${left} left`);
        api.say(say);
      } else {
        L.play('hop' + min(5, done), [x0, y0, z0 - 2], 12, max(0.3, 1 - done * 0.06));
        next(air);
      }
    },
    end() {
      near(false);
      paint.dispose();
      dark.dispose();
      bead.material.dispose();
      only.free();
      held.removeFromParent();
    },
  };
}
/** the next hop: the second one goes over the logs, then they get shorter and quicker */
function next(a) {
  a.k++;
  a.t = 0;
  a.y0 = a.k ? SEA + 0.06 : a.y;
  a.long = a.k === 0 ? 5.4 : 5.6 * 0.86 ** (a.k - 1);
  a.up = a.k === 0 ? 0.12 : 1.0 * 0.8 ** (a.k - 1);
  a.secs = a.k === 0 ? 0.36 : 0.5 * 0.9 ** (a.k - 1) + 0.08;
}
function circle(out) {
  for (const [r0, r1] of [[0.92, 1], [0.6, 0.66]]) for (let i = 0; i < 22; i++) { const [a, b] = [(i / 22) * 2 * PI, ((i + 1) / 22) * 2 * PI], p = (t, r) => [cos(t) * r, 0, sin(t) * r]; out.poly([p(b, r1), p(a, r1), p(a, r0), p(b, r0)], { m: 'glow', c: '#f2fbf6', s: null }); } // prettier-ignore
}
export { floor };
