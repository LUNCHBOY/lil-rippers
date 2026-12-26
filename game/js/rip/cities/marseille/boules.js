// Boules on the square. The ring shows first contact. Judge the remaining roll by the dots on the gravel.
// Hold both sides of the jack inside the distance set by Bachir's closest ball.
import { THREE } from '../../../render.js';
import { PITCH, UP } from './plan.js';
import { PLAY } from './hidden.js';
import { has } from '../../fx/bank.js';
import { Field, R, SMALL, FILL, DOT, reach } from './field.js';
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
    target = 2,
    { root, screen } = api,
    folk = screen.folk,
    ball = (c, l) => root.add(steel(c, l)).children.at(-1),
    small = root.add(new THREE.Mesh(new THREE.SphereGeometry(SMALL, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff63a' }))).children.at(-1), // prettier-ignore
    his = F.his.map(() => ball('#4f79c4', '#dfe8f6')),
    mine = [],
    ring = root.add(flat(new THREE.RingGeometry(0.105, 0.17, 30), '#ffbc1b')).children.at(-1),
    // A white divider separates the two scoring zones.
    line = root.add(flat(new THREE.RingGeometry(0.945, 1, 48), '#ffffff', 0.97)).children.at(-1),
    split = root.add(flat(new THREE.PlaneGeometry(0.022, 2), '#ffffff')).children.at(-1),
    path = new THREE.InstancedMesh(new THREE.CircleGeometry(0.04, 8).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff9e0' }), 28),
    matrix = new THREE.Matrix4(),
    shade = [0, 1, 2, 3, 4, 5].map(() =>
      root.add(flat(new THREE.CircleGeometry(R * 1.05, 14), '#5a4468', 0.35)).children.at(-1),
    );
  let pose = api.pose('boules', { wind: 0 }),
    p = 0,
    up = 1,
    a = 0, // the first aim is straight up the pitch. The next shot keeps the line you chose.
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
  path.frustumCulled = false;
  root.add(path);
  screen.body.put(PLAY.x, UP, PLAY.z, PI);
  folk?.stage?.('marseille-5', { x: PITCH.x + PITCH.w / 2 + 0.6, z: F.small.z + 0.4, yaw: -PI / 2 }, 'watch');
  const behind = (s = 0.6) =>
      api.camera([PLAY.x, UP + 5.65, PLAY.z + 0.3], [PITCH.x, UP + 0.1, F.small.z + 2.15], 45, s),
    over = (s = 0.5) => api.camera([F.small.x + 0.5, UP + 2.5, F.small.z + 2.3], [F.small.x, UP, F.small.z], 40, s);
  behind();
  const tip = () => `Throw ${F.mine.length + 1}/3 · Rolls ${F.dots} dots past gold`;
  api.goal('One red per half of the circle', tip());
  api.move('Aim left/right', 'A / D');
  api.score(0);
  api.say('Hold to set landing');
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
    line.scale.setScalar(max(0.05, F.radius));
    split.position.copy(line.position);
    split.scale.z = line.scale.x;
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
        if (hold && h.held) {
          p += (up * dt) / FILL;
          if (p > 1) (p = 1), (up = -1);
          if (p < 0) (p = 0), (up = 1);
          if (pose?.with) pose.with.wind = min(1, 0.25 + p);
        }
        ring.visible = true;
        const d = reach(p);
        ring.position.set(PLAY.x + sin(a) * d, UP + 0.055, PLAY.z - cos(a) * d);
        path.visible = true;
        for (let i = 0; i < path.count; i++) {
          const along = 0.75 + i * DOT;
          path.setMatrixAt(i, matrix.makeTranslation(PLAY.x + sin(a) * along, UP + 0.046, PLAY.z - cos(a) * along));
        }
        path.instanceMatrix.needsUpdate = true;
        if (hold) {
          api.say('Release to throw');
        }
        ring.scale.setScalar(1 + (hold ? 0 : 0.08 * sin(api.t * 4)));
        if (hold && (h.let || !h.held)) {
          hold = false;
          pose?.let?.();
          state = 'go';
          wait = 0.16;
          api.say('Watch the roll');
          path.visible = false;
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
          api.note(best === 2 ? 'Both halves!' : best ? (F.sides().has(-1) ? 'Left held · Aim right' : 'Right held · Aim left') : 'Outside · Watch the roll');
          if (best > seen) folk?.stage?.('marseille-5', undefined, 'cheer');
          seen = best;
        }
      } else if (state === 'look' && (wait -= dt) < 0) {
        if (F.mine.length === 3 || best === target) {
          state = 'end';
          over(0.2);
          api.done(best >= target, best, `${best}/2 halves held`);
        } else {
          state = 'aim';
          p = 0;
          api.say('Hold to set landing');
          api.note(tip());
          behind(0.5);
        }
      }
      lay(dt);
    },
    end() {
      pose = null;
      path.dispose();
      for (const m of root.children) m.material?.dispose();
      rest.visible = true;
      folk?.stage?.('marseille-5', null);
    },
  };
}
const AX = new THREE.Vector3(),
  ours = () => has('marseille/boule-clack');
