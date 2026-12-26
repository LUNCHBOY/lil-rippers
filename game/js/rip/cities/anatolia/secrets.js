// The six secrets of the cave hotels, and the Riplord's clay. The numbers are in hidden.js, so that a test can try them without a page.
import { whole, lump, soft, patch } from '../kit/pets.js';
import { C } from './look.js';
import { WOOL } from './wool.js';
import { POT, Y } from './plan.js';
import { tone } from './rock.js';
import { fly } from './fly.js';
import { PEAK, RUN, WOOLS, TULIP, DOVE, BOARD } from './hidden.js';
const { sin, cos, PI, min, max, hypot, exp, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  /** the five colours of the carpet that is being made */
  YARN = [C.madder, C.saffron, C.sea, '#5f6fd0', '#e8708a'];
const still = (g) => (g.traverse((m) => m.isMesh && (m.castShadow = false)), g);
export function secrets(L, flame) {
  /** small things far away are not drawn */
  const near = (o, r) => {
    const { x, z } = o.position;
    L.each(() => {
      const e = L.me();
      o.visible = !e || hypot(e.x - x, e.z - z) < (o.visible ? r + 1 : r);
    });
    return o;
  };
  peak(L);
  run(L);
  wool(L, near);
  tulip(L);
  dove(L, near);
  clay(L);
  L.game('anatolia.fly', { at: BOARD.at, r: BOARD.r, words: 'Climb in', start: (api) => fly(L, api, flame) });
}
/** the top of the tall rock: a cushion somebody carried up, and a ribbon that shows the wind */
function peak(L) {
  const [x, y, z] = PEAK.at,
    pole = [x - 0.95, y, z - 0.55],
    tail = [];
  still(L.put((o) => {
    o.rod([0, -0.1, 0], [0.03, 2.3, 0.02], 0.035, W(C.wood, { seg: 6 }));
    o.ball([0.03, 2.36, 0.02], 0.07, W(C.saffron, { seg: 8, rings: 6 }));
    // the blue eye that looks after everybody up here
    for (const [r, c, d] of [[0.11, '#2f5fc8', 0], [0.075, '#ffffff', 0.012], [0.045, '#7fc4ee', 0.02], [0.022, '#1c2447', 0.028]]) o.poly(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI; return [0.03 + cos(a) * r, 1.5 + sin(a) * r, 0.06 + d]; }), T(c, { two: 1 })); // prettier-ignore
    o.lathe([0.55, 0.0, 0.0], [[0.2, 0], [0.25, 0.05], [0.24, 0.11], [0.1, 0.14], [0, 0.13]], W(WOOL[0][0], { seg: 10 }));
  }, pole)); // prettier-ignore
  for (let i = 0; i < 4; i++) tail.push(still(L.put((o) => { const c = YARN[i], h = 0.15 - i * 0.02, k = 0.15 - (i + 1) * 0.02; o.poly([[0, -h, 0], [0.42, -k, 0], [0.42, k, 0], [0, h, 0]], T(c, { two: 1 })); }))); // prettier-ignore
  L.each((dt, t) => {
    let px = pole[0] + 0.03,
      py = pole[1] + 2.12,
      pz = pole[2] + 0.02,
      a = 0.5 + 0.3 * sin(t * 0.4);
    for (let i = 0; i < tail.length; i++) {
      a += 0.28 * sin(t * 3.1 - i * 1.1);
      const b = -0.12 - 0.1 * i + 0.12 * sin(t * 2.3 - i);
      tail[i].position.set(px, py, pz);
      tail[i].rotation.set(0, a, b, 'YXZ');
      px += cos(a) * cos(b) * 0.42;
      pz -= sin(a) * cos(b) * 0.42;
      py += sin(b) * 0.42;
    }
  });
  L.climb('anatolia.peak', { at: PEAK.at, r: PEAK.r, act: () => L.play('wings', PEAK.at, 20, 1.4) });
}
/** gates as one hangs them up for riders: two poles, a cord with wool between them, a horseshoe in the middle */
function run(L) {
  const c = L.course('anatolia.run', {
    ...RUN,
    words: 'Race to the garden',
    goal: 'Follow the horseshoes downhill',
    tips: [
      'Sprint through the terrace horseshoes',
      'Follow the rugs to the long stair',
      'Run down the steps toward the balloon',
      'Turn left at the balloon',
      'Cut left through the arch to the bowl',
      'Turn right past the bowl',
      'Drop over the blue tiles or take the stairs',
      'Race along the pigeon houses',
      'Follow the vines toward the potter',
      'Finish between the flowers and the garden wall',
    ],
    pass(i, gate) {
      if (gate) gate.visible = false;
    },
    draw(o, i) {
      const w = 0.95,
        h = 2.72;
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) o.rod([s * w, (k * h) / 5, 0], [s * w, ((k + 1) * h) / 5, 0], 0.054, W(k % 2 ? C.lime : i === 6 ? C.teal : C.madder, { seg: 6 })); // prettier-ignore
        o.ball([s * w, h + 0.04, 0], 0.065, W(C.saffron, { seg: 7, rings: 5 }));
      }
      const at = (t) => [(t * 2 - 1) * w, h - 0.05 - 0.26 * 4 * t * (1 - t), 0];
      for (let k = 0; k < 8; k++) o.rod(at(k / 8), at((k + 1) / 8), 0.012, W(C.wood, { seg: 4 }));
      for (const k of [1, 2, 3, 5, 6, 7]) {
        const [x, y] = at(k / 8);
        o.lathe(
          [x, y - 0.27, 0],
          [
            [0.05, 0],
            [0.032, 0.14],
            [0.04, 0.2],
            [0.001, 0.26],
          ],
          W(YARN[(k + i) % 5], { seg: 7 }),
        );
      }
      // A dark felt pennant keeps the gold horseshoe legible against the bright sky and the balloon.
      o.poly([[-0.34, h - 0.27, 0], [0.34, h - 0.27, 0], [0.34, h - 0.81, 0], [0, h - 0.96, 0], [-0.34, h - 0.81, 0]], T(i === 6 ? C.teal : C.iron, { two: 1 }));
      const R = 0.19,
        P = Array.from({ length: 11 }, (_, k) => { const a = -0.55 + (k / 10) * (PI + 1.1); return [cos(a) * R, h - 0.52 + sin(a) * R * 1.12, 0]; }); // prettier-ignore
      for (const sign of [-1, 1]) o.tube(P.map(([x, y]) => [x, y - 0.09, sign * 0.054]), 0.043, { m: 'glow', c: '#ffd05b', s: null, seg: 6 });
    },
  });
  // the first two say what this is. The others come out when somebody runs
  for (const [i, q] of c.gates.entries()) if (q.g) {
    still(q.g);
    L.each(() => {
      const e = L.eye;
      q.g.visible = c.state === 'set' || c.state === 'run' ? i >= c.i && i < c.i + 3 :
        i < 2 && e.y > Y.c && hypot(e.x + 9, e.z - 10.6) < 16;
    });
  }
}
/** balls of wool that have rolled away. At the loom one sees how far the carpet is: a row for each */
function wool(L, near) {
  L.gather('anatolia.kilim', {
    at: WOOLS,
    r: 0.95,
    draw(o, i) {
      const c = YARN[i],
        r = 0.2;
      o.ball([0, r, 0], r, W(c, { seg: 14, rings: 10 }));
      // turns of the thread, every which way, and its end that shows where it came from
      for (let k = 0; k < 6; k++) { const a = k * 1.1, b = k * 0.7 + 0.4; o.tube(Array.from({ length: 13 }, (_, j) => { const t = (j / 12) * 2 * PI, x = cos(t), y = sin(t) * cos(b), z = sin(t) * sin(b); return [(x * cos(a) + z * sin(a)) * r * 1.015, r + y * r * 1.015, (z * cos(a) - x * sin(a)) * r * 1.015]; }), 0.012, W(tone(c, k % 2 ? 0.22 : -0.18), { seg: 4 })); } // prettier-ignore
      o.tube([[0.16, 0.06, 0.08], [0.32, 0.014, 0.12], [0.5, 0.014, -0.04], [0.72, 0.014, 0.08], [0.95, 0.014, -0.02]], 0.012, W(c, { seg: 4 })); // prettier-ignore
    },
    got: () => rows(),
  });
  const R = YARN.map((c, i) => {
      const g = L.put((o) => {
        for (const s of [0, PI]) o.in(0, 0, 0.03, s, (q) => {
          const y = 1.0 + i * 0.1;
          q.poly([[-0.74, y, 0.02], [0.74, y, 0.02], [0.74, y + 0.1, 0.02], [-0.74, y + 0.1, 0.02]], T(c));
          for (let k = 0; k < 7; k++) { const x = -0.63 + k * 0.21; q.poly([[x - 0.06, y + 0.05, 0.025], [x, y + 0.015, 0.025], [x + 0.06, y + 0.05, 0.025], [x, y + 0.085, 0.025]], { m: 'mark', c: k % 2 ? C.cream : YARN[(i + 2) % 5], s: null }); } // prettier-ignore
        });
      }, [-10.3, Y.c, 13.35], PI - 0.12); // prettier-ignore
      (still(g), near(g, 24));
      return g;
    }),
    seen = R.map((g) => g.children.map((m) => m)); // near() owns g.visible, this owns what hangs in it
  function rows() {
    const bits = L.secrets.store.bits('anatolia.kilim');
    seen?.forEach((l, i) => l.forEach((m) => (m.visible = !!(bits & (1 << i)))));
  }
  rows();
}
/** a red tulip in a clay pot, in the basket that hangs over the garden */
function tulip(L) {
  const [x, y, z] = TULIP.at,
    g = L.put(
      (o) => {
        o.lathe(
          [0, -0.46, 0],
          [
            [0.13, 0],
            [0.19, 0.2],
            [0.21, 0.24],
            [0.18, 0.25],
            [0, 0.21, '#6b3a34'],
          ],
          W('#c4623e', { seg: 12 }),
        );
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; o.poly([[sin(a) * 0.195, -0.3, cos(a) * 0.195], [sin(a + 0.3) * 0.198, -0.34, cos(a + 0.3) * 0.198], [sin(a + 0.6) * 0.2, -0.3, cos(a + 0.6) * 0.2], [sin(a + 0.3) * 0.2, -0.26, cos(a + 0.3) * 0.2]], T('#fff1d6', { two: 1 })); } // prettier-ignore
        o.tube(
          [
            [0, -0.25, 0],
            [0.02, 0.0, 0.01],
            [0, 0.26, 0],
          ],
          0.017,
          T('#6fa04a', { seg: 6 }),
        );
        for (const [a, k] of [[0.4, 1], [2.6, 0.85], [4.6, 0.95]]) o.poly([[0, -0.24, 0], [sin(a) * 0.1 - cos(a) * 0.045, 0.0, cos(a) * 0.1 + sin(a) * 0.045], [sin(a) * 0.24 * k, 0.2 * k, cos(a) * 0.24 * k], [sin(a) * 0.1 + cos(a) * 0.045, -0.02, cos(a) * 0.1 - sin(a) * 0.045]], T(a > 3 ? '#8fbb5c' : '#7fae4e', { two: 1 })); // prettier-ignore
        // six petals, long and pointed, as they were painted on tiles here
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.2, s = sin(a), c = cos(a), P = (r, h, d) => [s * r + c * d, h, c * r - s * d]; o.poly([P(0.01, 0.25, 0), P(0.085, 0.31, 0.06), P(0.075, 0.42, 0.045), P(0.055, 0.55, 0), P(0.075, 0.42, -0.045), P(0.085, 0.31, -0.06)], T(i % 2 ? '#d8263c' : '#f0485a', { two: 1 })); } // prettier-ignore
        o.ball([0, 0.33, 0], 0.045, T(C.saffron, { seg: 7, rings: 5 }));
      },
      [x, y, z],
    ),
    s = { a: 0, v: 0 };
  still(g);
  L.find('anatolia.tulip', {
    at: TULIP.at,
    r: TULIP.r,
    words: 'Smell the tulip',
    act: () => ((s.v = 2.2), L.play('leaves', TULIP.at, 9, 1)),
  });
  L.each((dt, t) => (g.rotation.z = L.swing(s, dt, 30, 1.1) + 0.03 * sin(t * 1.2)));
}
/** a white dove who has found the quietest hole of all. Look in, and she comes out to see who it is */
function dove(L, near) {
  const [x, y, z] = DOVE.at,
    g = L.put((o) => {
      whole(o, lump([0, 0.095, 0], [0.108, 0.092, 0.14], 0.95), '#fff8ee', 16, 11);
      soft(o, [[0, 0.11, -0.1], [0, 0.1, -0.2], [0, 0.11, -0.27]], [0.05, 0.03], '#efe4dc', 7, 6);
      for (const s of [-1, 1]) soft(o, [[s * 0.075, 0.13, 0.04], [s * 0.09, 0.11, -0.06], [s * 0.05, 0.11, -0.2]], [0.045, 0.018], '#f4e9e2', 7, 7);
    }, [x, y, z], -PI / 2), // prettier-ignore
    head = L.put((o) => {
      const H = lump([0, 0.05, 0.02], [0.06, 0.058, 0.06], 0.95);
      soft(
        o,
        [
          [0, -0.05, -0.03],
          [0, -0.01, -0.01],
          [0, 0.04, 0.01],
        ],
        [0.082, 0.05],
        '#fff8ee',
        9,
        7,
      );
      whole(o, H, '#fffdf6', 14, 10);
      o.lathe(
        [0, 0.043, 0.07],
        [
          [0.014, 0],
          [0.001, 0.03],
        ],
        T('#e8909a', { seg: 6, tilt: [PI / 2, 0, 0] }),
      );
      for (const s of [-1, 1]) patch(o, H, s * 0.72, 1.36, 0.23, 0.25, '#2b2547', 0.002), patch(o, H, s * 0.72 - 0.08, 1.26, 0.08, 0.09, '#ffffff', 0.004); // prettier-ignore
    });
  g.add(head);
  (still(g), near(g, 12));
  let out = 0,
    k = 0;
  L.find('anatolia.dove', {
    at: DOVE.at,
    r: DOVE.r,
    words: 'Look inside',
    act: () => ((out = 6), L.play('coo', DOVE.at, 10, 1.6)),
  });
  L.each((dt, t) => {
    out = max(0, out - dt);
    k += ((out > 0 ? 1 : 0) - k) * (1 - exp(-dt * 4));
    const e = L.me(),
      a = e ? atan2(e.x - x, e.z - z) + PI / 2 : 0,
      turn = max(-0.8, min(0.8, atan2(sin(a), cos(a))));
    // she sits back in the dark, only her head at the light. Then she steps out on the board
    g.position.set(x + 0.1 - 0.16 * k, y + 0.012 * k * Math.abs(sin(t * 7)), z);
    head.position.set(0, 0.15 + 0.03 * k, 0.07 + 0.012 * max(0, sin(t * 5)) * k);
    head.rotation.set(0, turn * (0.4 + 0.6 * k), 0.12 * sin(t * 1.7) * k);
  });
}
/** what she was turning stands on the wheel while she is at the bowl. While she works, the clay comes with her hands (folk/doings-held.js) */
function clay(L) {
  const at = [(POT.x0 + POT.x1) / 2 + 0.3, Y.g + 0.6, -7.75],
    pot = still(L.put((o) => {
      o.lathe([0, 0, 0], [[0.056, 0], [0.066, 0.04], [0.062, 0.11], [0.05, 0.17], [0.06, 0.215, '#dd8a68'], [0.044, 0.208, '#8a4a40'], [0, 0.15, '#8a4a40']], { m: 'prop', c: '#c9704e', s: null, seg: 16 });
    }, at)); // prettier-ignore
  L.each(() => {
    const e = L.me(),
      p = L.app?.screen?.folk?.of?.('anatolia-riplord');
    pot.visible = p?.what !== 'potter' && (!e || hypot(e.x - at[0], e.z - at[2]) < 19);
  });
}
