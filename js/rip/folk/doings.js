// Rides, games and the work of the new places: what a body does in a boat, on a board, at a potter's wheel. The list with all numbers is in
// docs/notes/anim.md, "Doings". They are acts like those in acts.js, and acts.js takes them over:
//
//   DOINGS[name](o, t, p, ask) -> face    p.with: numbers that steer it (may be missing: then it runs by itself)
//   p.tip                                 what the thing in the hands needs to know (doings-held.js), one Craft for each person
//   p.on(what, v)                         told when something happens: 'in' 'out' a blade and the water, v = { x, y, z, side } in the world
//
// Two measures. hold(): a hand on something that belongs to the body, in lengths of the 1.68 m body, so a child has it smaller. room(): a hand
// on something that stands in the world, in metres, x to their real left: whoever is left-handed takes it with the hand that is on that side.
import { C, STAND, pose, raised, mixPose, Clip } from '../../anim/pose.js';
import * as K from './poses.js';
const { sin, cos, abs, max, min, sqrt, hypot, exp, PI } = Math,
  N = STAND.length,
  NO = Object.freeze({}),
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  lerp = (a, b, k) => a + (b - a) * k,
  soft = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
  up = (t, a, b, e = 0.25) => soft(a, a + e, t) * (1 - soft(b - e, b, t)),
  on = (p, words) => pose(words, p),
  /** a loop of [what, seconds it is held, seconds to the next]. what: a pose */
  loop = (list, late = { hips: 0.07, chest: 0.1, head: 0.04, L: 0.1, R: 0.1 }) => {
    const k = [];
    let t = 0;
    for (const [p, held = 0, move = 0.6] of list) {
      k.push([t, p]);
      if (held) k.push([(t += held), p]);
      t += move;
    }
    k.push([t, list[0][0]]);
    return new Clip(k, { loop: true, late });
  },
  /** the same with plain numbers instead of a pose: where hands go, in centimetres */
  track = (list) => loop(list.map(([v, ...l]) => [Object.assign(new Float64Array(N), v), ...l]), {}), // prettier-ignore
  P = new Float64Array(N),
  P2 = new Float64Array(N),
  SIGNS = [1, -1],
  ARMS = ['L', 'R'],
  LIES_IDX = [...Object.values(C.hips), ...Object.values(C.footL), ...Object.values(C.footR)];
/** what one person is at just now. As a number it is 0: the watering can reads p.tip as one */
export class Craft {
  constructor(what, t) {
    this.what = what;
    this.t = t;
    this.dt = 0;
    this.fresh = true;
    this.q = this.m = 1;
    this.a = [0, 1, 0]; // two points of the thing, in metres from between the feet, x to the real left
    this.b = [0, 1, 1];
    this.k = 1; // how much of the second piece is there
    this.turn = 0;
    this.tip = null; // [x, y, z] in the world: written by the thing
  }
  valueOf() {
    return 0;
  }
}
let ASK = null,
  S = null;
function begin(o, t, p, ask, what) {
  let s = p.craft;
  if (!s || s.what !== what || t < s.t - 0.5) s = p.craft = new Craft(what, t);
  else s.fresh = false;
  s.dt = clamp(t - s.t, 0, 0.1);
  s.t = t;
  s.t0 ??= t;
  // first the body gets there, then the hands take hold
  s.on = soft(0.1, 0.75, t - s.t0);
  s.q = p.actor?.an.fit.size || (p.tall || 1.68) / 1.68;
  s.m = p.actor?.an.fit.m || 1;
  p.tip = s;
  ASK = ask;
  return (S = s);
}
/** a number somebody else steers, on its way there: it may be as jumpy as it likes */
const goes = (key, to, hz = 6) =>
    (S[key] = S.fresh || S[key] === undefined ? to : S[key] + (to - S[key]) * (1 - exp(-hz * S.dt))),
  hold = (side, x, y, z, w = 1, how) => ASK.hand(side, 'body', x, y, z, w * S.on, how),
  mine = (side) => (S.m < 0 ? (side === 'L' ? 'R' : 'L') : side),
  room = (side, x, y, z, w = 1, how) => ASK.hand(mine(side), 'body', (x * S.m) / S.q, y / S.q, z / S.q, w * S.on, how),
  roomPalm = (side, nx, ny, nz, fx, fy, fz, w) => ASK.palm(mine(side), nx * S.m, ny, nz, fx * S.m, fy, fz, w),
  /** of the thing, given in lengths of the body */
  mark = (v, x, y, z) => ((v[0] = x * S.q * S.m), (v[1] = y * S.q), (v[2] = z * S.q)),
  put = (v, x, y, z) => ((v[0] = x), (v[1] = y), (v[2] = z)),
  tell = (p, what, x, y, z, side) => {
    if (!p.on || !p.s) return;
    const s = sin(p.s.yaw),
      c = cos(p.s.yaw);
    p.on(what, { x: p.s.x + x * c + z * s, y: p.s.y + y, z: p.s.z - x * s + z * c, side });
  },
  knee = (side, x = 0, down = -0.33) => ASK.hand(side, 'thigh' + side, x, down, 0.085);
const FIST = { curl: 0.85, point: 0.85, thumb: 0.7 },
  EASY = { curl: 0.35, point: 0.28, thumb: 0.25 },
  PINCH = { curl: 0.6, point: 0.45, thumb: 0.55 };
/** a stroke, ph 0..1: from 0 to 0.42 it pulls. Both numbers 0..1: how far the pull has got, how deep the blade is */
const PULL = 0.42,
  pulled = (ph) => 0.5 - 0.5 * cos((PI * (ph < PULL ? ph / PULL : 1 + (ph - PULL) / (1 - PULL))) % (2 * PI)),
  deep = (ph) => ((ph = ph > 0.9 ? ph - 1 : ph), soft(-0.035, 0.05, ph) * (1 - soft(PULL - 0.04, PULL + 0.05, ph)));
// ---- on the water ----------------------------------------------------------------------------------------------------------
const ROW0 = pose({ hips: { tilt: 15 }, chest: { bend: 13 }, head: { down: -2 }, feet: { out: 9, fwd: 12, heel: -10, turn: 6 }, arms: { fwd: 62, out: 8, twist: 12, elbow: 14, ...FIST } }), // prettier-ignore
  ROW1 = pose({ hips: { tilt: -9 }, chest: { bend: 3 }, head: { down: 0 }, feet: { out: 9, fwd: 12, heel: -10, turn: 6 }, arms: { fwd: -30, out: 24, twist: 14, elbow: 108, ...FIST } }), // prettier-ignore
  LOCK = [0.62, 0.5, -0.06],
  INNER = 0.5, // metres of an oar from the lock to the hand
  OUTER = 1.45, // and to the middle of the blade
  UP = pose({ hips: { down: 5, tilt: 7, fwd: -2 }, chest: { bend: 9 }, head: { down: 2 }, feet: { out: 15, turn: 12, knee: 8 }, arms: { fwd: 55, out: 16, twist: 12, elbow: 50, ...FIST } }), // prettier-ignore
  SAT = loop([[on(K.THIGHS, { chest: { bend: 4 }, head: { down: -2 } }), 3, 0.8], [on(K.THIGHS, { chest: { bend: 5, turn: 9 }, head: { turn: 34, tilt: 3 } }), 2.4, 1], [on(K.THIGHS, { chest: { bend: 8 }, head: { turn: -26, down: 4 } }), 2.2, 1]]); // prettier-ignore
