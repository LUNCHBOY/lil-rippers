// Fill four cups on the spinning tea tray. The white sight stays level with their rims.
import { THREE } from '../../../render.js';
import { POUR } from './plan.js';
import { cup as cupOf } from './house.js';
import { Pour, K, SECS, WON, SPILL } from './pour.js';
import { has } from '../../fx/bank.js';
const { min, max, sin, cos, PI } = Math;
const N = 14,
  S = 6;
/** the stream: a thin round thread through the air. set() moves its points, nothing new is made */
function thread() {
  const g = new THREE.BufferGeometry(),
    P = new Float32Array(N * S * 3),
    ix = [];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + ((i + 1) % S); ix.push(a, b, b + S, a, b + S, a + S); } // prettier-ignore
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f0b25a', side: THREE.DoubleSide }));
  m.frustumCulled = false;
  m.set = (ax, ay, az, bx, by, bz, t) => {
    for (let j = 0; j < N; j++) {
      const k = j / (N - 1),
        x = ax + (bx - ax) * k,
        z = az + (bz - az) * k,
        y = ay + (by - ay) * k * k,
        r = 0.0085 * (1 - 0.35 * k) * (1 + 0.16 * sin(k * 30 - t * 40));
      for (let i = 0; i < S; i++) {
        const a = (i / S) * 2 * PI,
          o = (j * S + i) * 3;
        P[o] = x + cos(a) * r * 0.8;
        P[o + 1] = y + cos(a) * r * 0.5;
        P[o + 2] = z + sin(a) * r;
      }
    }
    g.attributes.position.needsUpdate = true;
  };
  return m;
}
const disc = (r, c, o = 1) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 22).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })); // prettier-ignore
    m.frustumCulled = false;
    return m;
  },
  TIP = new THREE.Vector3();
