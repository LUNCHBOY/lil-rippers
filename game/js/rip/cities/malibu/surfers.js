// The people out there. They sit on their boards behind the breakers and wait. When a good one comes, one of them turns round, paddles, stands up and
// rides along it, away from where it breaks. Sometimes they fall off. Then they paddle out again. All of it hangs on the breakers of sea.js: a rider is
// always just before a crest that is really there. They are people like everybody else here (folk/person.js), in wetsuits, and move as a player does
// who surfs (folk/doings.js, prone.js). From far off they are one mesh with few triangles.
import { HUE, dice } from '../kit/draw.js';
import { Person } from '../../folk/person.js';
import { paints } from '../../folk/joined.js';
import { doingOf } from '../../roam/walker.js';
import { wipe } from '../../roam/wipe.js';
import { board } from './beach.js';
import { people } from './still.js';
import { spray } from './animals.js';
import { C } from './look.js';
import './prone.js';
const { sin, cos, PI, min, max, exp, abs, atan2, hypot, sign } = Math,
  smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  turn = (a) => atan2(sin(a), cos(a));
/** somebody in a wetsuit. suit: the dark of it, two: the bright top, by which one knows them from the beach */
const wet = (id, hand, moves, face, hair, body, suit, two, light) => ({
  id: 'surf-' + id,
  hand,
  moves,
  look: {
    face: { shape: 'oval', cheeks: 0.35, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 0.9, nose: 'button', noseSize: 0.35, mouth: 'plain', lashes: 0.6, blush: 0.5, brow: hair.color, ...face }, // prettier-ignore
    hair,
    body: { weight: 0, shoulders: 0.4, age: 27, ...body },
    wear: {
      hat: null,
      top: { id: 'close', colors: { main: two, trim: suit, sheen: two, band: suit } },
      bottom: { id: 'panel', colors: { main: suit, side: light, seam: suit } },
      shoes: { id: 'bootie', colors: { main: suit, sole: light, cuff: two } },
      extra: [],
    },
  },
});
/** who they are, and the colours of their boards */
const WHO = [
  { who: wet('ray', 'right', 'loose', { shape: 'long', rest: 'grin' }, { style: 'gust', color: '#4a3030', color2: '#7a5648' }, { skin: '#e2b088', height: 1.8 }, '#2b3154', HUE.red, '#46507e'), cols: [C.butter, HUE.red, HUE.red] },
  { who: wet('gwen', 'left', 'flowing', { lashes: 1 }, { style: 'braid', color: '#8a5a34', color2: '#c08a54', tie: '#ffc93f' }, { skin: '#f0c49e', height: 1.7, shoulders: 0.2 }, '#23545f', C.butter, '#3f7f88'), cols: ['#fff6e4', C.teal, C.teal] },
  { who: wet('sol', 'right', 'eager', { eyes: 'crescent', freckles: 1, lashes: 1 }, { style: 'lob', color: '#d9a45a', color2: '#f3cf8c' }, { skin: '#f6d0b0', height: 1.66, shoulders: 0.2, age: 22 }, '#3d2a4e', '#ea3f7c', '#84506e'), cols: [HUE.coral, C.white, C.white] },
  { who: wet('walt', 'left', 'steady', { shape: 'square', brows: 'thick', rest: 'warm' }, { style: 'crew', color: '#c9c2c8', color2: '#efe9ee' }, { skin: '#dba57c', height: 1.82, weight: 0.3, age: 58 }, '#30343f', C.mint, '#4f5666'), cols: [C.mint, C.navy, C.navy] },
  { who: wet('finn', 'right', 'eager', { shape: 'round', cheeks: 0.6, rest: 'grin' }, { style: 'mop', color: '#8a4a30', color2: '#b86f48' }, { skin: '#efc29b', height: 1.42, shoulders: 0, age: 12 }, '#2f4a80', C.white, '#4d6fae'), cols: ['#fff6e4', HUE.red, HUE.red], small: 1 },
  { who: wet('zola', 'right', 'dancer', { eyes: 'almond', mouth: 'full', lashes: 1 }, { style: 'bun', color: '#201a2a', color2: '#4a3f58' }, { skin: '#8a5a44', height: 1.73, shoulders: 0.2, age: 31 }, '#3a2f4e', '#7fd0e6', '#5c4c7a'), cols: ['#7fd0e6', C.white, C.white] },
]; // prettier-ignore
/** a board, lying along z with its nose ahead. Its deck is at 0 */
const plank = (out, w) => board(out, w.small ? 2.05 : 2.4, (u, v, h) => [v, h - 0.035, u], w.cols, { w: 0.29, marks: [] });
/** Bodies take 20 to 50 ms to make. As many as there is time for while the stroke of paint still covers the picture, the others one at a time, now and
 *  then. later: what is still to be made */
