// The flight as one sees it: your balloon over the valley, small ones with tea that come towards you, and strokes in the air that show the wind of
// every height. The rules are in flight.js.
import { THREE } from '../../../render.js';
import { C } from './look.js';
import { COATS, basket, envelope } from './balloon.js';
import { has } from '../../fx/bank.js';
import { Flight, GLASSES, LOW, HIGH, SECS, SPEED, WON, STEADY, SIDE, UP, DOWN, wind, far } from './flight.js';
const { min, max, sin, cos, exp, PI, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  /** where the flight is: x and z of its middle, and its lowest height. North of the garden, the near rocks are far below */
  AT = [7, 1.5, -30],
  R = 2.2,
  CLEAR = R + 1.2, // metres from middle to middle, and two balloons pass without touching
  STROKES = 22,
  SMALL = 1.45; // whoever is shorter gets a crate under their feet
const own = (out) => {
  basket(out);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    out.rod([a * 0.7, 1.1, b * 0.52], [a * 0.34, 2.45, b * 0.3], 0.025, W('#7a3f38', { seg: 5 }));
    out.rod([a * 0.34, 2.45, b * 0.3], [a * 0.36, 3.5, b * 0.36], 0.012, { m: 'thin', c: C.iron, s: null, seg: 4 });
  } // prettier-ignore
  out.box([0, 2.46, 0], [0.8, 0.06, 0.7], W('#d5dbe8'));
  for (const x of [-0.18, 0.18]) out.lathe([x, 2.5, 0], [[0.12, 0], [0.14, 0.22], [0.09, 0.3], [0, 0.3]], { m: 'metal', c: '#d5dbe8', s: null, seg: 8 }); // prettier-ignore
  envelope(out, R, 3.45 + 1.42 * R, COATS[0]);
  // the handle, on a cord
  out.rod([0.24, 2.44, -0.44], [0.24, 1.2, -0.44], 0.009, W(C.madder, { seg: 5 }));
};
const glass = (out, k = 1) => {
  out.lathe(
    [0, 0, 0],
    [
      [0.12, 0],
      [0.13, 0.02],
      [0, 0.02],
    ].map(([r, y]) => [r * k, y * k]),
    W('#fff1d6', { seg: 12 }),
  );
  out.lathe([0, 0.02 * k, 0], [[0.05, 0], [0.075, 0.05], [0.05, 0.12], [0.082, 0.21], [0, 0.2, '#d9622e']].map(([r, y, c]) => [r * k, y * k, ...(c ? [c] : [])]), { ...W('#ef6a2a', { seg: 12 }), m: 'glow' }); // prettier-ignore
};
/** a small balloon with a tray under it. The tray at 0, as high as the rim of your basket */
const TEA = (i, k) => (k > 3 && k < 6 ? '#e0322f' : i % 2 ? '#ffc52e' : '#ffd95a'),
  waiter = (out) => {
    const r = 0.95;
    out.lathe(
      [0, -0.05, 0],
      [
        [0.46, 0],
        [0.52, 0.06],
        [0, 0.05],
      ],
      W('#e2b04a', { seg: 14 }),
    );
    glass(out, 2.1);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; out.rod([sin(a) * 0.48, 0, cos(a) * 0.48], [sin(a) * 0.13, 1.05, cos(a) * 0.13], 0.01, W(C.madder, { seg: 4 })); } // prettier-ignore
    envelope(out, r, 1.02 + 1.42 * r, TEA, 12, 'glow');
    // ribbons under it: one sees from far away how high it flies
    for (const [x, c] of [[-0.2, C.madder], [0, C.saffron], [0.2, C.sea]]) out.poly([[x - 0.05, -0.05, 0], [x + 0.05, -0.05, 0], [x + 0.09, -1.0, 0.1], [x - 0.02, -1.12, 0.1]], { m: 'thin', c, s: null, two: 1 }); // prettier-ignore
  };