function boat(o, t, p, ask) {
  begin(o, t, p, ask, 'boat');
  SAT.sample(o, t * (0.93 + 0.016 * (p.n || 0)));
  const l = goes('lean', clamp(p.with?.lean || 0, -1, 1), 4) * S.m;
  // the boat goes one way and the body stays behind a little
  o[C.chest.lean] += l * 11 + 1.6 * sin(t * 1.35);
  o[C.head.tilt] -= l * 6 + 0.9 * sin(t * 1.35 - 0.5);
  o[C.chest.bend] += 1.2 * sin(t * 0.9 + 1);
  if (p.tall < 1.45) for (let i = 0; i < 2; i++) { const s = SIGNS[i]; ask.hand(s > 0 ? 'L' : 'R', 'hips', 0.2 * s, -0.045, 0.13); ask.palm(s > 0 ? 'L' : 'R', 0, -1, 0, 0.25 * s, 0, 1); } // prettier-ignore
  else knee('L'), knee('R');
  return 'happy';
}
function row(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'row'),
    way = w.ahead ? -1 : 1,
    lock = w.lock || LOCK,
    water = w.water ?? -0.12,
    back = p.back ?? 0.42,
    big = soft(0.6, 0.95, s.q),
    ph = (s.ph = ((s.ph || 0) + s.dt * (w.hz || 0.5)) % 1),
    c = pulled(ph),
    d = deep(ph),
    vl = goes('l', clamp(w.l ?? 1, -1, 1), 5) * way,
    vr = goes('r', clamp(w.r ?? 1, -1, 1), 5) * way,
    all = (vl + vr) / 2;
  mixPose(o, ROW0, ROW1, 0.5 + (c - 0.5) * all);
  o[C.chest.turn] += (c - 0.5) * (vr - vl) * 9 * s.m;
  // whoever only looks after one oar, or none, still looks about
  o[C.head.turn] += 14 * sin(t * 0.37) * (1 - 0.5 * abs(all));
  s.oars ||= [{ a: [0, 0, 0], b: [0, 0, 0] }, { a: [0, 0, 0], b: [0, 0, 0] }]; // prettier-ignore
  for (let i = 0; i < 2; i++) {
    const side = i ? 'R' : 'L',
      sg = i ? -1 : 1,
      vi = i ? vr : vl,
      k = abs(vi),
      // as far ahead and back as their own arms and back go
      z = -back + (lerp(0.27, 0.4, big) - (c - 0.5) * vi * lerp(0.26, 0.46, big)) * s.q,
      blade = lerp(water + 0.17, water - 0.11, d * k),
      // (a small one cannot lift the hands that high: the blade goes in less deep)
      y = lock[1] + min(((lock[1] - blade) * INNER) / OUTER, lerp(0.05, 0.3, big)),
      dz = clamp(z - lock[2], -0.42, 0.42),
      x = lock[0] - sqrt(max(0.05, INNER * INNER - dz * dz - (y - lock[1]) ** 2)),
      O = s.oars[i];
    room(side, x * sg, y, lock[2] + dz);
    roomPalm(side, 0, -1, 0.12, 0.12 * sg, -0.1, 1, 0.9);
    put(O.a, x * sg, y, lock[2] + dz);
    put(O.b, lock[0] * sg, lock[1], lock[2]);
    const wet = d * k > 0.5;
    if (wet !== O.wet && O.wet !== undefined) {
      const f = OUTER / INNER;
      tell(p, wet ? 'in' : 'out', sg * (lock[0] + (lock[0] - x) * f), water, lock[2] - dz * f, sg);
    }
    O.wet = wet;
  }
  return c < 0.7 && ph < PULL ? 'happy' : 'grin';
}
function paddle(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'paddle'),
    q = s.q,
    water = w.water ?? -0.18,
    to = w === NO ? clamp(sin((t * PI) / 7) * 8, -1, 1) : (w.side ?? 1) < 0 ? -1 : 1, // nobody steers: seven seconds on each side
    ph = (s.ph = ((s.ph || 0) + s.dt * (w.hz || 0.55)) % 1),
    k = goes('power', clamp(w.power ?? 1), 5),
    c = lerp(0.35, pulled(ph), k);
  // over to the other side in half a second
  s.sd = s.sd === undefined || s.fresh ? to : clamp(s.sd + clamp(to - s.sd, -4 * s.dt, 4 * s.dt), -1, 1);
  const sd = s.sd,
    here = soft(0.3, 1, abs(sd)),
    d = deep(ph) * k * here,
    long = 1.85 * q,
    // the whole paddle comes down to the stroke well before the blade is in
    fall = here * k * (1 - soft(PULL - 0.02, PULL + 0.2, ph) + soft(0.8, 1.02, ph)),
    // the hand on top, and the blade on a wide round about it
    ux = 0.06 * sd * q,
    // drawn back to the chest while the blade is out: the shaft lies flat then
    uz = lerp(0.23, lerp(0.33, 0.4, c), fall) * q,
    uy = lerp(1.24, 1.3, fall) * q * lerp(0.9, 1, soft(0.6, 0.95, q)),
    ty = lerp(water + 0.07 + 0.35 * (1 - here), water - 0.28, fall),
    out = sqrt(max(0.01, long * long - (uy - ty) ** 2)),
    an = lerp(0.6, 1.95, c),
    tx = ux + sin(an) * out * sd,
    tz = uz + cos(an) * out,
    f = (0.43 * q * lerp(0.8, 1, soft(0.6, 0.95, q))) / long;
  o.set(UP);
  ask.stance = 0;
  const b = sd * s.m;
  o[C.chest.turn] += b * (-17 + 27 * c);
  o[C.hips.turn] += b * (-5 + 9 * c);
  o[C.chest.bend] += lerp(9, -1, c) * (0.4 + 0.6 * k);
  o[C.hips.up] -= 3 * d;
  o[C.head.turn] = b * 4;
  const low = sd > 0 ? 'L' : 'R',
    high = sd > 0 ? 'R' : 'L',
    g = sd > 0 ? 1 : -1;
  for (let i = 0; i < 2; i++) {
    const side = ARMS[i],
      top = soft(-0.9, 0.9, side === 'R' ? sd : -sd),
      A = C[mine(side)];
    o[A.fwd] += 32 * top;
    o[A.out] += 4 * top;
    o[A.elbow] -= 4 * top;
  }
  const grip = soft(0, 0.6, abs(sd)); // the hands change places
  room(high, ux, uy, uz, grip);
  roomPalm(high, 0, -0.9, 0.45, g * 0.2, 0.35, 0.9, 0.7);
  room(low, ux + (tx - ux) * f, uy + (ty - uy) * f, uz + (tz - uz) * f, grip);
  roomPalm(low, -0.35 * g, 0, -0.9, -0.9 * g, -0.1, 0.4, 0.7);
  put(s.a, ux, uy, uz);
  put(s.b, tx, ty, tz);
  const wet = d > 0.5;
  if (wet !== s.wet && s.wet !== undefined) tell(p, wet ? 'in' : 'out', tx, water, tz, g);
  s.wet = wet;
  return 'happy';
}
// across the board, the left foot ahead. Left-handed: the right one
const SURF = pose({ hips: { down: 11, tilt: 8, turn: 10, fwd: -3 }, chest: { bend: 11, turn: 14 }, head: { turn: 58, down: 3 }, footL: { out: 40, turn: 34, knee: 6 }, footR: { out: 36, turn: 6, knee: -4 }, L: { fwd: 30, out: 64, twist: 8, elbow: 26, palm: 30, ...EASY }, R: { fwd: 6, out: 52, twist: 10, elbow: 42, palm: 30, ...EASY } }), // prettier-ignore
  CROUCHED = on(SURF, { hips: { down: 34, tilt: 18, turn: 14, fwd: -7 }, chest: { bend: 24, turn: 18 }, footR: { heel: 10, knee: -10 }, L: { fwd: 46, out: 58, elbow: 30 }, R: { fwd: 22, out: 60, elbow: 34 } }); // prettier-ignore
