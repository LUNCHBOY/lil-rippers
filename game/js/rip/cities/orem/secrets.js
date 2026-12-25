// What is hidden in the mall: docs/notes/secrets.md. Names and hints: rip/secrets/orem.js. The dig is in dig.js.
import { HUE, tone, flat } from '../kit/draw.js';
import { twist } from './things.js';
import { face } from './hall.js';
import { dig } from './dig.js';
import { G, BENCHES } from './plan.js';
import { HAT, MITTEN, SCARVES, RUN } from './places.js';
const { PI, sin, cos, max, min } = Math,
  W = (c, o) => ({ m: 'prop', c, s: null, ...o }),
  CHECK = ['#e8443f', '#ffc24a', '#2f8f88', '#8a5fc0', '#3f6fd8'];
/** a scarf left over the back of a bench: checked, with a fringe. 0, 0, 0 the seat, +z its front */
const scarf = (out, c) => {
  const n = 7,
    P = [[0.16, 0.012], [-0.06, 0.02], [-0.215, 0.06], [-0.235, 0.3], [-0.26, 0.46], [-0.3, 0.44], [-0.305, 0.16], [-0.31, -0.06]]; // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const [z0, y0] = P[i], [z1, y1] = P[i + 1], x = -0.12 + j * 0.06, s = 0.012 * sin(i * 1.7 + j); // prettier-ignore
      out.poly([[x + s, y0, z0], [x + 0.06 + s, y0, z0], [x + 0.06 + s, y1, z1], [x + s, y1, z1]], W((i + j) % 2 ? c : i % 3 === 1 ? '#fff1d6' : tone(c, -0.28), { two: 1 })); // prettier-ignore
    }
  for (let j = 0; j < 8; j++) out.rod([-0.112 + j * 0.032, 0.014, 0.16], [-0.116 + j * 0.033, 0.012, 0.225 + (j % 2) * 0.02], 0.006, W('#fff1d6', { seg: 3, open: 1 })); // prettier-ignore
};
/** a woollen hat with a ball on it */
const beanie = (out) => {
  out.lathe([0, 0, 0], [[0.13, 0], [0.15, 0.03], [0.15, 0.075], [0.135, 0.08, '#e8443f'], [0.125, 0.15, '#e8443f'], [0.08, 0.215, '#e8443f'], [0, 0.235, '#e8443f']], W('#fff1d6', { seg: 14 })); // prettier-ignore
  out.lathe([0, 0.112, 0], [[0.134, 0], [0.13, 0.03], [0.12, 0.03]], W('#ffc24a', { seg: 14 })), out.ball([0, 0.27, 0], 0.062, W('#fff6e4', { seg: 9, rings: 7 })); // prettier-ignore
};
/** one mitten, a white star on it. It lies on its back */
export const mitten = (out) => {
  const Q = [[-0.055, 0], [0.055, 0], [0.075, 0.12], [0.06, 0.2], [0, 0.235], [-0.06, 0.2], [-0.075, 0.12]]; // prettier-ignore
  for (const s of [-1, 1]) face(out, Q.map(([x, y]) => [x, y, s * 0.028]), [0, 0.1, s * 9], '#e84a4a', { m: 'prop' }), face(out, [[0.05, 0.05], [0.115, 0.1], [0.12, 0.145], [0.09, 0.15], [0.06, 0.12]].map(([x, y]) => [x, y, s * 0.022]), [0, 0.1, s * 9], '#e84a4a', { m: 'prop' }); // prettier-ignore
  for (let i = 0; i < 7; i++) { const [a, b] = [Q[i], Q[(i + 1) % 7]]; out.poly([[...a, 0.028], [...b, 0.028], [...b, -0.028], [...a, -0.028]], W('#c2352f', { two: 1 })); } // prettier-ignore
  out.span([-0.066, -0.06, -0.036], [0.066, 0.012, 0.036], W('#fff1d6'));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI; flat(out, [[-0.035 * cos(a) - 0.005 * sin(a), 0.12 - 0.035 * sin(a) + 0.005 * cos(a)], [-0.035 * cos(a) + 0.005 * sin(a), 0.12 - 0.035 * sin(a) - 0.005 * cos(a)], [0.035 * cos(a) + 0.005 * sin(a), 0.12 + 0.035 * sin(a) - 0.005 * cos(a)], [0.035 * cos(a) - 0.005 * sin(a), 0.12 + 0.035 * sin(a) + 0.005 * cos(a)]], 0.031, '#ffffff', { m: 'prop' }); } // prettier-ignore
};
/** two slender posts and a string of small flags between them, as they hang up here for a sale. One runs through under it */
const gate = (out, i) => {
  const l = 1.5,
    y = (x) => 2.55 - 0.32 * (1 - (x / l) ** 2);
  for (const s of [-1, 1]) {
    out.lathe([s * l, 0, 0], [[0.17, 0], [0.15, 0.05], [0.03, 0.08], [0.03, 2.56], [0, 2.58]], W('#fff1d6', { seg: 8 })), out.ball([s * l, 2.62, 0], 0.06, W(CHECK[i % 5], { seg: 8, rings: 6 })); // prettier-ignore
    for (let k = 0; k < 5; k++) out.lathe([s * l, 0.4 + k * 0.45, 0], [[0.034, 0], [0.034, 0.16], [0.03, 0.16]], W(CHECK[i % 5], { seg: 8 })); // prettier-ignore
  }
  for (let k = 0; k < 10; k++) {
    const a = -l + (k * 2 * l) / 10, b = a + (2 * l) / 10, m = (a + b) / 2; // prettier-ignore
    out.rod([a, y(a), 0], [b, y(b), 0], 0.008, W(HUE.plum, { seg: 3, open: 1 }));
    out.poly([[a + 0.03, y(a + 0.03), 0], [b - 0.03, y(b - 0.03), 0], [m, y(m) - 0.3, 0]], W(CHECK[(k + i) % 5], { two: 1 })); // prettier-ignore
  }
};
export function hidden(L) {
  // ---- five scarves on five benches
  L.gather('orem.scarves', {
    at: SCARVES.map((i, k) => { const { x, z, yaw } = BENCHES[i], t = k % 2 ? 0.5 : -0.5; return [x + t * cos(yaw), 0.45, z - t * sin(yaw), yaw]; }), // prettier-ignore
    draw: (out, i) => scarf(out, CHECK[i]),
    r: 1.15,
    words: 'Take the scarf',
  }); // prettier-ignore
  // ---- the last pretzel, under the cloth of the cart that is closed
  const at = G.closed.at,
    cloth = { a: 0, v: 0 },
    // it hangs from the back edge of the cart, so that it swings up like a lid
    lid = L.put(
      (out) => {
        const w = 1.08, d = 1.14, H = (x, z) => 0.1 + 0.15 * max(0, cos((x - 0.35) * 2.6)) * sin((z / d) * PI) + 0.1 * max(0, cos((x + 0.55) * 4)) * sin((z / d) * PI), N = 9, K = 5; // prettier-ignore
        for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const [x0, x1, z0, z1] = [-w + (2 * w * i) / N, -w + (2 * w * (i + 1)) / N, (d * j) / K, (d * (j + 1)) / K], P = [[x0, H(x0, z0), z0], [x0, H(x0, z1), z1], [x1, H(x1, z1), z1], [x1, H(x1, z0), z0]]; out.poly(P, W((i + j) % 2 ? '#e8dccf' : '#5a7ac0', { two: 1 })); } // prettier-ignore
        for (let i = 0; i < N; i++) { const [x0, x1] = [-w + (2 * w * i) / N, -w + (2 * w * (i + 1)) / N], q = 0.05 * (i % 2); out.poly([[x0, H(x0, d), d], [x0, -0.2 - q, d + 0.02], [x1, -0.25 + q, d + 0.02], [x1, H(x1, d), d]], W(i % 2 ? '#e8dccf' : '#5a7ac0', { two: 1 })); } // prettier-ignore
      },
      [at[0], 1.0, at[2] - 0.56],
    );
  let open = 0;
  const pretzel = L.put((out) => (out.lathe([0, 0, 0], [[0.1, 0], [0.2, 0.02], [0.2, 0.03], [0, 0.03]], W('#fff1d6', { seg: 14 })), out.in(0, 0.06, 0.02, 0, (q) => twist(q, 0, 0.1, 0, 0.26, '#d98a45', { seg: 7 }))), [at[0] + 0.35, 1.0, at[2] + 0.12]); // prettier-ignore
  L.zones.things('east', lid, pretzel);
  L.find('orem.pretzel', { at: [at[0] + 0.2, 1.05, at[2] + 0.75], r: 1.25, words: 'Lift the cloth', act: () => ((open = 5), L.play('cups', at, 9, 0.7)) }); // prettier-ignore
  L.each((dt, t) => {
    open = max(0, open - dt);
    // it goes up, waits, and falls back over the pretzel
    cloth.v += (((open > 0.6 ? -1.25 : 0) - cloth.a) * 34 - cloth.v * 7) * min(dt, 0.04);
    cloth.a += cloth.v * min(dt, 0.04);
    lid.rotation.x = min(0, cloth.a) + (open > 0.6 ? 0.012 * sin(t * 5) : 0);
  });
}
/** not called yet (life.js): the hat, the run and the mitten have not been tried to the end in the page, and a log lies across the dig */
export function rest(L) {
  // ---- up in the beams
  L.zones.things('court', L.put(beanie, [HAT[0] - 0.42, HAT[1], HAT[2] + 0.1], 0.4));
  L.climb('orem.beam', { at: HAT, r: 1.0 });
  // ---- one end to the other
  const run = L.course('orem.run', { ...RUN, words: 'Run before they close', gates: RUN.gates.map((q, i) => { const [a, b] = [i ? RUN.gates[i - 1] : RUN.from, RUN.gates[i + 1] || q]; return [...q, Math.atan2(b[0] - a[0], b[2] - a[2])]; }), draw: gate }); // prettier-ignore
  // the flags hang there only while somebody runs
  L.each(() => {
    const on = run?.state === 'set' || run?.state === 'run';
    for (const q of run?.gates || []) if (q.g) q.g.visible = on;
  });
  // ---- one mitten, by the water
  const m = L.put(mitten, MITTEN, 2.2),
    hop = { a: 0, v: 0 };
  L.zones.things('brook', m);
  m.rotation.set(-1.25, 0.5, 0, 'YXZ');
  L.find('orem.mitten', { at: MITTEN, r: 1.3, words: 'Pick up the mitten', act: () => ((hop.v = 2.6), L.play('water', MITTEN, 9, 0.6)) }); // prettier-ignore
  L.each(
    (dt) => (
      L.swing(hop, dt, 40, 3), (m.position.y = MITTEN[1] + max(0, hop.a)), (m.rotation.x = -1.25 + max(0, hop.a) * 3)
    ),
  );
  dig(L);
}
