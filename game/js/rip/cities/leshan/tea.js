// A long pour: tea out of a spout as long as an arm, into five open cups, one after the other. Hold and the pot tips, the stream flies further; let
// go and it falls short. Each cup stands somewhere else on the table, the last two are pushed along while you pour. A cup counts when it is full to
// the rim. Whoever spills too much of one gets the next. The numbers without a page are in pour.js, tests/city-leshan.test.mjs pours a few rounds.
import { THREE } from '../../../render.js';
import { POUR } from './plan.js';
import { cup as cupOf } from './house.js';
import { Pour, CUPS, SECS, WON } from './pour.js';
import { has } from '../../fx/bank.js';
const { min, max, sin, cos, PI, exp } = Math;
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
  K = 1.55, // the cups of the game are a little larger, so that one sees the tea rise
  TIP = new THREE.Vector3();
export function tea(L, api) {
  const F = new Pour(),
    { root, screen } = api,
    [cx, cy, cz] = POUR.cup,
    [px, py, pz] = POUR.at,
    cups = CUPS.map((_, i) => {
      const g = L.map.model({ kind: 'c.piece', draw: (out) => cupOf(out, 0, 0, 0, { open: true, c: i % 2 ? '#dfe9e6' : '#f4efe4' }) }), // prettier-ignore
        top = disc(0.055, '#e29a3c');
      g.scale.setScalar(K);
      g.add(top);
      g.top = top;
      top.position.y = 0.03;
      top.visible = false;
      g.visible = false;
      root.add(g);
      return g;
    }),
    pool = root.add(disc(0.09, '#c98a3e', 0.75)).children.at(-1),
    ring = root.add(disc(0.035, '#ffe2a6')).children.at(-1),
    run = root.add(thread()).children.at(-1),
    pose = api.pose('longpour', { with: { tip: 0 } });
  root.userData.game = { pour: F };
  let wet = 0,
    quiet = 0,
    jet = null,
    at = 0;
  pool.visible = ring.visible = run.visible = false;
  screen.body.put(px, py, pz, POUR.yaw);
  // she comes over and watches the spout
  screen.folk?.stage?.('leshan-riplord', { x: cx + 1.15, y: py, z: cz - 0.75, yaw: -PI / 2 - 0.35 }, 'watch');
  api.camera([cx - 0.42, cy + 1.12, cz + 1.95], [cx - 0.5, cy + 0.16, cz], 44);
  api.score(0);
  api.say('Hold to pour');
  api.time(SECS, () => api.done(F.full >= WON, F.full));
  return {
    pour: F,
    step(dt) {
      dt = min(dt, 0.05);
      const what = api.over ? '' : F.step(dt, api.hands.held);
      if (api.over) F.v = max(0, F.v - dt * 2), (F.runs = false);
      if (pose?.with) pose.with.tip = F.v;
      if (F.runs) api.say(null);
      // the cups: the one that counts stands on the table, the full ones at its edge
      at += (F.cup - at) * (1 - exp(-dt * 12));
      for (let i = 0; i < cups.length; i++) {
        const g = cups[i],
          now = i === F.i;
        g.visible = i < F.i ? F.done[i] : now && !F.over;
        if (now) g.position.set(cx + at, cy + max(0, F.wait) * 0.3, cz);
        else if (g.visible) g.position.lerp(TIP.set(cx + 0.28 - (i % 3) * 0.24, cy, cz - 0.26 - 0.0 * i), 1 - exp(-dt * 7));
        const k = now ? F.fill : F.done[i] ? 1 : 0;
        g.top.visible = k > 0.02;
        g.top.position.y = 0.032 + 0.05 * k;
        g.top.scale.setScalar(0.55 + 0.45 * k);
      }
      // the stream, from the end of the spout
      run.visible = F.runs && !F.over;
      const lx = cx + F.lands,
        ly = F.hit ? cy + (0.03 + 0.05 * F.fill) * K : Math.abs(F.lands) < 0.37 ? cy + 0.004 : py + 0.006; // beside the table it lands on the floor
      if (run.visible) {
        if (pose?.at) pose.at('tip', TIP);
        else TIP.set(px + 1.03, py + 1.05, pz);
        run.set(TIP.x, TIP.y, TIP.z, lx, ly, cz, api.t);
        if (!F.hit && (quiet -= dt) < 0) (quiet = 0.8), L.play('miss', POUR.cup, 9, 0.6);
        // one stream that goes on for as long as it runs into the cup
        if (F.hit && !(jet && (jet.t += dt) < jet.long)) (jet = { t: 0, long: has('leshan/tea-pour') ? 2.9 - F.fill * 0.9 : 0.55 }), (jet.take = L.play('pour', POUR.cup, 9, 1, F.fill)); // prettier-ignore
      }
      if (jet && !(run.visible && F.hit)) jet.take?.stop(), (jet = null);
      ring.visible = run.visible;
      ring.position.set(lx, ly + 0.003, cz);
      ring.scale.setScalar(0.7 + 0.5 * ((api.t * 3) % 1));
      if (run.visible && !F.hit) (wet = min(1, wet + dt * 0.5)), pool.position.set(pool.visible ? pool.position.x + (lx - pool.position.x) * dt * 3 : lx, ly - 0.001, cz); // prettier-ignore
      else wet = max(0, wet - dt * 0.12);
      pool.visible = wet > 0.02;
      pool.scale.set(0.4 + 1.6 * wet, 1, 0.3 + 0.9 * wet);
      if (what === 'full') screen.folk?.stage?.('leshan-riplord', undefined, 'cheer'), api.score(F.full), api.play('cups', POUR.cup, 9, 1.2), api.kit.moment?.small?.([cx + at, cy + 0.12, cz]); // prettier-ignore
      if (what === 'lost') api.sound('late');
      if (F.over && !api.over) api.done(F.full >= WON, F.full);
    },
    end() {
      jet?.take?.stop();
      screen.folk?.stage?.('leshan-riplord', null);
    },
  };
}
