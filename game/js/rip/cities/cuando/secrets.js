// The six things hidden on the river. Where they are stands in plan.js, HIDDEN, so that a test without a page can try them out.
import { HIDDEN, STONE } from './plan.js';
import { landAt, WATER, shoreE, shoreW, FLOATS, GAP } from './ground.js';
import { C } from './look.js';
import { toyBoat } from './village.js';
import { shoot } from './photo.js';
import { HUE, dice, lantern } from '../kit/draw.js';
const { sin, cos, PI, max, min, abs, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
export function hidden(L, { H, F }) {
  const Q = HIDDEN;
  // among the nests of the weavers. They have a lot to say about it
  L.climb('cuando.tree', { ...Q['cuando.tree'], act: () => L.play('weavers', Q['cuando.tree'].at, 14, 1) });
  // the narrow way: bows of papyrus with a lantern, as they stand there for whoever comes home late
  const race = L.course('cuando.reeds', {
    ...Q['cuando.reeds'], words: 'Race to Angola', ride: F.first.id, draw: gate,
    tips: ['Thread all 8 arches to Angola', 'Follow the channel through the reeds',
      'Turn right out of the reeds', 'Cut against the current', 'Steer left past the island',
      'Bend left around the sandbar', 'Turn right towards the village', 'Last arch · head for the beach'],
    available: () => F.list.find((b) => !b.ride.by && !b.ride.on)?.ride,
  });
  crossing(L, race);
  L.game('cuando.photo', { ...Q['cuando.photo'], words: 'Take the camera', start: shoot(L, H) });
  // five kinds of feet. A small flag stands where you have read one
  const flags = [];
  L.gather('cuando.grass', {
    ...Q['cuando.grass'],
    words: 'Read the tracks',
    keep: true,
    draw: tracks,
    got(i, node, now) {
      const f = (flags[i] ||= L.put(flag, Q['cuando.grass'].at[i].slice(0, 3).map((v, k) => v + [0.42, 0, 0.3][k]), 0.4 * i)); // prettier-ignore
      f.userData.t = now ? 0 : 9;
      if (now) L.play(['rumble', 'snort', 'leap', 'slide', 'snort'][i], Q['cuando.grass'].at[i], 12, 0.7);
    },
  });
  L.each((dt) => {
    for (const f of flags) {
      if (!f) continue;
      const u = f.userData;
      u.t += dt;
      const k = min(1, u.t / 0.35);
      f.scale.y = max(0.01, k + 0.35 * sin(k * PI));
      f.rotation.z = 0.25 * sin(u.t * 14) * Math.exp(-u.t * 3);
    }
  });
  // not a stone. Whoever drifts up to it quietly in a boat sees that, whoever stands beside it can say good evening
  const s = H.sleeper,
    say = () => {
      s.ear2 = 2.2;
      L.play('snort', [s.x, 0.4, s.z], 20, 1);
    },
    stone = L.find('cuando.hippo', { at: STONE, r: 5.2, words: 'Is that a stone?', act: say }) || {};
  let calm = 0;
  L.each((dt) => {
    ((stone.x = s.x), (stone.z = s.z));
    const ride = F.list.find((b) => b.ride.on)?.ride,
      e = ride && L.app?.screen?.me;
    calm = e && hypot(e.x - s.x, e.z - s.z) < 6.4 && hypot(ride.s.vx, ride.s.vz) < 1.1 ? calm + dt : 0;
    if (calm > 0.5 && !L.secrets.store.has('cuando.hippo')) (say(), L.secrets.won('cuando.hippo', [s.x, 0.9, s.z]));
  });
  // the carver's small boats: one of them goes for a trip through the air, and comes home
  const [bx, by, bz] = Q['cuando.boat'].at,
    toy = L.put((out) => toyBoat(out, 0, 0, 0, 0, HUE.cobalt, 1.5), [bx + 0.2, by - 0.24, bz + 0.18], 0.9);
  let trip = 9;
  L.find('cuando.boat', { ...Q['cuando.boat'], words: 'Look at the small boats', act: () => ((trip = 0), L.play('wade', [bx, by, bz], 9, 1)) }); // prettier-ignore
  L.each((dt) => {
    if (trip > 4) return;
    trip += dt;
    const k = min(1, trip / 4),
      up = sin(min(1, k * 1.02) * PI),
      a = k * 2 * PI;
    toy.position.set(bx + 0.2 + 0.42 * sin(a), by - 0.24 + 0.75 * up ** 0.7, bz + 0.18 + 0.42 * (1 - cos(a)) * 0.6);
    toy.rotation.set(0.22 * sin(trip * 5) * up, 0.9 + a, 0.2 * sin(trip * 4.1) * up);
  });
}
// The untimed crossing works in both directions. Cut a straighter line or aim for
// the swift water between the floats. Each pair only gives one push per crossing.
function floats(out) {
  for (const side of [-1, 1]) {
    const z = side * GAP;
    out.lathe([0, -0.16, z], [[0.08, 0], [0.23, 0.16], [0.2, 0.31], [0.09, 0.4]], W(C.sun, { seg: 10 }));
    out.lathe([0, 0.08, z], [[0.228, 0], [0.218, 0.06]], W(C.coral, { seg: 10 }));
    out.rod([0, 0.19, z], [0, 1.63, z], 0.04, W(C.pole2, { seg: 5 }));
    out.poly([[0, 1.65, z], [0.12, 1.36, z + 0.84 * side], [0, 1.04, z]], { m: 'glow', c: C.sun, s: null, two: 1 });
    out.lathe([0, 0.78, z], [[0.06, 0], [0.06, 0.18]], W(C.cream, { seg: 6 }));
  }
}
function crossing(L, race) {
  const kit = L.secrets,
    pairs = FLOATS.map(([x, z]) => kit.thing(floats, 0, [x, WATER, z])),
    close = () => {
      panel?.close();
      panel = active = null;
      for (const pair of pairs) if (pair) pair.visible = false;
    };
  let active, panel, toWest, used, count, oldX, notice, device, warning;
  close();
  kit.list.push({
    leave() {
      close();
      warning?.close();
      warning = null;
    },
    step(dt, me, screen) {
      const ride = kit.rides.get(me.ride);
      const wading = !ride && !screen.parts.hold && me.y < WATER - 0.18 &&
        min(shoreE(me.z) - me.x, me.x - shoreW(me.z)) > 2.3;
      if (wading && !warning) warning = kit.tally({
        title: 'Strong current', goal: me.x < -29 ? 'Take a boat at the village beach' : 'Take a boat at the jetty',
      });
      if (warning && !wading) warning.close(), warning = null;
      if (!ride?.on || ride.seat || screen.parts.hold) {
        if (active) close();
        return;
      }
      const s = ride.s;
      if (ride !== active || (!panel && s.x > -50)) {
        active = ride;
        toWest = s.x > -29;
        oldX = s.x;
        used = count = notice = 0;
        device = '';
        // Finishing the race puts you right at the village. Let the result stay
        // up and the ordinary disembark prompt take over.
        if (ride === race.ride && race.i === race.gates.length && s.x < -50) {
          race.ride = null;
          return;
        }
        panel = kit.tally({ title: toWest ? 'To Angola' : 'To Zambia', goal: 'Pass between gold flags for a boost' });
        for (const pair of pairs) if (pair) pair.visible = true;
      }
      if (!panel) return;
      const input = screen.parts.hands.device;
      if (device !== input) {
        device = input;
        panel.controls(input === 'touch' ? 'Drag up to paddle · Turn to steer' :
          input === 'pad' ? 'Left stick to paddle and steer' : 'W to paddle · A / D to steer · S to back up');
      }
      for (let i = 0; i < FLOATS.length; i++) {
        const [x, z] = FLOATS[i], pair = pairs[i];
        if (used & (1 << i)) continue;
        if (pair) pair.position.y = WATER + 0.04 * sin(kit.t * 3 + i);
        if ((oldX - x) * (s.x - x) > 0 || abs(s.z - z) > GAP || (toWest ? s.vx >= 0 : s.vx <= 0)) continue;
        used |= 1 << i;
        if (pair) pair.visible = false;
        s.boost = 3.4;
        kit.sound('gate', { n: ++count });
        kit.moment.small([s.x, WATER + 0.55, s.z]);
      }
      oldX = s.x;
      const distance = Math.max(0, Math.round(toWest ? s.x - shoreW(s.z) : shoreE(s.z) - s.x));
      panel.score(distance + ' m');
      if (s.jam > 0.4 || s.bump > 0.45) notice = 1.6;
      else notice -= dt;
      panel.goal(distance < 5 ? 'Reach the shallows and step ashore' :
        notice > 0 ? 'Back up and steer around the shallows' :
        s.boost > 0 ? 'Swift water · ' + count + ' / ' + FLOATS.length + ' boosts' :
        count === FLOATS.length ? 'All boosts! Head for the landing' : 'Steer between gold flags for a boost');
    },
  });
}
/** two bundles of papyrus bent together over the water, a ribbon round each, a lantern where they meet */
export function gate(out, i) {
  const c = [C.coral, C.sun, C.teal][i % 3],
    w = 1.95,
    P = [[w, -0.75], [w * 0.99, 0.7], [w * 0.86, 1.6], [w * 0.52, 2.25], [0, 2.52]]; // prettier-ignore
  for (const s of [-1, 1]) {
    for (let k = 0; k < P.length - 1; k++) for (const [d, col] of [[-0.035, C.reed3], [0.035, C.reed]]) out.rod([s * P[k][0], P[k][1], d], [s * P[k + 1][0], P[k + 1][1], d * 0.7], 0.05 - k * 0.006, W(col, { r2: 0.044 - k * 0.006, seg: 6 })); // prettier-ignore
    for (const [q, y, r] of [[0.995, 0.35, 0.095], [0.93, 1.2, 0.085], [0.66, 2.04, 0.08]]) out.lathe([s * w * q, y - 0.04, 0], [[r, 0], [r * 1.08, 0.04], [r, 0.08]], W(c, { seg: 9 })); // prettier-ignore
    // the heads of the papyrus hang out over it
    for (let k = 0; k < 9; k++) { const a = k * 0.7; out.poly([[s * 0.06, 2.5, 0], [s * (0.3 + 0.2 * cos(a)), 2.72 + 0.16 * sin(a * 1.7), 0.3 * sin(a)], [s * (0.36 + 0.2 * cos(a)), 2.62 + 0.16 * sin(a * 1.7), 0.3 * sin(a) + 0.05]], W(k % 2 ? C.reed2 : C.reed, { two: 1 })); } // prettier-ignore
    out.poly(
      [
        [s * w * 0.93, 1.2, 0.07],
        [s * w * 0.93 - s * 0.09, 0.82, 0.1],
        [s * w * 0.93 + s * 0.05, 0.8, 0.1],
      ],
      W(c, { two: 1 }),
    );
  }
  lantern(out, 0, 2.02, 0, { c, k: 0.85 });
  out.rod([0, 2.5, 0], [0, 2.26, 0], 0.012, W(C.pole2, { seg: 4 }));
}
/** a row of prints as each of the five leaves them. Everything lies on the ground, whatever that does there */
export function tracks(out, i) {
  const [x0, y0, z0, yaw] = HIDDEN['cuando.grass'].at[i],
    r = dice(70 + i),
    dark = i === 0 || i === 1 ? '#8a6350' : '#9b6f55',
    rim = '#f3dcb0',
    s = sin(yaw),
    c = cos(yaw),
    at = (x, z, h) => [x, landAt(x0 + x * c + z * s, z0 - x * s + z * c) - y0 + h, z],
    blob = (x, z, a, b, col, h, k = 0, n = 13) => {
      const q = [];
      for (let j = 0; j < n; j++) {
        const t = (j / n) * 2 * PI,
          e = 1 + 0.05 * sin(j * 2.3 + x * 9);
        const u = sin(t) * a * e, v = cos(t) * b * e; // prettier-ignore
        q.push(at(x + u * cos(k) + v * sin(k), z - u * sin(k) + v * cos(k), h));
      }
      out.poly(q.reverse(), { m: 'mark', c: col, s: null, two: 1 });
    },
    foot = (x, z, a, b, k = 0, n) => (
      blob(x + 0.012, z - 0.014, a * 1.17, b * 1.15, rim, 0.02, k, n),
      blob(x, z, a, b, dark, 0.032, k, n)
    );
  if (i === 0) for (const [x, z] of [[-0.3, -0.75], [0.26, -0.2], [-0.24, 0.42], [0.32, 1.0]]) { foot(x, z, 0.23, 0.26); for (let k = 0; k < 4; k++) blob(x + r.in(-0.12, 0.12), z + r.in(-0.14, 0.14), 0.045, 0.008, rim, 0.042, r() * 3, 5); } // prettier-ignore
  if (i === 1) for (const [x, z] of [[-0.24, -0.62], [0.2, -0.24], [-0.2, 0.3], [0.24, 0.7]]) { foot(x, z - 0.03, 0.12, 0.11); for (const [a, b] of [[-0.12, 0.08], [-0.045, 0.14], [0.045, 0.14], [0.12, 0.08]]) foot(x + a, z + b, 0.035, 0.055, a * 3, 8); } // prettier-ignore
  if (i === 2) for (let k = 0; k < 7; k++) for (const q of [-1, 1]) foot((k % 2 ? 0.15 : -0.14) + q * 0.036, -0.78 + k * 0.27, 0.024, 0.085, q * 0.12, 8); // prettier-ignore
  if (i === 3) {
    // four short feet and between them the long line of the tail
    for (let k = 0; k < 9; k++)
      blob(0.05 * sin(k * 1.1), -0.95 + k * 0.23, 0.032, 0.13, dark, 0.032, 0.2 * cos(k * 1.1), 9);
    for (let k = 0; k < 6; k++) { const x = k % 2 ? 0.3 : -0.3, z = -0.75 + k * 0.3; foot(x, z, 0.05, 0.075, 0, 9); for (const a of [-0.5, 0, 0.5]) foot(x + sin(a) * 0.12, z + cos(a) * 0.12, 0.013, 0.05, a, 6); } // prettier-ignore
  }
  if (i === 4) for (let k = 0; k < 6; k++) { const x = k % 2 ? 0.14 : -0.13, z = -0.75 + k * 0.32; foot(x, z, 0.066, 0.085); blob(x, z - 0.045, 0.022, 0.045, rim, 0.044, 0, 7); } // prettier-ignore
}
/** a stick with a bit of cloth: read */
function flag(out) {
  out.rod([0, -0.1, 0], [0, 0.62, 0], 0.014, W(C.pole, { seg: 5 }));
  out.poly(
    [
      [0, 0.61, 0],
      [0, 0.42, 0],
      [0.27, 0.49, 0.03],
    ],
    W(C.coral, { two: 1 }),
  );
}
