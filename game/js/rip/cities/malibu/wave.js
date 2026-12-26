// Catch a Wave: what one sees of it. The wave stands still in its own picture and travels along the beach: behind you it breaks, ahead it is a clear wall.
// Long light strokes run through it towards the white water, that is what makes it fast. How one rides it stands in surf.js.
import { THREE } from '../../../render.js';
import { HUE, tone, dice } from '../kit/draw.js';
import { board } from './beach.js';
import { spray } from './animals.js';
import { SHORE, sandAt } from './ground.js';
import { Surf, SECS, WAVES, WIPEOUT, RUSH, PAIR, FOAM, high, wall, lies, place } from './surf.js';
import { C } from './look.js';
const { sin, cos, PI, min, max, exp, abs } = Math,
  G = (c, o) => ({ m: 'glow', c, s: null, ...o }),
  smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  FROM = -5, // where along the beach it begins, how fast it goes, how far out
  PACE = 2.0,
  OUT = -31,
  BACK = [8.9, -9.7, PI + 0.75], // where one stands afterwards: x, z, yaw
  lip = (u) => PI / 2 + 1.05 * smooth(3.6, 0.2, u) * smooth(-3, 0, u);
const WORDS = 'Hold to climb · release to drop';
export const COLOURS = [HUE.cream, HUE.red, C.teal];
/** the wall and its back. The strokes in it have edges, as everything here has */
function water(out) {
  const U = [];
  for (let u = -15; u < 34; u += u > -1 && u < 5 ? 0.5 : u < 14 ? 1 : 2) U.push(u);
  const N = 9,
    r = dice(5),
    K = ['#1f7fae', '#2389b5', '#2f9dbd', '#3fb0c0', '#5cc4c4', '#7fd6cb', '#a3e4d4', '#c9f1e4', '#f2fffa'];
  for (let i = 0; i < U.length - 1; i++) {
    const [u, v] = [U[i], U[i + 1]];
    for (let j = 0; j < N; j++) {
      const at = (w, k) => wall(w, (lip(w) * k) / N),
        c = tone(K[j], (r() - 0.5) * 0.07 - 0.05 * smooth(8, 26, u));
      out.poly([at(u, j), at(v, j), at(v, j + 1), at(u, j + 1)], G(c, { two: 1 }));
    }
    // its back runs out into the sea
    const back = (w, k) => { const [x, y, z] = wall(w, PI / 2); return [x, y * (1 - k) ** 1.7 - 0.08 * k, z - 6.5 * k]; }; // prettier-ignore
    for (let j = 0; j < 4; j++) out.poly([back(v, j / 4), back(u, j / 4), back(u, (j + 1) / 4), back(v, (j + 1) / 4)], G(tone('#2a8db4', -0.05 * j + (r() - 0.5) * 0.06), { two: 1 })); // prettier-ignore
  }
  // the edge of the crest: torn where it falls over, further ahead only a thin white line that swells and thins out
  for (let u = -1; u < 26;) {
    const near = smooth(9, 0.5, u),
      l = r.in(0.5, 0.95) + 0.5 * (1 - near),
      k = near * r.in(0.05, 0.34),
      m = r.in(0.3, 0.7),
      b = (0.035 + 0.05 * abs(sin(u * 0.9))) * smooth(26, 12, u) + 0.05 * near,
      P = (t, up, d = 0) => { const [x, y, z] = wall(u + l * t, lip(u + l * t)); return [x, y + up, z + d]; }; // prettier-ignore
    out.poly([P(0, -b, 0.03), P(1, -b, 0.03), P(1, 0.03, -0.05), P(m + 0.18, 0.03 + k * 0.7, -0.07), P(m, 0.04 + k, -0.09), P(m - 0.22, 0.03 + k * 0.55, -0.07), P(0, 0.03, -0.05)], G('#ffffff', { two: 1 })); // prettier-ignore
    u += l * 0.97;
  }
}
/** white water: heaps on heaps, shaded blue where they lie under each other. k: which half of them */
function foam(out, k) {
  const r = dice(31 + k * 7);
  for (let i = 0; i < 26; i++) {
    const u = 0.35 - 13 * (i / 26) ** 1.3 + r.in(-0.3, 0.3),
      h = high(u),
      f = r(),
      y = h * (0.12 + 0.72 * f) * (u > -1 ? 0.8 : 1),
      z = 2.5 * (1 - f) ** 1.2 + r.in(-0.25, 0.35),
      q = r.in(0.4, 0.78) * (0.65 + 0.35 * h);
    out.ball([u, y - 0.12, z - 0.05], q * 1.04, G(['#a9d9e2', '#bfe4ea'][i % 2], { seg: 9, rings: 6 }));
    out.ball([u + 0.05, y + 0.07, z + 0.07], q * 0.93, G(i % 3 ? '#ffffff' : '#eefafa', { seg: 9, rings: 6 }));
  }
}
/** two floats of the fishermen on one line, red and white, with a wreath of kelp. How large and how far apart: surf.js */
function buoy(out) {
  out.ball([0, 0.16, 0], 0.32, G(C.red, { seg: 14, rings: 9 }));
  out.lathe([0, 0.1, 0], [[0.326, 0], [0.33, 0.07], [0.318, 0.14]], G('#fff6e4', { seg: 14 })); // prettier-ignore
  const [y2, z2] = [0.16 - 0.1 / 1.1, PAIR / 1.1];
  out.ball([0, y2, z2], 0.32, G('#ffb84a', { seg: 14, rings: 9 }));
  out.lathe([0, y2 - 0.06, z2], [[0.326, 0], [0.33, 0.07], [0.318, 0.14]], G('#fff6e4', { seg: 14 })); // prettier-ignore
  out.rod([0, 0.42, 0], [0, 0.7, 0], 0.025, G('#8a5a3c', { seg: 6 }));
  out.poly(
    [
      [0, 0.7, 0],
      [0, 0.46, 0],
      [-0.34, 0.57, 0.04],
    ],
    G(HUE.butter, { two: 1 }),
  );
  for (let i = 0; i < 9; i++) { const a = i * 0.7, l = 0.34 + 0.06 * sin(i * 2.1); out.poly([[cos(a) * 0.26, 0.05, sin(a) * 0.26], [cos(a + 0.3) * l, 0.06, sin(a + 0.3) * l], [cos(a + 0.12) * (l + 0.08), 0.02, sin(a + 0.12) * (l + 0.08)], [cos(a - 0.12) * l * 0.8, 0.03, sin(a - 0.12) * l * 0.8]], G(i % 2 ? '#8a7a34' : '#a8923c', { two: 1 })); } // prettier-ignore
}
/** a pelican on its way home, a hand's breadth over the water. It looks to +z */
function glider(out) {
  const c = '#8f8296',
    d = '#6b5f78';
  for (const [z, r] of [[-0.3, 0.07], [-0.18, 0.12], [-0.02, 0.15], [0.14, 0.13], [0.28, 0.1]]) out.ball([0, 0.02 + 0.05 * (z > 0.2), z], r, G(tone(c, 0.1 * z), { seg: 9, rings: 6 })); // prettier-ignore
  out.ball([0, 0.13, 0.4], 0.1, G('#fff3df', { seg: 10, rings: 7 }));
  out.poly(
    [
      [-0.045, 0.12, 0.46],
      [0.045, 0.12, 0.46],
      [0, 0.03, 0.9],
    ],
    G('#ffb03e', { two: 1 }),
  );
  out.poly(
    [
      [0, 0.12, 0.46],
      [0, -0.03, 0.55],
      [0, 0.03, 0.9],
    ],
    G('#f0944a', { two: 1 }),
  );
  for (const s of [-1, 1]) {
    out.ball([s * 0.075, 0.17, 0.45], 0.02, G('#2a2440', { seg: 6, rings: 4 }));
    out.poly(
      [
        [s * 0.1, 0.05, 0.2],
        [s * 0.62, 0.2, 0.26],
        [s * 0.66, 0.18, -0.08],
        [s * 0.1, 0.04, -0.18],
      ],
      G(c, { two: 1 }),
    );
    out.poly(
      [
        [s * 0.62, 0.2, 0.26],
        [s * 1.3, 0.1, 0.02],
        [s * 1.18, 0.09, -0.16],
        [s * 0.66, 0.18, -0.08],
      ],
      G(d, { two: 1 }),
    );
  }
}
/** the board lies: its nose to +z, its deck up */
const lying = (out) => board(out, 2.3, (u, v, w) => [v, w, u], COLOURS);
/** L the place, S its sea, rest the board that leans in the sand while nobody rides. It is made piece by piece while
 *  one looks round the beach, or what is missing when somebody first plays, and kept */
