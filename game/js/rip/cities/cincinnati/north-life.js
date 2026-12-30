// What moves behind the Elephant House: the herd, the carousel, penguins, the big cats, flamingos, meerkats, butterflies.
import { light, mat, oval } from './animals.js';
import { DECK, HALL, HILL, ROUND, YARD } from './north-plan.js';
const { sin, cos, PI, max, min, hypot, atan2, abs, exp, round } = Math;
const dark = '#38223b',
  cream = '#fff1ce',
  amber = '#ffbf52',
  ease = (t) => 0.5 - 0.5 * cos(PI * min(1, max(0, t)));
// ---------- the herd ----------
const grey = '#9a90ad',
  pale = '#b3a7bf';
function elephant(o) {
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      o.lathe([s * 0.46, 0, k * 0.72], [[0.27, 0, '#d9cbd0'], [0.28, 0.12], [0.235, 0.2], [0.23, 0.75], [0.33, 1.25], [0, 1.5]], mat(grey, 11)); // prettier-ignore
      for (let i = -1; i <= 1; i++) oval(o, s * 0.46 + i * 0.13, 0.06, k * 0.72 + 0.23, 0.055, 0.06, 0.04, '#f0e2dc', 6);
    }
  oval(o, 0, 1.68, -0.1, 0.86, 0.78, 1.24, grey, 20);
  oval(o, 0, 1.5, -0.05, 0.74, 0.66, 1.04, pale, 16);
  o.hose([[0, 1.95, -1.26], [0, 1.6, -1.42], [0.05, 1.05, -1.42]], [0.06, 0.045, 0.03], mat(grey, 6));
  oval(o, 0.05, 0.95, -1.42, 0.05, 0.14, 0.05, dark, 6);
}
function elephantHead(o) {
  oval(o, 0, 0.1, 0.3, 0.55, 0.62, 0.56, grey, 16);
  oval(o, 0, 0.42, 0.24, 0.44, 0.34, 0.4, pale, 14);
  for (const s of [-1, 1]) {
    oval(o, s * 0.42, 0.12, 0.66, 0.06, 0.085, 0.06, dark, 8);
    o.ball([s * 0.435, 0.155, 0.712], 0.022, mat(cream, 6));
    oval(o, s * 0.38, 0.27, 0.66, 0.13, 0.045, 0.06, pale, 8);
    o.hose([[s * 0.27, -0.28, 0.66], [s * 0.31, -0.5, 0.92], [s * 0.29, -0.48, 1.14]], [0.07, 0.055, 0.012], mat('#fff6dd', 7));
  }
  // a smile
  o.hose([[-0.2, -0.33, 0.7], [0, -0.42, 0.74], [0.2, -0.33, 0.7]], [0.035, 0.05, 0.035], mat('#d99aa0', 6));
}
function ear(o, s) {
  oval(o, s * 0.42, -0.06, 0, 0.5, 0.62, 0.07, grey, 14);
  oval(o, s * 0.44, -0.08, 0.04, 0.38, 0.48, 0.05, '#dba9ae', 12);
}
function trunk(o) {
  o.hose([[0, 0, 0], [0, -0.28, 0.22], [0, -0.72, 0.3], [0, -1.12, 0.26], [0, -1.38, 0.36], [0, -1.4, 0.52]], [0.24, 0.2, 0.15, 0.115, 0.095, 0.08], { ...mat(grey, 11), ref: [1, 0, 0] }); // prettier-ignore
  for (let i = 0; i < 6; i++) oval(o, 0, -0.34 - i * 0.14, 0.42 - i * 0.012, 0.1 - i * 0.008, 0.014, 0.05, '#7f7696', 6);
}
function herd(L) {
  const all = [
      [1.9, -26.5, PI - 0.5, 1.12, 0],
      [-1.9, -25.9, PI + 0.35, 0.98, 2],
      [-3.1, -30.2, PI + 0.7, 0.52, 4],
    ].map(([x, z, a, k, ph]) => {
      const g = L.put(elephant, [x, 0.03, z], a),
        h = L.put(elephantHead, [0, 1.95, 1.02]),
        t = L.put(trunk, [0, -0.12, 0.72]),
        e = [-1, 1].map((s) => light(L.put((o) => ear(o, s), [s * 0.4, 0.22, 0.1])));
      g.add(h), h.add(t, ...e), g.scale.setScalar(k);
      return { g, h, t, e, x, z, a, k, ph, up: 0 };
    }),
    calf = all[2],
    drops = Array.from({ length: 14 }, () => light(L.put((o) => o.ball([0, 0, 0], 0.07, mat('#a8e6ee', 6)))));
  let spray = 9;
  L.touch('elephants', 'Wave to the little elephant', [-3.1, 1, YARD.z0 - 0.4], 1.9, () => {
    if (spray < 3.4) return;
    spray = 0;
    L.play('splash', [-3, 1, -31], 14, 0.9);
  });
  L.each((dt, t) => {
    const p = L.me();
    spray += dt;
    for (const q of all) {
      const near = p && hypot(p.x - q.x, p.z - q.z) < 9 ? 1 : 0,
        // each lifts the trunk now and then, the little one when you wave
        wants = q === calf && spray < 2.6 ? 1 : max(0, sin(t * 0.21 + q.ph) - 0.86) * 6;
      q.up += (min(1, wants) - q.up) * (1 - exp(-4 * dt));
      q.t.rotation.x = 0.1 * sin(t * 0.9 + q.ph) - 1.9 * q.up;
      q.t.rotation.z = 0.16 * sin(t * 0.7 + q.ph * 2) * (1 - q.up);
      q.h.rotation.x = 0.07 * sin(t * 0.6 + q.ph) - 0.2 * q.up;
      q.h.rotation.y += (near * max(-0.5, min(0.5, wrap(atan2(p.x - q.x, p.z - q.z) - q.a))) - q.h.rotation.y) * (1 - exp(-2 * dt)); // prettier-ignore
      q.e[0].rotation.y = 0.35 + 0.28 * max(0, sin(t * 1.5 + q.ph)) ** 2;
      q.e[1].rotation.y = -q.e[0].rotation.y;
      q.g.rotation.z = 0.013 * sin(t * 1.1 + q.ph);
      q.g.position.y = 0.03 + (q === calf && spray < 2.6 ? 0.09 * abs(sin(spray * 7)) : 0);
    }
    const s = sin(calf.a),
      c = cos(calf.a);
    drops.forEach((d, i) => {
      const a = spray - 0.45 - i * 0.07;
      d.visible = a > 0 && a < 1.05;
      if (!d.visible) return;
      const r = 1.05 + a * (1.3 + (i % 3) * 0.35),
        w = ((i % 5) - 2) * 0.22 * a;
      d.position.set(calf.x + s * r + c * w, 1.55 + 2.3 * a - 3.9 * a * a, calf.z + c * r - s * w);
    });
  });
}
const wrap = (a) => a - 2 * PI * round(a / (2 * PI));
// ---------- the carousel ----------
const COATS = [
  ['#f28b3c', '#fff1ce', dark, 'tiger'],
  ['#9a90ad', '#f68199', '#f5b942', 'elephant'],
  ['#ffbd52', '#28847c', '#ad5031', 'giraffe'],
  ['#fff6e6', '#3f7fc4', dark, 'zebra'],
  ['#f68fa8', '#ffe39b', '#b8476c', 'flamingo'],
  ['#d7522b', '#6f4bb0', '#fff1ce', 'panda'],
  ['#8fd0ee', '#ef4540', '#28577f', 'seal'],
  ['#77a046', '#ffce46', '#33603c', 'frog'],
];
/** one wooden animal in the middle of a leap. It looks along +z, its saddle is at 1 m */
function mount(o, [c, c2, c3, kind]) {
  const y = 0.78;
  oval(o, 0, y, 0, 0.24, 0.26, 0.5, c, 14);
  oval(o, 0, y + 0.15, -0.02, 0.245, 0.14, 0.24, c2, 12);
  for (const s of [-1, 1]) oval(o, s * 0.235, y - 0.02, -0.02, 0.03, 0.2, 0.17, c2, 10), o.ball([s * 0.262, y - 0.02, -0.02], 0.05, mat(amber, 8)); // prettier-ignore
  const long = kind === 'giraffe' ? 0.62 : kind === 'flamingo' ? 0.5 : kind === 'elephant' || kind === 'seal' ? 0.12 : 0.28,
    [hy, hz] = [y + 0.2 + long, 0.56 + long * 0.28];
  o.hose([[0, y + 0.02, 0.32], [0, y + 0.16 + long * 0.5, 0.48 + long * 0.12], [0, hy, hz]], [0.2, 0.13, 0.12], mat(c, 9));
  oval(o, 0, hy + 0.05, hz + 0.06, 0.17, 0.17, 0.21, c, 12);
  oval(o, 0, hy, hz + 0.24, 0.11, 0.1, 0.13, kind === 'flamingo' ? dark : kind === 'panda' ? cream : c3 === dark ? cream : c, 10); // prettier-ignore
  for (const s of [-1, 1]) {
    oval(o, s * 0.125, hy + 0.1, hz + 0.18, 0.035, 0.045, 0.035, dark, 7);
    if (kind === 'elephant') oval(o, s * 0.24, hy + 0.05, hz, 0.17, 0.2, 0.04, c, 9);
    else if (kind !== 'flamingo' && kind !== 'seal') oval(o, s * 0.11, hy + 0.23, hz + 0.02, 0.055, 0.08, 0.04, c3 === dark ? c : c3, 7);
    if (kind === 'seal' || kind === 'flamingo') continue;
    // legs in a leap: two ahead, two behind
    o.hose([[s * 0.13, y - 0.1, 0.32], [s * 0.14, y - 0.32, 0.5], [s * 0.14, y - 0.5, 0.42 + s * 0.05]], [0.085, 0.06, 0.05], mat(c, 7)); // prettier-ignore
    o.hose([[s * 0.13, y - 0.1, -0.34], [s * 0.14, y - 0.3, -0.52], [s * 0.14, y - 0.44, -0.72]], [0.1, 0.065, 0.05], mat(c, 7)); // prettier-ignore
    for (const [a, b] of [[y - 0.52, 0.42 + s * 0.05], [y - 0.45, -0.74]]) o.ball([s * 0.14, a, b], 0.06, mat(c3, 7));
  }
  if (kind === 'elephant') o.hose([[0, hy, hz + 0.3], [0, hy - 0.22, hz + 0.42], [0, hy - 0.1, hz + 0.58]], [0.07, 0.05, 0.035], mat(c, 7)); // prettier-ignore
  if (kind === 'seal') for (const s of [-1, 1]) oval(o, s * 0.3, y - 0.18, 0.2, 0.16, 0.03, 0.1, c3, 8);
  if (kind === 'tiger' || kind === 'zebra')
    for (let i = -3; i <= 3; i++) if (i) for (const s of [-1, 1]) oval(o, s * 0.2 * sqrt1(i / 4.4), y + 0.06, i * 0.125, 0.05, 0.17, 0.02, c3, 6); // prettier-ignore
  o.hose([[0, y + 0.08, -0.46], [0, y + 0.2, -0.68], [0, y + 0.42, -0.72]], [0.05, 0.045, 0.03], mat(c3 === dark ? c : c3, 6));
  o.rod([0, 0.02 - ROUND.y, 0], [0, 3.1, 0], 0.027, mat(amber, 7));
}
const sqrt1 = (u) => Math.sqrt(max(0, 1 - u * u));
function turning(o) {
  const { n, out, r } = ROUND;
  // floor, middle and roof turn together
  o.lathe([0, 0, 0], [[out - 0.3, -0.06], [out - 0.3, 0, amber], [out - 0.5, 0.004, '#c98450'], [r - 0.62, 0.004, '#c98450'], [r - 0.62, 0.008, '#e0a266'], [0, 0.008, '#e0a266']], mat(amber, 40)); // prettier-ignore
  o.lathe([0, 0, 0], [[1.15, 0], [1.15, 0.5, '#833645'], [1.05, 0.56, amber], [1.05, 2.5, '#28847c'], [1.2, 2.6, amber], [1.2, 3.2, '#833645'], [0, 3.2]], mat('#833645', 8)); // prettier-ignore
  for (let i = 0; i < 8; i++)
    o.in(0, 0, 0, ((i + 0.5) * PI) / 4, (q) => {
      // mirrors with a gold frame
      const z = 0.985;
      oval(q, 0, 1.55, z, 0.31, 0.74, 0.035, amber, 14);
      oval(q, 0, 1.55, z + 0.018, 0.25, 0.66, 0.03, i % 2 ? '#bfe7ee' : '#ffe3b8', 14);
    });
  const top = 3.15,
    m = 24;
  for (let i = 0; i < m; i++) {
    const a = (i * 2 * PI) / m,
      b = ((i + 1) * 2 * PI) / m,
      p = (t, q, y) => [q * sin(t), y, q * cos(t)],
      c = i % 2 ? '#fff1ce' : ['#ef4540', '#28847c'][(i >> 1) % 2];
    o.poly([p(a, out, top + 0.32), p(b, out, top + 0.32), p(b, 0.5, top + 1.65), p(a, 0.5, top + 1.65)], { ...mat(c), two: 1, back: '#ffd9a0' }); // prettier-ignore
    o.poly([p(a, out, top - 0.18), p(b, out, top - 0.18), p(b, out, top + 0.36), p(a, out, top + 0.36)], { ...mat(i % 2 ? '#833645' : '#a23f4e'), two: 1 }); // prettier-ignore
    o.poly([p(a, out, top - 0.18), p((a + b) / 2, out, top - 0.42), p(b, out, top - 0.18)], { ...mat(amber), two: 1 });
    o.ball(p((a + b) / 2, out + 0.04, top + 0.09), 0.065, { m: 'glow', c: '#fff3c4', s: null, seg: 7, rings: 5 });
    o.rod(p(a, out, top + 0.36), p(b, out, top + 0.36), 0.05, mat(amber, 5));
  }
  o.lathe([0, top + 1.6, 0], [[0.56, 0], [0.5, 0.2, amber], [0.2, 0.42], [0.26, 0.56, amber], [0.08, 0.72], [0, 1.25]], mat('#28847c', 14)); // prettier-ignore
  // beams overhead, and beside each animal a pole to hold on to
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n;
    o.rod([0, 3.1, 0], [out * sin(a), 3.12, out * cos(a)], 0.045, mat('#b8623a', 5));
    const [u, v] = [sin(a), cos(a)],
      at = [(r + 0.24) * u + 0.16 * v, (r + 0.24) * v - 0.16 * u];
    o.rod([at[0], 0, at[1]], [at[0], 3.12, at[1]], 0.024, mat(amber, 6));
  }
}
function carousel(L) {
  const { x, z, r, y, n } = ROUND,
    step = (2 * PI) / n,
    body = L.put(turning, [x, y, z]),
    beasts = COATS.map((c, i) => {
      const g = L.put((o) => mount(o, c), [(r - 0.55) * sin(i * step), 0, (r - 0.55) * cos(i * step)], i * step + PI / 2);
      body.add(g);
      return g;
    });
  let a = 0,
    from = 0,
    v = 0;
  const gate = [x, y, z + r],
    bell = () => L.play('bell', [x, 2, z], 16, 0.8);
  // you stand between two rows, one hand on the pole and one on the animal beside you
  const ride = L.ride('cincinnati.carousel', {
    at: gate,
    yaw: PI / 2,
    r: 2.35,
    words: 'Ride the carousel',
    leave: 'Hop off',
    pose: 'basket',
    with: { rope: [-0.24, 1.62, 0.16], rim: [0.33, 1.02, 0.2] },
    on(s) {
      s.t = 0;
      from = a = round(a / step) * step;
      // behind your shoulder from the start, and from then on it turns with you
      const v = L.secrets.screen?.view;
      if (v) (v.yaw = PI / 2 + 0.1), (v.pitch = -0.1), v.snap();
      bell();
    },
    step(s, h, dt) {
      s.t += dt * (h.sprint ? 1.5 : 1);
      const k = min(1, s.t / 34);
      // twice round, slowly at both ends
      const d = 4 * PI * (k - (0.8 * sin(2 * PI * k)) / (2 * PI));
      a = from + d;
      s.x = x + r * sin(d);
      s.z = z + r * cos(d);
      s.y = y;
      s.yaw = d + PI / 2;
      return k < 1;
    },
    off: () => [x, 0, z + ROUND.out + 0.75, 0],
    done(s) {
      Object.assign(s, { x: gate[0], y, z: gate[2], yaw: PI / 2 });
      a = round(a / step) * step;
      ride.moved();
      bell();
    },
  });
  L.each((dt, t) => {
    if (ride.by && !ride.on) a = from + wrap(atan2(ride.s.x - x, ride.s.z - z) - 0);
    else if (!ride.on) {
      const p = L.me(),
        near = p && hypot(p.x - gate[0], p.z - gate[2]) < 5;
      // somebody waits at the gate: it comes to rest with an animal before them
      if (near) (a += (round(a / step) * step - a) * (1 - exp(-3 * dt))), (v = 0);
      else (v += (0.24 - v) * (1 - exp(-1.2 * dt))), (a = (a + v * dt) % (2 * PI));
    }
    body.rotation.y = a;
    for (let i = 0; i < n; i++) beasts[i].position.y = 0.13 * sin(a * 3 + i * 2.2) + 0.12;
  });
}
// ---------- penguins ----------
function penguin(o) {
  oval(o, 0, 0.38, 0, 0.19, 0.33, 0.18, '#2c2c4d', 14);
  oval(o, 0, 0.35, 0.05, 0.155, 0.28, 0.15, '#fffaf0', 12);
  oval(o, 0, 0.74, 0.01, 0.13, 0.13, 0.13, '#2c2c4d', 12);
  for (const s of [-1, 1]) {
    oval(o, s * 0.062, 0.735, 0.085, 0.058, 0.07, 0.05, '#fffaf0', 8);
    o.ball([s * 0.066, 0.76, 0.133], 0.019, mat('#231a35', 6));
    oval(o, s * 0.205, 0.42, -0.01, 0.03, 0.2, 0.08, '#2c2c4d', 8);
    oval(o, s * 0.085, 0.03, 0.09, 0.07, 0.03, 0.1, '#ff9a3c', 8);
  }
  o.lathe([0, 0.71, 0.12], [[0.04, 0], [0, 0.02]], mat('#ff9a3c', 6));
  o.rod([0, 0.715, 0.1], [0, 0.7, 0.215], 0.03, { ...mat('#ff9a3c', 7), r2: 0.006 });
  oval(o, 0, 0.6, 0.09, 0.09, 0.035, 0.07, '#ffce46', 8);
}
function swimmer(o) {
  oval(o, 0, 0, 0, 0.17, 0.12, 0.34, '#2c2c4d', 12);
  oval(o, 0, 0.05, 0.35, 0.1, 0.1, 0.12, '#2c2c4d', 10);
  for (const s of [-1, 1]) oval(o, s * 0.055, 0.06, 0.42, 0.04, 0.05, 0.04, '#fffaf0', 7), oval(o, s * 0.24, 0, 0.02, 0.15, 0.02, 0.07, '#2c2c4d', 7); // prettier-ignore
  o.rod([0, 0.04, 0.45], [0, 0.03, 0.56], 0.028, { ...mat('#ff9a3c', 6), r2: 0.006 });
}
function cove(L) {
  const on = [
      [-19.1, 0.62, -37.2, 1.3],
      [-19, 0.62, -39.6, 1.8],
      [-19.8, 0.92, -40.4, 1.4],
      [-19.05, 0.62, -42.9, 1.2],
      [-20.6, 1.24, -38.2, 1.7],
      [-20.7, 1.24, -43.4, 1.5],
      [-19.7, 0.92, -45, 1.1],
    ].map(([x, y, z, a], i) => ({ x, y, z, a, i, hop: 0, g: L.put(penguin, [x, y, z], a) })),
    in_ = [0, 1, 2].map(() => light(L.put(swimmer)));
  on.forEach((q) => q.g.scale.setScalar(q.i % 3 === 1 ? 0.8 : 1.05));
  let fed = 9;
  const fish = light(L.put((o) => (oval(o, 0, 0, 0, 0.04, 0.06, 0.15, '#c9dbe8', 8), o.poly([[0, 0, -0.12], [0, 0.08, -0.24], [0, -0.08, -0.24]], { ...mat('#8fa9c2'), two: 1 })))); // prettier-ignore
  L.touch('penguins', 'Throw a fish', [-15, 1, -41.2], 2.1, () => {
    if (fed < 3) return;
    fed = 0;
    L.play('chirp', [-18, 1, -41], 12, 0.8);
  });
  L.each((dt, t) => {
    fed += dt;
    const k = fed / 0.95;
    fish.visible = k < 1;
    if (fish.visible) fish.position.set(-15 - 4.1 * k, 1.25 + 4.4 * k * (1 - k) - 0.35 * k, -41.2 + 1.6 * k), (fish.rotation.x = k * 9); // prettier-ignore
    if (fed >= 0.95 && fed - dt < 0.95) L.play('splash', [-18, 0.8, -40], 12, 0.5);
    const p = L.me();
    for (const q of on) {
      // they waddle on the spot, look at you, and are beside themselves when there is fish
      const glad = fed < 2.8 ? sin(min(1, fed / 0.5) * PI * 0.5) * (1 - max(0, fed - 2) / 0.8) : 0,
        w = sin(t * (2.1 + (q.i % 3) * 0.4) + q.i * 1.9),
        to = p && hypot(p.x - q.x, p.z - q.z) < 9 ? wrap(atan2(p.x - q.x, p.z - q.z) - q.a) * 0.8 : 0.5 * sin(t * 0.3 + q.i);
      q.hop += (to - q.hop) * (1 - exp(-2.4 * dt));
      q.g.rotation.y = q.a + q.hop;
      q.g.rotation.z = 0.075 * w * (1 + glad);
      q.g.position.y = q.y + glad * 0.24 * abs(sin(fed * 8 + q.i));
    }
    in_.forEach((g, i) => {
      const a = t * (0.62 - i * 0.07) + i * 2.1,
        x = -17.05 + 1.05 * cos(a),
        z = -41 + 5 * sin(a);
      g.position.set(x, 0.74 + 0.05 * sin(t * 3 + i), z);
      g.rotation.set(0, atan2(-1.05 * sin(a), 5 * cos(a)), 0.2 * sin(a * 2));
    });
  });
}
// ---------- the big cats ----------
const fur = '#f08a34';
function cat(o, lies) {
  const y = lies ? 0.3 : 0.86;
  oval(o, 0, y, 0, 0.33, 0.34, 0.82, fur, 16);
  oval(o, 0, y - 0.12, 0.02, 0.28, 0.25, 0.7, cream, 12);
  oval(o, 0, y + 0.08, 0.55, 0.32, 0.33, 0.36, fur, 14);
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.165,
      k = sqrt1(z / 0.86);
    for (const s of [-1, 1]) oval(o, s * 0.265 * k, y + 0.13, z, 0.06 * k, 0.17 * k, 0.026, dark, 7);
    oval(o, 0, y + 0.325 * k, z + 0.03, 0.12, 0.025, 0.024, dark, 7);
  }
  if (!lies) return;
  for (const s of [-1, 1]) {
    o.hose([[s * 0.2, 0.2, 0.6], [s * 0.2, 0.1, 0.95], [s * 0.18, 0.08, 1.2]], [0.13, 0.095, 0.085], mat(fur, 8));
    oval(o, s * 0.18, 0.08, 1.25, 0.1, 0.075, 0.12, cream, 8);
    oval(o, s * 0.33, 0.2, -0.5, 0.17, 0.2, 0.3, fur, 10);
  }
}
function catHead(o) {
  oval(o, 0, 0, 0, 0.27, 0.25, 0.25, fur, 16);
  for (const s of [-1, 1]) {
    oval(o, s * 0.2, 0.2, -0.04, 0.09, 0.1, 0.05, fur, 9), oval(o, s * 0.2, 0.2, 0, 0.055, 0.065, 0.035, dark, 8);
    oval(o, s * 0.1, -0.08, 0.2, 0.105, 0.085, 0.09, cream, 10);
    oval(o, s * 0.11, 0.055, 0.205, 0.062, 0.062, 0.045, cream, 9);
    oval(o, s * 0.108, 0.045, 0.238, 0.034, 0.042, 0.022, '#3a2a18', 8), o.ball([s * 0.1, 0.064, 0.262], 0.011, mat(cream, 5));
    for (const [a, b] of [[0.2, 0.02], [0.22, -0.05]]) oval(o, s * a, b, 0.13, 0.05, 0.014, 0.07, dark, 6);
    oval(o, s * 0.055, 0.19, 0.16, 0.012, 0.055, 0.03, dark, 6);
  }
  oval(o, 0, 0.205, 0.15, 0.013, 0.05, 0.03, dark, 6);
  oval(o, 0, -0.025, 0.285, 0.045, 0.032, 0.03, '#e77f7a', 8);
  oval(o, 0, -0.155, 0.17, 0.09, 0.05, 0.08, cream, 8);
}
function paw(o) {
  o.hose([[0, 0, 0], [0, -0.34, 0.03], [0, -0.66, 0]], [0.13, 0.09, 0.075], mat(fur, 8));
  oval(o, 0, -0.68, 0.045, 0.09, 0.06, 0.12, cream, 8);
  oval(o, 0.07, -0.28, 0.02, 0.035, 0.03, 0.08, dark, 6), oval(o, -0.07, -0.28, 0.02, 0.035, 0.03, 0.08, dark, 6);
}
function tail(o) {
  o.hose([[0, 0, 0], [0, -0.06, -0.3], [0, 0.06, -0.62], [0, 0.3, -0.76]], [0.06, 0.052, 0.05, 0.045], mat(fur, 7));
  for (const [y, z] of [[-0.05, -0.28], [0.02, -0.52], [0.2, -0.71]]) oval(o, 0, y, z, 0.06, 0.06, 0.03, dark, 7);
  o.ball([0, 0.31, -0.76], 0.055, mat(dark, 7));
}
function cats(L) {
  const one = L.put((o) => cat(o, 0)),
    head = L.put(catHead, [0, 1.12, 0.92]),
    t1 = light(L.put(tail, [0, 0.98, -0.76])),
    legs = [[-0.18, 0.55], [0.18, 0.55], [-0.18, -0.52], [0.18, -0.52]].map(([x, z]) => L.put(paw, [x, 0.74, z])), // prettier-ignore
    old = L.put((o) => cat(o, 1), [21.5, 0.96, -39.3], -PI / 2 - 0.35),
    oldHead = L.put(catHead, [0, 0.5, 1]),
    t2 = light(L.put(tail, [0.1, 0.26, -0.74]));
  one.add(head, t1, ...legs);
  old.add(oldHead, t2);
  // through the grass, past the slab and the foot of the arch and never into them
  const way = (a) => [17 + 0.9 * cos(a) + 0.3 * cos(3 * a), -41.4 + 4.4 * sin(a)];
  let a = 0,
    go = 1,
    step = 0,
    yawn = 9;
  L.touch('cats', 'Say hello to the tigers', [DECK.x1 - 0.2, DECK.y + 1, -42.6], 2, () => {
    if (yawn < 4) return;
    yawn = 0;
    L.play('purr', [18, 1, -41], 14, 1);
  });
  L.each((dt, t) => {
    yawn += dt;
    // it walks, and stops now and then to look at who is there
    const stop = yawn < 3.4 || sin(t * 0.17) > 0.8;
    go += ((stop ? 0 : 1) - go) * (1 - exp(-2.5 * dt));
    a += dt * 0.27 * go;
    step += dt * 4.4 * go;
    const [x, z] = way(a),
      [u, w] = way(a + 0.05),
      yaw = atan2(u - x, w - z),
      p = L.me();
    one.position.set(x, 0.05 + 0.02 * abs(sin(step)) * go, z);
    one.rotation.y = yaw;
    legs.forEach((g, i) => (g.rotation.x = 0.46 * go * sin(step + [0, PI, PI * 0.9, PI * 1.9][i])));
    const look = p ? max(-0.9, min(0.9, wrap(atan2(p.x - x, p.z - z) - yaw))) : 0;
    head.rotation.y += (look * (1 - go * 0.6) - head.rotation.y) * (1 - exp(-3 * dt));
    head.rotation.x = 0.1 * sin(step * 0.5) * go - 0.14 * (1 - go);
    t1.rotation.y = 0.42 * sin(t * 1.3);
    t1.rotation.x = -0.25 + 0.1 * sin(t * 0.9);
    // the old one breathes, and lifts its head when it is spoken to
    const up = ease(yawn / 0.7) - ease((yawn - 3) / 1);
    oldHead.rotation.x = 0.16 + 0.03 * sin(t * 1.1) - 0.42 * up;
    oldHead.position.y = 0.44 + 0.02 * sin(t * 1.1) + 0.12 * up;
    old.scale.y = 1 + 0.02 * sin(t * 1.1);
    t2.rotation.y = 0.6 + 0.3 * max(0, sin(t * 0.8));
  });
}
// ---------- the lagoon ----------
function flamingo(o, one) {
  const c = '#f5829c',
    leg = '#d95f7c';
  oval(o, 0, 0.98, 0, 0.2, 0.2, 0.34, c, 14);
  oval(o, 0, 1.03, -0.22, 0.13, 0.12, 0.26, '#ff9fb0', 10);
  oval(o, 0, 0.96, -0.44, 0.06, 0.05, 0.12, '#4a2747', 7);
  for (const s of [-1, 1]) oval(o, s * 0.17, 1, -0.05, 0.06, 0.14, 0.27, '#ffa9b8', 9);
  o.rod([0.06, 0, 0.02], [0.06, 0.5, 0.04], 0.018, mat(leg, 5)), o.rod([0.06, 0.5, 0.04], [0.06, 0.85, 0], 0.021, mat(leg, 5));
  o.ball([0.06, 0.5, 0.04], 0.03, mat(leg, 6));
  if (one) o.rod([-0.06, 0.85, 0], [-0.03, 0.55, 0.13], 0.021, mat(leg, 5)), o.rod([-0.03, 0.55, 0.13], [0, 0.72, -0.14], 0.018, mat(leg, 5)); // prettier-ignore
  else o.rod([-0.06, 0, -0.04], [-0.06, 0.85, 0], 0.019, mat(leg, 5));
}
function longNeck(o) {
  o.hose([[0, 0, 0], [0, 0.12, 0.17], [0, 0.34, 0.2], [0, 0.55, 0.06], [0, 0.76, 0.02], [0, 0.9, 0.12], [0, 0.88, 0.22]], [0.1, 0.07, 0.052, 0.046, 0.046, 0.055, 0.06], { ...mat('#f5829c', 9), ref: [1, 0, 0] }); // prettier-ignore
  oval(o, 0, 0.88, 0.22, 0.068, 0.07, 0.1, '#f5829c', 10);
  o.hose([[0, 0.87, 0.29], [0, 0.84, 0.37], [0, 0.76, 0.41]], [0.042, 0.036, 0.014], mat('#fff1ce', 7));
  oval(o, 0, 0.775, 0.408, 0.022, 0.035, 0.022, '#231a35', 6);
  for (const s of [-1, 1]) o.ball([s * 0.062, 0.9, 0.24], 0.017, mat('#231a35', 6));
}
function pinks(L) {
  const all = [
    [-13.9, -56.6, 1.9, 1],
    [-14.6, -58.1, 2.6, 0.92],
    [-13.7, -60.2, 1.4, 1.06],
    [-15.4, -62.2, 0.8, 0.88],
    [-13.9, -64.5, 1.9, 1.02],
    [-17.4, -58.9, 1.2, 0.95],
    [-18.6, -61.9, 2.2, 1],
    [-16, -66.6, 0.7, 0.9],
  ].map(([x, z, a, k], i) => {
    const g = L.put((o) => flamingo(o, i % 2), [x, 0.03, z], a),
      n = light(L.put(longNeck, [0, 1.04, 0.26]));
    g.add(n), g.scale.setScalar(k);
    return { g, n, a, i, x, z };
  });
  L.each((dt, t) => {
    const p = L.me();
    for (const { g, n, a, i, x, z } of all) {
      // some fish with the head in the water, then all of them look up again
      const dip = ease((sin(t * 0.23 + i * 2.3) - 0.35) * 3) * (p && hypot(p.x - x, p.z - z) < 3.5 ? 0.2 : 1);
      n.rotation.x = 2.15 * dip + 0.06 * sin(t * 1.3 + i);
      n.rotation.y = (1 - dip) * 0.5 * sin(t * 0.4 + i * 1.7) + 0.2 * dip * sin(t * 2.2 + i);
      g.rotation.y = a + 0.12 * sin(t * 0.2 + i);
      g.rotation.z = 0.02 * sin(t * 0.8 + i);
    }
  });
}
// ---------- small ones ----------
function meerkat(o) {
  oval(o, 0, 0.2, 0, 0.09, 0.2, 0.085, '#c98f55', 10);
  oval(o, 0, 0.18, 0.03, 0.065, 0.16, 0.07, '#f3d5a4', 9);
  oval(o, 0, 0.45, 0.02, 0.078, 0.075, 0.085, '#c98f55', 10);
  oval(o, 0, 0.43, 0.095, 0.035, 0.032, 0.055, '#f3d5a4', 8);
  o.ball([0, 0.438, 0.15], 0.014, mat(dark, 6));
  for (const s of [-1, 1]) {
    oval(o, s * 0.036, 0.468, 0.075, 0.024, 0.028, 0.018, '#5a3a2e', 7), o.ball([s * 0.036, 0.474, 0.093], 0.009, mat(cream, 5));
    oval(o, s * 0.073, 0.49, -0.005, 0.02, 0.026, 0.014, '#5a3a2e', 6);
    o.hose([[s * 0.075, 0.32, 0.03], [s * 0.07, 0.24, 0.09], [s * 0.03, 0.23, 0.11]], [0.024, 0.02, 0.018], mat('#c98f55', 6));
    oval(o, s * 0.05, 0.02, 0.04, 0.035, 0.022, 0.065, '#a8713f', 6);
  }
}
function lookouts(L) {
  const { x, z, h } = HILL,
    all = [[0, 0.02, 0.26], [0.72, 0.4, 0.12], [-0.78, 0.35, 0.1], [0.45, -0.78, 0.08], [-0.5, -0.72, 0.1]].map(([u, v, y], i) => ({ u, v, y: h + y - 0.06, i, up: 1, turn: 0, g: L.put(meerkat, [x + u, h, z + v]) })); // prettier-ignore
  let calm = 9;
  L.each((dt, t) => {
    const p = L.me(),
      d = p ? hypot(p.x - x, p.z - z) : 99,
      fast = p ? hypot(p.vx || 0, p.vz || 0) : 0;
    // whoever comes running sends them down their holes. One after the other they look out again
    if (d < 4.4 && fast > 3.6) calm = 0;
    calm += dt;
    for (const q of all) {
      const up = calm > 1.6 + q.i * 0.55 && sin(t * 0.33 + q.i * 2.6) > -0.93 ? 1 : 0;
      q.up += (up - q.up) * (1 - exp(-(up ? 5 : 13) * dt));
      const to = d < 7 ? atan2(p.x - x - q.u, p.z - z - q.v) : 2.4 * sin(t * 0.37 + q.i * 1.4);
      q.turn += wrap(to - q.turn) * (1 - exp(-4 * dt));
      q.g.position.y = q.y - 0.62 * (1 - q.up);
      q.g.rotation.y = q.turn;
      q.g.visible = q.up > 0.04;
    }
  });
}
function wing(o, c, c2) {
  for (const s of [-1, 1]) {
    o.poly([[0, 0, 0.02], [s * 0.05, 0, 0.13], [s * 0.15, 0, 0.14], [s * 0.17, 0, 0.05], [s * 0.1, 0, -0.01]], { ...mat(c), two: 1 }); // prettier-ignore
    o.poly([[0, 0, 0.01], [s * 0.1, 0, -0.01], [s * 0.13, 0, -0.08], [s * 0.07, 0, -0.14], [s * 0.01, 0, -0.06]], { ...mat(c2), two: 1 }); // prettier-ignore
  }
  oval(o, 0, 0, 0, 0.011, 0.011, 0.075, dark, 5);
}
function butterflies(L) {
  const m = (HALL.z0 + HALL.z1) / 2,
    cols = [['#3f8fe8', '#1f4fa8'], ['#ffb02e', '#e2602c'], ['#f2689a', '#ffd16b'], ['#fff1ce', '#ffc646'], ['#7fd46a', '#2f8a5f'], ['#b98af0', '#6d4bc0']], // prettier-ignore
    all = Array.from({ length: 14 }, (_, i) => ({ i, g: light(L.put((o) => wing(o, ...cols[i % 6]))) }));
  for (const { g, i } of all) g.scale.setScalar(1.25 + (i % 3) * 0.25);
  const at = (i, t, k) => {
    const s = 0.3 + (i % 5) * 0.045;
    return (
      (k[0] = 5.9 * sin(t * s + i * 2.4) * cos(t * 0.11 + i)),
      (k[1] = 1.65 + 0.65 * sin(t * s * 1.7 + i) + 0.5 * sin(t * 0.21 + i * 3)),
      (k[2] = m + 5.4 * cos(t * s * 0.83 + i * 1.3)),
      k
    );
  };
  const a = [0, 0, 0],
    b = [0, 0, 0];
  L.each((dt, t) => {
    const p = L.me(),
      here = p && hypot(p.x, p.z - m) < 26;
    for (const { g, i } of all) {
      g.visible = !!here;
      if (!here) continue;
      at(i, t, a), at(i, t + 0.08, b);
      g.position.set(a[0], a[1], a[2]);
      g.rotation.y = atan2(b[0] - a[0], b[2] - a[2]);
      g.rotation.z = 0.25 * sin(t * 1.7 + i);
      // the wings beat: seen from above they grow narrow and wide again
      g.scale.x = g.scale.z * (0.35 + 0.65 * abs(sin(t * 11 + i)));
    }
  });
}
export function north(L) {
  herd(L);
  carousel(L);
  cove(L);
  cats(L);
  pinks(L);
  lookouts(L);
  butterflies(L);
}
