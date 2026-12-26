// What is hidden on the trail, all six (docs/notes/secrets.md). Where everything is stands in plan.js, HIDDEN.
import { HIDDEN as Q } from './plan.js';
import { C } from './look.js';
import { SEA, groundAt as H } from './ground.js';
import { mushroom, fern, sheet, W } from './trees.js';
import { HUE } from '../kit/draw.js';
import { Run, NEED } from './skip.js';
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
// Follow the stone out beyond the log boom. Keep its shadow and the next target in one view.
function stones(api, L, splash) {
  const { root, me } = api,
    run = new Run(),
    x0 = me.x, z0 = -32.1,
    from = {}, to = {},
    flying = L.map.model({ kind: 'c.piece', draw: pebble }),
    pose = api.pose('skip', { with: { wind: 0.82 } }),
    paint = new Map(),
    disc = (inside, outside, color, y, parent = root) => {
      if (!paint.has(color)) paint.set(color, new THREE.MeshBasicMaterial({ color }));
      const m = new THREE.Mesh(new THREE.RingGeometry(inside, outside, 48).rotateX(-PI / 2), paint.get(color));
      parent.add(m);
      m.position.y = y;
      return m;
    },
    targets = run.rings.map(r => {
      const g = new THREE.Group(), c = r.value === 1 ? '#fffbe3' : '#ffc028';
      root.add(g);
      g.position.set(x0 + r.x, SEA + 0.07, z0 - r.d);
      disc(r.r - 0.12, r.r + 0.04, '#18476a', 0, g);
      disc(r.r - 0.085, r.r + 0.008, c, 0.01, g);
      if (r.value === 2) disc(r.r - 0.22, r.r - 0.16, c, 0.015, g);
      return g;
    }),
    shadow = disc(0, 0.236, '#182e59', SEA + 0.09),
    cursor = disc(0.24, 0.307, '#ff7550', SEA + 0.102),
    ripples = Array.from({ length: 6 }, () => {
      const m = L.map.model({ kind: 'c.piece', draw: circle });
      root.add(m);
      m.visible = false;
      return { m, t: 1 };
    });
  root.add(flying);
  flying.traverse(m => m.castShadow = false);
  flying.scale.setScalar(4.6);
  root.userData.stone = () => run;
  const place = () => {
    const x = x0 + run.x, z = z0 - run.d;
    shadow.position.set(x, SEA + 0.09, z);
    cursor.position.set(x, SEA + 0.102, z);
    flying.position.set(x, SEA + 0.14 + run.height, z);
    flying.rotation.set(0.15, 17 * api.t, 0.2 * api.hands.mx);
    Object.assign(from, { x: x0, y: SEA + 7.85, z: z + 5.25 });
    Object.assign(to, { x: x0, y: SEA, z: z - 2.6 });
  };
  place();
  api.camera(() => from, () => to, 51, 0.16);
  api.goal(`Score ${NEED} in the ripples`, 'Land the red dot inside · Gold ×2');
  api.move('Steer', 'A / D');
  api.say('Throw the stone');
  api.score(0);
  let n = 0;
  return {
    step(dt) {
      for (const r of ripples) if (r.t < 0.67) {
        r.t += dt;
        r.m.scale.setScalar(r.size * (0.3 + r.t * 1.6));
        r.m.visible = r.t < 0.67;
      }
      if (api.over) return;
      const h = api.hands, launch = !run.started && h.hit,
        value = run.step(dt, h.mx, h.hit, h.dx);
      place();
      if (launch) {
        pose?.let?.();
        api.say('Tap to skip');
        api.sound('whoosh', 'wings');
      }
      if (value !== undefined) {
        const r = ripples[n++ % ripples.length], p = [cursor.position.x, SEA, cursor.position.z];
        r.t = 0;
        r.size = value ? 1.1 + value * 0.28 : 0.84;
        r.m.visible = true;
        r.m.position.copy(cursor.position);
        r.m.scale.setScalar(0.3);
        splash(p, value ? 1.18 : 0.6);
        L.play('hop' + min(5, 1 + run.score), [me.x, SEA, me.z - 2], 12, 0.9);
        if (value) api.sound('gate', { n: run.score });
        api.note(`${value ? '+' + value : 'Miss'} · ${run.left} skips left · Gold ×2`);
        api.score(run.score);
      }
      for (let i = 0; i < targets.length; i++) targets[i].visible = !run.rings[i].hit;
      if (run.over) {
        flying.visible = cursor.visible = shadow.visible = false;
        api.done(run.score >= NEED, run.score, `${run.score} points · ${n} skips`);
      }
    },
    end() {
      for (const m of paint.values()) m.dispose();
    },
  };
}
function circle(out) {
  for (const [r0, r1] of [[0.92, 1], [0.6, 0.66]]) for (let i = 0; i < 22; i++) { const [a, b] = [(i / 22) * 2 * PI, ((i + 1) / 22) * 2 * PI], p = (t, r) => [cos(t) * r, 0, sin(t) * r]; out.poly([p(b, r1), p(a, r1), p(a, r0), p(b, r0)], { m: 'glow', c: '#f2fbf6', s: null }); } // prettier-ignore
}
export { floor };
