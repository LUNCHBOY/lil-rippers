// Boules on the square. Three throws: hold and a ring runs out along the ground, let go and the ball comes to lie there: it lands before it and rolls
// the rest, unless it meets another one. As in the real game what counts is how many of yours lie nearer to the small one than the best of the other
// side. Bachir has already thrown, and well. Balls knock each other about, and the small one too. The numbers are in field.js
import { THREE } from '../../../render.js';
import { PITCH, UP } from './plan.js';
import { PLAY } from './hidden.js';
import { has } from '../../fx/bank.js';
import { Field, R, SMALL, FILL, reach } from './field.js';
const { sin, cos, PI, hypot, min, max, abs } = Math;
const steel = (c, line) => {
  const g = new THREE.SphereGeometry(R, 20, 14),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    p = g.attributes.position,
    A = new THREE.Color(c),
    B = new THREE.Color(line);
  for (let i = 0; i < n; i++) (abs(abs(p.getY(i)) - R * 0.3) < R * 0.09 ? B : A).toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.15 }));
};
const flat = (g, c, o = 1) => {
  const m = new THREE.Mesh(g.rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); // prettier-ignore
  m.renderOrder = 3;
  return m;
};
/** api: docs/notes/secrets.md. rest: what usually lies on the pitch, put away meanwhile */
export function boules(L, api, rest) {
  const F = new Field(),
    { root, screen } = api,
    folk = screen.folk,
    ball = (c, l) => root.add(steel(c, l)).children.at(-1),
    small = root.add(new THREE.Mesh(new THREE.SphereGeometry(SMALL, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffb020', roughness: 0.6 }))).children.at(-1), // prettier-ignore
    his = F.his.map(() => ball('#4f79c4', '#dfe8f6')),
    mine = [],
    ring = root.add(flat(new THREE.RingGeometry(0.2, 0.27, 30), '#ffffff')).children.at(-1),
    // a chalk circle as wide as his best ball is away: inside of it is better
    line = root.add(flat(new THREE.RingGeometry(0.975, 1, 48), '#ffffff', 0.8)).children.at(-1),
    shade = [0, 1, 2, 3, 4, 5].map(() =>
      root.add(flat(new THREE.CircleGeometry(R * 1.05, 14), '#5a4468', 0.35)).children.at(-1),
    );
  let pose = api.pose('boules', { wind: 0 }),
    p = 0,
    up = 1,
    a = F.to, // one looks at the small one. Whoever wants to go round something turns
    free = false, // what is held from before does not count
    hold = false,
    wait = 0,
    state = 'aim',
    hits = 0,
    best = 0,
    seen = 0;
  // for tools/scenes/marseille-secrets.mjs, which plays it with keys
  root.userData.game = { field: F, get p() { return p; }, get a() { return a; } }; // prettier-ignore
  rest.visible = false;
  screen.body.put(PLAY.x, UP, PLAY.z, PI);
  folk?.stage?.('marseille-5', { x: PITCH.x + PITCH.w / 2 + 0.6, z: F.small.z + 0.4, yaw: -PI / 2 }, 'watch');
  const behind = (s = 0.6) =>
      api.camera([PLAY.x + 0.75, UP + 2.35, PLAY.z + 2.3], [PITCH.x, UP + 0.1, F.small.z + 0.6], 40, s),
    over = (s = 0.5) => api.camera([F.small.x + 0.5, UP + 2.5, F.small.z + 2.3], [F.small.x, UP, F.small.z], 40, s);
  behind();
  api.score(0);
  api.say('Hold, then let go');
  const lay = (dt) => {
    small.position.set(F.small.x, UP + SMALL, F.small.z);
    const all = [...F.his, ...F.mine],
      M = [...his, ...mine];
    for (let i = 0; i < shade.length; i++) shade[i].visible = false;
    shade[5].visible = true;
    shade[5].scale.setScalar(0.55);
    shade[5].position.set(F.small.x, UP + 0.008, F.small.z);
    for (let i = 0; i < M.length; i++) {
      const b = i < all.length ? all[i] : F.fly?.b,
        m = M[i];
      if (!b) continue;
      const y = i < all.length ? R : F.fly.y,
        v = hypot(b.vx, b.vz);
      m.position.set(b.x, UP + y, b.z);
      if (v > 0.01) m.rotateOnWorldAxis(AX.set(b.vz / v, 0, -b.vx / v), (v * dt) / R);
      if (shade[i]) (shade[i].visible = true), shade[i].position.set(b.x, UP + 0.008, b.z);
    }
    line.position.set(F.small.x, UP + 0.012, F.small.z);
    line.scale.setScalar(max(0.05, min(...F.his.map((b) => F.away(b)))));
  };
  const spot = () => [F.mine.at(-1).x, UP + 0.05, F.mine.at(-1).z];
  return {
    field: F,
    step(dt) {
      dt = min(dt, 0.05);
      const h = api.hands;
      if (state === 'aim' && !api.over) {
        a = max(-0.32, min(0.32, a + h.dx * 0.35 + h.mx * dt * 0.35));
        // whoever presses while the last one still rolls has not pressed for nothing
        if (!h.held) free = true;
        if (h.hit || (h.held && free && !hold)) (hold = true), (p = 0), (up = 1);
        if (hold) {
          p += (up * dt) / FILL;
          if (p > 1) (p = 1), (up = -1);
          if (p < 0) (p = 0), (up = 1);
          if (pose?.with) pose.with.wind = min(1, 0.25 + p);
        }
        ring.visible = true;
        const d = reach(p);
        ring.position.set(PLAY.x + sin(a) * d, UP + 0.02, PLAY.z - cos(a) * d);
        ring.material.color.set(hold ? '#ffd23e' : '#ffffff');
        ring.scale.setScalar(1 + (hold ? 0 : 0.08 * sin(api.t * 4)));
        if (hold && (h.let || !h.held)) {
          hold = false;
          pose?.let?.();
          state = 'go';
          wait = 0.16;
          api.say(null);
        }
      } else if (state === 'go' && (wait -= dt) < 0) {
        ring.visible = false;
        F.throw(p, a);
        mine.push(ball('#f2574a', '#fff1d6'));
        ours() ? L.play('throw', PLAY.at, 14) : api.sound('throw', 'soft');
        state = 'fly';
        wait = 0;
      } else if (state === 'fly') {
        const go = F.step(dt);
        if (F.landed) (F.landed = false), ours() ? L.play('lands', spot(), 24) : api.sound('step', 'thud'), api.kit.moment?.small?.([F.mine.at(-1).x, UP + 0.05, F.mine.at(-1).z]), over(); // prettier-ignore
        if (F.hits > hits) (hits = F.hits), ours() ? L.play('clack', spot(), 24) : api.sound('hit', 'steel');
        if (!go) {
          state = 'look';
          wait = 0.95;
          best = F.points();
          api.score(best);
          if (best > seen) folk?.stage?.('marseille-5', undefined, 'cheer');
          seen = best;
        }
      } else if (state === 'look' && (wait -= dt) < 0) {
        if (F.mine.length === 3) {
          state = 'end';
          over(0.2);
          api.done(best >= 1, best);
        } else (state = 'aim'), (p = 0), (a = F.to), behind(0.5);
      }
      lay(dt);
    },
    end() {
      pose = null;
      rest.visible = true;
      folk?.stage?.('marseille-5', null);
    },
  };
}
const AX = new THREE.Vector3(),
  ours = () => has('marseille/boule-clack');
