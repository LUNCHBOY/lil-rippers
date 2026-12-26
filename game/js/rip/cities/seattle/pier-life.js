// Cast and release from the last piling. No inventory or passport entries:
// the three catches are a short repeatable game during this visit.
import { FISH as F, PIER as P, LIGHT } from './pier-plan.js';
import { paint, salmon } from './pier.js';
import { SEA } from './ground.js';
import { skyWheel } from './sky-wheel.js';
const { PI, sin, cos, min, hypot } = Math;
const navy = '#233c56',
  gold = '#ffc250',
  cream = '#fff2d4',
  red = '#ec363e';
function fishing(L, splash) {
  const kit = L.secrets,
    x = F.x,
    z = F.z,
    y = P.y;
  const top = [x + 0.91, y + 2.16, z - 2.76];
  L.put((o) => {
    o.rod([x + 0.73, y + 0.03, z - 0.5], [x + 0.73, y + 1.18, z - 0.5], 0.082, paint(navy));
    o.rod([x + 0.69, y + 0.76, z - 0.16], top, 0.045, paint(gold, { r2: 0.012 }));
    o.rod([x + 0.57, y + 1.25, z - 0.81], [x + 0.85, y + 1.25, z - 0.81], 0.125, paint(navy));
  });
  const line = L.put((o) => o.rod([0, 0, 0], [0, 0, 1], 0.009, paint(cream, { seg: 4, open: 1 })), top);
  const bob = L.put((o) => {
    o.lathe(
      [0, 0, 0],
      [
        [0, -0.17],
        [0.13, -0.09],
        [0.155, 0.04, cream],
        [0.145, 0.13],
        [0.039, 0.21],
        [0.031, 0.34],
        [0, 0.34],
      ],
      paint(red, { seg: 10 }),
    );
    o.ball([0, 0.36, 0], 0.051, paint(gold));
  });
  const fish = L.put((o) => salmon(o));
  const put = (u, v, w) => {
    bob.position.set(u, v, w);
    line.lookAt(u, v, w);
    line.scale.z = hypot(u - top[0], v - top[1], w - top[2]);
  };
  const reset = () => {
    bob.visible = line.visible = fish.visible = false;
  };
  reset();
  let board = null,
    t = 0,
    wait = 0,
    score = 0,
    stage = '',
    moving = false;
  const play = (name) => kit.sound(name);
  const cast = () => {
    t = 0;
    stage = 'cast';
    wait = 1.92 + Math.random() * 1.85;
    board.score(score + ' / 3');
    board.goal('Watch the float. Reel when it dips!');
    board.note('Walk away to stop');
    bob.visible = line.visible = true;
    fish.visible = false;
    put(top[0], top[1] - 0.5, top[2]);
  };
  function finish(message) {
    if (!board) return;
    if (message) board.end(score === 3, message);
    else board.close();
    board = null;
    kit.screen?.free(game);
    reset();
  }
  const game = {
    name: 'fishing',
    hands(a) {
      moving = hypot(a.mx, a.mz) > 0.28 || a.jump;
      return !moving;
    },
    hint() {
      return stage === 'caught' ? null : ['use', stage === 'bite' ? 'Reel now!' : 'Reel in'];
    },
    press(action) {
      if (action === 'pause') {
        finish();
        return true;
      }
      if (action !== 'use') return false;
      if (stage === 'caught') return true;
      if (stage !== 'bite') {
        play('late');
        finish('Too early! Wait for the splash.');
        return true;
      }
      score++;
      stage = 'caught';
      t = 0;
      board.score(score + ' / 3');
      board.goal('Salmon! Let it swim free.');
      board.note('');
      fish.visible = true;
      bob.visible = line.visible = false;
      play(score === 3 ? 'won' : 'piece');
      return true;
    },
    end() {
      finish();
    },
    step(dt) {
      if (!board) return;
      if (moving) {
        finish();
        return;
      }
      t += dt;
      const farX = x - 2.81,
        farZ = z - 8.3;
      if (stage === 'caught') {
        const u = min(1, t / 1.36);
        fish.position.set(farX + 0.8 - 2.3 * u, SEA - 0.34 + 2.86 * 4 * u * (1 - u), farZ + 1.64 * u);
        fish.rotation.set(0, PI + 0.24, (u - 0.5) * 2.28);
        if (u >= 1) {
          splash(fish.position.toArray(), 1.46);
          L.play('splash', fish.position.toArray(), 15);
          if (score === 3) finish('Three salmon released!');
          else cast();
        }
        return;
      }
      const u = min(1, t / 0.48);
      if (u === 1 && t - dt < 0.48) splash([farX, SEA, farZ], 0.69);
      if (stage === 'cast' && t >= wait) {
        stage = 'bite';
        splash([farX, SEA, farZ], 1.7);
        L.play('splash', [farX, SEA, farZ], 17, 1);
        board.goal('A bite! Reel now!');
        board.note('');
      }
      const bite = stage === 'bite';
      const dip = bite ? -0.16 + 0.14 * sin(22 * t) : 0.054 + 0.066 * sin(4 * t);
      put(
        top[0] + u * (farX - top[0]),
        top[1] + u * (SEA + dip - top[1]) + 1.46 * 4 * u * (1 - u),
        top[2] + u * (farZ - top[2]),
      );
      if (bite && t > wait + 1.45 - score * 0.19) {
        play('late');
        finish('It got away! Try again.');
      }
    },
  };
  kit.list.push(game);
  L.touch('pier-rod', 'Go fishing', [x, y + 0.93, z - 0.41], 1.86, () => {
    const s = kit.screen;
    if (!s || board) return;
    s.take(game);
    s.body.put(x - 0.21, y, z + 0.58, PI);
    s.view.yaw = PI;
    s.view.pitch = -0.52;
    s.view.snap();
    moving = false;
    score = 0;
    board = kit.tally({ title: 'Catch & Release' });
    cast();
  });
}
function orca(o) {
  const ink = '#172740';
  const body = [
    [-2.8, 0.14],
    [-2.15, 0.27],
    [-0.9, 0.64],
    [0.3, 0.8],
    [1.23, 0.72],
    [1.87, 0.55],
    [2.17, 0.23],
    [2.21, 0.02],
  ];
  for (let i = 0; i < body.length - 1; i++)
    for (let j = 0; j < 12; j++) {
      const at = (u, v) => {
        const [x, r] = body[u],
          a = (v * PI) / 6;
        return [x, cos(a) * r, sin(a) * r];
      };
      o.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], paint(j > 3 && j < 8 ? cream : ink, { two: 1 }));
    }
  o.poly(
    [
      [-1, 0.47, 0],
      [-0.93, 1.84, 0],
      [-0.62, 1.52, 0],
      [0.1, 0.66, 0],
    ],
    paint(ink, { two: 1 }),
  );
  for (const s of [-1, 1]) {
    o.poly(
      [
        [-2.4, 0, 0],
        [-3.21, -0.15, 1.23 * s],
        [-3.04, -0.05, 0],
      ],
      paint(ink, { two: 1 }),
    );
    o.poly(
      [
        [0.2, -0.3, 0.65 * s],
        [1, -0.3, 0.62 * s],
        [-0.12, -0.76, 1.45 * s],
        [-0.48, -0.65, 1.37 * s],
      ],
      paint(ink, { two: 1 }),
    );
    o.rod([0.86, 0.21, 0.684 * s], [1.32, 0.22, 0.636 * s], 0.14, paint(cream, { r2: 0.098 }));
  }
}
function lighthouse(L, splash, ferry) {
  const y = P.y + LIGHT.y,
    { x, z } = LIGHT;
  const lamp = L.put(
    (o) => {
      for (const k of [-1, 1]) {
        o.rod([0, 0, k * 1.27], [0, 0, k * 1.51], 0.42, paint(navy));
        o.rod([0, 0, k * 1.46], [0, 0, k * 1.55], 0.33, { m: 'glow', s: null, c: '#fffde5', seg: 12 });
      }
    },
    [x, y + 1.99, z],
  );
  const pair = [1.23, 0.82].map((s) => {
    const g = L.put(orca);
    g.scale.setScalar(s);
    g.visible = false;
    return g;
  });
  let show = 20;
  L.touch('signal', 'Sound the foghorn', [x, y + 0.89, z - 1.75], 1.63, () => {
    if (show < 6.4) return;
    show = 0;
    L.play('horn', [x, y + 1, z], 33, 1.1);
    ferry.orcas();
    const screen = L.secrets.screen;
    if (screen) {
      // The tower would be between the camera and the lookout. Step to
      // the east corner of the gallery and look out past the lens.
      screen.body.put(x + 2.62, y, z - 1.04, PI);
      const view = screen.view;
      view.yaw = PI;
      view.pitch = -0.48;
      view.snap();
    }
  });
  L.each((dt, t) => {
    lamp.rotation.y = t * 1.36;
    if (show > 7) return;
    show += dt;
    pair.forEach((g, i) => {
      const u = (show - 1.05 - i * 2.4) / 2.6;
      g.visible = u > 0 && u < 1;
      if (!g.visible) return;
      const v = 4 * u * (1 - u);
      g.position.set(x + 0.76 + u * 13 - i * 11, SEA - 2.1 + (i ? 6.43 : 8.2) * v, z - 21 - i * 5);
      g.rotation.z = (0.5 - u) * 2.27;
      const before = u - dt / 2.6;
      const wasAbove = 4 * before * (1 - before) * (i ? 6.43 : 8.2) > 2.1;
      const above = g.position.y > SEA;
      if (wasAbove !== above) {
        const at = [g.position.x, SEA, g.position.z];
        splash(at, 2.5);
        L.play('splash', at, 48, 1.15);
      }
    });
  });
}
export function pierLife(L, splash, ferry) {
  skyWheel(L);
  fishing(L, splash);
  lighthouse(L, splash, ferry);
  const cat = L.cat({ at: [-5.24, P.y + 0.66, -48.7], yaw: 1.19, loaf: true, c: '#ef913c', collar: '#ec445c' });
  L.touch('fish-cat', 'Pet the market cat', [-5.24, P.y + 0.85, -48.7], 1.38, () => {
    cat.happy = 3;
    L.play('purr', [-5.24, P.y + 1, -48.7], 7, 1);
  });
  L.flock({
    at: [-8.8, -47.55],
    y: P.y + 0.04,
    n: 5,
    r: 1.24,
    k: 1.43,
    c: '#f7f3ee',
    beak: gold,
    tips: navy,
    perch: [[-8.88, P.y + 1.1, -54.9]],
  });
}
