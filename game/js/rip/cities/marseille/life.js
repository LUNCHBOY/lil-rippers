// What moves and answers at the old port: the water, the mirror roof, the ferry, gulls and the cats of the harbour, the cicada, and the six secrets.
import { egg } from './egg.js';
import { flat, floorOn, disc, tone } from '../kit/draw.js';
import { some, real, steady } from '../kit/sound.js';
import { UP, FORT, SEA, SHIP, FERRY, PLANES, HIDE, FOUNTAIN, PITCH, ROOF, wet } from './plan.js';
import { C } from './look.js';
import { ferry } from './boats.js';
import { mirror } from './mirror.js';
import { stall, stall2 } from './quay.js';
import { board } from './signs.js';
import { MAST, RUN, FLOATS, SARDINE, BELL, PLAY } from './hidden.js';
import { boules } from './boules.js';
import { start, sail, aboard, call, ashore } from './crossing.js';
const { sin, cos, PI, min, max, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  GULL = { k: 1.35, c: '#e6e4ee', head: '#fffaf0', neck: '#fffaf0', beak: '#ffb03e', tips: '#4a4660' };
const still = (g) => (g.traverse((m) => m.isMesh && (m.castShadow = false)), g);
/** S: the water, see water.js */
export function life(L, S) {
  // ---- what is small is only drawn when somebody is near enough: [thing, x, z, how near]
  const small = [];
  let ask = 0;
  L.each((dt) => {
    const e = L.eye;
    if ((ask -= dt) > 0 || !e) return;
    ask = 0.2;
    for (const s of small) s[0].visible = hypot(e.x - s[1], e.z - s[2]) < s[3];
  });
  // ---- the water, and rings round whoever stands in it
  L.group.add(S.mesh);
  L.done.push(S.drop);
  L.each((dt, t) => {
    S.tick(t + 20);
    const e = L.me();
    if (e) S.me(e.x, e.z, (e.y ?? 9) < SEA && wet(e.x, e.z) ? 1 : 0);
  });
  // ---- the mirror roof
  const M = mirror([['stall', stall], ['stall2', stall2]], S.sides); // prettier-ignore
  L.group.add(M.group);
  L.done.push(M.drop);
  L.each((dt, t) => M.tick(dt, t, L.eye, L.app?.scene || L.app?.R?.scene));
  crossing(L, S), animals(L), hands(L), secrets(L, small);
  L.hear(
    [
      ...[
        [4.6, -6],
        [4.6, 0],
        [4.6, 9],
        [-6, -8.6],
        [-14, -8.6],
        [-6, 12.6],
      ].map(([x, z]) => ({ kind: 'water', at: [x, -0.4, z], r: 9, vol: 0.5 })),
      { kind: 'gull', at: [2, 8, 2], r: 34 },
      { kind: 'mast', at: [-20, 6, 6], r: 26 },
      { kind: 'mast', at: [-20, 7, -6.7], r: 18 },
      { kind: 'creak', at: [-19, 1, -6.7], r: 9 },
      { kind: 'cups', at: [19.2, 0.8, -13.1], r: 8 },
      { kind: 'cups', at: [-0.2, UP + 0.7, -28.6], r: 6, vol: 0.6 },
      { kind: 'leaves', at: [-6, UP + 5, -28.5], r: 13, vol: 0.8 },
      { kind: 'fountain', at: [FOUNTAIN.x, UP + 0.5, FOUNTAIN.z], r: 6 },
      { kind: 'boule', at: [PITCH.x, UP, -29], r: 11 },
      { kind: 'tower', at: [-40, 30, 60], r: 190 },
      ...PLANES.slice(1).map(([x, z]) => ({ kind: 'trees', at: [x, UP + 4, z], r: 16, vol: 0.9 })),
    ],
    MAKE,
  );
}
/** heard until the finished ones are there */
const OLD = {
    gull: { wait: [5, 15], play: (k) => k.sample('gull', 0.1, some(0.92, 1.12)) },
    mast: { wait: [0.9, 3.4], play: (k) => k.sample('steel', 0.035, some(1.7, 2.3)) },
    creak: { wait: [5, 12], play: (k) => k.sample('creak', 0.07, some(0.6, 0.8)) },
    fountain: { wait: [0.4, 0.6], play: (k) => k.sample('water', 0.09, some(1.3, 1.6)) },
    boule: { wait: [9, 22], play: (k) => (k.sample('thud', 0.06, 1.6), k.sample('steel2', 0.07, 0.8, 0.5)) },
    tower: { wait: [70, 140], play: (k) => (k.sample('bell', 0.2, 0.42), k.sample('bell', 0.2, 0.42, 2.2)) },
    brass: { play: (k) => k.sample('shopbell', 0.34, 0.72) },
    horn: { play: (k) => (k.sample('bell', 0.2, 1.3), k.sample('bell', 0.2, 1.3, 0.35)) },
    cicada: { play: (k) => { for (let i = 0; i < 7; i++) k.sample('beads', 0.05 + 0.015 * sin(i), 2.3, i * 0.13, 0.12); } }, // prettier-ignore
  },
  MAKE = {
    ...OLD,
    mast: real('marseille/mast-tap', -39, OLD.mast, { wait: [1.6, 5], wide: 0.06 }),
    creak: real('marseille/mooring', -34, OLD.creak),
    fountain: steady('marseille/fountain', -35, OLD.fountain),
    tower: real('marseille/far-church', -28, OLD.tower, { wide: 0 }),
    brass: real('marseille/ship-bell', -25, OLD.brass, { wide: 0 }),
    horn: real('marseille/ferry-bell', -26, OLD.horn, { wide: 0 }),
    motor: steady('marseille/ferry-motor', -34),
    // the one on the bark is part of the choir: it falls silent when somebody comes near, those in the other trees do not
    cicada: steady('marseille/cicadas', -37, OLD.cicada),
    trees: steady('marseille/cicadas', -40),
    boule: real('marseille/boule-gravel', -36, OLD.boule, { then: ['marseille/boule-clack', -37, 0.5, 0.6] }),
    throw: real('marseille/boule-throw', -32),
    lands: real('marseille/boule-gravel', -28),
    clack: real('marseille/boule-clack', -26),
  };
// ---------- the ferry ----------
function crossing(L, S) {
  const q = start(),
    here = [FERRY.x, FERRY.y, FERRY.z0, 0];
  let t = 0;
  const go = (s, dt) => {
    t += dt;
    sail(q, s, dt, t);
    (here[1] = s.y), (here[2] = s.z);
    S.ferry(s.x, s.z, q.speed);
    L.hold('motor', here, 13, 0.3 + 0.45 * min(1.5, Math.abs(q.speed)));
  };
  const r = L.ride('marseille.ferry', {
    at: [...here.slice(0, 3)],
    yaw: 0,
    words: 'Get on the ferry',
    r: 4.5,
    draw: ferry,
    pose: 'boat',
    seat: 0.44,
    seats: [[0.36, 0, 1.06], [-0.36, 0, 1.06], [0.36, 0, 1.75], [-0.36, 0, 1.75]], // prettier-ignore
    solid: [[0, -2.2, 1.25], [0, -0.7, 1.45], [0, 0.7, 1.45], [0, 2.2, 1.25]], // prettier-ignore
    docks: [here],
    far: 2.6,
    on: () => L.play('horn', here, 24, 1),
    step: (s, a, dt) => (aboard(q), go(s, dt)),
    idle: go,
    off: () => ashore(q),
  });
  // its name on both ends of the roof. What moves is not drawn with the signs of the place, so it has boards of its own
  const name = board('ferryboat', 1.9);
  for (const s of [-1, 1]) {
    const m = name.mesh.clone();
    m.position.set(0, 2.55, s * 2.25);
    m.rotation.y = s > 0 ? 0 : PI;
    r?.group?.add(m);
  }
  L.done.push(name.drop);
  // a small bell on a post at either quay
  for (const [i, x, z] of [
    [0, FERRY.x + 1.9, -9.45],
    [1, FERRY.x - 1.9, 13.45],
  ]) {
    // prettier-ignore
    const bell = still(L.put((o) => (o.lathe([0, -0.17, 0], [[0.1, 0], [0.07, 0.06], [0.05, 0.13], [0, 0.16]], W('#e2b04a', { seg: 12 })), o.rod([0, -0.03, 0], [0, 0.03, 0], 0.012, W('#e2b04a')), o.ball([0, -0.19, 0], 0.025, W('#8a5a3a', { seg: 7, rings: 5 }))), [x, 1.42, z])), // prettier-ignore
      s = { a: 0, v: 0 };
    still(L.put((o) => (o.rod([0, 0, 0.2], [0, 1.55, 0.2], 0.045, W(C.blue2, { seg: 8 })), o.rod([0, 1.5, 0.22], [0, 1.46, -0.04], 0.025, W(C.blue2, { seg: 6 })), o.ball([0, 1.58, 0.2], 0.06, W('#ffc53a', { seg: 9, rings: 6 }))), [x, 0, z], i ? PI : 0)); // prettier-ignore
    L.touch(
      `ferry bell ${i}`,
      'Ring for the ferry',
      [x, 1.2, z],
      0.95,
      () => ((s.v = 7), L.play('horn', [x, 1.4, z], 22, 1), call(q, i)),
    );
    L.each((dt) => (bell.rotation.z = L.swing(s, dt, 60, 1.6)));
  }
  return r;
}
// ---------- gulls, cats, the cicada ----------
function animals(L) {
  // fishing boats have come in: they wait by the stalls and know where to go when somebody runs
  const ridge = [ROOF.x, ROOF.h + 0.12, ROOF.z, 6.5, 14];
  L.flock({ ...GULL, at: [7.0, 1.2], r: 1.1, n: 5, perch: [ridge, ridge, [2.5, 13.2, -15.4, 9, 0.4]] });
  // the Mayor: sits on the sign of the best stall and comes down for a sardine
  L.flock({ ...GULL, k: 1.6, at: [13.4, -2.2], r: 0.3, n: 1, shy: 3.2, perch: [[11.6, 2.52, -3.9, 0.3, 0.05]] });
  L.flock({ ...GULL, at: [-31.5, -20], y: FORT, r: 1.4, n: 4, perch: [[-31, FORT + 0.85, -29.3, 7, 0.1], [-36.5, FORT + 0.85, -20, 0.1, 8]] }); // prettier-ignore
  L.sky({ n: 6, r: 24, y: 17, at: [-8, 4], c: '#fff8ea', size: 1.3, speed: 0.1 });
  // the cats of the harbour belong to nobody and eat everywhere
  const cat = (id, o) => {
    const c = L.cat(o);
    L.touch(
      id,
      'Stroke the cat',
      [o.at[0], o.at[1] + 0.2, o.at[2]],
      1.2,
      () => ((c.happy = 3), L.play('purr', o.at, 7, 1)),
    );
  };
  cat('cat net', { at: [-26.3, 0.44, -16.7], yaw: 1.2, c: '#f0924a', c2: '#fff1d6', loaf: 1 });
  cat('cat fish', { at: [18.55, 0.42, -1.2], yaw: 0.9, c: '#fff1dc', c2: '#ffffff', dark: '#8f8aa8' });
  cat('cat lane', { at: [7.9, UP, -23.5], yaw: 0.2, c: '#fff4e4', c2: '#ffffff', dark: '#e0a060', loaf: 1 });
  // ---- the cicada on the first plane tree. It sings all morning. Come near and it stops; look closely and it flies one tree further
  const [hx, hz] = [HIDE.x - PLANES[0][0], HIDE.z - PLANES[0][1]].map((v) => (v / 0.57) * 0.325),
    at = [PLANES[0][0] + hx, HIDE.y + 0.25, PLANES[0][1] + hz],
    bug = still(
      L.put(
        (o) => {
          const c = '#7a5a3c', d = '#c9a878'; // prettier-ignore
          egg(o, [0, 0, 0], [0.045, 0.085, 0.036], W(c, { seg: 10, rings: 7 })),
            egg(o, [0, 0.082, 0.005], [0.05, 0.03, 0.036], W('#5a3e30', { seg: 10, rings: 6 }));
          for (const s of [-1, 1]) o.ball([s * 0.045, 0.092, 0.018], 0.014, W('#e8452c', { seg: 7, rings: 5 })), o.poly([[s * 0.01, 0.06, 0.04], [s * 0.062, 0.02, 0.026], [s * 0.05, -0.15, 0.014], [s * 0.012, -0.1, 0.034]], W(d, { two: 1 })); // prettier-ignore
        },
        at,
        Math.atan2(HIDE.x - PLANES[0][0], HIDE.z - PLANES[0][1]),
      ),
    );
  let hush = 0, beat = 0, off = 0; // prettier-ignore
  const to = [PLANES[1][0] + 0.3, UP + 2.2, PLANES[1][1] - 0.2];
  L.hide(() => ((off = 7), L.play('wings', at, 9, 1)));
  L.each((dt, t) => {
    const e = L.me(), d = e ? hypot(e.x - at[0], e.z - at[2]) : 99; // prettier-ignore
    if (d < 3.4 || off > 0) hush = 2.4;
    else hush = max(0, hush - dt);
    if (!hush && (beat -= dt) < 0) (beat = 0.94), L.play('cicada', at, 17, 1);
    if (!hush) L.hold('cicada', at, 17);
    off = max(0, off - dt);
    const k = off > 6 ? 7 - off : off > 1 ? 1 : off, s = k * k * (3 - 2 * k), u = 1 - s; // prettier-ignore
    bug.position.set(at[0] * u + to[0] * s, at[1] * u + to[1] * s + sin(s * PI) * 0.8, at[2] * u + to[2] * s);
    bug.scale.setScalar(hush ? 1 : 1 + 0.05 * sin(t * 60));
  });
}
// ---------- what hands can start ----------
function hands(L) {
  L.touch('fountain', 'Splash', [FOUNTAIN.x, UP + 0.6, FOUNTAIN.z], 1.15, () => L.play('splash', [FOUNTAIN.x, UP + 0.5, FOUNTAIN.z], 12, 1)); // prettier-ignore
  // small buoys that ride on the water
  const B = [[-11.6, 2.0, C.red], [-7.0, 2.6, '#ffc53a'], [-12.5, -3.4, '#ffffff'], [-27.5, 0.5, C.red], [-12.8, 11.9, '#ffc53a']].map(([x, z, c]) => // prettier-ignore
    still(L.put((o) => (o.lathe([0, -0.22, 0], [[0.05, 0], [0.24, 0.12], [0.26, 0.3], [0.12, 0.42], [0.04, 0.5], [0.04, 0.78], [0, 0.78]], W(c, { seg: 12 })), o.lathe([0, 0.02, 0], [[0.265, 0], [0.255, 0.08]], W('#fff6e4', { seg: 12 }))), [x, SEA, z]))); // prettier-ignore
  L.each((dt, t) => {
    for (let i = 0; i < B.length; i++) {
      B[i].position.y = SEA + 0.04 * sin(t * 1.4 + i * 2);
      B[i].rotation.set(0.12 * sin(t * 1.1 + i), 0, 0.12 * cos(t * 0.9 + i * 3));
    }
  });
}
// ---------- the six secrets ----------
function secrets(L, small) {
  L.climb('marseille.mast', { at: MAST.at, r: MAST.r, act: () => L.play('gull', [SHIP.x, 8, SHIP.z], 20, 2) });
  // ---- the run: ropes with flags between two boathooks
  const K = [C.red, '#ffc53a', '#ffffff', '#35a0d6', '#ffffff', '#1f9a92'],
    run = L.course('marseille.run', {
      from: RUN.from,
      r: 1.2,
      words: 'Run',
      gates: RUN.gates,
      secs: RUN.secs,
      draw(o, i) {
        const w = i === RUN.gates.length - 1 ? 1.35 : 0.95;
        for (const s of [-1, 1]) {
          o.rod([s * w, -0.5, 0], [s * w, 2.45, 0], 0.03, W('#f6e6c8', { seg: 7 }));
          for (let k = 0; k < 4; k++)
            o.rod([s * w, 0.45 + k * 0.5, 0], [s * w, 0.65 + k * 0.5, 0], 0.034, W(C.red, { seg: 7 }));
          o.ball([s * w, 2.5, 0], 0.075, W('#ffc53a', { seg: 9, rings: 6 }));
        }
        for (let k = 0; k < 7; k++) {
          const x = w * ((k + 0.5) / 3.5 - 1), y = 2.4 - 0.2 * (1 - (x / w) ** 2), c = K[k % 6]; // prettier-ignore
          o.poly(
            [
              [x - 0.12, y, 0],
              [x, y - 0.34, 0],
              [x + 0.12, y, 0],
            ],
            W(c, { two: 1, back: tone(c, -0.12) }),
          );
        }
        o.tube(Array.from({ length: 9 }, (_, k) => { const x = w * (k / 4 - 1); return [x, 2.4 - 0.2 * (1 - (x / w) ** 2), 0]; }), 0.012, W('#a86a4a', { seg: 5 })); // prettier-ignore
      },
    });
  // on land they always stand; those over the water come out when somebody wants to run
  L.each(() => {
    for (let i = 0; i < run.gates.length; i++) {
      const g = run.gates[i].g, e = L.eye; // prettier-ignore
      if (g) g.visible = !!run.state || (e && hypot(e.x - RUN.from[0], e.z - RUN.from[2]) < 9) || i === 0;
    }
  });
  // ---- five floats
  for (const q of L.gather('marseille.nets', {
    at: FLOATS,
    r: 0.8,
    draw(o) {
      egg(o, [0, 0.17, 0], [0.19, 0.16, 0.19], W('#ff8436', { seg: 14, rings: 9 }));
      o.lathe(
        [0, 0.13, 0],
        [
          [0.192, 0],
          [0.192, 0.07],
        ],
        W('#fff6e4', { seg: 14 }),
      );
      o.tube(Array.from({ length: 10 }, (_, k) => [cos((k / 9) * 2 * PI) * 0.06, 0.38 + sin((k / 9) * 2 * PI) * 0.06, 0]), 0.018, W('#f2dcae', { seg: 6 })); // prettier-ignore
      o.tube([[0.05, 0.34, 0], [0.24, 0.2, 0.1], [0.32, 0.03, 0.22], [0.2, 0.02, 0.4], [0.36, 0.02, 0.52]], 0.018, W('#f2dcae', { seg: 6 })); // prettier-ignore
    },
  }))
    if (q.g) still(q.g);
  // ---- the story of the sardine: a wooden one swims along the painted harbour, gets stuck in the middle, and everybody waits
  const fish = still(
      L.put(
        (o) => {
          const E = (a) => [cos(a) * 0.62, sin(a) * 0.17 * (1 - 0.35 * cos(a))], up = Array.from({ length: 15 }, (_, i) => E((i / 14) * PI)), low = Array.from({ length: 15 }, (_, i) => E(PI + (i / 14) * PI)); // prettier-ignore
          flat(o, [...up, ...low.slice(1, -1)], 0.0, '#dfe8f2', { d: 0.03, two: 1 }),
            flat(o, [...up.map(([x, y]) => [x, y]), [-0.62, 0.02]], 0.006, '#2f6fb4', { two: 1 });
          flat(
            o,
            [
              [-0.55, 0],
              [-0.86, 0.17],
              [-0.78, 0],
              [-0.86, -0.17],
            ],
            0.004,
            '#2f6fb4',
            { two: 1 },
          );
          flat(o, disc(0.42, 0.03, 0.05, 12), 0.012, '#ffffff'), flat(o, disc(0.43, 0.03, 0.026, 10), 0.016, '#24306b');
          for (let i = 0; i < 5; i++) flat(o, disc(0.2 - i * 0.14, 0.0, 0.022, 8), 0.012, '#24306b');
          o.rod([0, -0.16, -0.01], [0, -0.42, -0.01], 0.014, W('#b07a4a', { seg: 6 }));
        },
        [-13.38, UP + 1.5, -28.4],
        PI / 2,
      ),
    ),
    swim = { t: 0 };
  small.push([fish, -13, -30, 24]);
  L.find('marseille.sardine', { at: SARDINE.at, r: SARDINE.r, words: 'Read the story', act: () => swim.t > 0 || ((swim.t = 9), L.play('cups', SARDINE.at, 9, 0.7)) }); // prettier-ignore
  L.each((dt, t) => {
    swim.t = max(0, swim.t - dt);
    // 9 to 6: swims in, 6 to 2.4: stuck and wriggles, then back where it lives
    const a = swim.t > 6 ? (9 - swim.t) / 3 : swim.t > 2.4 ? 1 : swim.t / 2.4, k = a * a * (3 - 2 * a), stuck = swim.t > 2.4 && swim.t < 6; // prettier-ignore
    fish.position.z = -28.4 - 2.2 * k;
    fish.position.y = UP + 1.5 + (swim.t ? 0.05 * sin(t * 7) : 0);
    fish.rotation.set(0, PI / 2, stuck ? 0.16 * sin(t * 19) * min(1, swim.t - 2.4) : 0.05 * sin(t * 1.2), 'YXZ');
  });
  // ---- the ship's bell before the chandler's shop
  const s = { a: 0, v: 0 },
    [bx, by, bz] = BELL.at,
    bell = L.put(
      (o) => {
        o.lathe([0, -0.34, 0], [[0.2, 0], [0.205, 0.03], [0.15, 0.1], [0.115, 0.24], [0.06, 0.31], [0, 0.32]], { m: 'wall', c: '#f0b840', s: null, seg: 20, two: 1 }); // prettier-ignore
        o.lathe(
          [0, -0.33, 0],
          [
            [0.196, 0],
            [0.13, 0.1],
            [0, 0.26],
          ],
          W('#9a6a2e', { seg: 16, two: 1 }),
        );
        o.rod([0, -0.1, 0], [0, -0.38, 0], 0.012, W('#8a5a3a')),
          o.ball([0, -0.39, 0], 0.035, W('#8a5a3a', { seg: 8, rings: 6 }));
        o.tube(
          [
            [0, -0.41, 0],
            [0.01, -0.55, 0],
            [-0.01, -0.68, 0],
          ],
          0.014,
          W('#fff6e4', { seg: 6 }),
        ),
          o.ball([-0.01, -0.7, 0], 0.03, W(C.red, { seg: 8, rings: 6 }));
        o.rod([0, -0.03, 0], [0, 0.04, 0], 0.018, W('#c98f2e'));
      },
      [bx, by + 0.3, bz],
    );
  still(L.put((o) => (o.rod([0, 0.35, -0.45], [0, 0.35, 0.04], 0.026, W(C.iron, { seg: 7 })), o.tube([[0, 0.0, -0.44], [0, 0.08, -0.2], [0, 0.34, -0.05]], 0.018, W(C.iron, { seg: 6 })), o.box([0, 0.2, -0.46], [0.14, 0.5, 0.05], W(C.navy))), BELL.at)); // prettier-ignore
  L.find('marseille.bell', { at: [bx, by - 0.3, bz], r: BELL.r, words: 'Ring the ship’s bell', act: () => ((s.v = 8), L.play('brass', BELL.at, 24, 1)) }); // prettier-ignore
  L.each((dt) => (bell.rotation.x = L.swing(s, dt, 50, 1.2)));
  // ---- boules: what the last players left lies there until somebody plays
  const rest = still(L.put((o) => {
    for (const [x, z, c] of [[-6.4, -30.2, '#c9d3e2'], [-5.7, -30.5, '#c9d3e2'], [-6.2, -29.4, '#4f79c4'], [-5.2, -29.9, '#4f79c4'], [-7.1, -30.8, '#c9d3e2']]) o.ball([x, 0.08, z], 0.08, W(c, { m: 'prop', seg: 12, rings: 8 })); // prettier-ignore
    o.ball([-5.95, 0.045, -30.05], 0.045, W('#ffb020', { m: 'prop', seg: 9, rings: 6 }));
  }, [0, UP, 0])); // prettier-ignore
  const ringOn = still(L.put((o) => floorOn(o, Array.from({ length: 28 }, (_, i) => [cos(-(i / 28) * 2 * PI) * 0.3, sin(-(i / 28) * 2 * PI) * 0.3]), '#f7e2bb', 0.006), [PLAY.x, UP, PLAY.z])); // prettier-ignore
  small.push([ringOn, PLAY.x, PLAY.z, 20]);
  L.game('marseille.boules', { at: PLAY.at, r: PLAY.r, words: 'Play boules', start: (api) => boules(L, api, rest) });
}
