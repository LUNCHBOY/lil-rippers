// The valley seen broadside. The crane and all three hoop lanes share a plane.
import { THREE } from '../../../render.js';
import { C } from './look.js';
import { COATS, basket, envelope } from './balloon.js';
import { has } from '../../fx/bank.js';
import { Flight, GLASSES, TOP, SECS, WON, REACH } from './flight.js';
const { min, max, sin, cos, exp, PI } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  /** where the flight is: x and z of its middle, and its lowest height. North of the garden, the near rocks are far below */
  AT = [7, 1.5, -30],
  R = 2.2,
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
export function fly(L, api, flame) {
  const F = new Flight(), { root, screen } = api, { body } = screen,
    was = { x: body.me.x, y: body.me.y, z: body.me.z, yaw: body.me.yaw },
    add = (draw) => { const g = L.map.model({ kind: 'c.piece', draw }); root.add(g); return g; },
    ship = add(own), fire = add(flame), small = (body.a.tall || 1.7) < SMALL ? 0.34 : 0,
    crate = small ? add((o) => o.box([0, small / 2, -0.28], [0.6, small, 0.42], W(C.wood2))) : null,
    kites = GLASSES.map(() => add(waiter)), cups = GLASSES.map(() => add((o) => glass(o, 1.25))),
    rope = add((o) => o.rod([0, 0, 0], [0, -1, 0], 0.04, W('#592546', { seg: 6 }))),
    hook = add((o) => {
      o.rod([0, 0.34, 0], [0, -0.18, 0], 0.075, W(C.iron));
      for (const d of [-1, 1]) {
        o.rod([0, -0.18, 0], [d * 0.28, -0.1, 0], 0.085, W(C.madder));
        o.rod([d * 0.28, -0.1, 0], [d * 0.32, 0.13, 0], 0.07, W(C.madder));
      }
    }),
    pose = api.pose('basket', { with: { pull: 0 } }),
    feet = { x: 0, y: 0, z: 0, yaw: PI, vx: 0, vz: 0 },
    [cx, base, z] = AT, y = base + TOP + 0.45,
    // Each ring is the hook's real capture width. The glass hangs below it.
    rings = GLASSES.map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(REACH - 0.12, REACH, 36),
        new THREE.MeshBasicMaterial({ color: '#fff4b0', side: THREE.DoubleSide }));
      root.add(ring);
      return ring;
    });
  root.userData.game = { flight: F };
  let roar = 0, blow = null, heat = 0, note = 0;
  const place = () => {
    const x = cx + F.x;
    ship.position.set(x, y, z);
    ship.rotation.z = -F.vx * 0.004;
    fire.position.set(x, y + 2.78, z);
    crate?.position.set(x, y, z);
    feet.x = x;
    feet.y = y + 0.02 + small;
    feet.z = z - 0.28;
    body.carry(1e-4, feet);
    rope.position.set(x, y, z + 0.15);
    rope.scale.y = y - (base + F.y);
    hook.position.set(x, base + F.y, z + 0.15);
    for (let k = 0; k < F.trays.length; k++) {
      const q = F.trays[k], g = kites[k], ring = rings[k], carrying = F.cargo === q;
      ring.visible = q.active;
      ring.position.set(cx + q.x, base + q.y, z);
      g.visible = q.active || carrying;
      g.position.set(carrying ? x : cx + q.x, base + (carrying ? F.y : q.y) - 2.08, z);
      g.scale.setScalar(0.55);
      g.rotation.z = carrying ? 0 : -q.vx * 0.023;
      cups[k].visible = q.got && !carrying;
      cups[k].position.set(x + (k - 2) * 0.27, y + 1.13, z + 0.56);
    }
  };
  place();
  const distance = max(19.8, 20 / (L.app.cam.aspect || 1.6));
  api.camera([cx, base + 7.35, z + distance], [cx, base + 7.35, z], 52, 0.12);
  const finish = () => api.done(F.score >= WON, F.score, F.score >= WON ? 'All five aboard!' : F.score + ' trays · lead the moving rings');
  api.goal('Hook all 5 tea trays', 'Steer the hook through a ring');
  api.score(0, '0 / 5');
  api.move('steer', 'A / D');
  api.say('Hold to lower · release to reel in');
  api.time(SECS, finish);
  return {
    step(dt) {
      dt = min(dt, 0.05);
      const what = !api.over && F.step(dt, api.hands), held = F.drop;
      if (pose?.with) pose.with.pull = held ? 1 : 0;
      heat += ((held ? 1 : 0) - heat) * (1 - exp(-dt * 14));
      fire.visible = heat > 0.05;
      fire.scale.set(1, max(0.01, heat * (1.5 + 0.25 * sin(api.t * 29))), 1);
      if (held && (roar -= dt) < 0) ((roar = has('anatolia/burner-2') ? 1.5 : 0.34), (blow = L.play('roar', [body.me.x, body.me.y + 2, body.me.z], 60, 0.8)));
      if (!held) (roar = 0), blow?.stop(0.12), (blow = null);
      place();
      if (what === 'got') {
        api.score(F.score, F.score + ' / 5');
        api.play('glass', [feet.x, feet.y + 1, feet.z], 60, 1.3);
        api.kit.moment?.small?.([feet.x, base + F.y, z]);
        api.note('Tea aboard!');
        note = 0.55;
      } else if (what) {
        if (what === 'miss') api.sound('late');
        api.note(what === 'miss' ? 'Miss · steer during the drop' : 'Reeled in · hold for lower rings');
        note = 0.8;
      } else if ((note -= dt) <= 0) api.note(F.reel ? 'Reeling in' : 'Catch the gold rings');
      if (F.over && !api.over) finish();
    },
    end() {
      blow?.stop(0.12);
      body.act(null);
      body.put(was.x, was.y, was.z, was.yaw);
      screen.view.snap();
    },
  };
}
