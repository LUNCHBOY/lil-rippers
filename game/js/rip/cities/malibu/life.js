// What moves and answers on the beach: the sea, the sealion of the pool, dolphins, gulls, June's pelican, a dog, a cat, and what hands can start.
import { THREE } from '../../../render.js';
import { HUE, tone, flat, floorOn, disc } from '../kit/draw.js';
import { some, real, steady, until, SOUNDS } from '../kit/sound.js';
import { has } from '../../fx/bank.js';
import { SHORE, sandAt } from './ground.js';
import { sealion, flipper, dolphin, spray, pelican, pelicanHead, pelicanJaw } from './animals.js';
import { boards } from './boards.js';
import { hammock } from './beach.js';
import { secrets } from './secrets.js';
import { surfers, carriers, carried } from './surfers.js';
import { people } from './still.js';
import { folkFar } from './far.js';
import { SCOPE } from './corners.js';
import { G, LEDGE, TOP } from './plan.js';
import { BED } from './cars.js';
import { C } from './look.js';
const { sin, cos, PI, min, max, exp, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  AX = new THREE.Vector3();
const MAKE = {
  breaker: real('malibu/breaker', -29),
  wash: real('malibu/wash', -33),
  gurgle: real('malibu/rock-gurgle', -34),
  shore: until('malibu/wash', SOUNDS.water),
  wind: steady('malibu/sea-wind', -40),
  gulls: real('malibu/gulls', -32, {}, { wait: [18, 42] }),
  dolphin: real('malibu/dolphin', -31),
  fall: real('malibu/surf-splash', -28, SOUNDS.splash),
  swell: steady('malibu/surf-ride', -27),
  arm: real('malibu/surf-paddle', -33),
  wax: real('malibu/wax', -33),
  sit: real('malibu/tailgate-1', -32),
  door: real('malibu/tailgate-2', -34, {}, { wait: [45, 90] }),
  shower: steady('malibu/shower', -37),
  bark: real('malibu/sealion-bark', -29, SOUNDS.splash),
  // one slap for each time the flippers meet
  clap: { wait: null, play: (k) => (has('malibu/sealion-clap') ? k.sample('malibu/sealion-clap', 0.03, some(0.94, 1.06), 0, 0.2) : SOUNDS.cups.play(k)) }, // prettier-ignore
  hit: real('malibu/volley-hit', -29, SOUNDS.tops),
  sand: real('malibu/volley-sand', -31),
  bill: real('malibu/pelican', -30),
  spoons: real('malibu/spoon-chime', -29, { play: (k) => (SOUNDS.shopbell.play(k), SOUNDS.cups.play(k)) }, { wait: [22, 44] }),
  flag: real('malibu/flag', -35, {}, { wait: [7, 18] }),
  grill: steady('malibu/grill', -39),
  creak: real('malibu/hammock', -30),
};
/** a ring on the water that opens and is gone */
const ringOf = (L, at) =>
  L.put((out) => {
    for (let i = 0; i < 20; i++) {
      const [a, b] = [(i / 20) * 2 * PI, ((i + 1) / 20) * 2 * PI], p = (t, r) => [cos(t) * r, 0, sin(t) * r]; // prettier-ignore
      out.poly([p(b, 0.3), p(a, 0.3), p(a, 0.26), p(b, 0.26)], { m: 'glow', c: '#e9fbf6', s: null });
    }
  }, at);
/** S: the sea, see sea.js */
export function life(L, S) {
  L.group.add(S.mesh);
  L.done.push(S.drop);
  L.each((dt, t) => {
    S.tick(t + 40);
    const e = L.me(),
      deep = e && !e.ride && (e.y ?? 9) < SHORE.sea + 0.12 ? 1 : 0;
    if (e) S.me(e.x, e.z, deep);
  });
  const { birds } = shore(L, S) || {};
  surfers(L, S);
  boards(L, S);
  carriers(L, sandAt);
  for (const side of folkFar()) people(L, side); // apart: one never sees both
  carried(L, { 'malibu-wren': 1, 'malibu-dev': 3 });
  (seal(L), hands(L), secrets(L, birds));
  surf(L, S);
  park(L);
  // ---- what you hear
  const tower = G.at('tower', 0, 0, 4.6);
  L.hear([
    ...[-9, -3, 3, 9, 15].map((x) => ({ kind: 'shore', at: [x, 0, -12.5], r: 10, vol: 0.45 })),
    { kind: 'shore', at: [-21, 0.5, -15.5], r: 8, vol: 0.7 },
    { kind: 'wind', at: [0, 2, -6], r: 160, vol: 0.6 },
    { kind: 'wind', at: [-20, LEDGE + 1, -4], r: 9, vol: 1.2 },
    { kind: 'wind', at: tower, r: 5, vol: 1.2 },
    { kind: 'gulls', at: [9.6, 1, -9], r: 34 },
    { kind: 'gulls', at: [-20, 3.2, -5], r: 34 },
    { kind: 'gulls', at: [-4, 15, -14], r: 55 },
    { kind: 'flag', at: tower, r: 10 },
    { kind: 'spoons', at: [0.8, 2, 13.4], r: 9, vol: 0.4 },
    { kind: 'grill', at: G.at('hut', 0, -0.6, 1), r: 6 },
    { kind: 'door', at: [-6, TOP + 0.8, 23], r: 26 },
    { kind: 'cups', at: G.at('hut', -0.4, 0.2, 1.1), r: 9 },
    { kind: 'cups', at: [1.8, 0.8, 11.9], r: 6, vol: 0.6 },
    { kind: 'leaves', at: [18.7, 6, 16.7], r: 12 },
    { kind: 'leaves', at: [-27, 9, -2], r: 18, vol: 0.8 },
    { kind: 'chirp', at: [-26, 9, 5], r: 16, vol: 0.6 },
    { kind: 'chirp', at: [14, 7, 39], r: 26, vol: 0.5 },
  ], MAKE); // prettier-ignore
}
/** each breaker is heard where it falls over, then the water that runs up the sand before one, and between the rocks */
function surf(L, S) {
  const old = [9, 9, 9],
    ran = [9, 9, 9],
    C = [0, 0, 0, 0];
  L.each((dt, now) => {
    const e = L.eye;
    if (!e) return;
    const x = max(-12, min(22, e.x));
    for (let k = 0; k < 3; k++) {
      const [z, h, f] = S.crest(x, k, now + 40, C);
      if (f >= 0.52 && old[k] < 0.52) L.play('breaker', [x, 0, z], 62, 0.4 + 0.27 * h);
      old[k] = f;
      // the same wave on the sand: sea.js, strip()
      const q = (f + 0.07) % 1;
      if (q < 0.2 && ran[k] > 0.5) {
        L.play('wash', [x, 0, -12.5], 20, 1);
        L.play('gurgle', [-17, 0.2, -12], 11, 1);
      }
      ran[k] = q;
    }
  });
}
/** the car park: somebody waxes a board, rinses the feet, sits down on the tailgate */
function park(L) {
  let rub = 1,
    sits = null;
  L.each((dt) => {
    if (!L.eye || L.eye.z < 9) return;
    if (L.anyone(18.25, 20.95)) L.hold('shower', [18.25, TOP + 0.8, 19.9], 8);
    if ((rub -= dt) < 0) {
      rub = Math.random() < 0.25 ? some(2, 5) : some(0.75, 1);
      if (L.anyone(7.5, 25.34)) L.play('wax', [7.65, TOP + 0.9, 25.75], 7);
    }
    const s = L.anyone(16.42, 25.16);
    if (s && sits === false) L.play('sit', [16.4, TOP + 0.6, 25.2], 9);
    sits = s;
  });
}
/** gulls, dolphins, the pelican, the telescope that finds them */
function shore(L, S) {
  const gulls = L.flock({ at: [42, -10.5], r: 1.3, n: 7, k: 1.35, c: '#e6e4ee', head: '#fffaf0', neck: '#fffaf0', beak: '#ffb03e', tips: '#4a4660', perch: [[38.5, 4.0, -4, 1.6, 0.6], [45, 4.1, -5, 3.5, 0.1], [46.9, 2.55, -1, 0.2, 3]] }); // prettier-ignore
  L.flock({ at: [-20.0, -5.0], y: LEDGE, r: 0.9, n: 3, k: 1.35, c: '#e6e4ee', head: '#fffaf0', neck: '#fffaf0', beak: '#ffb03e', tips: '#4a4660', perch: [[-25.4, 8.9, -5, 0.4, 5]] }); // prettier-ignore
  L.sky({ n: 5, r: 26, y: 15, at: [-4, -14], c: '#fff8ea', size: 1.25, speed: 0.09 });
  // ---- dolphins far out: three behind each other in long bows. Whoever looks through the telescope calls them nearer
  const D = [0, 1, 2].map(() => L.put(dolphin)),
    R = [0, 1, 2].map(() => L.put(spray)),
    way = { x: -14, z: -42, s: 1, k: 2.1 };
  let go = 0,
    dip = 0,
    next = 7;
  for (const m of [...D, ...R]) m.visible = false;
  L.each((dt, now) => {
    if (go <= 0 && (next -= dt) < 0) (go = 9), (way.s = -way.s), (way.x = way.s > 0 ? -16 : 14), (way.z = -40 - Math.random() * 8), (way.k = 2.1), (next = some(16, 34)); // prettier-ignore
    if (go <= 0) return;
    go -= dt;
    for (let i = 0; i < 3; i++) {
      const t = (9 - go - i * 0.55) / 1.9,
        n = Math.floor(t),
        f = t - n;
      if (!i && n >= 0 && n < 4 && f >= 0.62 && dip < 0.62) L.play('dolphin', [way.x + way.s * (n * 6.4 + 5), 0, way.z], 75);
      if (!i) dip = f;
      const
        on = t > 0 && n < 4 && f < 0.72,
        u = f / 0.72,
        x = way.x + way.s * (n * 6.4 + u * 4.6 + 0.8),
        z = way.z - i * 1.5;
      D[i].visible = on && go > 0;
      if (on) {
        D[i].position.set(x, SHORE.sea - 0.9 + sin(u * PI) * 3.4, z);
        D[i].rotation.set(-cos(u * PI) * 0.85, (way.s * PI) / 2, 0, 'YXZ');
        D[i].scale.setScalar(way.k);
      }
      const late = f > 0.36,
        b = late ? (f - 0.58) / 0.4 : (f + 0.02) / 0.36;
      R[i].visible = t > 0 && n < 4 && go > 0 && b > 0 && b < 1;
      R[i].position.set(
        way.x + way.s * (n * 6.4 + (late ? 5.0 : 0.9)),
        S.high(way.x + way.s * (n * 6.4 + 3), z, now + 40) - 0.1,
        z,
      );
      R[i].scale.set(1.2 + 2.2 * b, 0.05 + 1.7 * sin(max(0, min(1, b)) * PI), 1.4);
    }
  });
  // ---- the telescope turns to them
  const tube = L.put(
      (out) => {
        out.rod([0, 0.1, -0.36], [0, 0.1, 0.34], 0.075, W(C.butter, { seg: 12, r2: 0.1 }));
        out.rod([0, 0.1, 0.34], [0, 0.1, 0.42], 0.12, W(C.white, { seg: 12 })), out.ball([0, 0.1, 0.4], 0.09, { m: 'glow', c: '#8fd0e6', s: null, seg: 10, rings: 6 }); // prettier-ignore
        (out.rod([0, 0.1, -0.44], [0, 0.1, -0.36], 0.05, W('#33304f', { seg: 9 })),
          out.box([0, 0, 0], [0.09, 0.14, 0.12], W(C.teal)));
      },
      [SCOPE[0], SCOPE[1] + 1.14, SCOPE[2]],
      PI - 0.5,
    ),
    see = { a: PI - 0.5, to: PI - 0.5 };
  L.touch('telescope', 'Look out to sea', [SCOPE[0], SCOPE[1] + 1.1, SCOPE[2]], 1.2, () => {
    ((go = 9), (way.s = 1), (way.x = -5), (way.z = -34), (way.k = 2.0), (next = 30));
    L.play('splash', [SCOPE[0], SCOPE[1], SCOPE[2] - 3], 14, 0.6);
  });
  L.each((dt, t) => {
    see.to =
      go > 0 && way.z > -36
        ? Math.atan2(way.x + (9 - go) * 3.4 - SCOPE[0], way.z - SCOPE[2])
        : PI - 0.5 + 0.05 * sin(t * 0.4);
    see.a += (see.to - see.a) * (1 - exp(-3 * dt));
    tube.rotation.y = see.a;
  });
  // ---- June's pelican on the boat's bow post. It would like a fish
  const at = [11.4, sandAt(11.4, -4.6), -4.6];
  L.put((out) => (out.rod([0, -0.4, 0], [0, 0.86, 0], 0.13, W('#a9785a', { seg: 8, r2: 0.11 })), out.lathe([0, 0.62, 0], [[0.135, 0], [0.145, 0.03], [0.135, 0.06]], W('#fff3e2', { seg: 8 }))), at); // prettier-ignore
  const bird = L.put(pelican, [at[0], at[1] + 0.86, at[2]], -1.0),
    head = L.put(pelicanHead),
    jaw = L.put(pelicanJaw),
    fish = L.put((out) => { out.lathe([0, -0.13, 0], [[0, 0], [0.035, 0.05], [0.045, 0.12], [0.02, 0.2], [0.012, 0.22], [0.05, 0.27]], W('#8fb8d0', { seg: 7 })); }); // prettier-ignore
  (head.position.set(0, 0.68, 0.1), head.add(jaw), bird.add(head));
  fish.visible = false;
  const q = { ask: 0, glad: 0 };
  L.touch(
    'pelican',
    'Give it a fish',
    [at[0], at[1] + 1.2, at[2]],
    1.35,
    () => ((q.ask = 1), (q.glad = 4), L.play('wings', at, 9, 0.8)),
  );
  L.each((dt, t) => {
    const e = L.me();
    let y = 0.5 * sin(t * 0.23);
    if (e && Math.hypot(e.x - at[0], e.z - at[2]) < 5) {
      const a = Math.atan2(e.x - at[0], e.z - at[2]) + 1.0;
      y = max(-1.3, min(1.3, a - 2 * PI * Math.round(a / (2 * PI))));
    }
    head.rotation.y += (y - head.rotation.y) * (1 - exp(-3 * dt));
    if (q.ask > 0 && q.ask <= dt * 1.1) L.play('bill', [at[0], at[1] + 1.7, at[2]], 9);
    ((q.ask = max(0, q.ask - dt * 1.1)), (q.glad = max(0, q.glad - dt)));
    const k = q.ask > 0 ? 1 - q.ask : 1; // the fish flies in a bow into the open bill
    head.rotation.x = q.ask > 0 ? -0.55 : q.glad > 2.6 ? -0.9 + (4 - q.glad) * 0.3 : 0.12 + 0.05 * sin(t * 0.9);
    jaw.rotation.x = q.ask > 0 ? 0.55 : q.glad > 0 ? 0.12 * abs(sin(t * 9)) * min(1, q.glad) : 0.02;
    fish.visible = q.ask > 0;
    if (fish.visible && e) {
      const s = sin(-1.0 + head.rotation.y), c = cos(-1.0 + head.rotation.y), to = [at[0] + s * 0.32, at[1] + 1.72, at[2] + c * 0.32]; // prettier-ignore
      fish.position.set(
        e.x + (to[0] - e.x) * k,
        (e.y || 0) + 1.1 + (to[1] - (e.y || 0) - 1.1) * k + sin(k * PI) * 0.6,
        e.z + (to[2] - e.z) * k,
      );
      fish.rotation.z = k * 9;
    }
    bird.scale.y = 1 + 0.015 * sin(t * 2.1);
  });
  return gulls;
}
/** the pool behind the arch */
function seal(L) {
  const X = [-21.85, 0.1, -14.95],
    root = L.put(sealion, X, 0.62),
    f = [-1, 1].map((s) => { const m = L.put((out) => flipper(out, s), [s * 0.2, 0.3, 0.12]); root.add(m); return m; }), // prettier-ignore
    ring = ringOf(L, [X[0], 0.47, X[2]]);
  let up = 0,
    y = -1,
    w = 0,
    clap = 0;
  L.hide(() => ((up = 8), (w = 1.6), L.play('bark', [X[0], 0.6, X[2]], 12, 1)));
  L.each((dt, t) => {
    up = max(0, up - dt);
    // now and then two eyes and a nose, and down again
    const peep = max(0, sin(t * 0.55) - 0.8) * 5,
      to = up > 0 ? 0.26 : -0.72 + peep * 0.42;
    y += (to - y) * (1 - exp(-(up > 0 ? 6 : 2.5) * dt));
    root.visible = L.eye ? Math.hypot(L.eye.x - X[0], L.eye.z - X[2]) < 17 : true;
    root.position.y = X[1] + y + 0.012 * sin(t * 2.2);
    root.rotation.set(
      up > 0 ? -0.06 + 0.05 * sin(t * 7) : 0,
      0.62 + (up > 0 ? 0.12 * sin(t * 1.3) : 0.3 * sin(t * 0.55)),
      up > 0 ? 0.07 * sin(t * 3.5) : 0,
    );
    // it claps for itself
    const c = up > 0.6 && up < 7.3 ? 0.5 + 0.5 * sin(t * 13) : 0;
    if (c > 0.95 && clap <= 0.95) L.play('clap', [X[0], 0.9, X[2]], 9, 0.7);
    clap = c;
    f.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.set(0.1 - 0.25 * (up > 0), s * (up > 0 ? 0.55 - 1.02 * c : 0.3), 0); }); // prettier-ignore
    if (peep > 0.3 && w <= 0) w = 1.6;
    w -= dt;
    ring.visible = w > 0;
    if (w > 0) ring.scale.setScalar(0.9 + (1.6 - w) * 0.9);
  });
}
/** what one can start with a hand, and two who like to be stroked */
function hands(L) {
  // ---- the bell on the hut's counter
  const B = G.at('hut', 0.9, 0.08, 1.02);
  L.put((out) => (out.lathe([0, 0, 0], [[0.075, 0], [0.075, 0.012], [0.062, 0.03], [0.045, 0.06], [0, 0.075]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }), out.ball([0, 0.083, 0], 0.012, W('#33304f', { seg: 6, rings: 4 }))), B); // prettier-ignore
  L.touch('hut', 'Ring for Bea', G.at('hut', 0.9, 0.3, 1.1), 1.0, () => L.play('shopbell', B, 13, 1));
  // ---- spoons that hang in the shade
  const chime = Array.from({ length: 6 }, (_, i) => ({ s: { a: 0, v: 0 }, m: L.put((out) => (out.rod([0, 0, 0], [0, -0.36, 0], 0.004, { m: 'thin', c: '#e9d3a8', s: null, seg: 3, open: 1 }), out.rod([0, -0.36, 0], [0, -0.55, 0], 0.009, W('#dfe6ea', { seg: 5 })), out.box([0, -0.585, 0], [0.036, 0.07, 0.012], W('#f3f6f8'))), [0.72 + (i % 3) * 0.08, 2.6 - (i % 2) * 0.04, 13.36 + ((i / 3) | 0) * 0.09]) })); // prettier-ignore
  L.touch('spoons', 'Ring the spoons', [0.8, 1.6, 13.4], 1.1, () => {
    chime.forEach((c, i) => (c.s.v = (i % 2 ? 1 : -1) * some(2.5, 4.5)));
    L.play('spoons', [0.8, 2, 13.4], 9);
  });
  L.each((dt, t) => chime.forEach((c, i) => (c.m.rotation.z = L.swing(c.s, dt, 34, 0.9) + 0.03 * sin(t * 1.4 + i))));
  // ---- the hammock under the tower
  const H = G.at('tower', 0, -G.tower.size[2] / 2 + 0.6, G.tower.size[1] - 0.35),
    bed = L.put(hammock, H, (G.tower.rot * PI) / 180),
    h = { a: 0, v: 0 };
  bed.rotation.order = 'YXZ';
  L.touch('hammock', 'Push the hammock', [H[0], 0.8, H[2]], 1.5, () => ((h.v += 2.2), L.play('leaves', H, 8, 0.8)));
  L.each((dt, t) => {
    const was = h.a;
    bed.rotation.x = L.swing(h, dt, 7, 0.35) + 0.03 * sin(t * 0.9);
    // the rope creaks once a swing, less and less
    if (was > 0 && h.a <= 0 && abs(h.v) > 0.25) L.play('creak', H, 7, min(1, abs(h.v) / 1.6));
  });
  // ---- the bell of the tower: who has been in the water may ring it
  const K = G.at('tower', 1.55, 1.75, G.tower.size[1] + 0.96),
    s = { a: 0, v: 0 };
  L.put((out) => (out.rod([0, -0.1, 0], [0, 0.62, 0], 0.03, W(C.red, { seg: 6 })), out.rod([0, 0.6, 0], [-0.24, 0.6, 0], 0.025, W(C.red, { seg: 6 }))), K, (G.tower.rot * PI) / 180); // prettier-ignore
  const Q = G.at('tower', 1.33, 1.75, G.tower.size[1] + 1.54),
    bell = L.put((out) => { out.lathe([0, -0.21, 0], [[0.115, 0], [0.1, 0.03], [0.07, 0.08], [0.055, 0.16], [0, 0.2]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }), out.ball([0, -0.22, 0], 0.024, W('#8a5a3c', { seg: 6, rings: 4 })), out.rod([0, -0.23, 0], [0, -0.42, 0], 0.008, W(HUE.red, { seg: 4 })); }, Q); // prettier-ignore
  L.touch(
    'tower',
    'Ring the tower bell',
    [Q[0], Q[1] - 0.3, Q[2]],
    1.15,
    () => ((s.v = 6), L.play('bell', Q, 24, 0.9)),
  );
  L.each((dt) => (bell.rotation.z = L.swing(s, dt, 45, 1.2)));
  // ---- the ball at the net: up, over, and a hop on the other side. Then it lies there and wants to come back
  const N = [6.55, 9.85],
    ball = L.put((out) => {
      const K = ['#fff6e4', C.butter, HUE.cobalt];
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 6; j++) {
          const p = (a, b) => [sin(b) * cos(a) * 0.13, cos(b) * 0.13, sin(b) * sin(a) * 0.13], a = (i / 9) * 2 * PI, e = 2 * PI / 9, b = (j / 6) * PI, d = PI / 6; // prettier-ignore
          const P = [p(a, b), p(a + e, b), p(a + e, b + d), p(a, b + d)].filter(
            (_, k) => !(j === 0 && k === 1) && !(j === 5 && k === 3),
          );
          out.poly(P, W(tone(K[((i / 3) | 0) % 3], -0.2 * (j > 3)))); // prettier-ignore
        }
    }),
    o = { side: 0, t: 9, x: N[0] };
  const spot = { id: 'ball' };
  L.touch('ball', 'Over the net', [N[0], 0.3, -6.9], 1.15, () => {
    if (o.t < 2.4) return;
    ((o.t = 0), (o.side = 1 - o.side), L.play('hit', [8.2, 1, -6.9], 12));
    const q = L.touches.find((q) => q.id === spot.id);
    if (q) q.x = N[o.side];
  });
  L.each((dt) => {
    if (o.t < 1.35 && o.t + dt >= 1.35) L.play('sand', [N[o.side], 0.2, -6.9], 12);
    o.t += dt;
    const a = N[1 - o.side], b = N[o.side], u = min(1, o.t / 1.35), v = max(0, min(1, (o.t - 1.35) / 0.75)); // prettier-ignore
    const x = a + (b - a) * (0.86 * u + 0.14 * v);
    ball.position.set(x, sandAt(x, -6.9) + 0.125 + sin(u * PI) * 3.0 * (u < 1) + sin(v * PI) * 0.35 * (v < 1), -6.9);
    ball.rotation.set(0.5, 0, -(b > a ? 1 : -1) * (min(o.t, 2.1) * 6));
  });
  // ---- a top on the crate by the bowl
  const Tt = [-5.05, 0.375, 3.55],
    top = L.put((out) => {
      out.lathe([0, 0, 0], [[0, 0], [0.012, 0.02], [0.085, 0.075], [0.09, 0.095], [0.05, 0.115], [0.02, 0.12], [0.016, 0.17], [0, 0.175]], W(HUE.red, { seg: 14 }));
      for (let i = 0; i < 3; i++) flat(out, [[0.02, 0.122], [0.075, 0.108], [0.075, 0.112], [0.02, 0.126]], 0, HUE.cream, { two: 1 });
      for (let i = 0; i < 4; i++) floorOn(out, disc(cos((i * PI) / 2) * 0.058, sin((i * PI) / 2) * 0.058, 0.014, 7), HUE.butter, 0.114);
    }, Tt); // prettier-ignore
  let spin = 0,
    turn = 0;
  L.touch('top', 'Spin the top', [Tt[0], 0.6, Tt[2]], 1.1, () => ((spin = 9), L.play('tops', Tt, 10, 1)));
  L.each((dt, t) => {
    spin = max(0, spin - dt);
    const w = min(1, spin / 5), p = spin > 0 ? t * (3 + 5 * w) : 0.7; // prettier-ignore
    turn += dt * 26 * w;
    top.rotation.set(0, 0, 0);
    top.rotateOnAxis(AX.set(cos(p), 0, sin(p)), spin > 0 ? 0.05 + 0.34 * (1 - w) ** 2 : 0.98);
    top.rotateOnAxis(AX.set(0, 1, 0), turn);
    top.position.set(
      Tt[0] + (spin > 0 ? 0.04 * sin(t * 1.7) : 0),
      Tt[1] + (spin > 0 ? 0 : 0.03),
      Tt[2] + (spin > 0 ? 0.04 * cos(t * 1.3) : 0),
    );
  });
  // ---- the dog of the boat shed, the cat that has found out how to get onto the hut
  // nobody sees the cat from below, the sealion from the other end of the beach
  // on the open back of the pickup: from there it sees everybody who comes
  const lies = [1.75, TOP + BED, 24.75],
    dog = L.dog({ at: lies, yaw: 0.5, c: '#e0a860', c2: '#fff1d6', c3: '#a5684c', collar: '#2f9fa0' });
  L.touch(
    'dog',
    'Stroke the dog',
    [lies[0], lies[1] + 0.3, lies[2]],
    1.9,
    () => ((dog.happy = 3), L.play('pant', lies, 9, 1)),
  );
  const [cx, cy, cz] = G.at('hut', -1.25, -0.95, 3.05),
    cat = L.cat({
      at: [cx, cy, cz],
      yaw: PI - 0.4,
      c: '#f0a050',
      c2: '#fff6e4',
      dark: '#c9743a',
      loaf: 1,
      collar: HUE.cobalt,
    });
  L.each(() => (cat.m.visible = (L.eye?.y ?? 9) > 3 && Math.hypot(L.eye.x - cx, L.eye.z - cz) < 16));
  for (const m of [dog.head, dog.tail, cat.head, cat.tail]) m.traverse((q) => (q.castShadow = false));
  L.touch(
    'cat',
    'Stroke the cat',
    [cx, cy + 0.15, cz],
    1.25,
    () => ((cat.happy = 3), L.play('purr', [cx, cy, cz], 7, 1)),
  );
}