function surf(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'surf'),
    // to the left of the way it goes is behind the back of somebody whose left foot is ahead
    l = goes('lean', clamp(w.lean ?? 0.55 * sin(t * 0.7), -1, 1), 5) * s.m,
    low = goes('low', clamp(w.low ?? 0.4 + 0.25 * sin(t * 0.43)), 4),
    trim = goes('trim', clamp(w.trim ?? 0, -1, 1), 4),
    // nobody on a board is ever quite still
    a = sin(t * 2.3) * 0.6 + sin(t * 3.7 + 1) * 0.4,
    b = sin(t * 1.9 + 2) * 0.6 + sin(t * 4.1) * 0.4;
  mixPose(o, SURF, CROUCHED, low);
  o[C.hips.left] += trim * 8 + a * 0.8;
  o[C.hips.lean] -= trim * 4;
  // back on the heels the hips go out and the chest comes over the board, on the toes the knees go ahead and the back is straight
  o[C.hips.fwd] -= l * 8;
  o[C.hips.tilt] += l * 4;
  o[C.chest.bend] += l * 9 + b * 1.4;
  o[C.chest.lean] += a * 2.4;
  o[C.L.out] += a * 7 - trim * 8;
  o[C.R.out] -= a * 7 - trim * 8;
  o[C.L.fwd] += l * 22 + b * 5;
  o[C.R.fwd] += l * 16 + b * 6;
  o[C.head.tilt] -= a * 2;
  ask.balance = 1 - 0.6 * abs(l);
  ask.stance = 0;
  return low > 0.7 || abs(l) > 0.7 ? 'grin' : 'happy';
}
// ---- downhill, and up in the air -------------------------------------------------------------------------------------------
const SLED = pose({ hips: { tilt: 0 }, chest: { bend: 13 }, head: { down: -2 }, feet: { out: 11, fwd: 42, heel: -16, turn: 8 }, arms: { fwd: 34, out: 12, twist: 24, elbow: 50, ...FIST } }), // prettier-ignore
  BRAKES = on(SLED, { hips: { tilt: -16 }, chest: { bend: 4 }, head: { down: 2 }, feet: { out: 20, fwd: 50, heel: -34, turn: 14 } }), // prettier-ignore
  SEATED = pose({ hips: { tilt: -10 }, chest: { bend: 12 }, head: { down: 0 }, feet: { out: 9, fwd: 48, heel: -24, turn: 8 }, arms: { fwd: -12, out: 20, twist: 0, elbow: 14, palm: 40, curl: 0.12, point: 0.1, thumb: 0.2 } }), // prettier-ignore
  WHEE = on(SEATED, { hips: { tilt: -13 }, chest: { bend: 2 }, head: { down: -5 }, L: { ...raised(54, 66, 20), palm: 20 }, R: { ...raised(46, 72, 32), palm: 20 } }); // prettier-ignore
function sledge(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'sledge'),
    l = goes('lean', clamp(w.lean ?? 0.6 * sin(t * 0.8), -1, 1), 6),
    b = goes('brake', clamp(w.brake || 0), 7),
    z = -(p.back ?? 0.5) + (0.42 - 0.04 * b) * s.q,
    y = (0.5 + 0.04 * b) * lerp(0.72, 1, soft(0.6, 0.95, s.q));
  mixPose(o, SLED, BRAKES, b);
  o[C.chest.lean] += l * 17 * s.m;
  o[C.hips.left] += l * 3 * s.m;
  o[C.head.tilt] -= l * 7 * s.m;
  o[C.chest.bend] += sin(t * 9) * 0.7; // the way is not smooth
  for (let i = 0; i < 2; i++) {
    const sg = SIGNS[i],
      side = sg > 0 ? 'L' : 'R';
    room(side, 0.13 * sg + 0.05 * l, y, z - 0.04 * l * sg);
    roomPalm(side, -0.5 * sg, -0.85, 0, -0.1 * sg, 0, 1, 0.8);
  }
  put(s.a, 0.05 * l, y, z);
  return b > 0.5 ? 'wow' : 'grin';
}
function slide(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'slide'),
    l = goes('lean', clamp(w.lean ?? 0.5 * sin(t * 0.9), -1, 1), 6),
    k = goes('whee', clamp(w.whee ?? up(t % 7, 4, 6.4, 0.7)), 4),
    z = -(p.back ?? 0.5) - 0.02 * s.q;
  mixPose(o, SEATED, WHEE, k);
  o[C.chest.lean] += l * 14 * s.m;
  o[C.head.tilt] -= l * 6 * s.m;
  o[C.chest.bend] += sin(t * 8) * 0.7;
  const down = 1 - soft(0, 1, k);
  if (down > 0)
    for (let i = 0; i < 2; i++) {
      const sg = SIGNS[i],
        side = sg > 0 ? 'L' : 'R';
      room(side, 0.2 * s.q * sg, lerp(0.09, 0.035, soft(0.6, 0.95, s.q)) * s.q, z, down);
      roomPalm(side, 0, -1, 0, 0.35 * sg, 0, 1, down);
    }
  return k > 0.4 ? 'wow' : 'grin';
}
const AIR = loop([[on(STAND, { hips: { tilt: 2 }, chest: { bend: 3 }, head: { down: 3 }, feet: { out: 12, turn: 12 } }), 2.6, 0.9], [on(STAND, { hips: { tilt: 4, left: 3 }, chest: { bend: 9, turn: 10 }, head: { turn: 28, down: 13 }, feet: { out: 12, turn: 12 } }), 2.6, 1], [on(STAND, { hips: { tilt: 2 }, chest: { bend: 1 }, head: { turn: -18, down: -5 }, feet: { out: 12, turn: 12 } }), 2, 1]]), // prettier-ignore
  ROPE = [-0.24, 1.62, 0.16],
  RIM = [0.3, 1.05, 0.26];