function maker(later) {
  let wait = 0;
  return (dt) => {
    if (!later.length) return;
    const t0 = performance.now();
    if (wipe.on) while (later.length && performance.now() - t0 < 40) later.shift()();
    else if ((wait -= dt) < 0) (wait = 0.7), later.shift()();
  };
}
/** one of WHO, drawn by us and not by the town */
function somebody(L, who) {
  const w = new Person(L.app.R, who, null);
  w.root.visible = false;
  L.group.add(w.root);
  w.join();
  if (!wipe.on) paints(L.app.R, w.root);
  L.done.push(() => w.dispose());
  return w;
}
/** how many pictures may pass between two poses of somebody that far away */
const RARE = (far) => (far < 14 ? 1 : far < 30 ? 2 : far < 60 ? 4 : 8);
/** what Person.draw wants to know: we decide ourselves whose turn it is */
const purse = { crowd: true, left: 9, made: 0, sewn: false };
let beat = 0;
const draw = (L, w, i, dt) => {
  w.turn = !w.far || (beat + i) % RARE(w.far) === 0;
  w.draw(dt, L.app.cam, purse);
};
/** where they wait: x, z. The first four are the ones who take waves in turn, one sees them from the steps */
const LINE = [[4.1, -35.8], [15.3, -34.5], [-4.0, -29.2], [23.5, -28.8], [10.0, -36.1], [28.5, -31.0]]; // prettier-ignore
/** two who stroll along the edge of the water with their boards, between the yellow truck and the first rock of the east point, and back */
export function carriers(L, high) {
  const WEST = 22.8, EAST = 32.4, V = 1.2, WALK = (EAST - WEST) / V, STAY = 9, // prettier-ignore
    all = [[1, -10.9, 0], [3, -12.1, 13]].map(([i, z, ph]) => ({ z, ph, i, w: null, k: 0, b: L.put((out) => plank(out, WHO[i])), round: { x: 0, y: -99, z: 0, r: 0.3 } })), // prettier-ignore
    rounds = all.map((p) => p.round),
    make = maker(all.map((p) => () => (p.w = somebody(L, { ...WHO[p.i].who, id: 'surf-shore' + p.i }))));
  for (const p of all) (p.b.visible = false), (p.b.name = 'shore ' + p.i), (p.b.userData.of = p);
  L.each((dt, now) => {
    dt = min(dt, 0.1);
    make(dt);
    const folk = L.app.screen?.folk;
    if (folk) folk.guests = rounds;
    for (const p of all) {
      const { w, b, round } = p;
      if (!w) continue;
      const T = 2 * (WALK + STAY), t = (now + p.ph) % T, out = t < WALK + STAY, u = out ? t : t - WALK - STAY, on = u < WALK, k = min(1, u / WALK), x = out ? WEST + (EAST - WEST) * k : EAST + (WEST - EAST) * k; // prettier-ignore
      const z = p.z + 0.35 * sin(x * 0.6), s = w.s, yaw = out ? PI / 2 : -PI / 2, vx = on ? (out ? V : -V) : 0; // prettier-ignore
      s.x = round.x = x;
      s.y = round.y = high(x, z);
      s.z = round.z = z;
      s.vx = vx;
      s.vz = 0.21 * cos(x * 0.6) * vx;
      // where they stop they look out to sea for a while, and turn round
      const sea = out ? PI - yaw : -PI - yaw;
      s.yaw = on ? atan2(s.vx, s.vz) : yaw + sea * smooth(0, 1.4, u - WALK) + sea * smooth(STAY - 1.6, STAY, u - WALK);
      draw(L, w, p.i, dt);
      // under the left arm while they walk. Where they stop it stands in the sand beside them
      p.k += ((on ? 0 : 1) - p.k) * (1 - exp(-5 * dt));
      const [a, c] = [sin(s.yaw), cos(s.yaw)], side = 0.27 + 0.33 * p.k, h = w.tall; // prettier-ignore
      b.visible = w.root.visible;
      b.position.set(x + c * side + a * 0.1, s.y + h * 0.5 * (1 - p.k) + 1.12 * p.k, z - a * side + c * 0.1);
      b.rotation.set(-0.06 - 1.43 * p.k, s.yaw, -1.45 * (1 - p.k), 'YXZ');
    }
  });
}
const FAR_OUT = [[0, 0, 3.0], [5.5, 1.8, 3.4], [9, -1, 2.8], [16, 0.7, 3.2]]; // x, z, yaw
/** how far under the deck the feet hang of somebody who sits on a board */
const DEEP = 0.44;
/** low in the turns, higher in between */
const s0 = (p) => 0.5 - 0.5 * cos(p.t * 1.25 + p.carve);
/** L the place, S its sea */
export function surfers(L, S) {
  const r = dice(191),
    plain = (o) => (o.traverse((m) => ((m.castShadow = false), (m.receiveShadow = false))), o),
    X0 = -9,
    X1 = 29, // no farther along the beach than this
    END = -17.4, // no nearer to the sand: people wade there
    all = WHO.map((w, i) => {
      const [x, z] = LINE[i],
        b = plain(L.put((out) => plank(out, w)));
      b.name = 'board ' + i;
      b.visible = false;
      return (b.userData.of = { w: null, do: null, b, i, at: [x, z], x, z, y: 0, yaw: PI, v: 0, is: 'wait', t: 0, k: 0, dir: 1, ph: r() * 9 }); // of: for tools/scenes
    }),
    make = maker(all.map((p) => () => {
      p.w = somebody(L, WHO[p.i].who);
    })), // prettier-ignore
    foam = plain(L.put(spray)),
    // four more, too far out for anybody to reach
    far = L.put((out) => FAR_OUT.forEach(([x, z, a], i) => out.in(x, 0.02, z, a, (q) => plank(q, WHO[(i * 2 + 1) % 6]))), [38, 0, -30]); // prettier-ignore
  plain(far);
  people(L, FAR_OUT.map(([x, z, a], i) => [x, 0.02, z, a, 'float', 1, i]), far); // prettier-ignore
  foam.visible = false;
  let next = 3, // seconds until somebody may start
    turnOf = 0;
  const crest = [],
    /** the breaker that will be good at this place when it gets there: its number, or -1 */
    good = (x, z, t) => {
      for (let k = 0; k < 3; k++) {
        const [c] = S.crest(x, k, t, crest);
        if (c < z - 2.8 || c > z - 1.4) continue;
        return S.crest(x, k, t + 5.5, crest)[1] > 0.8 ? k : -1;
      }
      return -1;
    },
    to = (p, s) => ((p.is = s), (p.t = 0)),
    /** paddle towards x, z. true: there */
    paddle = (p, x, z, v, dt) => {
      const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); // prettier-ignore
      p.v += (v * min(1, d / 1.5 + 0.15) - p.v) * (1 - exp(-1.6 * dt));
      p.yaw += turn(atan2(dx, dz) - p.yaw) * (1 - exp(-1.8 * dt));
      (p.x += sin(p.yaw) * p.v * dt), (p.z += cos(p.yaw) * p.v * dt);
      return d < 0.7;
    };
  L.each((dt, now) => {
    const t = now + 40; // the clock of the sea, see life.js
    dt = min(dt, 0.06);
    make(dt);
    beat++;
    purse.sewn = false;
    next -= dt;
    const rider = L.secrets.rides.get(L.me()?.ride);
    if (next < 0) {
      // whoever is next, and if the wave is not good where they sit, the one after them
      for (let j = 0; j < 4; j++) {
        const p = all[(turnOf + j) % 4],
          k = p.do && p.is === 'wait' && p.t > 2 ? good(p.x, p.z, t) : -1;
        if (k < 0 || rider?.s.k === k) continue;
        p.k = k;
        // away from where it breaks first, as long as there is room
        const a = S.crest(p.x + 7, k, t + 7, crest)[3], b = S.crest(p.x - 7, k, t + 7, crest)[3]; // prettier-ignore
        p.dir = p.x > 13 ? -1 : p.x < 3 ? 1 : a < b ? 1 : -1;
        p.falls = r() < 0.35 ? 4 + r() * 5 : 99;
        p.carve = r() * 6;
        to(p, 'catch');
        turnOf += j + 1;
        next = 5 + r() * 4;
        break;
      }
    }
    foam.visible = false;
    for (const p of all) {
      if (!p.w || !(p.do ||= p.w.doing = doingOf(L.app.R, p.w.actor, p.w.root))) continue;
      p.t += dt;
      if (rider && p.k === rider.s.k && (p.is === 'catch' || p.is === 'ride') && abs(rider.s.x - p.x) < 10) to(p, 'down');
      let show = 'prone',
        pitch = 0,
        roll = 0,
        sink = 0,
        stroke = 1,
        low = 0.35,
        off = 0, // how far beside the board they are
        tips = 0; // how far the board has rolled over without them
      const [c, h, f] = S.crest(p.x, p.k, t, crest);
      if (p.is === 'wait') {
        show = 'astride';
        // they drift a little and look out to sea, now and then at each other
        p.x += (p.at[0] + 0.5 * sin(now * 0.11 + p.ph) - p.x) * 0.4 * dt;
        p.z += (p.at[1] + 0.4 * sin(now * 0.13 + p.ph * 2) - p.z) * 0.4 * dt;
        p.yaw += turn(PI + 0.5 * sin(now * 0.17 + p.ph) - p.yaw) * 0.8 * dt;
      } else if (p.is === 'catch') {
        // round to the beach and off, until the crest is under them
        p.yaw += turn(p.dir * 0.35 - p.yaw) * (1 - exp(-2.6 * dt));
        p.v += ((p.t < 2 ? 0.5 : 0.8) - p.v) * (1 - exp(-1.5 * dt)); // slower than the crest: it comes up from behind
        (p.x += sin(p.yaw) * p.v * dt), (p.z += cos(p.yaw) * p.v * dt);
        stroke = 1.7;
        // the arms go in one after the other
        const go = Math.floor((now * 4.4 * stroke + p.ph) / PI);
        if (go !== p.arm) (p.arm = go), L.play('arm', [p.x, 0, p.z], 26);
        if (c + 0.3 >= p.z && p.t > 1.2) (p.z = c + 0.3), h > 0.6 && to(p, 'ride');
        if (p.t > 9) to(p, 'out'); // it went by without them
      } else if (p.is === 'ride') {
        show = p.t < 0.35 ? 'prone' : 'surf';
        low = 0.3 + 0.25 * s0(p) + 0.45 * (1 - smooth(0.4, 1.3, p.t));
        stroke = 0;
        const go = 2.9 * smooth(0, 1.6, p.t), s = sin(p.t * 1.25 + p.carve), end = p.x * p.dir > (p.dir > 0 ? X1 : -X0); // prettier-ignore
        p.x += p.dir * go * (1 + 0.22 * s) * dt;
        const z = S.crest(p.x, p.k, t, crest)[0] + 0.42 + 0.24 * s,
          vz = 1.16 + 0.24 * 1.25 * cos(p.t * 1.25 + p.carve) * 1.4;
        p.z += (z - p.z) * (1 - exp(-9 * dt));
        p.yaw += turn(atan2(p.dir * go + 0.01, vz) - p.yaw) * (1 - exp(-6 * dt));
        roll = -p.dir * (0.1 + 0.2 * cos(p.t * 1.25 + p.carve));
        pitch = 0.1;
        foam.visible = true;
        foam.position.set(p.x - sin(p.yaw) * 1.15, S.high(p.x, p.z, t) - 0.12, p.z - cos(p.yaw) * 1.15);
        foam.scale.set(0.42, 0.34 + 0.12 * sin(now * 19) + 0.12 * abs(s), 0.42);
        if (p.t > p.falls) to(p, 'fall'), L.play('fall', [p.x, 0, p.z], 40, 0.6);
        else if (p.z > END || f > 0.9 || h < 0.4 || end) to(p, 'down');
      } else if (p.is === 'fall') {
        // over the side and under, while the board rolls over. It comes up first, and they climb on
        const q = min(1, p.t / 0.7);
        show = p.t < 1 ? 'surf' : 'prone';
        stroke = 0;
        low = 1;
        roll = -p.dir * 0.55 * min(1, q * 1.5);
        if (p.t < 1) (off = -p.dir * 1.15 * q), (sink = 2.1 * q * q), (tips = -p.dir * 2.6 * q * q);
        else (off = -p.dir * 0.5 * (1 - smooth(1.5, 2, p.t))), (sink = 1.5 * (1 - smooth(1.1, 1.9, p.t))), (roll = 0), (tips = -p.dir * 2.6 * (1 - smooth(0.9, 1.4, p.t)));
        foam.visible = p.t < 1.3;
        foam.position.set(p.x - p.dir * 0.6, S.high(p.x, p.z, t) - 0.1, p.z);
        foam.scale.set(1.2, 1.25 * sin(min(1, p.t / 1.3) * PI) + 0.01, 1.2);
        if (p.t > 2.2) (p.v = 0), to(p, 'out');
      } else if (p.is === 'down') {
        // back over the crest, and down on the board
        show = p.t < 0.7 ? 'surf' : 'prone';
        stroke = 0;
        low = 0.4 + 0.6 * smooth(0, 0.6, p.t);
        p.yaw += turn(PI - p.dir * 0.4 - p.yaw) * (1 - exp(-2.4 * dt));
        p.z -= 0.5 * dt;
        if (p.t > 1.2) (p.v = 0.4), to(p, 'out');
      } else {
        // out again: first along the beach round those who ride, then out
        const side = abs(p.x - p.at[0]) > 5 && p.z > -25.5 ? [p.x + sign(p.at[0] - p.x) * 5, p.z - 3.2] : p.at;
        if (paddle(p, side[0], side[1], 1.75, dt) && side === p.at) to(p, 'wait');
      }
      p.y = S.high(p.x, p.z, t);
      if (show !== 'surf') pitch = max(-0.5, min(0.5, atan2(S.high(p.x, p.z, t) - S.high(p.x + sin(p.yaw) * 0.9, p.z + cos(p.yaw) * 0.9, t), 0.9))) * 0.8; // prettier-ignore
      const y = p.y + (show === 'surf' ? 0.14 : show === 'prone' ? 0.09 : 0.04),
        { w, b } = p,
        s = w.s,
        [a, d] = [sin(p.yaw), cos(p.yaw)];
      b.visible = true;
      b.position.set(p.x, y, p.z);
      b.rotation.set(pitch, p.yaw, tips || roll, 'YXZ');
      // whoever sits has their legs in the water left and right of it
      if (p.does !== show) p.do.start((p.does = show), show === 'astride' ? { seat: DEEP, back: 0.1 } : {});
      p.do.with.lean = -roll * 2.4;
      p.do.with.low = low;
      p.do.with.power = stroke ? min(1, 0.55 * stroke) : 0;
      s.x = p.x + d * off;
      s.z = p.z - a * off;
      s.y = y - sink - (show === 'astride' ? DEEP - 0.03 : 0);
      s.yaw = p.yaw;
      s.pitch = -pitch;
      s.roll = roll;
      w.hid = sink > 1.4;
      draw(L, w, p.i, dt);
    }
    far.position.y = -0.05 + 0.1 * sin(now * 0.8);
  });
  return { all };
}
/** whoever of the folk surfs has their board under the arm while they walk: over the sand, up and down the steps. ids: { who: which of WHO's boards } */
export function carried(L, ids) {
  const all = Object.entries(ids).map(([id, i]) => {
    const g = L.put((out) => board(out, 2.2, (u, v, h) => [h, v, u], WHO[i].cols, { w: 0.25, marks: [] }));
    g.visible = false;
    return { id, g, k: 0 };
  });
  L.each((dt) => {
    const folk = L.app.screen?.folk;
    for (const o of all) {
      const p = folk?.of?.(o.id), s = p?.s, on = s && p.where?.walk && p.root?.visible; // prettier-ignore
      o.k += ((on ? 1 : 0) - o.k) * (1 - exp(-10 * dt));
      o.g.visible = !!s && !!p.root?.visible && o.k > 0.03;
      if (!o.g.visible) continue;
      const [a, b] = [sin(s.yaw), cos(s.yaw)], t = p.tall || 1.7, w = 0.2 * t * 0.6 + 0.06; // prettier-ignore
      // under the left arm, against the hip, the nose a little up
      o.g.position.set(s.x + b * w + a * 0.12, (s.y || 0) + t * 0.46, s.z - a * w + b * 0.12);
      o.g.rotation.set(-0.05, s.yaw, 0.1, 'YXZ');
      o.g.scale.setScalar(o.k);
    }
  });
}
