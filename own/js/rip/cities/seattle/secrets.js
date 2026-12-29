// What is hidden on the trail (docs/notes/secrets.md). Where everything is stands in plan.js, HIDDEN.
import { HIDDEN as Q } from './plan.js';
import { C } from './look.js';
import { groundAt as H } from './ground.js';
import { mushroom, fern, sheet, W } from './trees.js';
import { HUE } from '../kit/draw.js';
const { PI, sin, cos, min, max, floor } = Math;
/** ferry(): sends the boat past, see life.js. drops(at): water flies up */
export function hidden(L, { ferry, splash }) {
  L.climb('seattle.tree', Q['seattle.tree']);
  L.course('seattle.run', { ...Q['seattle.run'], gates: Q['seattle.run'].gates.map(([x, z, r, y], i, a) => gateAt(x, z, r, a[i - 1] || Q['seattle.run'].from.filter((_, k) => k !== 1), a[i + 1], y)), words: 'Run before the rain', draw: gate }); // prettier-ignore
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
      // a drop of sea glass: round below, drawn out to a point above, a lighter side and a glint
      D = [[0, 0.08], ...Array.from({ length: 13 }, (_, n) => { const t = 0.45 + (n / 12) * (2 * PI - 0.9); return [sin(t) * 0.036, cos(t) * 0.036 - 0.016]; })], // prettier-ignore
      M = D.filter(([u]) => u <= 0.001).map(([u, v]) => [u * 0.98, v]),
      G = [[0.008, 0.012], [0.02, 0.004], [0.022, -0.016], [0.012, -0.008]]; // prettier-ignore
    out.rod([x, y, 0], [x, y - l, 0], 0.004, W(C.rope, { seg: 3, open: 1 }));
    const c = k % 3 ? '#8fd0ee' : '#fff1d6';
    for (const [L, e, col] of [[D, 0.004, c], [M, 0.007, k % 3 ? '#6fb4dc' : '#f0d9b4'], [G, 0.01, '#ffffff']])
      for (const s of [1, -1]) out.poly((s > 0 ? [...L].reverse() : L).map(([u, v]) => [x + u, y - l - 0.07 + v, e * s]), W(col, { two: 1 })); // prettier-ignore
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
export { floor };