function basket(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'basket'),
    r = w.rope || ROPE,
    m = w.rim || RIM,
    k = goes('pull', clamp(w.pull ?? 0), 9),
    // a rope is long: whoever is small takes it lower down
    y = min(r[1], 1.27 * s.q) - 0.22 * k * s.q,
    R = C[mine('R')],
    L = C[mine('L')];
  AIR.sample(o, t);
  o[C.hips.up] -= 4 * k;
  o[C.head.down] -= 14 * k;
  o[C.head.turn] *= 1 - k;
  o[C.chest.lean] += 5 * k * s.m;
  o[R.fwd] = 78;
  o[R.out] = 22;
  o[R.elbow] = 78;
  o[R.curl] = 1;
  o[R.point] = 1;
  o[R.thumb] = 0.8;
  o[L.fwd] = 42;
  o[L.out] = 24;
  o[L.elbow] = 66;
  o[L.curl] = 0.55;
  o[L.point] = 0.5;
  o[L.thumb] = 0.4;
  room('R', r[0], y, r[2]);
  // round the rope: thumb up, palm inwards
  roomPalm('R', 0.95, 0.05, 0.1, -0.05, 0.25, 0.95, 0.9);
  // the rim is over their heads: the other hand lies flat on the wicker
  const big = soft(0.6, 0.95, s.q);
  room('L', m[0] * lerp(0.5, 1, big), min(m[1] + 0.02, 1.12 * s.q), lerp(m[2] - 0.03, m[2], big));
  roomPalm('L', 0, lerp(0, -1, big), lerp(1, 0.1, big), 0.15 * big, lerp(1, -0.15, big), big, 0.8);
  ask.stance = 0;
  return k > 0.5 ? 'wow' : 'happy';
}
// ---- throwing from below. The left foot is ahead from the beginning: nothing steps when it goes ----------------------------
const FEET = { footL: { out: 10, fwd: 15, turn: 8, knee: 6 }, footR: { out: 11, fwd: -13, turn: 24, knee: 8 } },
  UPP = { palm: -62, curl: 0.55, point: 0.45, thumb: 0.45 },
  DWN = { palm: 58, curl: 0.55, point: 0.45, thumb: 0.45 },
  T0 = pose({ ...FEET, hips: { tilt: 3 }, chest: { bend: 4, turn: -4 }, head: { down: 2 }, L: { fwd: 4, out: 15, elbow: 26 }, R: { fwd: 22, out: 10, twist: 2, elbow: 62, ...UPP } }), // prettier-ignore
  T1 = on(T0, { hips: { down: 7, tilt: 13, fwd: -5, turn: -8 }, chest: { bend: 11, turn: -13 }, head: { down: -1 }, footL: { heel: 0 }, L: { fwd: 34, out: 20, elbow: 34 }, R: { fwd: -47, out: 13, twist: -4, elbow: 9, ...UPP } }), // prettier-ignore
  T2 = on(T0, { hips: { down: 4, tilt: 8, fwd: 6, turn: 4 }, chest: { bend: 7, turn: 5 }, head: { down: 0 }, footR: { heel: 16 }, L: { fwd: -6, out: 24, elbow: 24 }, R: { fwd: 48, out: 6, twist: 0, elbow: 10, ...UPP, curl: 0.2, point: 0.15, thumb: 0.2 } }), // prettier-ignore
  T3 = on(T2, { hips: { down: 1, tilt: 3, fwd: 8, turn: 6 }, chest: { bend: 0, turn: 8 }, head: { down: -3 }, footR: { heel: 26 }, R: { fwd: 104, elbow: 24, curl: 0.1, point: 0.08 } }), // prettier-ignore
  low = (p, h, words) => on(on(p, { hips: { down: h[0], tilt: h[1] }, chest: { bend: h[2] } }), words),
  THROWS = {
    toss: [T0, T1, T2, T3],
    // bent knees, the back of the hand up, and it is lobbed high
    boules: [
      low(T0, [8, 13, 12], { head: { down: 0 }, R: { ...DWN } }),
      low(T1, [24, 26, 20], { hips: { fwd: -9 }, head: { down: -4 }, footR: { heel: 14 }, R: { fwd: -42, ...DWN } }),
      low(T2, [13, 13, 9], { R: { ...DWN, fwd: 56, curl: 0.2, point: 0.15, thumb: 0.2 } }),
      low(T3, [4, 5, 1], { R: { palm: 45 } }),
    ],
    // out to the side and low, the whole body turns through
    skip: [
      on(T0, { R: { palm: -30, elbow: 70 } }),
      low(T1, [17, 14, 11], { hips: { turn: -20, left: -7 }, chest: { turn: -27, lean: -13 }, head: { turn: 6, tilt: -4 }, L: { fwd: 46, out: 26, elbow: 30 }, R: { fwd: -30, out: 58, elbow: 42, palm: -40 } }), // prettier-ignore
      low(T2, [17, 13, 9], { hips: { turn: 6, left: -2 }, chest: { turn: 8, lean: -15 }, head: { tilt: -3 }, R: { fwd: 34, out: 40, elbow: 16, palm: -50 } }), // prettier-ignore
      low(T3, [9, 9, 9], { hips: { turn: 17, left: 3 }, chest: { turn: 26, lean: -5 }, R: { fwd: 74, out: -4, elbow: 38, palm: -30 } }), // prettier-ignore
    ],
  };
/** when it leaves the hand after let(), when the arm is up, and when the next one lies in the hand */
export const LETS = { go: 0.16, up: 0.35, next: 1.15 };
const thrower = (what) => (o, t, p, ask) => {
  const w = p.with || NO,
    s = begin(o, t, p, ask, what),
    [A, B, D, E] = THROWS[what],
    alone = w === NO || w.wind === undefined,
    u = t % 5.2;
  if (s.fresh) (s.lets = p.lets || 0), (s.u = 9), (s.w0 = 0);
  const wind = goes('wind', alone ? up(u, 1.2, 4, 0.8) : clamp(w.wind), alone ? 30 : 14);
  s.u += s.dt;
  if (alone ? u > 2.7 && u < 3.7 && s.u > 1.5 : s.lets !== (p.lets || 0)) (s.u = 0), (s.w0 = wind), (s.went = false);
  s.lets = p.lets || 0;
  if (s.u >= LETS.next) mixPose(o, A, B, wind);
  else if (s.u < LETS.go) mixPose(o, mixPose(P, A, B, s.w0), D, (s.u / LETS.go) ** 1.35);
  else if (s.u < LETS.up) mixPose(o, D, E, sin(((s.u - LETS.go) / (LETS.up - LETS.go)) * PI * 0.5));
  else mixPose(o, E, mixPose(P, A, B, alone ? 0 : wind), soft(0.55, LETS.next, s.u));
  if (s.u >= LETS.go && s.went === false) s.went = s.fire = true;
  // the hand is empty until the next one is there
  s.k = s.u >= LETS.go && s.u < (w.empty ? 1e9 : LETS.next - 0.1) ? 0 : 1;
  ask.stance = 0;
  ask.balance = 0.6;
  return s.u < 1.6 ? 'grin' : 'happy';
};
// ---- low down --------------------------------------------------------------------------------------------------------------
const FIRE = pose({ hips: { tilt: 6 }, chest: { bend: 14 }, head: { down: 7 }, feet: { out: 11, fwd: 2, turn: 10 }, L: { ...EASY, fwd: 14, out: 18, twist: 25, elbow: 80, palm: 40 }, R: { fwd: 30, out: 10, twist: 16, elbow: 74, ...FIST } }), // prettier-ignore
  DOWN = on(K.SQUATB, { hips: { tilt: 20 }, chest: { bend: 18 }, head: { down: 4 }, R: { fwd: 54, out: 4, twist: 8, elbow: 50, palm: 0, ...FIST } }); // prettier-ignore
