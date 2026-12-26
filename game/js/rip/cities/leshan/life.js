// What moves and answers under the Buddha: the river, the animals, what somebody has left behind the pagoda, and the six secrets.
// Nothing here happens with the Buddha itself. One can climb it (buddha.js, WAY); on the top of its head there is wind, and the bell of the temple answers.
import { whole, lump, soft, patch } from '../kit/pets.js';
import { some, real, steady, SOUNDS } from '../kit/sound.js';
import { has } from '../../fx/bank.js';
import { C } from './look.js';
import { tone } from './bits.js';
import { bloom, pad } from './grow.js';
import { tea } from './tea.js';
import { Y, TURN, TEA, HALL, TREE, POND, HIDE, BRIDGE, CLIMB, RUN, BELLS, POUR, LOTUS, JADE, GALLERY, bridgeY } from './plan.js';
const { sin, cos, PI, min, max, hypot, exp } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  F = Y.q + 0.164,
  /** the five notes one can play here, each bell its own */
  NOTES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const still = (g) => (g.traverse((m) => m.isMesh && (m.castShadow = false)), g);
export function life(L, water) {
  /** things far away are not drawn: nobody can see a cat of ten dots */
  const near = (o, r, x = o.position.x, z = o.position.z) => {
    L.each(() => {
      const e = L.me();
      o.visible = !e || hypot(e.x - x, e.z - z) < (o.visible ? r + 1 : r);
    });
    return o;
  };
  L.group.add(water.root);
  L.done.push(() => water.drop());
  // ---- the river: rings round whoever stands in it, and one step in every so often is a splash
  let wade = 0,
    step = 0;
  L.each((dt) => {
    water.tick(dt);
    const e = L.app?.screen?.me,
      on = e && e.y < -0.12;
    wade += ((on ? 1 : 0) - wade) * (1 - exp(-dt * 6));
    if (e) water.me(e.x, e.z, wade);
    if (on && (step -= dt) < 0) (step = some(0.7, 1.3)), L.play('splash', [e.x, 0, e.z], 9, 0.4);
  });
  sounds(L);
  top(L);
  animals(L, near);
  macaque(L, near);
  // ---- six secrets
  L.climb('leshan.path', { at: CLIMB.at, r: CLIMB.r, act: () => L.play('wings', [CLIMB.at[0] + 2, CLIMB.at[1] + 2, CLIMB.at[2]], 20, 1.4) });
  run(L);
  bells(L, near);
  lotus(L, near);
  jade(L, near);
  L.game('leshan.tea', { at: POUR.at, r: POUR.r, words: 'Pour some tea', start: (api) => tea(L, api) });
}
function sounds(L) {
  L.hear(
    [
      ...[[-14, 16.5], [0, 16.5], [22, 11], [30, 14], [43, 13.5], [54, 19]].map(([x, z], i, all) => ({ kind: 'river', at: [x, 0, z], to: [(all[i + 1] || all[i])[0], 0, (all[i + 1] || all[i])[1]], r: 14, vol: 0.6 })), // prettier-ignore
      ...[[30, 2], [30, -10]].map(([x, z]) => ({ kind: 'stream', at: [x, 0, z], r: 9 })),
      { kind: 'cups', at: [TEA.at[0], F + 0.8, TEA.at[2]], r: 9 },
      { kind: 'kettle', at: [TEA.at[0] - 3.7, F + 1.2, TEA.at[2] - 5], r: 8 },
      { kind: 'thrush', at: [12, 12, 10], r: 40 },
      { kind: 'thrush', at: [18, Y.t + 8, -23], r: 26 },
      { kind: 'chirp', at: [40, 6, -9], r: 20 },
      { kind: 'leaves', at: [TREE.x, Y.c + 6, TREE.z], r: 14 },
      // the higher one climbs, the more wind there is
      { kind: 'gust', at: [0, 41, -5], r: 16 },
      { kind: 'bamboo', at: [18, Y.t + 5, -23], r: 15 },
      { kind: 'temple', at: [HALL.at[0], Y.c + 3, HALL.at[2]], r: 90 },
      { kind: 'creak', at: [48, 0.6, 19.5], r: 9 },
      { kind: 'hammer', at: [58, 1.5, -2], r: 16 },
    ],
    MAKE,
  );
}
/** heard until the finished ones are there */
const OLD = {
    stream: { wait: [0.4, 0.55], play: (k) => k.sample('water', 0.1, some(1.25, 1.55)) },
    kettle: { wait: [5, 13], play: (k) => k.sample('fry', 0.05, some(1.4, 1.7)) },
    // two or three notes that answer each other
    thrush: { wait: [4, 11], play: (k) => { const a = some(0.72, 0.86); k.sample('bird', 0.13, a), k.sample('bird', 0.11, a * 1.33, 0.32), k.sample('bird', 0.09, a * 1.12, 0.7); } }, // prettier-ignore
    bamboo: { wait: [3, 9], play: (k) => (k.sample('leaves', 0.1, some(0.7, 0.85)), k.sample('knock', 0.03, some(0.8, 1.1), some(0.3, 0.8))) },
    temple: { wait: [55, 110], play: (k) => (k.sample('bell', 0.34, 0.3), k.sample('bell', 0.12, 0.6, 0.02)) },
    gust: { wait: [1.6, 3.4], play: (k) => k.sample('wind', 0.2, some(0.6, 0.8)) },
    creak: { wait: [5, 12], play: (k) => k.sample('creak', 0.06, some(0.6, 0.8)) },
    hammer: { wait: [7, 18], play: (k) => { for (let i = 0; i < 3; i++) k.sample('wood', 0.05, 1.1, i * 0.34); } }, // prettier-ignore
    pour: { play: (k) => k.sample('water', 0.13, some(1.7, 2.1)) },
    ...Object.fromEntries(NOTES.map((n, i) => [`note${i}`, { play: (k) => (k.sample('bell', 0.24, 1.5 * n), k.sample('chime', 0.05, n, 0.01)) }])),
  },
  MAKE = {
    river: steady('leshan/river', -34, SOUNDS.water),
    stream: steady('leshan/stream', -36, OLD.stream),
    gust: steady('leshan/top-wind', -33, OLD.gust),
    kettle: steady('leshan/kettle', -40, OLD.kettle),
    thrush: real('leshan/thrush', -32, OLD.thrush, { wait: [6, 16] }),
    bamboo: real('leshan/bamboo', -35, OLD.bamboo, { wait: [4, 11] }),
    temple: real('leshan/temple-bell', -29, OLD.temple, { wait: [70, 140], wide: 0 }),
    creak: real('leshan/boat-creak', -35, OLD.creak),
    hammer: real('leshan/far-hammer', -35, OLD.hammer, { wait: [9, 22] }),
    // the note rises as the cup fills: it begins where the cup is
    pour: { play: (k, full = 0) => (has('leshan/tea-pour') ? k.sample('leshan/tea-pour', 0.035, 1, 0, Infinity, full * 0.9) : OLD.pour.play(k)) }, // prettier-ignore
    miss: real('leshan/tea-miss', -32, SOUNDS.splash),
    ...Object.fromEntries(NOTES.map((n, i) => [`note${i}`, real('leshan/chime-' + (i + 1), -27, OLD[`note${i}`], { wide: 0 })])),
  };