function band(root, r, color, w, y) {
  const g = new THREE.RingGeometry(r, r + w, 72, 1, PI / 2).rotateX(-PI / 2),
    m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color }));
  m.position.y = y;
  root.add(m);
  m.fill = (v) => g.setDrawRange(0, 6 * Math.round(72 * min(1, v)));
  return m;
}
export function tea(L, api) {
  const F = new Pour(),
    { root, screen } = api,
    [cx, cy, cz] = POUR.cup,
    [px, py, pz] = POUR.at,
    table = new THREE.Group(),
    tray = disc(0.379, '#6c352c'),
    saucer = disc(0.35, '#28575e'),
    rim = K * 0.089,
    spill = band(table, 0.355, '#ff603f', 0.022, 0.005),
    cups = F.cups.map(({ i }) => {
      const g = L.map.model({ kind: 'c.piece', draw: (out) => cupOf(out, 0, 0, 0, { open: true, c: i % 2 ? '#dfe9e6' : '#f4efe4' }) }),
        top = disc(0.061, '#e29a3c'),
        inside = disc(0.03, '#76647a'),
        bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.059, 24, 1, true),
          new THREE.MeshStandardMaterial({ color: '#eddaba', side: THREE.DoubleSide })),
        fill = band(g, 0.079, '#72ffc5', 0.012, 0.02);
      const lip = band(g, 0.059, '#ffedc0', 0.007, 0.089);
      inside.position.y = 0.03;
      bowl.position.y = 0.0595;
      g.scale.setScalar(K);
      g.add(inside, top, bowl);
      table.add(g);
      return { g, top, fill, inside, lip, bowl };
    }),
    pool = disc(0.06, '#c98a3e', 0.85),
    ring = band(table, 0.028, '#fff9db', 0.011, rim + 0.004),
    edge = band(table, 0.019, '#292549', 0.027, rim + 0.002),
    run = root.add(thread()).children.at(-1),
    pose = api.pose('longpour', { with: { tip: 0.15 } });
  root.userData.game = { pour: F, ring, run };
  table.position.set(cx, cy + 0.045, cz);
  root.add(table);
  table.add(tray, saucer, pool);
  saucer.position.y = 0.002;
  const trim = [band(table, 0.345, '#f6be6e', 0.005, 0.004), band(table, 0.073, '#f6be6e', 0.005, 0.004)];
  let wet = 0, quiet = 0, jet = null;
  pool.visible = run.visible = false;
  screen.body.put(px, py, pz, POUR.yaw);
  screen.folk?.stage?.('leshan-riplord', { x: cx + 1.15, y: py, z: cz - 0.75, yaw: -PI / 2 - 0.35 }, 'watch');
  api.camera([cx, cy + 1.57, cz + 0.87], [cx - 0.06, cy + 0.09, cz], 39, 0.18);
  const finish = () => {
    const won = F.full === WON;
    api.done(won, F.full, won ? (F.lost < 0.18 ? 'Spotless service!' : 'Tea is served!') : F.lost >= SPILL ? 'Too much spilled' : 'Time’s up');
  };
  api.goal('Fill all 4 cups', 'Aim at any cup · Red rim tracks spills');
  api.move('Aim');
  api.say('Hold to pour');
  api.score(0);
  return {
    step(dt) {
      const h = api.hands;
      if (api.over) {
        run.visible = false;
        jet?.take?.stop();
        jet = null;
        return;
      }
      if (h.held && !F.t) api.time(SECS, finish);
      const event = F.step(dt, h.held, h.mx, -h.mz, h.dx, h.dy);
      if (pose?.with) pose.with.tip = F.runs ? 0.65 + F.x * 0.6 : 0.15;
      if (F.t) api.note(`${Math.min(100, Math.floor(100 * F.lost / SPILL))}% spill used · Mint rings show fill`);
      for (const c of F.cups) {
        const { g, top, fill } = cups[c.i];
        g.position.set(c.x, 0.003, c.z);
        top.visible = c.fill > 0;
        top.position.y = 0.032 + 0.055 * c.fill;
        top.scale.setScalar(0.55 + 0.45 * c.fill);
        fill.fill(c.fill);
      }
      spill.fill(F.lost / SPILL);
      ring.position.set(F.x, rim + 0.008, F.z);
      edge.position.set(F.x, rim + 0.006, F.z);
      run.visible = F.runs;
      if (F.runs) {
        if (pose?.at) pose.at('tip', TIP);
        else TIP.set(px + 1.03, py + 1.05, pz);
        run.set(TIP.x, TIP.y, TIP.z, cx + F.x, table.position.y + rim, cz + F.z, api.t);
      }
      quiet -= dt;
      if (event === 'spill') {
        wet = min(1, wet + dt * 5);
        pool.position.set(F.x, 0.006, F.z);
        if (quiet <= 0) (quiet = 0.4), L.play('miss', POUR.cup, 9, 0.6);
      } else wet = max(0, wet - dt);
      pool.visible = wet > 0;
      pool.scale.setScalar(wet);
      if (F.hit && !(jet && (jet.t += dt) < jet.long)) {
        jet = { t: 0, long: has('leshan/tea-pour') ? 1.9 : 0.55, take: L.play('pour', POUR.cup, 9, 1, F.hit.fill) };
      }
      if (jet && !F.hit) jet.take?.stop(), (jet = null);
      if (event === 'full') {
        api.score(F.full);
        api.play('cups', POUR.cup, 9, 1.2);
        api.kit.moment?.small?.([cx + F.x, table.position.y + rim, cz + F.z]);
        screen.folk?.stage?.('leshan-riplord', undefined, 'cheer');
      }
      if (F.over) finish();
    },
    end() {
      jet?.take?.stop();
      for (const m of [tray, saucer, pool, ring, edge, spill, run, ...trim, ...cups.flatMap(c => [c.top, c.fill, c.inside, c.lip, c.bowl])]) m.material.dispose();
      screen.folk?.stage?.('leshan-riplord', null);
    },
  };
}