function roast(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'roast'),
    sits = p.seat > 0,
    l = goes('low', clamp(w.low ?? 0.45 + 0.3 * sin(t * 0.5)), 6),
    z = sits ? -(p.back ?? 0.42) / s.q + 0.5 : 0.36,
    y = sits ? p.seat / s.q + 0.3 : 0.52,
    ty = lerp(0.6, 0.2, l),
    x = -0.11,
    tx = 0.0;
  o.set(sits ? FIRE : DOWN);
  if (!sits) ask.balance = 1;
  o[C.chest.bend] += 3 * l;
  s.turn = w.turn ?? t * 0.9;
  s.bare = !!w.bare;
  hold('R', x, y, z);
  ask.palm('R', 0.85, -0.5, 0, 0.1, -0.25, 1, 0.8);
  knee('L');
  mark(s.a, x, y, z);
  const long = 0.95 * s.q,
    dx = tx * s.m - s.a[0],
    dy = ty - s.a[1],
    dz = sqrt(max(0.09, long * long - dx * dx - dy * dy));
  put(s.b, s.a[0] + dx, s.a[1] + dy, s.a[2] + dz);
  return l > 0.72 ? 'wow' : 'happy';
}
const KNEELS = pose({ hips: { down: 45, tilt: 42, fwd: -9 }, chest: { bend: 34 }, head: { down: 6 }, footL: { fwd: 21, out: 11, turn: 10 }, footR: { fwd: -26, out: 9, heel: 52 }, L: { ...EASY, fwd: 34, out: 14, elbow: 74, twist: 34 }, R: { fwd: 58, out: 10, elbow: 34, twist: 14, ...PINCH } }); // prettier-ignore
function brush(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'brush'),
    k = goes('on', clamp(w.on ?? up(t % 5, 0.3, 3.9, 0.6)), 5),
    x = goes('x', w.spot ? w.spot[0] : 0.07 * sin(t * 0.35), 7),
    z = goes('z', min(w.spot ? w.spot[1] : 9, 0.42 * s.q), 7),
    a = t * 11,
    dx = 0.085 * sin(a) * k;
  o.set(KNEELS);
  o[C.chest.turn] += (x * s.m * 50 + dx * 45) * 0.6;
  o[C.head.turn] = x * s.m * 40;
  o[C.head.tilt] = 5 * sin(t * 0.7);
  // the brush lies back against where it goes
  const y = 0.012 + 0.02 * (1 - k) * 3,
    hx = x * s.m + dx * 0.75 - 0.015;
  hold('R', hx / s.q, (y + 0.18) / s.q, (z - 0.07) / s.q);
  ask.palm('R', 0.55, -0.75, 0.2, 0.3, -0.45, 0.85, 0.7);
  // on the shin of the leg that is up
  hold('L', 0.16, 0.38, 0.35);
  put(s.a, hx * s.m, y + 0.18, z - 0.07);
  put(s.b, x + dx * s.m, y, z);
  return k < 0.2 && w === NO ? 'wow' : 'happy';
}
function hook(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'hook'),
    tub = w.tub ?? 0.3,
    l = goes('low', clamp(w.low ?? up(t % 5, 1, 3.4, 0.8)), 9),
    x = goes('x', w.spot ? w.spot[0] : 0.1 * sin(t * 0.6), 9),
    z = goes('z', min(w.spot ? w.spot[1] : 9, 0.42 * s.q), 9),
    // the hook hangs 0.2 under the hand: over the loops of the balloons, or in the water
    y = tub + 0.37 - 0.2 * l;
  o.set(DOWN);
  ask.balance = 1;
  // a tub is as high for a child, who has to squat less
  o[C.hips.up] = -lerp(30, 56, soft(0.6, 0.95, s.q));
  o[C.head.turn] = x * s.m * 50;
  o[C.chest.turn] += x * s.m * 25;
  for (const g in PINCH) o[C.R[g]] = PINCH[g];
  hold('R', (x * s.m) / s.q, y / s.q, (z - 0.02) / s.q);
  ask.palm('R', 0.5, -0.8, 0.1, 0.2, -0.35, 0.9, 0.7);
  knee('L', 0, -0.3);
  put(s.a, x, y, z);
  put(s.b, x, y - 0.2, z);
  return w === NO && t % 5 > 3.2 ? 'grin' : 'happy';
}
// ---- on their feet, with something in their hands --------------------------------------------------------------------------
const TALL = pose({ hips: { tilt: 0 }, chest: { bend: -2, turn: -9 }, head: { down: 2, turn: 4 }, footL: { out: 9, fwd: 12, turn: 6 }, footR: { out: 11, fwd: -8, turn: 26 }, L: { fwd: 62, out: 2, twist: 24, elbow: 52, palm: -40, ...EASY }, R: { fwd: 34, out: 26, twist: 6, elbow: 118, ...FIST } }); // prettier-ignore
function longpour(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'longpour'),
    k = goes('tip_', clamp(w.tip ?? up(t % 7, 1.2, 5, 0.6)), 8),
    // the pot stays by the shoulder, the spout goes down like a barrier
    an = lerp(0.1, -0.42, k), // (never up across the face)
    x = -0.23,
    y = lerp(1.17, 1.33, k),
    z = lerp(0.1, 0.13, k),
    dx = 0.27,
    dy = sin(an),
    dz = cos(an) * 0.96,
    n = hypot(dx, dy, dz),
    f = 0.4;
  o.set(TALL);
  o[C.chest.bend] += 5 * k;
  o[C.hips.up] -= 2 * k;
  o[C.head.down] += 8 * k;
  hold('R', x, y, z);
  ask.palm('R', 0.9, 0, 0.3, 0.1, 0.35, 0.95, 0.6);
  hold('L', x + 0.09 + (dx / n) * f, y + (dy / n) * f - 0.02, z + (dz / n) * f);
  ask.palm('L', 0, 1, -0.2, -0.75, 0.1, 0.65, 0.75);
  mark(s.a, x, y, z);
  mark(s.b, x + dx / n, y + dy / n, z + dz / n);
  s.flow = w === NO || w.cup !== undefined ? soft(0.45, 0.8, k) : 0;
  s.cup = w.cup ?? 0.74;
  ask.stance = 0;
  return k > 0.5 ? 'happy' : 'grin';
}
const SNAP = pose({ hips: { tilt: 2 }, chest: { bend: 3 }, head: { down: 1 }, feet: { out: 12, turn: 12 }, arms: { fwd: 52, out: 16, twist: 26, elbow: 112, ...PINCH } }); // prettier-ignore
function photo(o, t, p, ask) {
  const w = p.with || NO,
    s = begin(o, t, p, ask, 'photo'),
    k = goes('up', clamp(w.up ?? up(t % 7, 1, 5.4, 0.5)), 9),
    v = goes('pitch', clamp(w.pitch ?? 0, -0.8, 0.8), 12),
    an = p.actor?.an,
    big = an && !an.rig.baby ? max(0, (an.skull || 1) - 1) : 0, // the eyes of a child: lower in its big head, and further out
    y = lerp(1.13, 1.5 - 0.12 * big, k),
    z = lerp(0.27, 0.215 + 0.12 * big, k);
  o.set(SNAP);
  o[C.head.down] += 9 * (1 - k) - v * 32 * k;
  o[C.chest.bend] -= v * 22 * k;
  // where the eyes are when the back goes back or forward
  const by = v * k;
  for (let i = 0; i < 2; i++) {
    const sg = SIGNS[i],
      side = sg > 0 ? 'L' : 'R';
    hold(side, 0.066 * sg, y + 0.035 * by, z - 0.1 * by);
    ask.palm(side, -0.9 * sg, 0.15, -0.3, -0.25 * sg, 0.8, 0.6, 0.7);
  }
  s.turn = v * k;
  mark(s.a, 0, y + 0.035 * by, z - 0.1 * by);
  return k > 0.6 ? 'happy' : 'grin';
}
// ---- the work of the places ------------------------------------------------------------------------------------------------
const TABLE = { feet: { out: 11, turn: 10 }, arms: { fwd: 24, out: 15, twist: 18, elbow: 74, palm: 18, ...EASY } },
  AT = pose({ hips: { tilt: 11, fwd: -4 }, chest: { bend: 15 }, head: { down: 14 }, ...TABLE }),
  BACKK = on(AT, { hips: { tilt: 8, fwd: -3 }, chest: { bend: 11 }, head: { down: 4, tilt: 6 } }),
  /** both hands from a track. bx by bz: where its middle is, in lengths of the body */
  follow = (c, t, bx, by, bz, wl = 1, wr = 1) => {
    c.sample(P2, t);
    hold('L', bx + P2[0] / 100, by + P2[1] / 100, bz + P2[2] / 100, wl);
    hold('R', bx + P2[3] / 100, by + P2[4] / 100, bz + P2[5] / 100, wr);
    return P2;
  },
  ahead = (p, z) => (p.seat > 0 ? z + 0.12 - (p.back ?? 0.42) / S.q : z);
