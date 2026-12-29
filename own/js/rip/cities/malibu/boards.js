// Three real boards at the waterline. Friends can take separate waves.
import { C } from './look.js';
import { board } from './beach.js';
import { spray } from './animals.js';
import { AHEAD } from './waves.js';
import './prone.js';
import { DOCKS, GOAL, LINE, ashore, launch, rideWave } from './surf.js';
const { sin, cos, atan2, PI, min, max, hypot, exp } = Math;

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
  paddle: { keys: 'W A S D to paddle', touch: 'Drag to paddle', pad: 'Left stick to paddle' },
  catch: { keys: 'S or Space to take it', touch: 'Drag down or tap Jump to take it', pad: 'Pull down or press A to take it' },
  ride: {
    keys: 'A / D to go left or right · W up, S down the wave · Space to jump',
    touch: 'Drag where you want to go · Tap Jump',
    pad: 'Left stick where you want to go · A to jump',
  },
};
const shortest = (a) => atan2(sin(a), cos(a));

export function boards(L, S) {
  const kit = L.secrets,
    // the next star, the one after it, and the one with wings
    stars = [false, false, true, true].map((air) => L.put((o) => star(o, air))),
    tail = L.put(wake),
    splash = L.put(spray),
    all = [...stars, tail, splash],
    crest = [],
    soundAt = [0, 0, 0];
  let card,
    pin,
    said = null, // how the last wave went, until the next one
    stroke = 0,
    best = 0;
  const hide = () => {
    for (const g of all) g.visible = false;
  };
  hide();
  for (const [i, dock] of DOCKS.entries()) {
    const home = ashore(dock);
    const pose = (s) => {
      const what = s.up ? 'surf' : 'prone';
      if (r.doing?.what !== what) r.doing = kit.screen.body.act(what, { with: s.with });
    };
    const r = L.ride('malibu.board' + i, {
      at: dock.slice(0, 3),
      yaw: dock[3],
      words: 'Surf',
      leave: 'Go ashore',
      r: 2.23,
      pose: 'surf',
      far: 1.7,
      seats: [[0, 0.068, 0]],
      with: { lean: 0, low: 0.32, trim: 0, power: 0 },
      draw: (o) => longboard(o, COLOURS[i]),
      idle(s) {
        s.y = max(dock[1], S.high(s.x, s.z, L.t + 40) + 0.054);
        s.roll = 0.029 * sin(L.t * 1.9 + i);
        s.pitch = 0.018 + 0.014 * sin(L.t * 2 + i);
      },
      on(s) {
        const { view } = kit.screen;
        view.yaw = PI;
        view.pitch = -0.31;
        launch(s);
        pose(s);
        said = null;
        L.play('fall', dock, 19, 0.85);
        card = kit.tally({ title: 'Zuma Surf', goal: 'Paddle out past the white water', best: best ? best + (best > 1 ? ' stars' : ' star') : '' });
      },
      step(s, h, dt) {
        const t = L.t + 40 + dt,
          { hits, tricks, phase: was, cut } = s,
          jumped = s.air > 0;
        if (rideWave(s, h, dt, t) === false) {
          card.close();
          card = null;
          return false;
        }
        pose(s);
        // It looks out to sea all the time, a little ahead of you on a wave: whichever way you push, that is the way you go.
        const view = kit.screen.view,
          riding = s.phase === 'ride',
          paddling = s.phase === 'paddle';
        r.turned = s.yaw;
        // near the sand there are flags and nets behind you
        view.far = !paddling ? 3 : s.z > -17 ? 0.6 : 1.7;
        view.yaw += shortest(PI - (riding ? 0.095 * s.vx : 0) - view.yaw) * (1 - exp(-2.6 * dt));
        view.pitch += ((paddling ? -0.31 : -0.14) - view.pitch) * (1 - exp(-2.6 * dt));
        soundAt[0] = s.x;
        soundAt[1] = s.y;
        soundAt[2] = s.z;
        if (paddling && s.with.power > 0.3 && (stroke -= dt * s.with.power) < 0) (stroke = 0.5), L.play('arm', soundAt, 23, 0.9);
        if (was === 'paddle' && s.phase === 'turn') L.play('fall', soundAt, 20, 0.7), (said = null);
        if (!jumped && s.air) L.play('arm', soundAt, 23, 1.35);
        if (jumped && !s.air) L.play('fall', soundAt, 20, 1.2);
        if (!cut && s.cut) L.play('fall', soundAt, 18, 0.45);
        if (s.tricks > tricks) kit.sound('gate', { n: s.tricks });
        if (s.hits > hits) {
          kit.sound(s.hits === GOAL ? 'won' : 'gate', { n: s.hits });
          kit.moment.small([s.x, s.y + 0.7, s.z]);
          kit.screen.parts?.hands?.rumble?.(0.18, 0.3, 95);
        }
        if (was === 'ride' && paddling) {
          best = max(best, hits);
          said = hits >= GOAL ? 'What a wave! Paddle out for another' : hits ? hits + (hits === 1 ? ' star' : ' stars') + '. Paddle out for another wave' : 'Paddle out for another wave'; // prettier-ignore
        }
        card.score(paddling && !said ? '' : s.hits + (s.hits > GOAL ? ' stars' : ' / ' + GOAL) + (s.tricks ? '  +' + s.tricks + (s.tricks === 1 ? ' spin' : ' spins') : ''));
        const how = controls[s.ready ? 'catch' : paddling ? 'paddle' : 'ride'];
        card.controls(how[h.device] || how.keys);
        const next = s.stars[0];
        card.goal(
          s.ready
            ? 'This one! Turn to the beach'
            : paddling
              ? s.z < LINE
                ? s.due < 9
                  ? 'Here comes a wave'
                  : 'Good spot. Wait for a wave'
                : said || 'Paddle out past the white water'
              : !next
                ? 'Up you get!'
                : s.hits >= GOAL
                  ? 'You got them all! Jump off the top for a spin'
                  : next.air
                    ? 'Jump for the winged star'
                    : 'Ride through the stars',
        );
        // the two next stars, each at its own height on the face
        const seen = [0, 0];
        for (const g of stars) g.visible = false;
        s.stars.forEach((q, j) => {
          const g = stars[(q.air ? 2 : 0) + seen[+q.air]++],
            [c, h] = S.crest(q.x, s.k, t, crest),
            z = c + q.u * AHEAD(h),
            y = S.high(q.x, z, t) + (q.air ? 2.35 : 1.0) + 0.06 * sin(t * 5 + j);
          g.visible = true;
          g.position.set(q.x, y, z);
          g.rotation.set(-0.06, 0.3 * sin(3 * t + j), 0.15 * sin(4.1 * t + j));
          g.scale.setScalar(j ? 0.7 : 1.1);
          if (j) return;
          const cam = kit.app.cam,
            v = (pin ||= cam.position.clone()).set(q.x, y + 0.7, z).project(cam),
            side = v.x < -0.91 ? 'left' : v.x > 0.91 ? 'right' : '';
          card.mark(side ? (side === 'left' ? 5 : 95) : 50 + 50 * v.x, side ? 46 : max(16, min(75, 50 - 50 * v.y)), s.hits + 1, side); // prettier-ignore
        });
        if (!next) card.mark(-100, -100, '', '');
        const speed = hypot(s.vx, s.vz);
        L.hold('swell', soundAt, 27, s.air ? 0.1 : paddling ? 0.12 : min(1, 0.22 + speed * 0.14));
        tail.visible = !paddling && !s.air && speed > 0.42;
        if (tail.visible) {
          const x = s.x - sin(s.yaw) * 1.02,
            z = s.z - cos(s.yaw) * 1.02,
            height = S.high(x, z, t);
          tail.position.set(x, height - 0.052, z);
          tail.rotation.y = s.yaw;
          const k = min(1.2, 0.56 + 0.1 * speed);
          tail.scale.set(k, k * (0.65 + 0.13 * sin(31 * t)), k);
        }
        // a landing, or water thrown up by a hard turn
        const throws = s.land > 0 ? sin((PI * s.land) / 0.24) * 1.5 : s.cut > 0 ? sin((PI * s.cut) / 0.42) * 1.15 : 0;
        splash.visible = throws > 0.02;
        if (splash.visible) {
          const back = s.land > 0 ? 0 : 0.9,
            [x, z] = [s.x - sin(s.yaw) * back, s.z - cos(s.yaw) * back];
          splash.position.set(x, S.high(x, z, t) - 0.12, z);
          splash.scale.setScalar(throws);
        }
      },
      // on a wave nobody gets off, and nothing is written over the board
      off: (s) => (s.phase === 'ride' || s.phase === 'turn' ? null : home),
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
    // A friend's board only says where it is. Towards the beach and sideways at once: they stand on a wave. Out to sea: they lie down.
    let stands = false;
    Object.defineProperty(r, 'pose', {
      get() {
        if (!r.by) return r.on && !r.s.up ? 'prone' : 'surf';
        const { vx = 0, vz = 0 } = r.by;
        if (vz > 0.4 && Math.abs(vx) > 1) stands = true;
        else if (vz < -0.4) stands = false;
        return stands ? 'surf' : 'prone';
      },
    });
  }
}
