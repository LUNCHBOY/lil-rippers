// The six things hidden on the beach. Where they are stands in hidden.js, so that a test without a page can try them out.
import { tone, dice, disc } from '../kit/draw.js';
import { ROOF, RUN, GLASS, SHELL, CAVE, BOARD } from './hidden.js';
import { sandAt } from './ground.js';
import { boardUp } from './beach.js';
import { wave, COLOURS } from './wave.js';
import { C } from './look.js';
const { sin, cos, PI, min, max, exp, hypot, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  G = (c, o) => ({ m: 'glow', c, s: null, ...o });
/** birds: those of the flock at the water, see life.js */
export function secrets(L, S, birds) {
  L.climb('malibu.tower', { ...ROOF, act: () => L.play('bell', [ROOF.at[0], 3.4, ROOF.at[2]], 24, 0.9) });
  // small things: no shadow of their own, and from far off nobody misses them
  const small = [],
    near = (g, x, z, far) => {
      if (!g) return;
      g.traverse((m) => (m.castShadow = false));
      if (far) small.push([g, x, z, far]);
    };
  const run = L.course('malibu.run', { ...RUN, r: 1.2, words: 'Run', draw: gate });
  for (const q of run.gates) near(q.g);
  // their flags stand between the beach and the waves: they are there for whoever comes to the start in the cove, and for whoever runs
  L.each(() => {
    const e = L.eye, on = !!run.state || !e || hypot(e.x - RUN.from[0], e.z - RUN.from[2]) < 9; // prettier-ignore
    for (const q of run.gates) if (q.g) q.g.visible = on;
  });
  // a piece that is taken is out of sight for good: its box is hidden, not the piece
  for (const q of L.gather('malibu.scales', { at: GLASS, r: 0.8, draw: glass }))
    near(q.g?.children[0], q.p[0], q.p[2], 20);
  (near(shell(L, birds), SHELL.at[0], SHELL.at[2], 24), near(cave(L), CAVE.x, CAVE.z, 16));
  const rest = L.put((o) => boardUp(o, 0, 0, 0, BOARD.yaw, 2.3, COLOURS, { lean: -0.06, s: null }), [BOARD.x, sandAt(BOARD.x, BOARD.z), BOARD.z]); // prettier-ignore
  L.game('malibu.wave', { at: BOARD.at, r: BOARD.r, words: 'Take the board', start: wave(L, S, rest) });
  if (L.eye)
    L.each(() => {
      for (const [g, x, z, far] of small) g.visible = hypot(L.eye.x - x, L.eye.z - z) < far;
    });
}
/** two canes somebody has stuck into the sand, and between them small flags. One material, one draw */
function gate(o, i) {
  const w = 1.15,
    K = [C.red, C.butter, C.white, C.teal],
    top = (t) => 2.42 - 0.34 * (1 - (2 * t - 1) ** 2);
  for (const s of [-1, 1]) {
    o.rod([s * w, -0.4, 0], [s * (w + 0.05), 2.62, 0], 0.028, W('#d9a566', { seg: 7, r2: 0.02 }));
    for (const y of [0.5, 1.1, 1.7]) o.lathe([s * (w + 0.02), y, 0], [[0.036, 0], [0.036, 0.06]], W(C.white, { seg: 7 })); // prettier-ignore
    o.poly(
      [
        [s * (w + 0.05), 2.62, 0],
        [s * (w + 0.05), 2.3, 0],
        [s * (w + 0.5), 2.44, 0.03],
      ],
      W(K[i % 4], { two: 1 }),
    );
  }
  for (let k = 0; k < 6; k++) {
    const [a, b] = [k / 6, (k + 1) / 6],
      x = (t) => -w + 2 * w * t;
    o.rod([x(a), top(a), 0], [x(b), top(b), 0], 0.008, W(C.white, { seg: 4 }));
    o.poly([[x(a) + 0.04, top(a), 0], [x(b) - 0.04, top(b), 0], [(x(a) + x(b)) / 2, min(top(a), top(b)) - 0.27, 0.02]], W(K[(k + i) % 4], { two: 1 })); // prettier-ignore
  }
}
/** a piece of a bottle the sea has had for forty years: no edge left on it, and light inside */
function glass(o, i) {
  const c = ['#4fc3a1', '#5fb7e0', '#8fdc8a', '#e8a25a', '#7f9ff0'][i],
    r = dice(40 + i),
    N = 7,
    ring = (k, y) => Array.from({ length: N }, (_, j) => { const a = -(j / N) * 2 * PI, q = 0.17 * k * (0.8 + 0.4 * ((j * 0.37 + i * 0.21) % 1)); return [cos(a) * q * 1.25, y + 0.05 * cos(a), sin(a) * q]; }), // prettier-ignore
    [a, b, d] = [ring(0.86, 0.05), ring(1, 0.11), ring(0.72, 0.17)];
  for (let j = 0; j < N; j++) {
    const n = (j + 1) % N;
    for (const [p, q, e] of [[a, b, -0.12], [b, d, 0.12]]) o.poly([p[j], p[n], q[n], q[j]], G(tone(c, e + r.in(-0.05, 0.05)), { two: 1 })); // prettier-ignore
  }
  o.poly(d, G(tone(c, 0.3), { two: 1 }));
  o.poly(
    [
      [-0.07, 0.2, -0.02],
      [0.02, 0.19, -0.06],
      [0.05, 0.19, -0.03],
      [-0.05, 0.2, 0.02],
    ],
    G('#ffffff', { two: 1 }),
  );
  // a wink over it, so that one sees it from the path
  for (const t of [0, PI / 2]) o.poly([[cos(t) * 0.02, 0.42 + sin(t) * 0.02, 0], [-sin(t) * 0.11, 0.42 + cos(t) * 0.11, 0], [-cos(t) * 0.02, 0.42 - sin(t) * 0.02, 0], [sin(t) * 0.11, 0.42 - cos(t) * 0.11, 0]], G('#fffbe6', { two: 1 })); // prettier-ignore
}
/** four gulls stand round it and look. It is a very good shell, and somebody lives in it */
function shell(L, birds) {
  const [x, y, z] = SHELL.at,
    house = L.put((o) => {
      // a turban of four turns, each narrower than the one below, with a groove between them, knobs on the widest and a rose mouth
      const TURN = [[0.21, 0.0, 0.17], [0.165, 0.15, 0.12], [0.115, 0.255, 0.09], [0.07, 0.335, 0.08]];
      TURN.forEach(([r, y0, h], k) => {
        const top = (TURN[k + 1]?.[0] ?? 0) * 0.86;
        o.lathe([0.02 * k, y0, 0], [[r * 0.72, 0], [r * 0.97, h * 0.28], [r, h * 0.5]], W(['#f6d9b4', '#f2c596', '#eeb083', '#e89a72'][k], { seg: 14 })); // prettier-ignore
        o.lathe([0.02 * k, y0 + h * 0.5, 0], [[r, 0], [r * 0.93, h * 0.2]], W('#c9623f', { seg: 14 }));
        o.lathe([0.02 * k, y0 + h * 0.7, 0], [[r * 0.93, 0], [max(top, 0.0001), h * (k === 3 ? 1.1 : 0.42)]], W(['#fbe6c8', '#f6d3aa', '#f2bf95', '#f7d9b8'][k], { seg: 14 })); // prettier-ignore
      });
      for (let i = 0; i < 9; i++) { const a = 0.9 + i * 0.55; o.rod([cos(a) * 0.18, 0.1, sin(a) * 0.18], [cos(a) * 0.265, 0.135, sin(a) * 0.265], 0.03, W('#fbe6c8', { seg: 6, r2: 0.006 })); } // prettier-ignore
      const mouth = (k, e) => disc(0, 0, 1, 12).map(([u, v]) => [0.185 + e + 0.03 * v, 0.085 + 0.085 * k * v, 0.115 * k * u]);
      o.poly(mouth(1.12, 0.012), W('#fff1e0', { two: 1 })), o.poly(mouth(0.86, 0.02), W('#ff9fa8', { two: 1 })), o.poly(mouth(0.5, 0.027), W('#c9506a', { two: 1 })); // prettier-ignore
    }, [x, y - 0.12, z], 0.6), // prettier-ignore
    crab = L.put((o) => {
      for (const s of [-1, 1]) {
        for (const a of [0.5, 1.0, 1.5]) o.rod([0.12 + 0.02 * a, 0.05, s * 0.05], [0.18 + 0.03 * a, 0.0, s * (0.1 + 0.08 * a)], 0.012, W('#e8543c', { seg: 5 })); // prettier-ignore
        o.ball([0.27, 0.07, s * 0.08], 0.042, W('#ff7a59', { seg: 8, rings: 6 }));
        o.rod([0.2, 0.09, s * 0.025], [0.24, 0.17, s * 0.035], 0.008, W('#e8543c', { seg: 5 }));
        o.ball([0.243, 0.18, s * 0.036], 0.018, W('#2a2440', { seg: 7, rings: 5 }));
      }
      o.ball([0.17, 0.07, 0], 0.06, W('#ff7a59', { seg: 9, rings: 6 }));
    }, [0, 0, 0]); // prettier-ignore
  house.add(crab);
  let out = 0,
    k = 0;
  L.find('malibu.shell', {
    ...SHELL,
    words: 'Look at the shell',
    act: () => ((out = 7), L.play('cups', SHELL.at, 9, 0.6)),
  });
  L.each((dt, t) => {
    out = max(0, out - dt);
    k += ((out ? 1 : 0) - k) * (1 - exp(-6 * dt));
    crab.position.x = -0.16 * (1 - k);
    crab.visible = k > 0.03;
    // it takes its house for a walk, once round and home again
    const a = out ? 2 * PI * min(1, max(0, (6 - out) / 5)) : 0,
      go = a > 0 && a < 2 * PI;
    house.position.set(x + 0.5 * sin(a), y - 0.12 + 0.05 * k + (go ? 0.015 * Math.abs(sin(t * 16)) : 0), z + 0.5 * (1 - cos(a)) * 0.6); // prettier-ignore
    house.rotation.set(0, 0.6 - a, go ? 0.08 * sin(t * 16) : 0);
    // the four who look: while they stand on the ground they stand here and look at nothing else
    for (let i = 0; i < 4; i++) {
      const b = birds?.[i];
      if (!b) continue;
      const e = 0.5 + i * 1.25 + 0.2 * sin(i * 5),
        r = 0.85 + 0.12 * (i % 2);
      ((b.hx = x + sin(e) * r), (b.hz = z + cos(e) * r));
      if (b.act || b.on) continue;
      if (hypot(b.x - b.hx, b.z - b.hz) > 0.12) (b.peck = 0), (b.t = 1), (b.tx = b.hx), (b.tz = b.hz);
      else (b.yaw = atan2(house.position.x - b.x, house.position.z - b.z)), (b.peck = 1), (b.t = 1), (b.peck = 0), (b.tx = b.x), (b.tz = b.z); // prettier-ignore
    }
  });
  return house;
}
function cave(L) {
  const { x, z } = CAVE,
    half = (up) => (o) => {
      const N = 9;
      for (let i = 0; i < N; i++) {
        const [a, b] = [i / N, (i + 1) / N].map((t) => -1.35 + 2.7 * t),
          rim = (t, k) => [0.36 * k * cos(t), up * (0.13 * (1 - k * k) + 0.02) + 0.02 * up * (i % 2), 0.36 * k * sin(t)];
        o.poly([[-0.04, 0.02 * up, 0], rim(a, 0.55), rim(b, 0.55)], W(tone('#7f7aa8', 0.08 * (i % 2)), { two: 1 }));
        o.poly([rim(a, 0.55), rim(a, 1), rim(b, 1), rim(b, 0.55)], W(tone('#9a93c0', 0.1 * (i % 2)), { two: 1 }));
        o.poly([[0, 0, 0], [0.33 * cos(a), 0.012 * up, 0.33 * sin(a)], [0.33 * cos(b), 0.012 * up, 0.33 * sin(b)]], G(i % 2 ? '#ffe3ec' : '#f3f0ff', { two: 1 })); // prettier-ignore
      }
    },
    at = [x - 0.1, 0.12, z],
    below = L.put(half(-1), [at[0], at[1] + 0.12, at[2]]),
    above = L.put(half(1), [0, 0.02, 0]),
    pearl = L.put((o) => (o.ball([0.14, 0.07, 0], 0.085, G('#fff6fb', { seg: 16, rings: 11 })), o.ball([0.165, 0.1, 0.02], 0.04, G('#ffffff', { seg: 9, rings: 6 }))), [0, 0, 0]), // prettier-ignore
    star = L.put((o) => {
      for (const t of [0, PI / 2]) o.poly([[0, sin(t) * 0.5, cos(t) * 0.5], [0, cos(t) * 0.045, -sin(t) * 0.045], [0, -sin(t) * 0.5, -cos(t) * 0.5], [0, -cos(t) * 0.045, sin(t) * 0.045]], G('#fffbe6', { two: 1 })); // prettier-ignore
      o.poly(disc(0, 0, 0.1, 8).map(([u, v]) => [0.005, v, u]), G('#ffffff', { two: 1 }));
    }, [x + 0.55, 1.75, z + 0.1]); // prettier-ignore
  below.add(above, pearl);
  let open = 0,
    glad = 0;
  const touch = L.find('malibu.cave', { at: CAVE.at, r: CAVE.r, words: 'Look into the hollow', act: () => ((glad = 5), L.play('bell', at, 12, 0.35)) }); // prettier-ignore
  L.each((dt, t) => {
    glad = max(0, glad - dt);
    // nine seconds open, five shut
    const on = glad > 0 || t % 14 < 9;
    touch.r = on ? CAVE.r : 0.01; // 0 would mean: as far as usual
    open += ((on ? 1 : 0) - open) * (1 - exp(-4 * dt));
    above.rotation.z = 0.06 + 0.95 * open;
    pearl.position.y = 0.05 * open + (glad ? 0.1 * Math.abs(sin(t * 6)) * min(1, glad) : 0);
    pearl.visible = open > 0.05;
    const k = open * (0.55 + 0.45 * sin(t * 2.6));
    star.scale.setScalar(max(0.001, k * (glad ? 1.5 : 1)));
    star.rotation.x = 0.35 * sin(t * 0.7);
  });
  star.traverse((m) => (m.castShadow = false));
  return below;
}