// a lantern on the bench: a sheet is taken, laid over the rib, pressed down along it. Then the lantern is turned on by one rib
const FOLDS = track([[[13, 14, 0, -25, 6, 2], 0.35, 0.65], [[13, 16, 0, -6, 30, 1], 0.2, 0.45], [[13, 16, 0, -4, 21, -6], 0.05, 0.75], [[13, 13, 2, -4, 8, -8], 0.45, 0.5], [[13, 14, 0, -13, 14, 0], 0.15, 0.7], [[13, 14, 4, -13, 14, -4], 0.9, 0.7]]), // prettier-ignore
  FOLDB = loop([[on(AT, { chest: { turn: -7 }, head: { turn: -16 } }), 0.35, 0.65], [AT, 0.2, 0.45], [AT, 0.05, 0.75], [on(AT, { chest: { bend: 19 }, head: { tilt: 5 } }), 0.45, 0.5], [on(BACKK, { head: { down: 9 } }), 0.15, 0.7], [BACKK, 0.9, 0.7]]); // prettier-ignore
function lantern(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'lantern'),
    u = t % FOLDS.end,
    b = (p.with?.bench ?? (p.seat > 0 ? 0.66 : 0.88)) / s.q,
    z = ahead(p, 0.29);
  FOLDB.sample(o, t);
  ask.stance = 0.3;
  follow(FOLDS, t, 0, b, z);
  ask.palm('L', -0.9, -0.1, -0.2, -0.2, 0.5, 0.8, 0.8);
  // flat on the paper while it is pressed on
  const flat = up(u, 1.5, 3.6, 0.3);
  ask.palm('R', lerp(0.7, 0.15, flat), lerp(-0.6, -0.3, flat), 0.95 * flat, lerp(0.3, 0.6, flat), 0.75 * flat, lerp(0.95, 0.1, flat), 0.7);
  s.turn = (Math.floor(t / FOLDS.end) + soft(4, 4.7, u)) * (PI / 4);
  s.k = soft(0.2, 0.4, u) * (1 - soft(2.9, 3.4, u));
  mark(s.a, 0, b, z);
  return u > 4.4 ? 'grin' : 'happy';
}
// one out of the bucket, a look at it, into the bunch in the other hand
const PICKS = track([[[9, 28, -7, -16, 26, -3], 0.35, 0.8], [[10, 29, -7, -13, 43, -9], 0.9, 0.55], [[8, 29, -8, -4, 37, -7], 0.25, 0.55], [[9, 28, -7, -11, 26, -2], 0.3, 0.75], [[10, 29, -7, -13, 42, -9], 0.5, 0.55], [[8, 29, -8, -4, 37, -7], 0.25, 0.5], [[7, 33, -4, -5, 27, -7], 1.5, 0.8]]), // prettier-ignore
  PICKB = loop([[on(AT, { hips: { tilt: 19, fwd: -8, down: 5 }, chest: { turn: 5, bend: 21 }, head: { turn: -10, down: 14 } }), 0.35, 0.8], [on(BACKK, { head: { turn: -10, down: 5, tilt: 6 } }), 0.9, 0.55], [on(BACKK, { head: { down: 11, turn: 6 } }), 0.25, 0.55], [on(AT, { hips: { tilt: 19, fwd: -8, down: 5 }, chest: { turn: 6, bend: 21 }, head: { turn: -6, down: 14 } }), 0.3, 0.75], [on(BACKK, { head: { turn: -10, down: 5, tilt: -4 } }), 0.5, 0.55], [on(BACKK, { head: { down: 11, turn: 6 } }), 0.25, 0.5], [on(BACKK, { hips: { left: 4, lean: -2 }, chest: { bend: 0 }, head: { down: 4, tilt: 9 } }), 1.5, 0.8]]); // prettier-ignore
function flowers(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'flowers'),
    u = t % PICKS.end,
    b = (p.with?.bench ?? 0.62) / s.q,
    // whatever the height of the bucket: the bunch is before the chest
    y = lerp(b, 0.72, 0.65);
  PICKB.sample(o, t);
  for (const g in PINCH) o[C.L[g]] = FIST[g] * 0.85, (o[C.R[g]] = PINCH[g]); // prettier-ignore
  PICKS.sample(P2, t);
  const dip = 1 - soft(23, 36, P2[4]);
  hold('L', P2[0] / 100, y + P2[1] / 100, 0.36 + P2[2] / 100);
  hold('R', P2[3] / 100, lerp(y, b, dip) + P2[4] / 100, 0.36 + P2[5] / 100);
  ask.palm('L', -0.85, 0.1, -0.35, -0.3, 0.1, 0.95, 0.7);
  ask.palm('R', 0.8, -0.2, 0.1, 0.1, 0.1, 0.95, 0.6);
  // the one in the right hand: from the bucket into the bunch, twice
  s.k = max(up(u, 0.25, 3.0, 0.15), up(u, 3.55, 6.1, 0.15));
  s.turn = 0.7 * sin(t * 0.5) + 0.5 * up(u, 6.6, 8.3, 0.5) * sin(t * 2.4);
  return u > 6.4 ? 'grin' : 'happy';
}
// both hands on the clay. It grows between them, and is pressed down again
const CLAY = [[0, 0.1], [1.4, 0.1], [4.6, 1], [6.6, 1], [7.7, 0.1], [8.4, 0.1]], // prettier-ignore
  WHEELB = pose({ hips: { tilt: 13 }, chest: { bend: 19 }, head: { down: 15 }, feet: { out: 27, fwd: -2, turn: 20, knee: 18 }, arms: { fwd: 40, out: 13, twist: 20, elbow: 62, palm: 10, curl: 0.3, point: 0.22, thumb: 0.15 } }); // prettier-ignore
