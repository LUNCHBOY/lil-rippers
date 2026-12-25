// A long pour: tea out of a spout as long as an arm, into five covered cups, one after the other. Hold and the pot tips, the stream flies further; let
// go and it falls short. Each cup stands somewhere else on the table, the last two are pushed along while you pour. A cup counts when it is full to
// the rim. Whoever spills too much of one gets the next. The numbers without a page are in Pour, tests/city-leshan.test.mjs pours a few rounds.
import { THREE } from '../../../render.js';
import { POUR } from './plan.js';
import { cup as cupOf } from './house.js';
const { min, max, abs, sin, cos, PI, hypot, exp } = Math;
export const SECS = 50,
  WON = 3, // so many full cups, and it is yours
  FROM = 0.3, // tipped so far, and it runs
  WIDE = 0.1, // half the mouth of a cup, metres
  FULL = 2.1, // seconds of tea in one cup
  SPILL = 2.4; // seconds beside it, then it is wiped up and the next one comes
/** where the cups stand, along the table, and how far they are pushed to and fro */
export const CUPS = [
  [0.02, 0],
  [-0.2, 0],
  [0.22, 0],
  [-0.05, 0.13],
  [0.1, 0.17],
];
export class Pour {
  constructor() {
    this.v = 0; // how far it is tipped, 0..1
    this.w = 0;
    this.i = 0;
    this.t = 0;
    this.fill = 0;
    this.lost = 0;
    this.full = 0;
    this.wait = 0.5; // a new cup is put down
    this.runs = this.hit = false;
    this.done = [];
  }
  get over() {
    return this.i >= CUPS.length;
  }
  /** where the tea lands, from the middle of the table */
  get lands() {
    return -0.52 + (1.06 * (this.v - FROM)) / (1 - FROM);
  }
  get cup() {
    const [x, to] = CUPS[min(this.i, CUPS.length - 1)];
    return x + to * sin(this.t * 0.9);
  }
  /** what: 'full', 'lost' or '' */
  step(dt, held) {
    this.w += ((held ? 1.5 : -1.7) - this.w * 2.4) * dt;
    this.v += this.w * dt;
    if (this.v < 0) (this.v = 0), (this.w = max(0, this.w));
    if (this.v > 1) (this.v = 1), (this.w = min(0, this.w));
    this.runs = this.v > FROM;
    this.hit = false;
    if (this.over) return '';
    if ((this.wait -= dt) > 0) return '';
    this.t += dt;
    if (!this.runs) return '';
    this.hit = abs(this.lands - this.cup) < WIDE;
    if (this.hit) this.fill += dt / FULL;
    else this.lost += dt;
    if (this.fill < 1 && this.lost < SPILL) return '';
    const what = this.fill >= 1 ? 'full' : 'lost';
    if (what === 'full') this.full++;
    this.done.push(this.fill >= 1);
    this.i++;
    this.t = this.fill = this.lost = 0;
    this.wait = 0.75;
    return what;
  }
}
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
      const g = L.map.model({ kind: 'c.piece', draw: (out) => cupOf(out, 0, 0, 0, { c: i % 2 ? '#dfe9e6' : '#f4efe4' }) }), // prettier-ignore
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
    at = 0;
  pool.visible = ring.visible = run.visible = false;
  screen.body.put(px, py, pz, POUR.yaw);
  // she comes over and watches the spout
  screen.folk?.stage?.('leshan-riplord', { x: cx + 1.15, y: py, z: cz - 0.75, yaw: -PI / 2 - 0.35 }, 'watch');
  api.camera([cx - 0.42, cy + 0.72, cz + 2.05], [cx - 0.5, cy + 0.16, cz], 44);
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
        if ((quiet -= dt) < 0) (quiet = 0.55), api.play(F.hit ? 'pour' : 'splash', POUR.cup, 9, F.hit ? 0.5 + F.fill * 0.5 : 0.35);
      }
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
      screen.folk?.stage?.('leshan-riplord', null);
    },
  };
}
