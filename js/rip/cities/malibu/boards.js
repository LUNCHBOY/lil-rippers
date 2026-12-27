// Three real boards at the waterline. Friends can take separate waves.
import { C } from './look.js';
import { board } from './beach.js';
import { spray } from './animals.js';
import { DOCKS, GOAL, ashore, launch, needsAir, target, rideWave } from './surf.js';
const { sin, cos, atan2, PI, abs, min, max, hypot, exp } = Math;

const COLOURS = [
  [C.lemon, C.red, C.white],
  [C.coral, C.navy, C.lemon],
  [C.mint, C.teal2, C.white],
];
const wall = (c) => ({ c, m: 'wall', two: 1, s: null });
function longboard(o, [base, rail, trim]) {
  const put = (z, x, y) => [-x, y + 0.035 * z * z, z];
  board(o, 2.68, put, [base, trim, rail], {
    w: 0.41,
    t: 0.066,
    marks: [
      [-0.87, -0.69, rail],
      [-0.67, -0.56, trim],
      [-0.043, 0.043, trim],
      [0.56, 0.67, trim],
      [0.69, 0.87, rail],
    ],
  });
  // A pair of tail fins and a striped pad for the back foot.
  for (const s of [-1, 1]) {
    o.poly(
      [
        [-0.12 * s, 0, -0.62],
        [-0.12 * s, 0, -1.01],
        [-0.15 * s, -0.21, -1.11],
        [-0.15 * s, -0.19, -1.02],
      ],
      wall(rail),
    );
    for (let i = 0; i < 7; i++) {
      const z = -0.96 + i * 0.093,
        w = 0.166 + i * 0.008;
      o.poly(
        [
          put(z, 0.026 * s, 0.078),
          put(z + 0.02, w * s, 0.078),
          put(z + 0.092, w * s, 0.078),
          put(z + 0.071, 0.026 * s, 0.078),
        ],
        wall(i === 1 ? trim : C.navy),
      );
    }
  }
  o.ball([0, 0.109, 0.904], 0.088, { ...wall(trim), seg: 10, rings: 4, scale: [1, 0.11, 1] });
}

// Twin sheets of spray peel off the rails as speed builds.
function wake(o) {
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = 0.32 + i * 0.09,
        z = 0.15 - 0.17 * i,
        h = 0.28 + 0.18 * sin(i * 2.7);
      const foam = { m: 'glow', two: 1, s: null, c: i % 2 ? '#b5f1f3' : '#fffbee' };
      o.poly(
        [
          [side * 0.12, 0, z],
          [side * x, 0.06, z - 0.34],
          [side * (x + 0.15), h, z - 0.5],
          [side * (x - 0.03), h * 0.47, z - 0.12],
        ],
        foam,
      );
      o.poly(
        [
          [side * (x + 0.14), h + 0.06, z - 0.6],
          [side * (x + 0.22), h + 0.09, z - 0.62],
          [side * (x + 0.23), h + 0.16, z - 0.7],
        ],
        foam,
      );
    }
}

// A gold star on the face or a high coral star for an aerial.
function star(o, air) {
  const rim = air ? C.red : '#dc6525',
    gold = air ? C.pink : C.lemon,
    at = (i, r, z) => {
      const a = (PI * i) / 5;
      return [sin(a) * r, cos(a) * r, z];
    };
  for (let i = 0; i < 10; i++) {
    const a = i % 2 ? 0.22 : 0.43,
      b = i % 2 ? 0.43 : 0.22;
    o.poly([[0, 0, 0.15], at(i, a, 0.04), at(i + 1, b, 0.04)], wall(i % 2 ? gold : air ? C.coral : '#fff39a'));
    o.poly([at(i, a, 0.04), at(i + 1, b, 0.04), at(i + 1, b * 1.16, -0.015), at(i, a * 1.16, -0.015)], wall(rim));
  }
  if (air)
    for (const dir of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = dir * 0.38,
          y = -i * 0.119;
        o.poly(
          [
            [x, y, 0],
            [x + dir * (0.39 - 0.093 * i), y + 0.12, 0],
            [x + dir * (0.19 - 0.062 * i), y - 0.065, 0],
            [x * 0.82, y - 0.088, 0],
          ],
          wall(C.white),
        );
      }
}

const controls = {
  keys: 'A / D to carve · W to pump · Space to jump',
  touch: 'Drag to carve · Push up to pump · Tap Jump',
  pad: 'Left stick to carve and pump · A to jump',
};
const shortest = (a) => atan2(sin(a), cos(a));