function potter(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'potter'),
    u = t % 8.4,
    b = (p.with?.bench ?? 0.6) / s.q,
    z = 0.12 / s.q;
  let i = 0;
  while (u >= CLAY[i + 1][0]) i++;
  const c = lerp(CLAY[i][1], CLAY[i + 1][1], soft(CLAY[i][0], CLAY[i + 1][0], u));
  o.set(WHEELB);
  if (!(p.seat > 0)) o.set(AT);
  o[C.chest.bend] -= 5 * c;
  o[C.head.tilt] = 7 * up(u, 4.6, 6.8, 0.5);
  o[C.head.down] -= 4 * up(u, 4.6, 6.8, 0.5);
  // the hands go up with it, stay for a look, and come down on top of it
  const h = 0.09 + 0.14 * c,
    r = lerp(0.075, 0.058, c),
    press = up(u, 6.5, 8.1, 0.45),
    y = b + (press > 0 ? lerp(max(0.1, h * 0.8), h + 0.03, press) : max(0.1, h * lerp(0.55, 0.85, soft(1.4, 4.6, u)))),
    tr = 0.0025 * sin(t * 11);
  for (let i = 0; i < 2; i++) {
    const sg = SIGNS[i],
      side = sg > 0 ? 'L' : 'R',
      x = lerp(r + 0.012, 0.03, press) * sg + tr;
    hold(side, x, y + (sg > 0 ? 0 : 0.012), z + (sg > 0 ? 0.012 : -0.012));
    ask.palm(side, -sg * (1 - press), -press, 0, -0.1 * sg, -0.3 * (1 - press), 1, 0.85);
  }
  p.clay = c;
  s.k = h;
  s.r = r;
  s.turn = t * 9;
  mark(s.a, 0, b, z);
  return u > 4.6 && u < 6.6 ? 'grin' : 'happy';
}
// along a plank that lies across before them, from right to left, and back with the plane lifted
const PLB = pose({ hips: { left: -6, tilt: 17, fwd: -7, turn: 8, down: 6 }, chest: { bend: 20, turn: -4 }, head: { down: 15, turn: -10 }, footL: { out: 26, fwd: 6, turn: 26, knee: 8 }, footR: { out: 20, fwd: -6, turn: 6, knee: 6 }, L: { fwd: 46, out: 8, twist: 16, elbow: 48, ...FIST }, R: { fwd: 18, out: 18, twist: 16, elbow: 76, ...FIST } }), // prettier-ignore
  PLE = on(PLB, { hips: { left: 8, turn: 14 }, chest: { bend: 21, turn: 4 }, head: { turn: 18 }, L: { fwd: 50, out: 26, elbow: 34 }, R: { fwd: 46, out: 6, elbow: 50 } }), // prettier-ignore
  PLB_ = track([[[-9, 9, 0, -26, 12, -3], 0.12, 0.85], [[29, 9, 0, 12, 12, -3], 0.1, 0.12], [[29, 15, -2, 12, 18, -5], 0, 0.7], [[-8, 15, -2, -25, 18, -5], 0, 0.16], [[-9, 9, 0, -26, 12, -3], 0.1, 0.85], [[29, 9, 0, 12, 12, -3], 0.1, 0.12], [[29, 15, -2, 12, 18, -5], 0, 0.7], [[-8, 15, -2, -25, 18, -5], 0, 0.16], [[-9, 9, 0, -26, 12, -3], 1.3, 0.3]]); // prettier-ignore
function plane(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'plane'),
    b = (p.with?.bench ?? 0.8) / s.q,
    v = follow(PLB_, t, 0, b, 0.33),
    k = clamp((v[0] + 9) / 38);
  mixPose(o, PLB, PLE, k);
  const rest = up(t % PLB_.end, 4.1, PLB_.end + 0.2, 0.4);
  o[C.head.down] -= rest * 5;
  o[C.head.tilt] += rest * 8;
  ask.palm('L', 0.1, -0.95, 0, 0.55, -0.2, 0.8, 0.8);
  ask.palm('R', 0.55, -0.75, 0.2, 0.8, -0.1, 0.6, 0.8);
  mark(s.a, (v[0] + v[3]) / 200, b + v[1] / 100 - 0.09, 0.33);
  ask.stance = 0;
  s.k = rest;
  return rest > 0.5 ? 'grin' : 'happy';
}
// short strokes from the tail to the head. And now and then the whole market has to hear about it
const CALLS = pose({ hips: { left: 5, lean: -3, turn: 4 }, footL: { out: 10, fwd: 0, turn: 13 }, footR: { out: 12, fwd: 5, turn: 18, knee: 9 }, chest: { bend: -7, lean: 3, turn: 9 }, head: { down: -9, turn: 16 }, L: { fwd: 62, out: 34, twist: 22, elbow: 128, palm: -14, curl: 0.12, point: 0.08, thumb: 0.15 }, R: { fwd: 10, out: 20, twist: 8, elbow: 62, ...FIST } }), // prettier-ignore
  SCALES = 9.4;
function scale(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'scale'),
    u = t % SCALES,
    b = (p.with?.bench ?? 0.9) / s.q,
    k = up(u, 5.5, 9.2, 0.7),
    work = (1 - soft(4.9, 5.4, u)) * soft(0, 0.3, u),
    st = (u * 2.1) % 1,
    go = st < 0.6 ? soft(0, 0.6, st) : 1 - soft(0.6, 1, st),
    x = lerp(-0.17, 0.05, lerp(0.4, go, work));
  mixPose(o, AT, CALLS, k);
  ask.stance = 0.3;
  o[C.chest.turn] += work * (go - 0.5) * 5;
  for (const g in FIST) o[C.R[g]] = FIST[g] * 0.9;
  if (k > 0.05) o[C.chest.bend] -= k * 2.5 * max(0, sin(u * 5.2));
  // the right hand stays with the fish, the left one leaves it for the mouth and comes back
  const lift = st > 0.6 ? 0.03 * sin(((st - 0.6) / 0.4) * PI) * work : 0;
  hold('R', lerp(x, -0.17, k), b + 0.085 + lift, lerp(0.29, 0.27, k));
  ask.palm('R', 0.25, -0.9, 0.1, 0.5, -0.25, 0.8, 0.8);
  if (k < 0.5) {
    const w = 1 - soft(0, 0.5, k);
    hold('L', 0.15, b + 0.05, 0.3, w);
    ask.palm('L', -0.15, -0.95, 0, -0.55, -0.1, 0.8, 0.85 * w);
  } else {
    const w = soft(0.5, 1, k);
    ask.hand('L', 'head', 0.075, -0.045, 0.125, w);
    ask.palm('L', -0.75, 0, 0.35, 0.15, 0.95, 0.25, 0.8 * w);
  }
  if (u > 6 && u < 6.3 && !s.called && p.say) p.say(2.3);
  s.called = u > 6 && u < 8;
  mark(s.a, 0, b, 0.29);
  return k > 0.4 ? 'grin' : 'happy';
}
const WRITES = pose({ hips: { left: -4, lean: 2, turn: 3 }, footL: { out: 11, fwd: 4, turn: 16, knee: 9 }, footR: { out: 9, fwd: 0, turn: 11 }, chest: { bend: 8 }, head: { down: 15 }, L: { fwd: 8, out: 13, twist: 14, elbow: 98, palm: -58, ...EASY }, R: { fwd: 24, out: 20, twist: 20, elbow: 100, palm: 24, ...PINCH } }), // prettier-ignore
  BOOK = loop([[WRITES, 4.4, 0.6], [on(WRITES, { chest: { bend: 0 }, head: { down: -5, turn: 24 } }), 2.3, 0.8], [WRITES, 2.6, 0.6], [on(WRITES, { chest: { bend: 3 }, head: { down: 9, tilt: 8 } }), 1.3, 0.6]]); // prettier-ignore
