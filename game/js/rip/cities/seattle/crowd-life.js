// What moves on the city side besides the people: the flying salmon of the market, fish behind glass, flags, gulls that want a chip.
import { PIER as P, WALK, waterfront, downtown } from './pier-plan.js';
import { salmon, paint } from './pier.js';
import { TANKS } from './park.js';
import { streetLife, RIDERS } from './street.js';
import { people } from '../malibu/still.js';
const { PI, sin, cos, min } = Math;
/** Tess throws, Nico catches. Now and then by themselves, and whenever somebody asks for one */
function flyingFish(L) {
  const A = waterfront(1.12, P.y + WALK.y + 1.25, -34.6),
    B = waterfront(1.98, P.y + WALK.y + 1.3, -32.3),
    fish = L.put((o) => salmon(o));
  fish.scale.setScalar(1.25);
  let t = 9,
    wait = 5;
  const go = () => {
    if (t < 1.1) return;
    t = 0;
    wait = 8 + Math.random() * 6;
    L.play('wings', A, 12, 0.7);
  };
  L.touch('market-fish', 'Order a salmon', waterfront(1.9, P.y + WALK.y + 0.95, -33.3), 1.7, go);
  L.each((dt) => {
    const e = L.me(),
      near = e && e.z < -100;
    fish.visible = near && t < 0.95;
    if (!near) return;
    if (t < 0.95 && t + dt >= 0.95) L.play('splash', B, 12, 0.5);
    t += dt;
    if (t > wait) go();
    const u = min(1, t / 0.95);
    fish.position.set(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + 1.15 * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u);
    fish.rotation.set(0.5 * sin(9 * u), PI / 2 + 0.3, -u * 2 * PI);
  });
}
/** three or four kinds behind every pane, each on its own round. They turn at the ends */
function shoals(L) {
  const cols = ['#ff8a4a', '#ffd04a', '#e8447a', '#8fd6e8'],
    all = [];
  TANKS.forEach(([x0, x1, y0, y1, z, side], i) => {
    for (let k = 0; k < (x1 - x0 > 6 ? 5 : 3); k++) {
      const g = L.put((o) => salmon({ ...proxy(o) }, cols[(k + i) % 4]));
      g.scale.set(0.62 + 0.2 * (k % 3), 0.7 + 0.25 * (k % 2), 0.12);
      all.push({ g, x0: x0 + 0.5, x1: x1 - 0.5, y: y0 + (y1 - y0) * (0.35 + 0.13 * k), z: z + side * 0.115, v: 0.32 + 0.11 * ((k * 5) % 4), ph: k * 1.9 + i });
    }
  });
  L.each((dt, t) => {
    const e = L.me(),
      on = e && e.z < -80;
    for (const f of all) {
      f.g.visible = on;
      if (!on) continue;
      const w = f.x1 - f.x0,
        s = (t * f.v + f.ph) % (2 * w),
        fwd = s < w,
        [x, y, z] = waterfront(f.x0 + (fwd ? s : 2 * w - s), P.y + f.y + 0.07 * sin(t * 1.3 + f.ph), f.z);
      f.g.position.set(x, y, z);
      f.g.rotation.y = (fwd ? PI : 0) + 0.12 * sin(t * 6 + f.ph);
    }
  });
}
const proxy = (o) => ({ poly: (p, c) => o.poly(p, { ...c, m: 'glow' }), ball: (a, r, c) => o.ball(a, r, { ...c, m: 'glow' }) });
export function crowdLife(L) {
  flyingFish(L), shoals(L), people(L, RIDERS, streetLife(L));
  // a rod and a bucket beside Hana
  L.put((o) => {
    o.rod([0, 0, 0], [0.12, 2.5, 1.35], 0.022, paint('#ffb936', { r2: 0.01 }));
    o.lathe([-0.55, 0, 0], [[0.15, 0], [0.2, 0.34], [0.18, 0.34], [0, 0.26, '#2b7f94']], paint('#e13b43', { seg: 12 })); // prettier-ignore
  }, [...waterfront(28.95, P.y + 0.02, -54.45)]);
  L.flock({ at: downtown(-24.4, -40), y: P.y + 0.04, n: 6, r: 2.1, k: 1.3, c: '#f7f3ee', beak: '#ffc250', tips: '#233c56', perch: [waterfront(-30.9, P.y + 1.1, -37)] }); // prettier-ignore
  L.flock({ at: downtown(19.5, -47.2), y: P.y + 0.04, n: 5, r: 1.2, k: 1, c: '#8f93ad', beak: '#e8a35c', perch: [waterfront(16.2, P.y + 6.4, -39.9)] }); // prettier-ignore
}