export function wave(L, S, rest) {
  const root = new THREE.Group(),
    M = { root, foam: [], low: [], high: [] },
    r = dice(77),
    put = (draw, k) => {
      const g = L.put(draw, k);
      root.add(g);
      return g;
    };
  root.name = 'the wave';
  root.visible = false;
  L.group.add(root);
  // each of them a few thousandths of a second. All at once they stopped the picture for a tenth, just as one had caught the wave
  const todo = [
    () => (M.wall = put(water)),
    () => ((M.foam[0] = put((o) => foam(o, 0))), (M.foam[0].name = 'foam')),
    () => ((M.foam[1] = put((o) => foam(o, 1))), (M.foam[1].name = 'foam')),
    () => ((M.board = put(lying)), (M.board.name = 'board')),
    () => M.low.push(put(buoy)),
    () => M.low.push(put(buoy)),
    () => M.high.push(put(glider)),
    () => M.high.push(put(glider)),
    () => (M.wake = put(spray)),
    () => strokes(),
  ];
  const strokes = () => {
    // the strokes that run through the wall
    const one = L.put((o) =>
        o.poly(
          [
            [-0.5, 0, 0],
            [0.32, -0.5, 0],
            [0.5, 0, 0],
            [0.1, 0.5, 0],
          ],
          G('#d9f6ee', { two: 1 }),
        ),
      ),
      m = one.isMesh ? one : one.getObjectByProperty('isMesh', true);
    M.lines = new THREE.InstancedMesh(m.geometry, m.material, 34);
    M.lines.frustumCulled = false;
    one.removeFromParent();
    root.add(M.lines);
    root.traverse((o) => ((o.castShadow = false), (o.receiveShadow = false)));
    M.runs = Array.from({ length: 34 }, () => ({ u: r.in(-1, 30), a: r.in(0.12, 1.3), l: r.in(0.5, 2.3), w: r.in(0.03, 0.075), v: r.in(0.85, 1.15) })); // prettier-ignore
  };
  // and each is drawn once at the size of a grain of sand, so that the graphics card has it before the first ride
  let wait = 4,
    grain = 0;
  L.each((dt) => {
    if (grain && !--grain) {
      root.visible = false;
      root.scale.setScalar(1);
      for (const o of root.children) o.visible = true;
      root.traverse((o) => o.isMesh && o !== M.lines && (o.frustumCulled = true));
    }
    if (!todo.length || (wait -= dt) > 0) return;
    wait = 0.3;
    todo.shift()();
    for (const o of root.children) o.visible = o === root.children.at(-1);
    root.traverse((o) => o.isMesh && (o.frustumCulled = false));
    root.position.set(FROM, SHORE.sea - 3, OUT);
    root.scale.setScalar(1e-4);
    root.visible = true;
    grain = 3;
  });
  const X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    B = new THREE.Matrix4();
  return (api) => {
    while (todo.length) todo.shift()();
    grain = 0;
    root.scale.setScalar(1);
    for (const o of root.children) o.visible = true;
    root.traverse((o) => o.isMesh && o !== M.lines && (o.frustumCulled = true));
    const { screen } = api,
      { body, view } = screen,
      s = new Surf(Math.random, body.p.tall || 1.7),
      p = { x: 0, y: 0, z: 0, yaw: PI / 2, pitch: 0, roll: 0, vx: 0, vz: 0 };
    let all = 0,
      down = 0,
      wave = 1,
      button = false, // they ride with the one button: held it goes up, let go it goes down. With a stick or W and S it stays where one leaves it
      calm = 1;
    M.root.visible = true;
    rest.visible = false;
    M.root.userData.game = s; // for tools/scenes/malibu-secrets.mjs, which rides it with keys
    const pose = api.pose('surf', { with: { lean: 0, low: 0.4, trim: 0 } }),
      lay = (dt) => {
        const x = FROM + PACE * all,
          z = OUT + 0.25 * all,
          y = SHORE.sea,
          { y: h, z: d, roll } = lies(s.u, s.h),
          sink = down ? min(1, down * 2.2) : 0;
        M.root.position.set(x, y, z);
        p.x = x + s.u - 1.6 * sink;
        p.y = y + h + 0.03 - 0.9 * sink;
        p.z = z + d;
        p.roll = roll + (s.shake ? 0.18 * sin(all * 26) * s.shake : 0);
        p.pitch = s.pitch;
        M.board.position.set(s.u, h - 0.5 * sink, d);
        M.board.rotation.set(-p.pitch + sink, PI / 2, p.roll + sink * 2, 'YXZ');
        M.wake.position.set(s.u - 1.15, h - 0.08, d - 0.1);
        M.wake.rotation.set(0, 0, 0.9);
        M.wake.scale.set(0.5, (0.45 + 0.25 * abs(s.vh) + 0.12 * sin(all * 21)) * (1 - sink) + 0.01, 0.6);
        M.foam.forEach((f, i) => {
          const k = all * (2.6 + i * 0.5) + i * PI;
          f.position.set(FOAM - 1.4 + 0.12 * sin(k), 0.1 * sin(k * 1.3), 0.12 * cos(k));
          f.scale.set(1, 1 + 0.07 * sin(k * 1.7), 1);
        });
        M.runs.forEach((q, i) => {
          q.u -= dt * RUSH * q.v;
          if (q.u < -1) q.u += 31;
          const [, y0, z0] = wall(q.u, q.a),
            [x1, y1, z1] = wall(q.u + 0.1, q.a),
            fade = smooth(-1, 1, q.u) * smooth(30, 22, q.u);
          X.set(0.1, y1 - y0, z1 - z0).normalize();
          Z.set(0, cos(q.a), sin(q.a)); // away from the wall
          Y.crossVectors(Z, X).normalize();
          Z.crossVectors(X, Y);
          B.makeBasis(X.multiplyScalar(q.l * fade + 0.001), Y.multiplyScalar(q.w * fade + 0.001), Z);
          B.setPosition(x1, y0 + Z.y * 0.03, z0 + Z.z * 0.03);
          M.lines.setMatrixAt(i, B);
        });
        M.lines.instanceMatrix.needsUpdate = true;
        const n = { low: 0, high: 0 };
        for (const g of [...M.low, ...M.high]) g.visible = false;
        for (const q of s.list) {
          const u = s.where(q);
          if (s.t < q.t || u < 0.4) continue;
          const kind = q.high ? 'high' : 'low',
            g = M[kind][n[kind]++];
          if (!g) continue;
          g.visible = true;
          const at = place(q.high, u, s.tall);
          g.rotation.set(q.high ? 0 : 0.05 * sin(all * 3), q.high ? -PI / 2 : 0, q.high ? 0.1 * sin(all * 2.4) : 0.2 + 0.1 * sin(all * 4), 'YXZ'); // prettier-ignore
          // it rocks round the middle of the float, which is what counts
          g.position.set(0, q.high ? 0 : -0.176, 0).applyEuler(g.rotation), (g.position.x += u), (g.position.y += at.y), (g.position.z += at.z); // prettier-ignore
          g.scale.setScalar((q.high ? 1.35 : 1.1) * smooth(s.t > q.t + 0.4 ? -1 : 0, 0.4, s.t - q.t));
        }
      },
      eye = { x: 0, y: 0, z: 0 },
      see = { x: 0, y: 0, z: 0 },
      look = () => {
        const x = M.root.position.x + s.u,
          { y, z } = M.root.position;
        Object.assign(eye, { x: x + 5.6, y: y + 1.75, z: z + 6.4 });
        Object.assign(see, { x: x - 0.2, y: y + 1.25, z: z + 1.0 });
      },
      begin = () => {
        api.goal('Outrun the foam · ' + WIPEOUT + ' hits wipe you out', 'Over floats · under pelicans');
        api.move('steer up or down', 'W / S');
        api.time(SECS, () => {});
        api.score(0, '0 / ' + s.list.length);
        api.say(WORDS);
        button = false;
      },
      ride = {
        id: 'malibu.wave',
        carry(dt) {
          body.carry(dt, p);
        },
        press: () => true,
        hint: () => null,
        alight() {},
      };
    begin();
    (lay(0), look());
    const shot = view.rig.request({ from: () => eye, look: () => see, fov: () => 50, blend: { in: 0.001, out: 0.001 }, maxTime: 1e6, priority: 4 }); // prettier-ignore
    screen.mount(ride);
    L.play('fall', [p.x, p.y, p.z], 30, 0.5);
    return {
      step(dt) {
        dt = min(dt, 0.05);
        all += dt;
        calm += (0.04 - calm) * (1 - exp(-4 * dt));
        S.calm(calm);
        if (!api.over && !down) {
          const h = api.hands;
          if (abs(h.mz) > 0.15) button = false;
          else if (h.hit) button = true;
          s.step(dt, button ? (h.held ? 1 : -1) : max(-1, min(1, h.mz)));
          if (s.t >= 1.6) api.note(s.advice);
          else if (wave > 1) api.note('Last wave · outrun the foam');
          if (s.hit) L.play('fall', [p.x, p.y, p.z], 30, 0.5);
          // the water hisses under the board, louder the nearer the foam is
          L.hold('ride', [p.x, p.y, p.z], 30, max(0.5, min(1.3, 1.1 - s.u * 0.09)));
          if (s.past !== api.points) {
            api.score(s.past, s.past + ' / ' + s.list.length);
            L.play('wings', [p.x, p.y, p.z], 30, 0.35);
          }
          if (s.fell) {
            down = 1e-3;
            L.play('fall', [p.x, p.y, p.z], 30, 1);
            if (wave < WAVES) {
              if (s.past) api.kit.store.best('malibu.wave', s.past);
              api.note('Wipeout! One wave left');
            } else {
              api.note('Ride mid-wave between obstacles');
              api.done(false, s.past, s.hits >= WIPEOUT ? 'Two hits · wipeout!' : 'Caught by the foam');
            }
          } else if (s.t >= SECS) api.done(true, s.past, s.hits ? 'Made it to shore!' : 'A clean ride!');
        } else if (down && (down += dt) > 1.5 && !api.over) {
          wave++;
          s.start();
          all = down = 0;
          begin();
        }
        if (pose?.with) Object.assign(pose.with, { lean: s.lean, low: 0.35 + 0.35 * s.h + (s.shake ? 0.2 : 0), trim: s.vh < -0.3 ? 0.4 : 0 }); // prettier-ignore
        (lay(dt), look());
      },
      end() {
        screen.mount(null, ride);
        shot.end(0.001);
        S.calm(1);
        M.root.visible = false;
        rest.visible = true;
        body.act(null);
        // washed up beside where the board was leaning
        body.put(BACK[0], sandAt(BACK[0], BACK[1]), BACK[1], BACK[2]);
        view.yaw = BACK[2];
        view.pitch = 0;
        view.snap();
      },
    };
  };
}
