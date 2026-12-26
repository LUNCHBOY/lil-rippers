// A pocket-sized game of tir. Aim and roll, then use the next red to dislodge any blues left inside.
import { THREE } from '../../../render.js';
import { PITCH, UP } from './plan.js';
import { PLAY } from './hidden.js';
import { has } from '../../fx/bank.js';
import { Field, R, SMALL, SHOTS, BASE, BLUES, RADIUS } from './field.js';
const { PI, hypot, abs } = Math;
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
    x = PITCH.x, z = PLAY.z - 4.65,
    add = m => root.add(m).children.at(-1),
    balls = [
      add(new THREE.Mesh(new THREE.SphereGeometry(SMALL, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffdc24' }))),
      ...F.his.map(() => add(steel('#214ebf', '#caecff'))),
    ],
    shade = Array.from({ length: BLUES + 1 + SHOTS }, () => add(flat(new THREE.CircleGeometry(R * 1.06, 16), '#4c3751', 0.38))),
    chalk = add(flat(new THREE.RingGeometry(RADIUS - 0.022, RADIUS + 0.022, 72), '#ffffff')),
    sight = add(flat(new THREE.RingGeometry(R, R + 0.041, 28), '#fc4828')),
    centre = add(flat(new THREE.CircleGeometry(0.034, 12), '#fc4828')),
    origin = add(flat(new THREE.RingGeometry(R, R + 0.025, 24), '#fc4828')),
    path = add(new THREE.InstancedMesh(new THREE.CircleGeometry(0.022, 8).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fffbe0' }), 36)),
    matrix = new THREE.Matrix4(),
    pose = api.pose('boules', { with: { wind: 0.7 } });
  rest.visible = false;
  root.userData.game = { field: F, sight, balls };
  screen.body.put(PLAY.x, UP, PLAY.z, PI);
  folk?.stage?.('marseille-5', { x: x + PITCH.w / 2 + 0.6, z, yaw: -PI / 2 }, 'watch');
  api.camera([x, UP + 5.44, z + 1.6], [x, UP, z + 0.66], 55, 0.18);
  api.goal('Knock all 3 blues out · Keep yellow in', '4 reds · Aim past a blue to hit hard');
  api.move('Aim');
  api.say('Roll a red');
  api.score(0);
  chalk.position.set(x, UP + 0.035, z);
  origin.position.set(x, UP + 0.04, z + BASE);
  path.frustumCulled = false;
  shade[0].scale.setScalar(SMALL / R);
  let previous = 0, hits = 0, pulse = 0;
  const at = b => [x + b.x, UP + b.r, z + b.z];
  return {
    step(dt) {
      const h = api.hands;
      if (api.over) return;
      F.aim(h.mx, -h.mz, dt, h.dx, h.dy);
      if (h.hit && F.throw()) {
        balls.push(add(steel('#f5482d', '#ffe3b0')));
        pulse = 1;
        pose?.let?.();
        ours() ? L.play('throw', PLAY.at, 14) : api.sound('throw', 'soft');
        const left = SHOTS - F.mine.length;
        api.note(left ? `${left} left · Aim past blue for power` : 'Last red');
      }
      const moving = F.step(dt);
      pulse = Math.max(0, pulse - dt * 5);
      origin.scale.setScalar(1 + pulse);
      for (let i = 0; i < shade.length; i++) {
        const b = F.all[i];
        shade[i].visible = !!b;
        if (!b) continue;
        balls[i].position.set(...at(b));
        shade[i].position.set(x + b.x, UP + 0.014, z + b.z);
        const v = hypot(b.vx, b.vz);
        if (v > 0.01) balls[i].rotateOnWorldAxis(AX.set(b.vz / v, 0, -b.vx / v), v * dt / b.r);
      }
      if (hits !== F.hits) {
        hits = F.hits;
        const p = at(F.contact);
        ours() ? L.play('clack', p, 24) : api.sound('hit', 'steel');
        api.kit.moment?.small?.(p);
      }
      const score = F.points();
      if (previous !== score) {
        api.score(score);
        if (previous < score) api.sound('gate', { n: score });
        previous = score;
      }
      const ready = F.mine.length < SHOTS && !F.over;
      sight.visible = centre.visible = path.visible = ready;
      sight.position.set(x + F.x, UP + 0.055, z + F.z);
      centre.position.copy(sight.position);
      path.count = Math.floor(hypot(F.x, F.z - BASE) / 0.13);
      for (let i = 0; i < path.count; i++) {
        const k = i / path.count;
        path.setMatrixAt(i, matrix.makeTranslation(x + F.x * k, UP + 0.042, z + BASE + (F.z - BASE) * k));
      }
      path.instanceMatrix.needsUpdate = true;
      if (!moving && F.over) {
        origin.visible = false;
        const won = !F.out && score === BLUES;
        if (won) folk?.stage?.('marseille-5', undefined, 'cheer');
        api.done(won, score, F.out ? 'Yellow went out!' : won ? `Cleared in ${F.mine.length} rolls` : `${score} blues out of 3`);
      }
    },
    end() {
      path.dispose();
      for (const m of root.children) m.material?.dispose();
      rest.visible = true;
      folk?.stage?.('marseille-5', null);
    },
  };
}
const AX = new THREE.Vector3(),
  ours = () => has('marseille/boule-clack');