// The tray's reach at the basket, independent of perspective. Four dashes
// frame the same ellipse as far(). Its centre is the rim, not the balloon.
function reach(root) {
  const g = new THREE.RingGeometry(0.97, 1, 48),
    p = g.attributes.position,
    m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff3cb', side: THREE.DoubleSide }));
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXY(i, p.getX(i) * SIDE, y * (y > 0 ? DOWN : UP));
  }
  const triangles = [];
  for (let j = 0; j < 48; j++)
    if ((j + 4) % 12 < 8) triangles.push(...g.index.array.subarray(j * 6, j * 6 + 6));
  g.setIndex(triangles);
  root.add(m);
  m.visible = false;
  return m;
}
export function fly(L, api, flame) {
  const replay = api.kit.store.has('anatolia.fly'),
    F = new Flight(replay ? GLASSES.length : WON, replay),
    { root, screen } = api,
    target = reach(root),
    { body } = screen,
    was = { x: body.me.x, y: body.me.y, z: body.me.z, yaw: body.me.yaw },
    add = (draw) => { const g = L.map.model({ kind: 'c.piece', draw }); root.add(g); return g; }, // prettier-ignore
    ship = add(own),
    fire = add(flame),
    small = (body.a.tall || 1.7) < SMALL ? 0.34 : 0,
    crate = small ? add((o) => o.box([0, small / 2, -0.28], [0.6, small, 0.42], W(C.wood2))) : null,
    kites = GLASSES.map(() => add(waiter)),
    cups = GLASSES.map(() => add((o) => glass(o, 1.2))),
    pose = api.pose('basket', { with: { pull: 0 } }),
    from = { x: 0, y: 0, z: 0 },
    look = { x: 0, y: 0, z: 0 },
    feet = { x: 0, y: 0, z: 0, yaw: PI, vx: 0, vz: 0 };
  // strokes of white in the air, that go with the wind of their height
  const air = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 0.05), new THREE.MeshBasicMaterial({ color: '#fff6e4', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }), STROKES), // prettier-ignore
    M = new THREE.Matrix4(),
    S = Array.from({ length: STROKES }, (_, i) => ({ x: ((i * 7.3) % 26) - 13, y: LOW + 0.5 + ((i * 0.618) % 1) * (HIGH + 1 - LOW), z: -3 - ((i * 5.1) % 13) })); // prettier-ignore
  air.frustumCulled = false;
  root.add(air);
  root.userData.game = { flight: F };
  for (const g of [ship, ...kites, ...cups, fire])
    g.traverse((m) => m.isMesh && ((m.castShadow = false), (m.frustumCulled = false)));
  let heat = 0,
    roar = 0,
    blow = null,
    creak = 2,
    result = 0,
    last = '',
    lean = 0;
  const place = (dt, first) => {
    const x = AT[0] + F.x,
      y = AT[1] + F.y + 0.05 * sin(F.t * 1.3),
      z = AT[2],
      k = first ? 1 : 1 - exp(-dt * 3.2);
    lean += (-0.05 * F.vx - lean) * (first ? 1 : 1 - exp(-dt * 2));
    ship.position.set(x, y, z);
    ship.rotation.z = lean * 0.35;
    fire.position.set(x, y + 2.78, z);
    crate?.position.set(x, y, z);
    feet.x = x;
    feet.y = y + 0.02 + small;
    feet.z = z - 0.28;
    body.carry(1e-4, feet);
    // a little to the right and above, so that the balloon is not in front of what comes
    from.x += (x * 0.9 + 0.7 + 3.1 - from.x) * k;
    from.y += (y + 3.1 - from.y) * k;
    from.z = z + 10.4;
    look.x += (x * 0.9 + 0.7 + 0.5 - look.x) * k;
    look.y += (y + 2.5 - look.y) * k;
    look.z = z - 9;
  };
  place(0, true);
  api.camera(() => from, () => look, 56, 0.001); // prettier-ignore
  const finish = () => {
    if (F.score < WON) api.note('Low winds go left · high winds go right');
    api.done(F.score >= WON, F.score, F.score < WON ? 'Missed the trays' : F.score === GLASSES.length ? 'All five aboard!' : 'Tea collected!');
  };
  api.goal(replay ? 'Catch 4 trays · try for all 5' : 'Steady in 4 of 5 rings until green', 'Low wind blows left · high blows right');
  api.score(0);
  api.say('Hold to rise · release to drop');
  api.time(SECS, finish);
  return {
    step(dt) {
      dt = min(dt, 0.05);
      const held = !api.over && api.hands.held,
        i = F.i,
        what = api.over ? (F.step(dt, F.y < 5), '') : F.step(dt, held);
      target.visible = !F.over && !api.over;
      if (target.visible) {
        const [t, x, y] = F.route[F.i];
        target.position.set(AT[0] + x, AT[1] + y + 1.1, AT[2]);
        target.material.color.set(F.steady >= STEADY ? '#6cf5c8' : F.aligned ? '#ffd23e' : '#fff3cb');
        if (what) {
          result = 0.85;
          api.note(what === 'got' ? 'Tray aboard!' : 'Missed · hover until green');
        }
        if ((result -= dt) <= 0 && F.t > 1.5) {
          const tip = F.advice + ' · ' + max(1, Math.ceil(t - F.t)) + 's';
          if (tip !== last) api.note((last = tip));
        }
      }
      heat += ((held ? 1 : 0) - heat) * (1 - exp(-dt * 14));
      if (pose?.with) pose.with.pull = held ? 1 : 0;
      fire.visible = heat > 0.05;
      fire.scale.set(1 + 0.12 * sin(api.t * 37), heat * (1.5 + 0.25 * sin(api.t * 29)), 1 + 0.12 * cos(api.t * 33));
      if (held && (roar -= dt) < 0) ((roar = has('anatolia/burner-2') ? 1.5 : 0.34), (blow = L.play('roar', [body.me.x, body.me.y + 2, body.me.z], 60, 0.8)));
      if (!held) (roar = 0), blow?.stop(0.12), (blow = null);
      if ((creak -= dt) < 0) (creak = 3.5 + 3 * Math.random()), L.play('creak', [body.me.x, body.me.y + 1, body.me.z], 60, 0.6);
      place(dt);
      for (let k = 0; k < kites.length; k++) {
        const g = kites[k],
          [t, x, y] = F.route[k],
          d = (t - F.t) * SPEED,
          got = F.got[k];
        // they come out of the haze, small at first. Behind you they climb out of the picture: the camera is there
        g.visible = d < 34 && d > -8;
        if (!g.visible) continue;
        const up = (got ? max(0, F.t - t) ** 2 * 1.2 : 0) + max(0, -1.5 - d) ** 2 * 0.4;
        // one you do not get at goes round you: none ever flies through your balloon as if it were yours
        const dx = x - F.x,
          round = got ? 0 : min(1, max(0, far(dx, y - F.y) - 1) * 2.5) * max(0, CLEAR - abs(dx)) * min(1, max(0, (7 - d) / 5));
        g.position.set(
          AT[0] + x + (dx < 0 ? -round : round) + 0.12 * sin(F.t + k),
          AT[1] + y + 1.1 + up + 0.1 * sin(F.t * 1.1 + k * 2),
          AT[2] - 1.0 - d,
        );
        g.scale.setScalar(min(1, (34 - d) / 5));
        g.rotation.y = 0.4 * sin(F.t * 0.5 + k);
      }
      for (let k = 0; k < cups.length; k++) {
        // what you have caught stands on the rim
        cups[k].visible = !!F.got[k];
        cups[k].position.set(ship.position.x + (k - 2) * 0.27, ship.position.y + 1.13, ship.position.z + 0.56);
      }
      for (let k = 0; k < S.length; k++) {
        const s = S[k],
          v = wind(s.y - 1.1);
        s.x += v * dt * 1.5;
        if (s.x > 13) s.x -= 26;
        if (s.x < -13) s.x += 26;
        const l = max(0.001, min(1, abs(v) / 1.4)) * min(1, (13 - abs(s.x)) / 3);
        M.makeScale(l, 1, 1).setPosition(ship.position.x * 0.9 + s.x + 0.7, AT[1] + s.y, AT[2] + s.z);
        air.setMatrixAt(k, M);
      }
      air.instanceMatrix.needsUpdate = true;
      if (what === 'got') api.score(F.score), api.play('glass', [body.me.x, body.me.y + 1, body.me.z], 60, 1.3), api.kit.moment?.small?.([AT[0] + F.route[i][1], AT[1] + F.route[i][2] + 1.3, AT[2] - 1]); // prettier-ignore
      if (what === 'miss') api.sound('late');
      if (F.over && !api.over) finish();
    },
    end() {
      blow?.stop(0.12);
      target.material.dispose();
      air.geometry.dispose();
      air.material.dispose();
      body.act(null);
      body.put(was.x, was.y, was.z, was.yaw);
      screen.view.snap();
    },
  };
}