function book(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'book'),
    u = t % BOOK.end,
    lies = p.with?.bench !== undefined || p.seat > 0,
    on_ = max(up(u, 0.1, 4.4, 0.2), up(u, 8.1, 10.7, 0.2)),
    line = (u * 0.62) % 1,
    y = lies ? (p.with?.bench ?? p.seat + 0.24) / s.q : 1.03,
    z = lies ? ahead(p, 0.36) : 0.27,
    dx = on_ * (lerp(-0.045, 0.045, line < 0.85 ? line / 0.85 : (1 - line) / 0.15) + 0.004 * sin(t * 21));
  BOOK.sample(o, t);
  if (lies) for (let i = 0; i < LIES_IDX.length; i++) o[LIES_IDX[i]] = AT[LIES_IDX[i]];
  // the book lies on the left hand and arm, or on the table under it
  if (lies) hold('L', 0.13, y + 0.02, z - 0.03), ask.palm('L', 0, -1, 0, -0.35, 0, 0.9, 0.9);
  else hold('L', 0.03, y - 0.015, z), ask.palm('L', 0, 1, -0.1, -0.85, 0.05, 0.5, 0.9);
  hold('R', -0.025 + dx, y + 0.055 + 0.03 * (1 - on_), z - 0.01 + 0.006 * sin(t * 17) * on_);
  ask.palm('R', 0.6, -0.7, -0.1, 0.45, -0.3, 0.8, 0.7);
  mark(s.a, lies ? 0 : 0.0, y, z);
  s.k = lies ? 0 : 1;
  return u > 5 && u < 7.4 ? 'grin' : 'happy';
}
// a figure of eight: a bight, over, round behind, through, and pulled tight
const TIES = track([[[9, 0, 0, -9, 0, 0], 0.5, 0.45], [[5, 1, 0, -2, 9, 3], 0.1, 0.4], [[5, 1, 0, 7, 6, 4], 0.05, 0.4], [[5, 1, 0, 0, -5, -3], 0.1, 0.4], [[5, 1, 0, -6, 1, 2], 0.2, 0.45], [[14, 2, -1, -14, 2, -1], 0.12, 0.2], [[17, 3, -2, -17, 3, -2], 0.5, 0.5], [[8, 11, -4, -9, 8, -4], 1.7, 0.7]]), // prettier-ignore
  TIEB = loop([[on(AT, { chest: { bend: 6 }, head: { down: 12 } }), 4, 0.4], [on(AT, { hips: { tilt: 2 }, chest: { bend: -1 }, head: { down: 9 } }), 0.7, 0.5], [on(AT, { hips: { tilt: 2 }, chest: { bend: 0 }, head: { down: 7, tilt: 9 } }), 1.6, 0.8]]); // prettier-ignore
function knot(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'knot'),
    u = t % TIES.end;
  TIEB.sample(o, (t / TIES.end) * TIEB.end);
  for (let i = 0; i < 2; i++) {
    const side = ARMS[i];
    for (const g in PINCH) o[C[side][g]] = PINCH[g];
  }
  follow(TIES, t, 0, 1.08, 0.33);
  ask.palm('L', -0.75, 0.25, -0.2, -0.45, 0.25, 0.85, 0.7);
  ask.palm('R', 0.75, 0.25, -0.2, 0.45, 0.25, 0.85, 0.7);
  s.k = soft(1.2, 3.4, u) * (1 - soft(TIES.end - 0.5, TIES.end, u));
  s.turn = soft(3.6, 4.1, u); // pulled tight
  return u > 5.2 ? 'grin' : 'happy';
}
// three sticks between both hands. Up to the forehead, a bow, and then a while of nothing
const QUIET = pose({ hips: { tilt: 1 }, chest: { bend: 4 }, head: { down: 7 }, feet: { out: 8, turn: 9 }, arms: { fwd: 26, out: 13, twist: 27, elbow: 112, curl: 0.12, point: 0.08, thumb: 0.2 } }), // prettier-ignore
  BOWS = on(QUIET, { hips: { tilt: 19, fwd: -7 }, chest: { bend: 17 }, head: { down: 15 }, arms: { fwd: 58, elbow: 104 } }), // prettier-ignore
  PRAY = loop([[QUIET, 3.2, 1.3], [on(QUIET, { arms: { fwd: 58, elbow: 108 } }), 0.9, 1.3], [BOWS, 0.8, 1.4], [on(QUIET, { arms: { fwd: 58, elbow: 108 } }), 0.5, 1.3], [BOWS, 0.8, 1.5]]), // prettier-ignore
  STICKS = track([[[0, 118, 27], 3.2, 1.3], [[0, 140, 25], 0.9, 1.3], [[0, 124, 42], 0.8, 1.4], [[0, 140, 25], 0.5, 1.3], [[0, 124, 42], 0.8, 1.5]]); // prettier-ignore
function incense(o, t, p, ask) {
  const s = begin(o, t, p, ask, 'incense');
  PRAY.sample(o, t);
  STICKS.sample(P2, t);
  for (let i = 0; i < 2; i++) {
    const sg = SIGNS[i],
      side = sg > 0 ? 'L' : 'R';
    hold(side, 0.013 * sg, P2[1] / 100, P2[2] / 100);
    ask.palm(side, -sg, 0, 0, 0, 0.9, 0.42, 0.95);
  }
  s.turn = (o[C.hips.tilt] + o[C.chest.bend]) * 0.012;
  mark(s.a, 0, P2[1] / 100, P2[2] / 100);
  ask.stance = 0;
  return 'sleepy'; // eyes closed, at peace
}
export const DOINGS = { boat, row, paddle, surf, sledge, slide, basket, toss: thrower('toss'), boules: thrower('boules'), skip: thrower('skip'), roast, brush, hook, longpour, photo, lantern, flowers, potter, plane, scale, book, knot, incense }; // prettier-ignore
/** those that sit: how high and how far back, where nobody says so. bench: another height of the table */
export const SEATS = { boat: [0.3, 0.42], row: [0.3, 0.42], sledge: [0.14, 0.5], slide: [0.03, 0.5], potter: [0.42, 0.45] };
export const DOING_PACE = { boat: 2.6, row: 3.4, paddle: 3.4, surf: 4, sledge: 4, slide: 4, basket: 3, toss: 5, boules: 4.5, skip: 5, photo: 4, incense: 2.2, plane: 3.2 }; // prettier-ignore
export const DOING_HOLDS = { row: 'oars', paddle: 'paddle', sledge: 'tow', toss: 'bag', boules: 'steel', skip: 'pebble', roast: 'skewer', brush: 'sandbrush', hook: 'paperhook', longpour: 'teapot', photo: 'camera', lantern: 'lantern', flowers: 'bunch', potter: 'clay', plane: 'plane', scale: 'fish', book: 'summitbook', knot: 'climbrope', incense: 'incense' }; // prettier-ignore
export const DOING_EYES = { row: 0.5, paddle: 0.3, surf: 0, sledge: 0.2, slide: 0.3, toss: 0.3, boules: 0.3, skip: 0.2, roast: 0.6, brush: 0.4, hook: 0.3, longpour: 0.2, photo: 0, lantern: 0.6, flowers: 0.7, potter: 0.5, plane: 0.5, scale: 0.6, book: 0.6, knot: 0.6, incense: 0 }; // prettier-ignore
export const DOING_WORK = { roast: -0.4, brush: -0.6, hook: -0.6, longpour: -0.4, lantern: -0.5, flowers: -0.4, potter: -0.6, plane: -0.6, scale: -0.5, book: -0.6, knot: -0.5 }; // prettier-ignore
/** nobody turns their head away from these */
export const DOING_BUSY = ['incense', 'surf', 'photo'];
