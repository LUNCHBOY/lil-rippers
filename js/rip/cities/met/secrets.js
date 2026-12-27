// What is hidden in the museum: docs/notes/secrets.md. Names and hints: rip/secrets/met.js. The places are in PLACES (plain
// numbers, tests/met-secrets.test.mjs walks to every one of them).
import { tone } from '../kit/draw.js';
import { U } from './plan.js';
import { W, mot } from './clay.js';
const { PI, sin, cos, max } = Math,
  TAU = PI * 2;
export const PLACES = {
  shards: [[-21.0, 0, -18.0, 0.4], [-43.9, 0, 6.4, 2.1], [-27.4, 0, 7.2, 1.0], [-9.4, U, -17.3, 2.8], [-43.7, U, -7.3, 0.2]], // prettier-ignore
  ledge: [10.3, U, -58.3],
  scarab: [40.82, 0, -5.6],
  crayon: [-30.1, 0, 9.6],
  whistle: [-7.4, U, -36.45],
  run: {
    from: [-10.8, U, 10.5, -PI / 2],
    secs: 42,
    goal: 'Stay upstairs and clear every wreath',
    recoverBelow: 2.3,
    // Every wreath sits over a firm place to land. The last number is the
    // direction out of a turn when the runner returns from the lower floor.
    gates: [
      [-22, U, 10.6, -PI / 2],
      [-26.35, U, 7.3, PI],
      [-29, 6.8, 0, -PI / 2],
      [-33.35, 6.8, -3.7, PI],
      [-26, U, -6.6, PI / 2],
      [-9.6, U, -6.6, PI / 2],
      [-6, U, -15.4, PI],
      [0, U, -22.2, PI / 2],
      [6, U, -17.5, 0],
      [14.8, U, -11.7, PI / 2],
      [26, U, -12.4, PI / 2],
      [34.5, U, -6.6, 0],
      [28.5, 5.26, 0, -PI / 2],
      [23, 5.05, 0, -PI / 2],
      [12.7, U, -2.4, PI],
      [6, U, -15, PI],
      [3.9, U, -24.2, PI],
      [5.9, U, -29.7, -PI / 2],
      [0, U, -34.8, PI],
      [8.6, U, -40.2, PI / 2],
      [10.35, U, -56.4, PI],
    ],
    tips: [
      'Run through the wreaths upstairs', 'Turn right at the end of the deck',
      'Jump up and turn left on the beam', 'Stay high · turn right along the beam',
      'Drop right onto the gallery', 'Sprint along the gallery',
      'Turn left beside the stairs', 'Turn right across the top of the stairs',
      'Turn right down the other side', 'Left through the workshop',
      'Follow the balcony over the water', 'Turn right onto the wooden scaffold',
      'Jump to the roof, then left to the arch', 'Leap onto the hanging boat',
      'Jump off the bow and turn right', 'Left into the hall, then right',
      'Follow the stairs up to the music wing', 'Pass left of the coloured bars',
      'Cut left onto the green carpet', 'Through the middle door, then right',
      'Turn left and sprint above the knights',
    ],
  },
};
/** a wreath of leaves, as tall as a door, to run through. A red ribbon under it */
const wreath = (out) => {
  const r = 1.12, n = 22, y = 1.3; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + 0.28 + (i / (n - 1)) * (TAU - 0.56), b = a + 0.27, up = cos(a) > 0 ? 1 : -1; // prettier-ignore
    out.rod([r * cos(a), y + r * sin(a), 0], [r * cos(b), y + r * sin(b), 0], 0.022, W('#8a5a3c', { seg: 5, open: 1 }));
    for (const s of [-1, 1]) {
      const t = a + up * (PI / 2) + s * 0.62 * up, k = r + s * 0.05, X = k * cos(a), Y = y + k * sin(a), l = 0.29, u = [cos(t), sin(t)], w = [-u[1] * 0.075, u[0] * 0.075], c = ['#3f9a5a', '#5cb86a', '#f2c14e'][(i * 2 + (s > 0)) % 5 === 4 ? 2 : (i + (s > 0)) % 2]; // prettier-ignore
      for (const z of [-1, 1]) out.poly([[X, Y, z * 0.012], [X + u[0] * l * 0.45 + w[0], Y + u[1] * l * 0.45 + w[1], z * 0.035], [X + u[0] * l, Y + u[1] * l, z * 0.012], [X + u[0] * l * 0.45 - w[0], Y + u[1] * l * 0.45 - w[1], z * 0.035]], W(z > 0 ? c : tone(c, -0.12), { two: 1 })); // prettier-ignore
    }
  }
  for (const s of [-1, 1]) out.prism([[0, y - r + 0.05], [s * 0.2, y - r + 0.14], [s * 0.21, y - r - 0.04]].map((p) => p), 0.03, 0.055, W('#e8443f')), out.prism([[s * 0.01, y - r + 0.02], [s * 0.17, y - r - 0.13], [s * 0.07, y - r - 0.15]], 0.03, 0.05, W('#c2352f')); // prettier-ignore
};
/** a piece of a painted bowl: curved, black figures on red clay, a gold edge where it broke */
const shard = (out, i) => {
  const c = ['#d8703a', '#c9633a', '#e08040', '#d06a3a', '#cc6636'][i], P = [[-0.2, 0.02], [-0.06, 0.2], [0.13, 0.17], [0.22, -0.02], [0.08, -0.17], [-0.14, -0.13]].map(([x, z]) => [x * (1 + 0.12 * sin(i * 2.3)), z * (1 + 0.15 * cos(i * 1.7))]), h = (x, z) => 0.055 + 0.5 * (0.06 - x * x - z * z); // prettier-ignore
  out.poly(P.map(([x, z]) => [x, h(x, z), z]), W(c, { two: 1 }));
  P.forEach(([x, z], j) => { const [u, v] = P[(j + 1) % 6]; out.poly([[x, h(x, z), z], [u, h(u, v), v], [u * 0.97, h(u, v) - 0.035, v * 0.97], [x * 0.97, h(x, z) - 0.035, z * 0.97]], W(j % 2 ? '#7a3a2a' : '#8f4630', { two: 1 })); }); // prettier-ignore
  const up = { poly: (Q, o) => out.poly(Q.map(([x, y, z]) => [x, 0.103 + z, -y]), { ...o, two: 1 }) };
  mot(up, ['top', 'cat', 'goose', 'fish', 'horse'][i], 0.01, 0, 0.21, 0, ['#2e2038', '#2e2038', c]);
};
/** a helmet for somebody the size of a hand, with a red plume */
const helmet = (out) => {
  const S = '#c3cbe0', D = '#8d96b8'; // prettier-ignore
  out.lathe([0, 0, 0], [[0.115, 0], [0.105, 0.02], [0.11, 0.1], [0.095, 0.16], [0.05, 0.205], [0, 0.22]], W(S, { seg: 12 }));
  out.span([-0.085, 0.085, 0.062], [0.085, 0.108, 0.122], W('#2e2645')), out.span([-0.012, 0.0, 0.09], [0.012, 0.17, 0.128], W('#f2c14e'));
  for (const s of [-1, 1]) out.span([s * 0.05 - 0.03, 0.02, 0.085], [s * 0.05 + 0.03, 0.08, 0.116], W(D));
  out.prism([[0, 0.2], [0.03, 0.3], [-0.04, 0.37], [-0.15, 0.36], [-0.2, 0.26], [-0.17, 0.2], [-0.12, 0.27], [-0.06, 0.28], [-0.03, 0.2]].map(([a, b]) => [a, b]), -0.022, 0.022, W('#e8443f')); // prettier-ignore
};
/** half an egg on the floor, k rings high */
const egg = (out, [x, y, z], [a, b, c], col, n = 14, k = 4) => {
  const P = (i, j) => { const t = (i / n) * TAU, u = (j / k) * (PI / 2); return [x + a * cos(u) * cos(t), y + b * sin(u), z + c * cos(u) * sin(t)]; }; // prettier-ignore
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out.poly(j === k - 1 ? [P(i, j), P(i, k), P(i + 1, j)] : [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], W(j > 1 ? tone(col, 0.18) : col)); // prettier-ignore
};
/** the blue beetle, glazed. +z where it goes */
const scarab = (out) => {
  const B = '#1f8fd0', L = '#5cc4e8', D = '#155a9a'; // prettier-ignore
  egg(out, [0, 0.02, -0.03], [0.13, 0.13, 0.16], B), egg(out, [0, 0.02, 0.12], [0.1, 0.09, 0.075], L, 12, 3), egg(out, [0, 0.02, 0.19], [0.055, 0.055, 0.045], D, 10, 3); // prettier-ignore
  out.rod([0, 0.146, 0.05], [0, 0.115, -0.13], 0.008, W('#ffd56b', { seg: 5 }));
  for (const s of [-1, 1]) for (const [z, u] of [[0.1, 0.09], [0, 0.0], [-0.08, -0.09]]) out.rod([s * 0.09, 0.05, z], [s * 0.17, 0.045, z + u], 0.012, W(D, { seg: 5 })), out.rod([s * 0.17, 0.045, z + u], [s * 0.2, 0.004, z + u * 1.6], 0.01, W(D, { seg: 5 })); // prettier-ignore
};
/** a bird of red clay with a hole in its tail to blow into. +z where it looks */
const whistle = (out) => {
  const R = '#e8443f', D = '#4a2a38'; // prettier-ignore
  out.lathe([0, 0, 0], [[0.05, 0], [0.04, 0.03], [0.05, 0.035]], W('#f2c14e', { seg: 10 }));
  out.ball([0, 0.12, 0], 0.095, W(R, { seg: 12, rings: 8 })), out.ball([0, 0.215, 0.06], 0.062, W(tone(R, 0.12), { seg: 10, rings: 7 }));
  out.rod([0, 0.13, -0.05], [0, 0.19, -0.21], 0.032, W(R, { seg: 8 })), out.rod([0, 0.187, -0.2], [0, 0.196, -0.224], 0.036, W('#fff1d6', { seg: 8 }));
  out.rod([0, 0.21, 0.11], [0, 0.2, 0.165], 0.016, W('#f2c14e', { seg: 6 }));
  for (const s of [-1, 1]) out.ball([s * 0.045, 0.232, 0.095], 0.014, W(D, { seg: 6, rings: 4 })), out.prism([[-0.09, 0.0], [0.03, 0.045], [0.06, -0.01], [0.01, -0.045]].map(([a, b]) => [a, b]), -0.006, 0.006, W('#fff1d6', { two: 1 })); // prettier-ignore
};
/** a crayon as long as an arm, along x */
const crayon = (out) => {
  const R = '#e8443f', q = (a, b, r, c) => out.rod([a, 0.05, 0], [b, 0.05, 0], r, W(c, { seg: 10 })); // prettier-ignore
  q(-0.45, 0.28, 0.05, R), q(-0.36, 0.2, 0.0535, '#fff1d6'), q(-0.3, -0.27, 0.0565, '#2e2038'), q(0.11, 0.14, 0.0565, '#2e2038'), q(0.28, 0.33, 0.038, tone(R, -0.12)), q(0.33, 0.39, 0.024, R); // prettier-ignore
};
export function hidden(L) {
  const { ledge, scarab: at, crayon: c, whistle: B, run: R } = PLACES;
  // ---- five pieces of one bowl
  L.gather('met.shards', { at: PLACES.shards, draw: shard, r: 1.2, words: 'Pick up the piece' });
  // ---- up on the ledge, at its far end
  L.zones.things('knights', L.put(helmet, [ledge[0] + 0.25, ledge[1], ledge[2] - 0.75], -0.5));
  L.climb('met.ledge', { at: ledge, r: 1.0 });
  // ---- the beetle runs a little round when one bends down to it
  const beetle = L.put(scarab, at, 0.3),
    hop = { a: 0, v: 0 };
  let away = 9;
  L.zones.things('egypt', beetle);
  L.find('met.scarab', { at: [at[0] + 0.3, 0.1, at[2]], r: 1.3, words: 'Look at the beetle', act: () => ((away = 0), L.play('lamps', at, 9, 0.6)) }); // prettier-ignore
  L.each((dt, t) => {
    away += dt;
    const k = away < 2.4 ? away / 2.4 : 0, a = k * TAU; // prettier-ignore
    beetle.position.set(at[0] + 0.32 * (1 - cos(a)), 0.002, at[2] + 0.32 * sin(a));
    beetle.rotation.y = 0.3 + (k ? a : 0.12 * sin(t * 0.9) * (sin(t * 0.31) > 0.4 ? 1 : 0));
  });
  // ---- the crayon rolls when one touches it
  const long = L.put(crayon, c, 0.5);
  L.zones.things('kids', long);
  L.find('met.crayon', { at: [c[0], 0.1, c[2]], r: 1.3, words: 'Pick up the crayon', act: () => ((hop.v = 2.4), L.play('pipes', c, 9, 0.7)) }); // prettier-ignore
  L.each((dt) => (L.swing(hop, dt, 40, 3), (long.position.y = max(0, hop.a)), (long.rotation.z = max(0, hop.a) * 1.6)));
  // ---- a whistle that is a bird got out of its case. It stands behind the tallest fiddle and cannot keep quiet: a few notes, and they rise over it
  const bird = L.put(whistle, B, 0.9),
    tip = { a: 0, v: 0 };
  let quiet = 3;
  const sing = () => ((quiet = 7), (tip.v = 2), L.play('whistle', B, 11, 0.8), L.notes?.([B[0], B[1] + 0.35, B[2]], 3));
  L.zones.things('music', bird);
  L.find('met.whistle', { at: [B[0], B[1] + 0.1, B[2]], r: 1.3, words: 'Look at the bird', act: sing });
  L.each((dt) => {
    const p = L.eye;
    if ((quiet -= dt) < 0 && p && Math.hypot(p.x - B[0], p.y - B[1], p.z - B[2]) < 13) sing();
    L.swing(tip, dt, 60, 4);
    bird.rotation.x = -tip.a * 0.5;
  });
  // ---- the line over everybody's heads, through wreaths that hang there only while somebody runs
  const run = L.course('met.run', {
    startColors: ['#a22f58', '#ffd368'],
    ...R,
    words: 'Run over all five wings',
    gates: R.gates.map(([x, y, z, yaw]) => [x, y, z, 1.4, yaw]),
    draw: wreath,
  });
  L.each(() => {
    const on = run?.state === 'set' || run?.state === 'run';
    // the next one and the one after it: more would hang in one's way
    run?.gates.forEach((q, i) => q.g && (q.g.visible = on && i >= run.i - 1 && i < run.i + 2));
  });
}