export function boards(L, S) {
  const kit = L.secrets,
    stars = [false, true].map((air) => L.put((o) => star(o, air))),
    tail = L.put(wake),
    splash = L.put(spray),
    all = [...stars, tail, splash],
    crest = [],
    soundAt = [0, 0, 0];
  let card,
    pin,
    best = 0;
  const hide = () => {
    for (const g of all) g.visible = false;
  };
  hide();
  for (const [i, dock] of DOCKS.entries()) {
    const home = ashore(dock);
    const r = L.ride('malibu.board' + i, {
      at: dock.slice(0, 3),
      yaw: dock[3],
      words: 'Surf',
      leave: 'Go ashore',
      r: 2.23,
      pose: 'surf',
      far: 2.05,
      seats: [[0, 0.068, 0]],
      with: { lean: 0, low: 0.32, trim: 0 },
      draw: (o) => longboard(o, COLOURS[i]),
      idle(s) {
        s.y = max(dock[1], S.high(s.x, s.z, L.t + 40) + 0.054);
        s.roll = 0.029 * sin(L.t * 1.9 + i);
        s.pitch = 0.018 + 0.014 * sin(L.t * 2 + i);
      },
      on(s) {
        const { view } = kit.screen;
        view.yaw = PI;
        view.pitch = -0.26;
        launch(s, L.t + 40);
        L.play('fall', dock, 19, 0.85);
        card = kit.tally({ title: 'Zuma Surf', goal: 'Catch the next swell', best: best ? best + ' / ' + GOAL : '' });
      },
      step(s, h, dt) {
        const t = L.t + 40 + dt,
          before = s.hits,
          tricks = s.tricks,
          was = s.phase,
          jumped = s.air > 0;
        if (rideWave(s, h, dt, t, dock) === false) {
          const won = s.hits === GOAL;
          best = max(best, s.hits);
          card.end(won, won ? 'Clean sweep!' : s.hits + ' stars · Catch another wave', best + ' / ' + GOAL);
          card = null;
          return false;
        }
        // Let the camera follow the wave. Steering swings the board under the
        // rider, never the entire horizon back and forth on every cutback.
        const view = kit.screen.view;
        r.turned = s.yaw;
        view.yaw += shortest(s.look - view.yaw) * (1 - exp(-8 * dt));
        view.pitch += (-0.26 - view.pitch) * (1 - exp(-6 * dt));
        soundAt[0] = s.x;
        soundAt[1] = s.y;
        soundAt[2] = s.z;
        if (!jumped && s.air) L.play('arm', soundAt, 23, 1.35);
        if (jumped && !s.air) L.play('fall', soundAt, 20, 1.2);
        if (was === 'glide' && s.phase === 'launch') best = max(best, before);
        if (s.tricks > tricks) kit.sound('gate', { n: s.tricks });
        if (s.hits > before) {
          kit.sound(s.hits === GOAL ? 'won' : 'gate', { n: s.hits });
          kit.moment.small([s.x, s.y + 0.7, s.z]);
          kit.screen.parts?.hands?.rumble?.(0.18, 0.3, 95);
        }
        const high = needsAir(s),
          done = s.hits === GOAL;
        card.score(s.hits + ' / ' + GOAL + (s.tricks ? '  +' + s.tricks + (s.tricks === 1 ? ' spin' : ' spins') : ''));
        card.controls(controls[h.device] || controls.keys);
        card.goal(
          s.phase === 'launch'
            ? 'Catch the swell and collect five stars'
            : s.phase === 'glide'
              ? 'Jump to catch another wave'
              : done
                ? 'Clean sweep! Turn and jump for a spin'
                : high
                  ? 'Jump for the winged star'
                  : 'Carve through the gold star',
        );
        const riding = s.phase === 'ride',
          marked = riding && !done;
        for (const [j, g] of stars.entries()) g.visible = marked && j === +high;
        if (marked) {
          const x = target(s),
            z = S.crest(x, s.k, t, crest)[0] + 0.14,
            y = S.high(x, z, t) + (high ? 2.25 : 1.12) + 0.087 * sin(t * 5),
            g = stars[+high];
          g.position.set(x, y, z);
          g.rotation.set(-0.06, PI + 0.3 * sin(3 * t), 0.15 * sin(4.1 * t));
          // When the target lies outside the camera, point along the wave.
          const cam = kit.app.cam,
            v = (pin ||= cam.position.clone()).set(x, y + 0.7, z).project(cam);
          const side = v.x < -0.91 ? 'left' : v.x > 0.91 ? 'right' : '';
          card.mark(
            side ? (side === 'left' ? 5 : 95) : 50 + 50 * v.x,
            side ? 46 : max(16, min(75, 50 - 50 * v.y)),
            s.hits + 1,
            side,
          );
        } else card.mark(-100, -100, '', '');
        const speed = hypot(s.vx, s.vz);
        L.hold('swell', soundAt, 27, s.air ? 0.1 : min(1, 0.22 + speed * 0.14));
        tail.visible = !s.air && speed > 0.42;
        if (tail.visible) {
          const x = s.x - sin(s.yaw) * 1.02,
            z = s.z - cos(s.yaw) * 1.02,
            height = S.high(x, z, t);
          tail.position.set(x, height - 0.052, z);
          tail.rotation.y = s.yaw;
          const k = min(1.2, 0.56 + 0.1 * speed);
          tail.scale.set(k, k * (0.65 + 0.13 * sin(31 * t)), k);
        }
        splash.visible = s.land > 0;
        if (splash.visible) {
          splash.position.set(s.x, s.y - 0.17, s.z);
          splash.scale.setScalar(1.55 * sin((PI * s.land) / 0.22) + 0.01);
        }
      },
      off: () => home,
      done(s) {
        hide();
        card?.close();
        card = null;
        r.to(...dock);
        const view = kit.screen?.view;
        if (view) {
          view.yaw = PI;
          view.pitch = -0.13;
          view.snap();
        }
      },
    });
  }
}