/** on top of its head: once somebody gets there a gust comes up the valley and the bell of the temple is struck. Not again before they have climbed down */
function top(L) {
  let on = false;
  L.each(() => {
    const e = L.me();
    if (!e) return;
    if (!on && e.y > 40 && hypot(e.x, e.z + 7.6) < 2.6) (on = true), L.play('gust', [0, 41, -6], 30, 1.5), L.play('temple', [HALL.at[0], Y.c + 3, HALL.at[2]], 90, 1.2);
    else if (e.y < 33) on = false;
  });
}
function animals(L, near) {
  const pet = (kind, words, sound, d, r) => {
    const a = L[kind](d);
    still(a.m), near(a.m, r);
    L.touch(`${kind} ${d.at[0]}`, words, [d.at[0], d.at[1] + 0.25, d.at[2]], 1.2, () => ((a.happy = 3), L.play(sound, d.at, 8, 1)));
  };
  pet('cat', 'Stroke the cat', 'purr', { at: [43.4, Y.q, 1.2], yaw: 0.9, c: '#f0a04c', c2: '#fff4e2', dark: '#c9713a', loaf: 1 }, 20);
  pet('cat', 'Stroke the cat', 'purr', { at: [-3.6, Y.c, -27.2], yaw: 0.5, c: '#fff4e2', c2: '#ffffff', dark: '#5a5068' }, 18);
  pet('dog', 'Stroke the dog', 'pant', { at: [57.3, Y.q, 3.9], yaw: -1.2, c: '#d99a56', c2: '#fff1da', c3: '#7a4a38', lie: 1, k: 0.95 }, 24);
  const birds = (d) => L.flock({ sound: 'wings', ...d });
  // sparrows where somebody has swept up rice, doves before the temple, and two egrets that fish in the shallows
  birds({ at: [54.6, 9.2], y: Y.q, r: 1.0, n: 7, k: 0.62, c: '#a9744e', head: '#7a4a3c', neck: '#c99a72', beak: '#4a3540', tips: '#5a3a3c', perch: [[46, Y.q + 3.9, -0.4, 5, 0.1]] }); // prettier-ignore
  birds({ at: [3.2, -21.8], y: Y.c, r: 1.3, n: 7, perch: [[0, Y.c + 0.9, -18.9, 8, 0.1]] });
  birds({ at: [33.0, 14.6], y: Y.bed + 0.3, r: 1.2, n: 2, k: 2.0, shy: 4.5, c: '#fff8ec', head: '#fffdf4', neck: '#fffdf4', beak: '#e8b03a', tips: '#fff1dc', perch: [[27, 0.55, 12.2, 1.2, 0.8]] }); // prettier-ignore
  L.sky({ n: 5, r: 26, y: 24, at: [18, 26], c: '#fffaf0', size: 1.5, speed: 0.07 });
}
/** somebody small behind the basket. One sees two ears and a hand; come close, and it stands up and offers you one */
function macaque(L, near) {
  const fur = '#a87c58', light = '#e6c49a', face = '#f0968c', dark = '#5a3a3c', // prettier-ignore
    B = [HIDE.x + 0.36, Y.t, HIDE.z - 0.42],
    yaw = Math.atan2(HIDE.x - B[0], HIDE.z - B[2]) - 0.25,
    body = L.put((o) => {
      whole(o, lump([0, 0.21, 0], [0.16, 0.2, 0.145], 0.95), fur, 18, 12);
      patch(o, lump([0, 0.21, 0], [0.16, 0.2, 0.145], 0.95), 0, 1.5, 0.75, 0.75, light);
      for (const s of [-1, 1]) {
        soft(o, [[s * 0.1, 0.12, 0.02], [s * 0.19, 0.17, 0.13], [s * 0.15, 0.03, 0.2]], [0.058, 0.042], fur, 9, 9); // prettier-ignore
        whole(o, lump([s * 0.15, 0.022, 0.235], [0.035, 0.022, 0.06], 0.9), face, 10, 7);
      }
      soft(o, [[0.12, 0.3, 0.02], [0.2, 0.22, 0.1], [0.13, 0.2, 0.2]], [0.045, 0.034], fur, 9, 9); // prettier-ignore
      whole(o, lump([0.12, 0.2, 0.215], [0.028, 0.026, 0.03], 0.9), dark, 9, 7);
      soft(o, [[0, 0.09, -0.12], [0.02, 0.06, -0.24], [0.07, 0.1, -0.27]], [0.03, 0.02], tone(fur, -0.12), 8, 8); // prettier-ignore
    }, B, yaw),
    arm = L.put((o) => {
      soft(o, [[0, 0, 0], [-0.05, -0.07, 0.09], [-0.01, -0.03, 0.21]], [0.045, 0.034], fur, 9, 9); // prettier-ignore
      whole(o, lump([0, -0.02, 0.235], [0.03, 0.026, 0.034], 0.9), dark, 9, 7);
      o.ball([0, 0.028, 0.25], 0.042, W('#f0a53c', { seg: 9, rings: 7 }));
      o.rod([0, 0.06, 0.25], [0.006, 0.085, 0.25], 0.006, W(C.fern, { seg: 5 }));
    }),
    head = L.put((o) => {
      const H = lump([0, 0.1, 0], [0.135, 0.125, 0.12], 0.92);
      whole(o, H, fur, 20, 13);
      for (const s of [-1, 1]) {
        whole(o, lump([s * 0.135, 0.1, -0.01], [0.034, 0.045, 0.02], 0.9), fur, 10, 8);
        whole(o, lump([s * 0.137, 0.1, 0.006], [0.022, 0.032, 0.014], 0.9), face, 9, 7);
      }
      // a bare pink face, fair cheeks round it, friendly round eyes
      patch(o, H, 0, 1.62, 0.86, 0.66, light, 0.002);
      patch(o, H, 0, 1.6, 0.62, 0.5, face, 0.005);
      whole(o, lump([0, 0.066, 0.112], [0.068, 0.042, 0.03], 0.95), '#ffd0c0', 14, 10);
      for (const s of [-1, 1]) {
        patch(o, H, s * 0.31, 1.38, 0.135, 0.15, '#2b2547', 0.008);
        patch(o, H, s * 0.31 - 0.045, 1.31, 0.045, 0.05, '#ffffff', 0.0105);
        o.ball([s * 0.014, 0.084, 0.139], 0.0055, W(dark, { seg: 6, rings: 4 }));
      }
      soft(o, [[-0.04, 0.062, 0.135], [0, 0.047, 0.142], [0.04, 0.062, 0.135]], [0.0045, 0.0045], dark, 5, 9); // prettier-ignore
      for (const a of [-0.35, 0, 0.35]) soft(o, [[a * 0.09, 0.21, 0.02], [a * 0.16, 0.25, 0.0]], [0.026, 0.008], tone(fur, -0.1), 7, 6); // prettier-ignore
    });
  body.add(arm, head);
  arm.position.set(-0.12, 0.31, 0.03);
  still(body);
  near(body, 14);
  let out = 0, up = 0, turn = 0; // prettier-ignore
  L.hide(() => ((out = 8), L.play('leaves', B, 9, 1)));
  L.each((dt, t) => {
    out = max(0, out - dt);
    const e = L.me(),
      d = e ? hypot(e.x - B[0], e.z - B[2]) : 99,
      on = out > 0;
    up += ((on ? 1 : d < 2.6 ? 0.45 : 0) - up) * (1 - exp(-dt * 5));
    body.position.y = B[1] - 0.12 + 0.2 * up;
    head.position.set(0, 0.36 + 0.02 * up, 0.03);
    const y = e && d < 6 ? Math.atan2(e.x - B[0], e.z - B[2]) - yaw : 0.5 * sin(t * 0.6);
    turn += (max(-0.9, min(0.9, Math.atan2(sin(y), cos(y)))) - turn) * (1 - exp(-dt * 5));
    head.rotation.set(0.05 * sin(t * 1.1) - 0.1 * up, turn, on ? 0.16 * sin(t * 3) : 0.04 * sin(t * 0.8), 'YXZ');
    // eats; when you have found it, it holds the best one out to you
    arm.rotation.set(on ? -0.35 + 0.08 * sin(t * 4) : -0.95 + 0.2 * max(0, sin(t * 2.6)), on ? 0 : -0.25, 0); // the hand stays beside the face
  });
}
/** Nine Turns: young bamboo bent to an arch on every landing, with a red tassel */
function run(L) {
  const n = RUN.gates.length,
    c = L.course('leshan.run', {
      ...RUN,
      r: 1.2,
      words: 'Race the Nine Turns',
      goal: 'Run through the arches to the river',
      controls: {
        keys: 'WASD to move · Shift to sprint',
        pad: 'Left stick to move · ZL to sprint',
        touch: 'Drag to move · Farther to sprint',
      },
      tips: [
        'Move down through the first arch',
        ...Array.from({ length: TURN.n - 1 }, (_, i) => (i % 2 ? 'Left' : 'Right') + ' along the steps, then down'),
        'Right to the last landing · down to the river',
        'Cut down-right to the river rail',
        'Turn up-right past the stone lamp',
        'Down-right past the bench',
        'Sprint up-right to finish',
      ],
      draw(o, i) {
        const w = i < n - 2 ? 0.75 : 1.05,
          h = i < n - 2 ? 1.95 : 2.15,
          P = Array.from({ length: 13 }, (_, k) => { const a = PI - (k / 12) * PI; return [cos(a) * w, h + sin(a) * 0.42, 0]; }); // prettier-ignore
        for (const s of [-1, 1]) for (let k = 0; k < 4; k++) o.rod([s * w, (k * h) / 4, 0], [s * w, ((k + 1) * h) / 4 - 0.02, 0], 0.05, W(k % 2 ? C.gold2 : C.red, { seg: 7 })); // prettier-ignore
        o.tube(P, 0.022, W(tone(C.bamboo2, 0.06), { seg: 6 }));
        for (const [x, k] of [[-0.34, 0.8], [0, 1], [0.34, 0.8]]) { // prettier-ignore
          const y = h + 0.42 * Math.sqrt(1 - x * x);
          o.rod([x * w, y, 0], [x * w, y - 0.16 * k, 0], 0.007, W(C.gold2, { seg: 4 }));
          o.lathe([x * w, y - 0.44 * k, 0], [[0.045 * k, 0], [0.03 * k, 0.2 * k], [0.035 * k, 0.25 * k], [0.001, 0.29 * k]], W(C.red, { seg: 8 }));
        }
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const y = h - 0.1 - k * 0.3; o.poly([[s * w, y, 0], [s * (w + 0.12), y + 0.1, 0.06], [s * (w + 0.3), y + 0.03, 0.1], [s * (w + 0.13), y + 0.03, 0.02]], { m: 'thin', c: k % 2 ? C.leaf2 : C.leaf, s: null, two: 1 }); } // prettier-ignore
      },
    });
  for (const q of c.gates) if (q.g) still(q.g);
  // See both ends of the steps at once. Left, right and down stay the same through all nine hairpins.
  const eye = {}, look = {}, mid = (TURN.xa + TURN.xb) / 2;
  let shot, hands;
  L.each((dt) => {
    const active = c.state === 'set' || c.state === 'run', screen = L.secrets.screen;
    for (let i = 0; i < n; i++) {
      const g = c.gates[i].g;
      if (g) g.visible = active ? i >= c.i && i < c.i + 2 : i === 0 && L.eye.y > Y.t - 6;
    }
    if (!active || !screen) {
      if (shot) {
        shot.end(0.22);
        if (hands.view === hands.catcher && !hands.game) hands.view = hands.mine;
        shot = null;
      }
      return;
    }
    const { me, view } = screen;
    if (!shot?.alive) {
      hands = screen.parts.hands;
      hands.view = hands.catcher;
      shot = view.rig.request({ from: () => eye, look: () => look, fov: 51, blend: 0.28, maxTime: 1e6, priority: 4 });
    }
    const k = c.state === 'set' || !eye.y ? 1 : 1 - exp(-dt * 10),
      x = max(mid + (me.x - mid) * 0.15, me.x - 4.2),
      y = me.y + 0.8;
    look.x = k === 1 ? x : look.x + (x - look.x) * k;
    look.y = k === 1 ? y : look.y + (y - look.y) * k;
    look.z = me.z + 2.5;
    eye.x = look.x;
    eye.y = look.y + 5.9;
    eye.z = look.z + 6.8;
  });
}
/** five bells of bronze, each on its own post, with a cord to pull. Each has its note, and one can play them for ever */
function bells(L, near) {
  const S = [],
    make = (i) => {
      const [x, y, z, yaw] = BELLS[i],
        k = 0.8 + i * 0.13,
        floor = i === 0 ? bridgeY(x) - y : i === 1 ? GALLERY.y - y : -1.2,
        g = L.put((o) => {
          // the post stands beside you, not before you
          o.rod([-0.42, floor, 0], [-0.42, 1.14, 0], 0.045, W(C.post, { seg: 7 }));
          o.rod([-0.52, 1.02, 0], [0.12, 1.1, 0], 0.03, W(C.post2, { seg: 6 }));
          o.lathe([-0.42, 1.14, 0], [[0.075, 0], [0.06, 0.05], [0.001, 0.12]], W(C.tile, { seg: 7 }));
          o.lathe([-0.42, floor, 0], [[0.1, 0], [0.09, 0.12], [0.05, 0.14]], W(C.step2, { seg: 7 }));
        }, [x, y, z], yaw),
        b = L.put((o) => {
          const m = { m: 'metal', s: null, seg: 14 };
          o.lathe([0, -0.34 * k, 0], [[0.125 * k, 0], [0.128 * k, 0.03 * k], [0.1 * k, 0.1 * k], [0.088 * k, 0.24 * k], [0.05 * k, 0.29 * k], [0.001, 0.3 * k]], { ...m, c: i % 2 ? '#a8894a' : '#8f8a4e', two: 1 }); // prettier-ignore
          o.lathe([0, -0.34 * k, 0], [[0.098 * k, 0.13 * k], [0.099 * k, 0.15 * k]], { ...m, c: C.brass });
          o.rod([0, -0.06 * k, 0], [0, 0.02, 0], 0.012, { ...m, c: C.brass, seg: 6 });
          o.tube([[0, -0.3 * k, 0], [0.012, -0.62, 0], [-0.008, -0.86, 0], [0, -1.02, 0]], 0.009, W(C.red, { seg: 5 })); // prettier-ignore
          o.lathe([0, -1.2, 0], [[0.04, 0], [0.026, 0.14], [0.03, 0.19], [0.001, 0.22]], W(C.red, { seg: 8 }));
        }, [0, 1.08, 0]),
        s = (S[i] = { a: 0, v: 0 });
      g.add(b);
      still(g);
      near(g, 26, x, z);
      L.each((dt) => (b.rotation.x = L.swing(s, dt, 46, 0.9)));
      return g;
    },
    ring = (i) => ((S[i].v = 4.2), L.play(`note${i}`, BELLS[i], 26, 1));
  L.gather('leshan.clouds', {
    at: BELLS,
    r: 1.0,
    keep: true,
    words: 'Ring',
    node: make,
    got(i, g, now) {
      if (now) ring(i);
      L.touch(`ring ${i}`, 'Ring', BELLS[i].slice(0, 3), 1.3, () => ring(i));
    },
  });
}
/** a bud among the leaves of the pond. Whoever stands quite still beside it for a while sees it open */
function lotus(L, near) {
  const [x, y, z] = LOTUS.at,
    bud = L.put((o) => bloom(o, 0, 0, 0, 0.34, 1, '#ff9fbd'), [x, y + 0.42, z]),
    stem = L.put((o) => {
      o.rod([0, -0.2, 0], [0, 0.44, 0], 0.017, { m: 'thin', c: C.fern, s: null, seg: 5 });
      pad(o, -0.42, -0.02, 0.16, 0.3, 0, 1, C.leaf), pad(o, 0.36, -0.02, 0.3, 0.26, 0, 3, C.fern);
    }, [x, y, z]),
    touch = L.find('leshan.lotus', { at: LOTUS.at, r: LOTUS.r, words: 'Look at the flower', act: () => L.play('note2', LOTUS.at, 12, 0.5) });
  still(bud), still(stem), near(stem, 24), near(bud, 24);
  touch.r = 0;
  let quiet = 0, open = 0, ox = 0, oz = 0; // prettier-ignore
  L.each((dt, t) => {
    const e = L.me(),
      here = e && hypot(e.x - x, e.z - z) < LOTUS.r && Math.abs(e.y - Y.c) < 1.2,
      moves = e && hypot(e.x - ox, e.z - oz) > 0.012;
    if (e) (ox = e.x), (oz = e.z);
    quiet = here ? (moves && open < 0.5 ? 0 : quiet + dt) : max(0, quiet - dt * 0.5);
    const to = quiet > LOTUS.still ? 1 : min(0.12, quiet * 0.04);
    open += (to - open) * (1 - exp(-dt * (to > open ? 1.1 : 0.4)));
    touch.r = open > 0.6 ? LOTUS.r : 0;
    const w = 0.3 + 0.7 * open;
    bud.scale.set(w, 1.2 - 0.2 * open, w);
    bud.rotation.set(0.04 * sin(t * 0.9), 0, 0.05 * sin(t * 0.7));
  });
}
/** a stone in the shallows under a coat of mud. Rub it, and the river takes the mud away */
function jade(L, near) {
  const at = [JADE.at[0], JADE.at[1] + 0.52, JADE.at[2]],
    S = lump([0, 0, 0], [0.25, 0.17, 0.2], 0.86),
    stone = L.put((o) => {
      whole(o, S, C.jade, 20, 13);
      patch(o, S, 0.5, 0.7, 0.5, 0.3, '#7fd0a8', 0.003, 0.4), patch(o, S, -1.7, 0.95, 0.4, 0.22, '#8fdcb4', 0.003, -0.3), patch(o, S, 2.6, 0.8, 0.5, 0.2, '#2c7c66', 0.003, 0.5); // prettier-ignore
      patch(o, S, 0.35, 0.5, 0.14, 0.08, '#e6fff0', 0.005, 0.4);
    }, at, 0.5),
    M = lump([0, 0, 0], [0.262, 0.178, 0.212], 0.84),
    mud = L.put((o) => (whole(o, M, '#8a6a5c', 18, 12), patch(o, M, 0.6, 0.8, 0.6, 0.3, '#a07c68', 0.003, 0.3), patch(o, M, 2.4, 1.0, 0.5, 0.3, '#74564e', 0.003)), at, 0.5), // prettier-ignore
    bed = L.put((o) => { for (const [x, y, z, r, c] of [[-0.36, -0.2, 0.1, 0.2, '#a5675a'], [0.34, -0.22, -0.16, 0.24, '#8f5a55'], [0.1, -0.24, 0.34, 0.2, '#b57a66']]) whole(o, lump([x, y, z], [r * 1.2, r * 0.8, r], 0.8), c, 11, 8); }, at); // prettier-ignore
  for (const g of [stone, mud, bed]) still(g), near(g, 22);
  let clean = L.store?.has?.('leshan.stone') ? 1 : 0, to = clean; // prettier-ignore
  L.find('leshan.stone', { at, r: JADE.r, words: 'Rub it clean', act: () => ((to = 1), L.play('splash', at, 9, 1)) });
  L.each((dt, t) => {
    clean += (to - clean) * (1 - exp(-dt * 3.2));
    mud.position.y = at[1] - 0.2 * clean;
    mud.scale.setScalar(max(0.01, 1 - 0.55 * clean));
    if (clean > 0.97) mud.visible = false;
    stone.rotation.z = 0.02 * sin(t * 1.3);
  });
}
