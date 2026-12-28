// How a body moves: running, jumping, stairs, walls, and everything you do because you ran at something.
//
// movePlayer(sim, p, i, dt): p is a player from state.js, i is their input this tick. Changes p only. Depends only on p, i,
// the world (sim.phys at time sim.t) and T.move / T.parkour, and uses only dmath, so every computer gets the same answer.
//
// The body is an upright capsule that floats one step above the ground. The capsule meets walls; a separate probe finds the ground.
// So kerbs and stairs never touch the capsule and cannot trip, launch or stop you. On stairs the height comes from an average over
// about a stride in the direction of travel, which turns steps into a ramp without lagging behind (lag would sink the feet).
//
// The rules of parkour, one line each, so a player can learn them:
//   VAULT    push at something low (T.parkour.vaultHigh) and thin: over it, keeping your speed
//   MANTLE   push at something low and deep, or jump or sprint at anything within reach: up onto it. Too thin to stand on: over it
//   WALLRUN  jump into a wall and keep running: along it, whichever way you were going. Only straight at it there is none
//   WALLJUMP jump while on a wall, or just after leaving it
//   SLIDE    press slide while running. Jump out of it and you keep the speed
//   HANG     in the air, pushing at an edge you cannot stand on: hold it. Along it, up where there is room, jump off, slide lets go
// What a player may rely on is written in docs/PARKOUR.md, and tests/parkour.test.mjs tries it all.
//   ROLL     land hard while moving. Standing still you just take it (LAND)
// None of the first three starts by itself while you are about to catch a ball, nor when steered by FACE (kids, calling a shot).
import { define, T } from '../tuning.js';
import { MOVE, BALL } from './state.js';
import { BTN, YAW } from './input.js';
import {
  sin,
  cos,
  hypot2,
  hypot3,
  damp,
  exp,
  log,
  angleDiff,
  atan2,
  sqrt,
  abs,
  min,
  max,
  clamp,
  lerp,
  smooth,
  TAU,
} from './dmath.js';
import { k as stat } from './stats.js';
import { HANG, OUT } from './holds.js';
define(
  'move',
  'Movement',
  {
    run: [6.2, 2, 14, 'Run speed', 'm/s'],
    sprint: [8.4, 2, 18, 'Sprint speed', 'm/s'],
    aim: [2.6, 0, 8, 'Speed while winding up', 'm/s'],
    crouch: [2.2, 0.5, 8, 'Speed when crouching', 'm/s'],
    kick: [1.3, 0, 5, 'Speed of the very first step', 'm/s'],
    accel: [34, 5, 100, 'Pick up speed', 'm/s2'],
    sprintAccel: [6.5, 1, 40, 'Build up to a sprint', 'm/s2'],
    brake: [36, 5, 120, 'Stop', 'm/s2'],
    ease: [13, 2, 60, 'Slow down to a lower speed', 'm/s2'],
    pivot: [54, 10, 160, 'Turn round', 'm/s2'],
    carve: [11, 1, 30, 'Bend a run without losing speed', 'rad/s'],
    uphill: [0.3, 0, 1, 'How much a climb slows you'],
    airAccel: [17, 0, 60, 'Steer in the air', 'm/s2'],
    airDrag: [1.4, 0, 8, 'Slow down in the air with nothing pressed', '/s'],
    jump: [5.9, 1, 14, 'Jump', 'm/s'],
    gravity: [17, 2, 60, 'Gravity going up', 'm/s2'],
    fall: [25, 2, 80, 'Gravity coming down', 'm/s2'],
    cut: [46, 2, 120, 'Gravity when jump is let go early', 'm/s2'],
    hang: [0.62, 0.1, 1, 'Gravity at the top of a jump, times'],
    terminal: [24, 5, 60, 'Fastest fall', 'm/s'],
    coyote: [0.11, 0, 0.4, 'Late jump allowed', 's'],
    buffer: [0.14, 0, 0.4, 'Early jump allowed', 's'],
    radius: [0.27, 0.1, 0.42, 'Body radius', 'm'],
    height: [1.74, 1, 2.4, 'Body height', 'm'],
    lowHeight: [0.98, 0.5, 2, 'Body height in a slide', 'm'],
    step: [0.42, 0, 1, 'Highest step', 'm'],
    airStep: [0.2, 0, 0.6, 'Highest step in the air', 'm'],
    steep: [0.62, 0, 1, 'Too steep to stand on below (1 is flat)'],
    settle: [0.035, 0.005, 0.2, 'Smoothing over steps', 's'],
    stride: [0.085, 0, 0.3, 'How far ahead stairs are averaged', 's'],
    turn: [15, 1, 40, 'Turn the body', '/s'],
    turnMax: [13, 2, 60, 'and never faster than', 'rad/s'],
    hard: [8.6, 2, 30, 'A hard landing falls faster than', 'm/s'],
    landT: [0.24, 0, 1, 'Time to recover from a hard landing', 's'],
    rollT: [0.46, 0.1, 1.5, 'Time a roll takes', 's'],
    slidePush: [1.9, 0, 8, 'Speed a slide adds', 'm/s'],
    slideMax: [10.2, 4, 20, 'Fastest slide start', 'm/s'],
    slideMin: [4.2, 1, 12, 'Slowest run that can slide', 'm/s'],
    slideEnd: [2.6, 0, 8, 'A slide ends below', 'm/s'],
    slideDrag: [4.6, 0, 30, 'Friction in a slide', 'm/s2'],
    slideHill: [13, 0, 40, 'Pull of a slope in a slide', 'm/s2'],
    slideTurn: [1.7, 0, 10, 'Steer in a slide', 'rad/s'],
    slideRest: [0.7, 0, 4, 'Time before a slide pushes again', 's'],
  },
  { sim: true },
);
define(
  'parkour',
  'Parkour',
  {
    on: [true, 'bool', 'Vault, mantle and wall run by yourself'],
    angle: [62, 10, 85, 'How squarely you must push at it', 'deg'],
    speed: [3.4, 0, 10, 'Who runs at it this fast goes at once', 'm/s'],
    press: [0.1, 0, 1, 'and who is slower pushes for so long', 's'],
    vaultHigh: [1.22, 0.4, 2, 'Highest vault', 'm'],
    vaultDeep: [1.15, 0.2, 3, 'Deepest vault', 'm'],
    vaultPace: [5.4, 1, 12, 'Slowest vault', 'm/s'],
    ahead: [0.11, 0, 0.5, 'Take off this long before it', 's'],
    reach: [2.05, 0.6, 3, 'Highest ledge above your feet', 'm'],
    mantleT: [0.15, 0.02, 1, 'Mantle: shortest', 's'],
    mantleUp: [0.2, 0, 1, 'Mantle: longer per metre', 's/m'],
    wallSpeed: [6.9, 2, 14, 'Wall run speed', 'm/s'],
    wallMin: [1.6, 0, 10, 'Slowest along a wall to run on it', 'm/s'],
    wallPick: [26, 1, 100, 'Pick up speed on a wall', 'm/s2'],
    wallTime: [1.05, 0.1, 4, 'Longest wall run', 's'],
    wallLift: [2.5, 0, 6, 'Rise at the start of a wall run', 'm/s'],
    wallFall: [5.2, 0, 25, 'Gravity on a wall', 'm/s2'],
    wallLean: [0.1, 0, 0.9, 'How much you must push into it'],
    wallFlat: [0.96, 0.5, 1, 'Straighter at it than this is no wall run'],
    wallGap: [0.1, 0, 0.5, 'Runs on past a gap in the wall this long', 's'],
    wallOut: [4.4, 0, 12, 'Wall jump: away', 'm/s'],
    wallUp: [5.9, 0, 12, 'Wall jump: up', 'm/s'],
    wallFree: [0.3, 0, 1, 'Wall jump: time before you can steer back', 's'],
    wallLate: [0.16, 0, 0.5, 'Late wall jump allowed', 's'],
    hangAlong: [1.75, 0, 5, 'Hanging: along the edge', 'm/s'],
    hangBack: [0.22, 0, 1, 'Hanging: pull back this long to let go', 's'],
    hangRest: [0.35, 0, 1, 'Time after letting go before hands hold again', 's'],
    calm: [2.5, 0, 8, 'Leave me alone when my ball is this close', 'm'],
  },
  { sim: true },
);
// what this player is good at (stats.js): 6 is an ordinary player and changes nothing
const runOf = (p) => T.move.run * stat(p.sSpeed, 'speed'),
  sprintOf = (p) => T.move.sprint * stat(p.sSpeed, 'speed');
const PR = 0.12, // radius of the ground probe: wide enough not to fall into cracks
  MASK = 'feet'; // people are not walls: they are kept apart softly. And nobody stands on a cable

// ---------- asking the world ----------
// phys.near answers into one shared object, so everything here copies out what it needs straight away.
/**
 * The nearest thing within half a metre. phys.near(…, close) never sees further than that and then says d = 0.5, which is no distance at
 * all: here it is 9. Anything that compares a distance or reads a normal must ask this one. Only probes that walk along use near itself
 */
let asked = 0; // how often the world was asked since a search began: see search()
function by(ph, x, y, z, t) {
  asked++;
  const h = ph.near(x, y, z, t, MASK, true);
  if (h.s === null) h.d = 9;
  return h;
}
/**
 * Is the nearest thing flat ground straight below? Then a small ball sinking to it stays inside the empty ball around (…, c, …), so it
 * cannot touch anything on the way: the same answer as going down step by step, for a third of the price
 */
function level(h, c) {
  if (h.s === null || !(h.ny > 0.999999)) return false;
  G.is = 1;
  G.nx = G.nz = G.lx = G.lz = 0;
  G.ny = G.lean = 1;
  G.y = c - h.d;
  G.m = !!h.m;
  G.mx = h.m ? h.m.vx : 0;
  G.my = h.m ? h.m.vy : 0;
  G.mz = h.m ? h.m.vz : 0;
  return true;
}
/** what is under (x, z), starting a probe at height y. -> G.is: 0 nothing within `far`, 1 ground, 2 the probe started inside something */
const G = { is: 0, lean: 1, lx: 0, lz: 0, y: 0, nx: 0, ny: 1, nz: 0, mx: 0, my: 0, mz: 0, m: false };
function drop(ph, t, x, y, z, far, r = PR, peek = 0) {
  // One look from lower down, where near() reaches the floor. The whole way of the probe must lie inside the ball it found empty
  if (peek && peek < y) {
    asked++;
    const h = ph.near(x, peek, z, t, MASK, true);
    if (h.d > y - peek + r && level(h, peek)) return G;
  }
  const end = y - far;
  let c = y;
  for (let k = 0; k < 40; k++) {
    const h = ph.near(x, c, z, t, MASK, true),
      d = h.d - r;
    asked++;
    if (d >= -0.02 && level(h, c)) {
      if (G.y < end - r) break;
      return G;
    }
    if (d < 0.003) {
      // a wall beside the probe is not ground: keep going down past it
      if (abs(h.ny) < 0.2 && h.d > 0) {
        c -= 0.09;
        if (c < end) break;
        continue;
      }
      if ((k === 0 && d < -0.02) || h.ny < 0) {
        G.is = 2;
        G.ny = h.ny;
        return G;
      }
      G.is = 1;
      G.nx = h.nx;
      G.ny = h.ny;
      G.nz = h.nz;
      G.m = !!h.m;
      G.mx = h.m ? h.m.vx : 0;
      G.my = h.m ? h.m.vy : 0;
      G.mz = h.m ? h.m.vz : 0;
      // Straight below the middle: exact on a slope. On the edge of a step the middle hangs over nothing, or over the step below,
      // and the ball only leans on the corner: then its belly is the height, and the ground counts as level
      c -= min(0, d) / max(h.ny, 0.35);
      let e = h.d - min(0, d),
        real = false;
      for (let n = 0; n < 6 && e < r * 3.2; n++) {
        asked++;
        const q = ph.near(x, c - e, z, t, MASK, true);
        if (q.d < 0.003) {
          real = q.nx * G.nx + q.ny * G.ny + q.nz * G.nz > 0.97;
          break;
        }
        e += q.d;
      }
      G.y = c - (real || e < r * 1.5 ? e : r);
      G.lean = G.ny;
      G.lx = G.nx;
      G.lz = G.nz;
      if (!real) {
        G.nx = G.nz = 0;
        G.ny = 1;
      }
      return G;
    }
    c -= max(d, 0.02);
    if (c < end) break;
  }
  G.is = 0;
  G.y = end;
  G.m = false;
  return G;
}
/** is there room for a body with its feet at y? r a little less than the real radius, so touching a wall is fine */
function room(ph, t, x, y, z, high, r = T.move.radius - 0.05, from = 0.3) {
  // balls one over the other, .36 m apart at the most. Where one look finds nothing near, it answers for its neighbours too
  const end = high - r,
    low = min(from + r, end);
  let c = min(low + 0.3, end);
  for (let first = true; ; first = false) {
    const d = min(0.5, by(ph, x, y + c, z, t).d) - r;
    if (d < 0) return false;
    if (first && c - d > low && by(ph, x, y + low, z, t).d < r) return false;
    if (c + d >= end) return true;
    c = min(c + d + 0.36, end);
  }
}
const ROOM = 2.4;
/** how high over (x, y, z) the lowest thing is that a head would touch: 2.4 if there is nothing up to there, 0 if (x, z) is in a wall */
function over(ph, t, x, y, z) {
  const r = 0.12;
  for (let c = 1.2, i = 0; c < ROOM && i < 40; i++) {
    const h = by(ph, x, y + c, z, t);
    if (h.d < 0.02 && c === 1.2) return 0;
    if (h.d < r + 0.005 && h.ny < -0.3) return min(ROOM, c + h.d);
    c += max(0.05, min(0.5, h.d) - r); // it sees no further than half a metre
  }
  return ROOM;
}
/** p.room and p.roomA: for whoever is taller than the body that walks, so that they can duck. It changes nothing about how they move */
export function headroom(sim, p) {
  if (!(p.tall > T.move.height)) return;
  const s = hypot2(p.vx, p.vz);
  p.room = p.roomA = over(sim.phys, sim.t, p.x, p.y, p.z) || ROOM;
  if (s < 0.3) return;
  const far = max(0.5, s * 0.25),
    n = Math.ceil(far / 0.3); // close enough together not to step over a beam
  for (let k = 1; k <= n; k++) {
    const d = (far * k) / n / s,
      a = over(sim.phys, sim.t, p.x + p.vx * d, p.y, p.z + p.vz * d);
    if (a < T.move.height - 0.05) return; // lower than that nobody gets in: it is a wall
    p.roomA = min(p.roomA, a);
  }
}
/** push the body out of everything, and take away the speed it had into it. Returns how deep it still is */
const hits = new Float64Array(8 * 4);
const B = { n: 0, head: 0, moved: 0 };
function collide(ph, t, p, lift, foot) {
  const M = T.move,
    r = M.radius,
    lo = lift + r,
    hi = max(lo, lerp(M.height, M.lowHeight, p.low) - r),
    N = max(1, Math.ceil((hi - lo) / 0.42));
  let left = 0,
    // the furthest one tick may push you, so nothing ever flings anybody: whoever stands is moved gently. Moving things may
    budget = min(0.19, 0.045 + hypot2(p.vx, p.vz) * 0.024);
  const rise = (foot ? p.gy : p.y) + lift + 0.08; // up to here one simply steps
  B.n = B.head = B.moved = 0;
  const s0 = hypot2(p.vx, p.vz);
  for (let it = 0; it < 6; it++) {
    let pen = 1e-5,
      nx = 0,
      nz = 0,
      nh = 1,
      mx = 0,
      mz = 0,
      ms = false;
    left = 0;
    for (let k = 0; k <= N; k++) {
      const c = lo + ((hi - lo) * k) / N,
        h = by(ph, p.x, p.y + c, p.z, t),
        d = r - h.d;
      if (d <= pen) {
        if (h.d > r + 0.45 && k < N - 1) k++; // nothing near the next one either
        continue;
      }
      const w = hypot2(h.nx, h.nz);
      if (h.ny > 0.75 && (w < 0.1 || p.y + c - h.ny * h.d < rise)) continue; // something low under the body: the ground probe steps onto it
      if (foot && h.ny < -0.5 && c - h.ny * h.d > hi + r - 0.06) continue; // the hair may touch
      // (on foot a ceiling that comes down is a wall: nobody walks with the head in it)
      if (h.ny < (foot ? -0.98 : -0.75) || w < (foot ? 0.15 : 0.3)) {
        if (h.ny < 0) B.head = max(B.head, d);
        continue;
      }
      pen = left = d;
      nx = h.nx / w;
      nz = h.nz / w;
      nh = w;
      ms = !!h.m;
      mx = ms ? h.m.vx : 0;
      mz = ms ? h.m.vz : 0;
    }
    if (!left) break;
    const q = min(pen / nh, pen * 2, ms ? 1 : budget);
    if (!ms) budget -= q;
    p.x += nx * q;
    p.z += nz * q;
    if (ms) B.moved = 1;
    if (B.n < 8) {
      const o = B.n++ * 4;
      hits[o] = nx;
      hits[o + 1] = nz;
      hits[o + 2] = mx;
      hits[o + 3] = mz;
    }
  }
  // twice, so that in a corner the second wall cannot push you back into the first
  for (let q = 0; q < 2; q++)
    for (let k = 0; k < B.n; k++) {
      const o = k * 4,
        nx = hits[o],
        nz = hits[o + 1],
        v = (p.vx + p.mvx - hits[o + 2]) * nx + (p.vz + p.mvz - hits[o + 3]) * nz;
      if (v < 0) {
        p.vx -= v * nx;
        p.vz -= v * nz;
      }
    }
  // brushing past a post or the corner of a house costs little speed, running straight into it all of it
  const s1 = hypot2(p.vx, p.vz);
  if (B.n && !B.moved && s0 > 2 && s1 > 0.5 * s0 && s1 < s0) {
    const k = lerp(1, sqrt(s0 / s1), smooth(0.5, 0.8, s1 / s0));
    p.vx *= k;
    p.vz *= k;
  }
  return left;
}
/** people keep a little apart, softly, so nobody can be shut in by a friend */
function apart(sim, p) {
  for (const o of sim.players)
    if (o !== p && o.on && abs(o.y - p.y) < 1.2) {
      const dx = p.x - o.x,
        dz = p.z - o.z,
        l = hypot2(dx, dz);
      if (l < 0.6 && l > 1e-3) {
        p.x += (dx / l) * (0.6 - l) * 0.5;
        p.z += (dz / l) * (0.6 - l) * 0.5;
      }
    }
}
/** is this spot outside where the place lets people stand? */
const spot = { x: 0, y: 0, z: 0 };
function off(sim, x, y, z) {
  if (!sim.clamp) return false;
  spot.x = x;
  spot.y = y;
  spot.z = z;
  sim.clamp(spot);
  return abs(spot.x - x) + abs(spot.z - z) > 0.01;
}

// ---------- what is in front ----------
// One question for the ground, the air and the hands: which edge does this person mean, and what can be done with it?
//   seek()    looks along the push for edges, nearest first, and asks for each of them:
//   offer()   is it an edge, squarely enough and near enough?   then, in an order that depends on its height:
//   past()    thin: over it       onto()  standing, or crouched under something low       grasp()  only the hands
// Whatever is found lies in F. Nothing here knows of lists: an edge is wherever something solid ends and there is air above it.
const OVER = 1,
  ONTO = 2,
  UPOVER = 3, // first up to it, then over
  HOLD = 4;
const F = {
  how: 0,
  id: 0, // the how manieth try
  bx: 0, // the point on the edge between the hands
  by: 0,
  bz: 0,
  nx: 0, // away from the thing, level
  nz: 0,
  h: 0, // its height over the feet
  d: 0, // from the middle of the body to its face
  cx: 0, // where one ends up
  cy: 0,
  cz: 0,
  low: 0, // 1: only crouched
  air: false, // it ends in the air
  out: 0, // how far from the face the body goes up
  never: false, // too deep to go over, or too thin to stand on
  bare: false, // no floor behind it
  bent: 0, // the way up needs a bent back
  deepAir: false, // far down behind it
  stop: 9, // so far away is an edge that the hands will reach a little higher up
  soon: false, // there is an edge, only not quite within reach yet
};
const RF = 0.17, // how thick the lines are that feel for things
  ROW = 0.33, // and how far one is above the other: nothing thin fits between them
  LINES = 9, // (one more in L, always empty)
  L = new Float64Array(LINES * 7 + 7), // for each line: 0 nothing, 1 a face, 2 an upper edge · how far along · the point · the normal, level
  seen = { any: false, d: 9, q: 0 }; // what the lines came past: anything, and how far beside them the nearest of it is
/** feel along (dx, dz) from (x, y, z), into line k: the first thing that faces us */
function feel(ph, t, x, y, z, dx, dz, from, far, k) {
  const o = k * 7;
  L[o] = 0;
  L[o + 1] = 9;
  for (let a = from, n = 0; n < 16 && a < far; n++) {
    const h = ph.near(x + dx * a, y, z + dz * a, t, MASK, true),
      d = h.d - RF;
    asked++;
    if (h.s !== null) {
      seen.any = true;
      // how far beside the line is it?
      const q = -(h.nx * dz - h.nz * dx) * h.d;
      if (h.d < seen.d && abs(q) > 0.05) {
        seen.d = h.d;
        seen.q = q;
      }
      // Straight ahead, and nothing before it? Then there is no need to go there
      const l = -(h.nx * dx + h.nz * dz) * h.d;
      if (d >= 0.01 && !h.m && l > 0 && a + l < far + RF && h.d * h.d - l * l < RF * RF) return faced(h, x, y, z, dx, dz, a, o);
    }
    if (d < 0.01) {
      if (h.m || (n === 0 && h.d < 0.03)) return; // something that moves, or this line begins inside a wall
      const w = hypot2(h.nx, h.nz);
      if (w < 0.08 || -(h.nx * dx + h.nz * dz) < 0.12 * w) {
        a += max(0.05, min(0.15, h.d - 0.02)); // brushing past it
        continue;
      }
      return faced(h, x, y, z, dx, dz, a, o);
    }
    a += max(d, 0.05, min(0.15, h.d - 0.02));
  }
}
function faced(h, x, y, z, dx, dz, a, o) {
  const w = hypot2(h.nx, h.nz);
  L[o] = h.ny > 0.35 || h.ny * h.d > 0.02 ? 2 : 1;
  L[o + 2] = x + dx * a - h.nx * h.d;
  L[o + 3] = y - h.ny * h.d;
  L[o + 4] = z + dz * a - h.nz * h.d;
  L[o + 5] = h.nx / w;
  L[o + 6] = h.nz / w;
  L[o + 1] = (L[o + 2] - x) * dx + (L[o + 4] - z) * dz;
}
// what the person can do right now. seek() fills it in
const Q = { dx: 0, dz: 0, low: 0, high: 0, lift: 0, vx: 0, vz: 0, ahead: 0, near: 0, air: false, hang: false, from: 0, side: 0 };
const ED = 7,
  EDGES = new Float64Array(12 * ED); // depth, line, x, z, nx, nz, height of what was felt
const MOST = 45; // so often a search may ask the world in one tick, once it has an edge
/** seek(), as rarely as it can be done: only with something near, and a long search goes on in the next tick */
function search(sim, p) {
  F.soon = false;
  F.stop = 9;
  if (p.rest > 0) {
    p.rest--;
    return false;
  }
  const s = max(0, p.vx * Q.dx + p.vz * Q.dz),
    far = Q.near + 0.05 + s * Q.ahead;
  asked = 0;
  if (!p.nth && !close(sim, p, far)) return false;
  const r = seek(sim, p, far);
  p.nth = r ? F.id : 0; // (found, but they have to push a little longer: then it is there at once)
  // (whoever stands still in front of it finds nothing else a moment later)
  if (!r && !F.soon) p.rest = s < 0.5 && !Q.air ? 5 : 2;
  return r > 0;
}
/** is there anything at all where seek() would look? */
function close(sim, p, far) {
  const a = max(0, far - 0.35),
    n = Math.ceil((Q.high - Q.low) / 0.85);
  for (let k = 0; k < n; k++) {
    const y = p.y + lerp(Q.low, Q.high + 0.05, (k + 0.5) / n),
      h = by(sim.phys, p.x + Q.dx * a, y, p.z + Q.dz * a, sim.t);
    if (h.d < 1 && !(h.ny > 0.9 && y - h.d < p.y + Q.low - 0.05)) return true;
  }
  return false;
}
/** the edge this person means by pushing along (Q.dx, Q.dz). -> 1 and F, 0 none, -1 not done yet: go on from F.id */
function seek(sim, p, far) {
  const { dx, dz } = Q,
    y0 = p.y + Q.low + RF,
    y1 = p.y + Q.high + 0.23,
    n = min(LINES, Math.ceil((y1 - y0) / ROW) + 1);
  seen.any = false;
  seen.d = 9;
  seen.q = 0;
  // straight ahead first, then beside it: whoever is a little past the end of something still means it
  const wide = Q.air ? 0.33 : 0.17;
  let blind = false;
  for (let turn = 0, q = 0; turn < 3; turn++) {
    for (let k = 0; k < n; k++) L[k * 7] = 3;
    for (let i = 0; i < n; i++) {
      const k = i * 3 + 1 < n ? i * 3 + 1 : -1;
      if (k < 0) break;
      seen.any = false;
      line(sim, p, q, y0, y1, k, n, far);
      // nothing anywhere near this line? Then there is nothing on the next ones either
      if (!seen.any) L[k * 7 - 7] = L[k * 7 + 7] = 0;
    }
    for (let k = 0; k < n; k++) if (L[k * 7] === 3) line(sim, p, q, y0, y1, k, n, far);
    // a roof they are still rising to, with nothing under it: whoever flew on would be below it before the hands get there
    const top = (n - 1) * 7;
    if (!turn && Q.air && p.vy > 0 && p.jumps === 1 && L[top] && !L[top - 14] && L[top + 3] - p.y < Q.high + 0.4 && L[top + 3] - p.y - (p.vy * p.vy) / (2 * T.move.gravity) < Q.high - 0.1) {
      F.stop = L[top + 1];
      F.nx = L[top + 5];
      F.nz = L[top + 6];
    }
    // an edge is where something ends and the line above goes on
    let m = 0;
    for (let k = 0; k < n; k++) {
      const o = k * 7;
      if (!L[o]) continue;
      if (L[o] === 1) {
        if (k === n - 1) continue; // higher than anybody reaches
        const u = o + 7;
        if (L[u] && L[u + 1] < L[o + 1] + 0.07) continue; // it goes on, or the line above has found this very edge
      }
      // nearest first
      let i = m++;
      for (; i > 0 && EDGES[(i - 1) * ED] > L[o + 1] + 0.02; i--) EDGES.copyWithin(i * ED, (i - 1) * ED, i * ED);
      EDGES[i * ED] = L[o + 1];
      EDGES[i * ED + 1] = L[o] === 2 ? L[o + 3] + 0.12 : lerp(y0, y1, (k + 1) / (n - 1)); // from here down there is nothing up to the edge
      EDGES[i * ED + 2] = L[o + 2];
      EDGES[i * ED + 3] = L[o + 4];
      EDGES[i * ED + 4] = L[o + 5];
      EDGES[i * ED + 5] = L[o + 6];
      EDGES[i * ED + 6] = L[o + 3];
      if (m === 12) break;
    }
    for (let i = 0; i < m && i < 4; i++) {
      const e = i * ED;
      if (Q.air && p.vy > 0 && p.jumps === 1 && EDGES[e + 6] - Q.from < T.parkour.vaultHigh && roofed(n, EDGES[e], EDGES[e + 6])) {
        F.soon = true;
        continue;
      }
      const r = offer(sim, p, EDGES[e + 1], EDGES[e + 2], EDGES[e + 3], EDGES[e + 4], EDGES[e + 5], EDGES[e + 6], q, (turn * 4 + i) * 45);
      if (r) return r;
    }
    if (blind) {
      q = -q;
      continue;
    }
    if (turn) return 0;
    // in the air in front of a wall, and nothing else seen? What stands out from it beside the body is further away than the wall: look there too
    blind = Q.air && !seen.q && m === 0 && L[(n - 1) * 7] === 1;
    if (blind) {
      q = wide - 0.05;
      continue;
    }
    if (!seen.q || abs(seen.q) > wide + RF) return 0;
    // (up to the top something is in the way, but only half: then past it on the other side)
    const o = (n - 1) * 7,
      half = m || !L[o] ? 0 : (L[o + 2] - p.x) * dz - (L[o + 4] - p.z) * dx;
    q = abs(half) > 0.05 ? half + (half > 0 ? -RF - 0.03 : RF + 0.03) : clamp(seen.q + (seen.q > 0 ? 0.05 : -0.05), -wide, wide);
  }
  return 0;
}
/**
 * is there something else right above it, a roof over a counter? Whoever jumps means that: for what is low they need not jump. While they still
 * rise the low thing has to wait
 */
function roofed(n, deep, y) {
  for (let k = 0; k < n; k++) {
    const o = k * 7;
    if (L[o] && L[o + 3] > y + 0.6 && L[o + 1] < deep + 0.35 && L[o + 3] - Q.from < 3.1) return true;
  }
  return false;
}
/** line k of n, q beside the middle */
const line = (sim, p, q, y0, y1, k, n, far) =>
  feel(sim.phys, sim.t, p.x + Q.dz * q, lerp(y0, y1, k / (n - 1)), p.z - Q.dx * q, Q.dx, Q.dz, Q.air ? -0.1 : 0, far, k);
const ASIDE = [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36, 0.48, -0.48];
/** the top of what has its face at (x, z), looking down from y. -> G.is 1, and G.y */
const topAt = (ph, t, x, y, z, nx, nz, far, in_ = 0.04) => drop(ph, t, x - nx * in_, y, z - nz * in_, far, 0.035);
/** is this edge worth anything to them? (x, z) on its face at height fy, y somewhere above it, q: how far beside the body it was found. Returns what seek() does */
function offer(sim, p, y, x, z, nx, nz, fy, q, id) {
  const ph = sim.phys,
    t = sim.t,
    P = T.parkour,
    { dx, dz } = Q;
  // (the side of a boat leans: its top is then not right above what was felt)
  for (const s of LEAN) {
    topAt(ph, t, x, y, z, nx, nz, y - fy + 0.08, s);
    if (G.is !== 1 || G.y < fy - 0.03) continue;
    x -= nx * (s - 0.04);
    z -= nz * (s - 0.04);
    break;
  }
  if (id + 45 <= p.nth) return 0; // that was looked at already
  if (G.is !== 1 || G.y < fy - 0.03 || G.lean < 0.45 || G.m) return 0;
  let top = G.y;
  // (on stairs the feet are a little above or below the step they are on)
  if (top - p.y > Q.high || top - (Q.air ? p.y : max(p.y, p.gy)) < Q.low) return 0;
  // At a corner the nearest point says little about which way the thing faces. Of the faces that meet there the one that is pushed at counts
  let sq = -(dx * nx + dz * nz);
  const fx = nx,
    fz = nz;
  for (const s of CORNER) {
    const h = by(ph, x + fx * 0.1 - fz * s, top - 0.025, z + fz * 0.1 + fx * s, t),
      w = hypot2(h.nx, h.nz);
    if (h.d > 0.25 || w < 0.3 || h.m) continue;
    const ax = h.nx / w,
      az = h.nz / w,
      f = -(dx * ax + dz * az),
      e = (x + fx * 0.1 - fz * s - h.nx * h.d - x) * ax + (z + fz * 0.1 + fx * s - h.nz * h.d - z) * az;
    if (f > sq + 0.01 && abs(e) < 0.05) {
      sq = f;
      nx = ax;
      nz = az;
    }
  }
  if (sq < cos((P.angle * TAU) / 360)) return 0;
  const into = -(Q.vx * nx + Q.vz * nz),
    d = (p.x - x) * nx + (p.z - z) * nz;
  if (into < -1 || d < -0.1) return 0;
  // (whoever flies slowly past it gets hold of it too)
  if (d > Q.near + max(Q.air ? 0.08 : 0, into * Q.ahead)) {
    F.soon = true;
    return 0;
  }
  // on foot only what one would run into, in a jump also what one would just miss
  const lat = (x - p.x) * dz - (z - p.z) * dx;
  if (abs(lat) > (Q.air ? 0.4 : 0.24)) {
    F.soon = true;
    return 0;
  }
  // the next steps of a stair are not a ledge: it has to stand out from the ground right in front of it
  drop(ph, t, x + nx * 0.2, top + 0.07, z + nz * 0.2, Q.lift + 0.11, 0.05);
  if (G.is === 1 && top - G.y < Q.lift + 0.04) return 0;
  F.nx = nx;
  F.nz = nz;
  F.d = d;
  // Straight ahead of the body if it goes there, else a little beside it. (tx, tz) is along the edge
  const tx = -nz,
    tz = nx,
    mid = -q * (dz * tx - dx * tz),
    h = top - p.y,
    high = h > P.vaultHigh,
    // first to the side where the thing is
    side = lat * (dz * tx - dx * tz) < 0 ? -1 : 1,
    // over something as high as that only from the ground it stands on: what needs a jump to reach is held or stood upon
    may = top - Q.from < P.reach + 0.02;
  // 45 tries: straight ahead first over it, or onto it (the other way round, if it is high). Then the same a little beside it. Then crouched
  // under something, then only by the hands, and at last over it into the deep
  F.deepAir = p.nth > id;
  const most = asked + MOST;
  let thin = false,
    fat = false,
    tried = false,
    bare = 0, // where there is no floor behind the edge, a bit for each step aside
    ends = -9, // so far the edge goes on, to both sides of (x, z)
    end = 9;
  for (let k = 0; k < 45; k++) {
    F.id = id + k;
    const row = k < 2 ? k : k < 18 ? (k - 2) >> 3 : ((k - 18) / 9 + 2) | 0,
      what = row === 4 ? 0 : row > 1 ? row : (row === 0) === high ? 1 : 0;
    if (F.id < p.nth || (what === 0 && (fat || !may)) || (thin && (what === 1 || what === 2))) continue;
    if (what === 3 && !(Q.hang && h > 1.3)) {
      if (Q.air && !p.holdT && p.vy >= 2.5) F.soon = true; // on the way up: the hands take it in a moment
      continue;
    }
    // (squarely: nobody who runs along a railing means to go over it and down)
    if (row === 4 && (!F.deepAir || sq < 0.7)) break;
    const n = k < 2 ? 0 : k < 18 ? ((k - 2) & 7) + 1 : k % 9,
      u = mid + side * ASIDE[n];
    if (u >= end || u <= ends || (bare & (1 << n) && (what === 1 || what === 2))) continue;
    if (asked > most && tried) return -1;
    const bx = x + tx * u,
      bz = z + tz * u;
    if (abs((bx - p.x) * tx + (bz - p.z) * tz) > 0.5 + max(0, d) * 1.6) continue;
    // does the edge go on as far as there?
    topAt(ph, t, bx, top + 0.12, bz, nx, nz, 0.3);
    if (G.is !== 1 || G.m || abs(G.y - top) > 0.14) {
      if (G.is === 0 && u > 0.03) end = u;
      if (G.is === 0 && u < -0.03) ends = u;
      continue;
    }
    F.bx = bx;
    F.by = G.y;
    F.bz = bz;
    F.h = G.y - p.y;
    F.low = what === 2 ? 1 : 0;
    F.never = F.bare = false;
    tried = true;
    if (what === 0 ? past(sim, p, sq, high, row === 4) : what === 3 ? grasp(sim) : onto(sim, p)) return 1;
    // it will not be different beside it
    if (F.never && what === 0) fat = true;
    else if (F.never) thin = true;
    if (F.bare) bare |= 1 << n;
  }
  return 0;
}
const CORNER = [0, 0.13, -0.13],
  LEAN = [0.04, -0.02, -0.08, 0.1, 0.16];
/** is the thing thin, and is there a place behind it? */
function past(sim, p, sq, high, brave) {
  const ph = sim.phys,
    t = sim.t,
    M = T.move,
    P = T.parkour,
    { nx, nz, bx, bz, by: top, h } = F,
    // the way one is going, but never far from straight across
    e = high ? 0 : clamp((Q.dx * -nz + Q.dz * nx) / sq, -0.6, 0.6),
    l = sqrt(1 + e * e),
    dx = (-nx - nz * e) / l,
    dz = (-nz + nx * e) / l;
  // how deep it is, straight across: that does not depend on who comes from where
  // (whoever jumps at a table means the table)
  const most = Q.air && !high ? 0.55 : P.vaultDeep + 0.05,
    under = (q) => {
      drop(ph, t, bx - nx * q, top + 0.3, bz - nz * q, 0.3 + min(0.28, h * 0.6), 0.05);
      return G.is;
    };
  F.never = under(most) === 1 && under(most / 2) === 1;
  if (F.never) return false;
  let out = 0;
  for (let q = 0.12; q <= most && !out; q += 0.13) {
    const is = under(q);
    if (is === 2) return false;
    if (!is) out = q * l;
  }
  F.never = !out;
  if (!out) return false;
  const q = out + M.radius + 0.1,
    cx = bx + dx * q,
    cz = bz + dz * q;
  drop(ph, t, cx, top + 0.3, cz, 0.3 + h + 1.3);
  if (G.is === 2 || (G.is === 1 && G.y > top - 0.2) || off(sim, cx, p.y, cz)) return false;
  if (!brave && (G.is === 0 || G.y < p.y - 1.2 || G.ny < M.steep)) {
    F.deepAir = true;
    return false;
  }
  // down to the ground if it is close under the top, otherwise it ends in the air as soon as they are past it, and the rest is falling
  const down = G.is === 1 && top - G.y < 0.58,
    y = down ? G.y : max(G.is === 1 ? G.y : -1e9, top - .55);
  if (!room(ph, t, cx, y, cz, M.height, M.radius - 0.01)) return false;
  F.how = high ? UPOVER : OVER;
  F.air = !down;
  F.cx = cx;
  F.cy = y;
  F.cz = cz;
  F.out = high ? HANDS : (0.75 * out) / q;
  // the body over the top: drawn up, from the hips to the head
  for (let k = 0; k <= 2; k++)
    if (!room(ph, t, bx + (dx * out * k) / 2, top, bz + (dz * out * k) / 2, 1.05, 0.17, 0.1)) return false;
  return high ? wayUp(sim, p, bx + nx * HANDS, top - PERCH, bz + nz * HANDS) : wayOver(sim, p);
}
const HANDS = 0.3, // so far from the face the body goes up
  PERCH = 0.3; // and so far under the edge it stops before it goes over
/** is the way over it free, from the hips to the head? The legs are drawn up */
function wayOver(sim, p) {
  const ub = edgeAlong(p.x, p.z, F.bx, F.bz, F.nx, F.nz, F.cx, F.cz);
  for (const u of OVERS) {
    const k = u < 1 ? ub * u * u : lerp(ub, 1, u - 1);
    overAt(p.y, F.by, F.cy, u / 2, 0.5, F.out, way);
    if (off(sim, lerp(p.x, F.cx, k), way.y, lerp(p.z, F.cz, k))) return false;
    if (!room(sim.phys, sim.t, lerp(p.x, F.cx, k), way.y + 0.46, lerp(p.z, F.cz, k), 0.84, 0.13, 0)) return false;
  }
  return true;
}
const OVERS = [0.3, 0.6, 0.85, 1, 1.15, 1.3, 1.45, 1.7];
/** which share of the way from a to c lies before the face at b */
const edgeAlong = (ax, az, bx, bz, nx, nz, cx, cz) =>
  clamp(((ax - bx) * nx + (az - bz) * nz) / max(0.1, (ax - cx) * nx + (az - cz) * nz), 0.02, 0.9);
/**
 * the height of a body that goes over an edge at by, u: 0..1, and it is over the edge at cu. The body itself rises less than the thing is
 * high. deep: for so much of the way behind the edge the thing is still under it
 */
function overAt(ay, by, cy, u, cu, deep, o) {
  const peak = max(by - 0.28, ay + 0.1, cy + 0.02);
  if (u < cu) {
    const q = 1 - u / cu;
    o.y = peak + (ay - peak) * q * q;
  } else {
    const q = max(0, (u - cu) / (1 - cu) - deep) / (1 - deep);
    o.y = peak + (cy - peak) * q * q;
  }
}
/** the edge of the place is a wall too. It never moves anybody further than a step, nor into something. Returns how deep they are in a wall */
function border(sim, p, ox, oz, lift, foot, dt) {
  const x = p.x,
    z = p.z;
  sim.clamp(p);
  const dx = p.x - x,
    dz = p.z - z,
    d = hypot2(dx, dz),
    stay = () => {
      p.x = ox;
      p.z = oz;
      p.vx = p.vz = 0;
      return 0;
    };
  if (d < 1e-9) return 0;
  const was = !off(sim, ox, p.y, oz);
  if (d > 0.12) {
    // these limits were drawn for people on the street and can jump. Stay where you were instead
    if (was) return stay();
    // outside already, however that came about: back in at a walk
    const k = min(1, (3 * dt) / d);
    p.x = x + dx * k;
    p.z = z + dz * k;
    const v = min(0, (p.vx * dx + p.vz * dz) / d);
    p.vx -= (v * dx) / d;
    p.vz -= (v * dz) / d;
  } else {
    if (abs(dx) > 1e-9) p.vx = 0;
    if (abs(dz) > 1e-9) p.vz = 0;
  }
  const deep = collide(sim.phys, sim.t, p, lift, foot);
  // between a wall and the edge there is nowhere to go
  return was && off(sim, p.x, p.y, p.z) ? stay() : deep;
}
/** is there a place to stand (or to crouch, F.low) behind the edge (F.bx, F.by, F.bz)? Leaves it in F.cx, F.cy, F.cz */
function onto(sim, p) {
  const ph = sim.phys,
    t = sim.t,
    M = T.move,
    { nx, nz, bx, bz, by: top } = F,
    high = F.low ? M.lowHeight + 0.04 : M.height;
  F.bare = true;
  for (const q of DEEP) {
    const cx = bx - nx * q,
      cz = bz - nz * q;
    drop(ph, t, cx, top + 0.35, cz, 0.6);
    if (q === DEEP[0]) F.never = G.is === 0;
    if (G.is !== 1 || G.ny < M.steep || abs(G.y - top) > 0.3 || G.m) continue;
    F.never = false;
    const cy = G.y;
    // the top of a railing is not a place to stand
    let wide = true;
    for (const s of BOTH) {
      if (!wide) break;
      drop(ph, t, cx - nz * s, top + 0.35, cz + nx * s, 0.6);
      wide = G.is === 1 && abs(G.y - cy) < 0.2;
    }
    if (!wide) continue;
    F.bare = false;
    if (!room(ph, t, cx, cy, cz, high, M.radius - 0.01) || off(sim, cx, cy, cz)) continue;
    F.how = ONTO;
    F.air = false;
    F.cx = cx;
    F.cy = cy;
    F.cz = cz;
    F.out = HANDS;
    if (wayUp(sim, p, cx, cy, cz)) return true;
    // something stands out under the edge: straight up from here, then in
    if (F.d > HANDS + 0.02) {
      F.out = min(F.d, 0.75);
      if (wayUp(sim, p, cx, cy, cz)) return true;
    }
  }
  return false;
}
const DEEP = [0.38, 0.26, 0.5],
  BOTH = [0.13, -0.13];
/** the hands can hold it, and there is room for the body under it? */
function grasp(sim) {
  const ph = sim.phys,
    t = sim.t,
    { nx, nz, bx, bz, by: top } = F;
  for (const s of GRIP) {
    topAt(ph, t, bx - nz * s, top + 0.12, bz + nx * s, nx, nz, 0.3, 0.05);
    if (G.is !== 1 || G.m || abs(G.y - top) > 0.12) return false;
  }
  E.x = bx;
  E.y = top;
  E.z = bz;
  E.nx = nx;
  E.nz = nz;
  if (!hangRoom(sim, E)) return false;
  F.how = HOLD;
  return true;
}
// ---------- the way of a climb ----------
// Up in front of the edge, then in. It is worked out once, before it begins, and looked at with the whole body: what is found free is what
// is gone. o: where the body is at u, 0..1
const way = { x: 0, y: 0, z: 0, up: 1, in: 0 }; // up: the share of the time in which it rises. in: from there on it goes in over the edge
/** half under the edge already? Then for this share of the time they come out from under it first */
const tucked = (ax, az, sx, sz, cx, cz) =>
  (sx - ax) * (cx - sx) + (sz - az) * (cz - sz) < -0.02 * hypot2(cx - sx, cz - sz) ? min(0.3, 1.2 * hypot2(sx - ax, sz - az)) : 0;
function wayAt(ax, ay, az, sx, sz, cx, cy, cz, u, o) {
  const l1 = hypot2(sx - ax, sz - az),
    l2 = hypot2(cx - sx, cz - sz),
    run = min(1, l1 / 0.5), // from a run it is one movement, from standing first up, then in
    us = l2 < 0.05 ? 1 : max(0.45, (0.95 * l1) / (l1 + l2)),
    uy = l2 < 0.05 ? 1 : us + (1 - us) * lerp(0.5, 0.32, run),
    u0 = tucked(ax, az, sx, sz, cx, cz);
  if (u < us) {
    const k = u0 ? smooth(0, u0 + 0.12, u) : lerp(smooth(0, us, u), u / us, run);
    o.x = lerp(ax, sx, k);
    o.z = lerp(az, sz, k);
  } else {
    // (they come out of it walking, and do not stop first)
    const q = us < 1 ? (u - us) / (1 - us) : 1,
      k = lerp((q * q * (3 - q)) / 2, q, run);
    o.x = lerp(sx, cx, k);
    o.z = lerp(sz, cz, k);
  }
  o.y = lerp(ay, cy, smooth(u0, uy, u));
  o.up = uy;
  o.in = us;
  return o;
}
/** is the whole way up to (cx, cy, cz) free, for the legs, the chest and the head? */
function wayUp(sim, p, cx, cy, cz) {
  const sx = F.bx + F.nx * F.out,
    sz = F.bz + F.nz * F.out,
    step = Q.lift + 0.04;
  if (off(sim, sx, p.y, sz)) return false;
  F.bent = 0;
  for (const u of STEPS) {
    wayAt(p.x, p.y, p.z, sx, sz, cx, cy, cz, u, way);
    if (off(sim, way.x, way.y, way.z)) return false;
    // under something low the head comes over the edge bent forward, never further above it than somebody who crouches
    // (and the feet begin on whatever they can step on: stairs, a slope. A roof may rise sideways up there)
    const { x, y, z } = way,
      from = max(0.1, p.y + step - y);
    if (!F.bent && room(sim.phys, sim.t, x, y, z, 1.62, 0.13, from)) continue;
    if (!room(sim.phys, sim.t, x, y, z, clamp(F.by + 1.05 - y, 0.6, 1.62), 0.13, from)) return false;
    F.bent = 1;
  }
  return true;
}
const M_HEAD = 0.65, // so much of a body is above by + 1.05 when its feet are on the edge
  STEPS = [0.2, 0.27, 0.35, 0.42, 0.5, 0.57, 0.65, 0.75, 0.88];
/** over a gap, and about to land behind it? Then no hands: whoever jumps over to a roof does not mean the ledge beside it */
function lands(sim, p) {
  if (p.vy > 0 || !p.out) return false;
  for (const k of [0.12, 0.24, 0.36]) {
    const x = p.x + p.vx * k,
      z = p.z + p.vz * k,
      y = p.y + p.vy * k - (T.move.fall * k * k) / 2;
    drop(sim.phys, sim.t, x, p.y + 0.3, z, p.y + 0.3 - y);
    if (G.is === 2) return false;
    if (G.is === 1) return G.ny > T.move.steep && G.y > p.from - 0.5 && room(sim.phys, sim.t, x, G.y, z, T.move.height, 0.12);
  }
  return false;
}
/** a catch is coming, or being tried: the body stays yours */
function catching(sim, p) {
  if (p.catchBuf > 0 || p.grab > 0) return true;
  const b = sim.balls[p.slot];
  if (b.mode !== BALL.FLY || !(b.n > 0 || b.tt > 0.35)) return false;
  const k = 0.18, // where it will be in a moment
    d = min(
      hypot3(b.x - p.x, b.y - p.y - 1.1, b.z - p.z),
      hypot3(b.x + b.vx * k - p.x, b.y + b.vy * k - p.y - 1.1, b.z + b.vz * k - p.z),
    );
  return d < T.parkour.calm;
}
/** hands that hold the body up cannot let go of a ball: a throw waits until they are free. sim.js asks this every tick */
export const handsBusy = (p) =>
  p.mode === MOVE.HANG ||
  (p.mode === MOVE.MANTLE && p.dur > 0.34) ||
  (p.mode === MOVE.ROLL && p.modeT < T.move.rollT * 0.65);
/** both hands hold the body up: they neither throw nor catch */
export const holding = (p) => p.mode === MOVE.HANG;
/** feet off the ground? Use this, not height over the ground: on stairs those differ */
export const airborne = (p) =>
  p.mode === MOVE.AIR ||
  p.mode === MOVE.WALLRUN ||
  p.mode === MOVE.VAULT ||
  p.mode === MOVE.HANG ||
  (p.mode === MOVE.MANTLE && p.by - p.ay > 0.6);

// ---------- changing what you are doing ----------
const to = (p, m) => {
  p.mode = m;
  p.modeT = 0;
};
const at = (p, o) => ({ x: p.x, y: p.y, z: p.z, nx: 0, ny: 1, nz: 0, ...o });
function takeOff(p) {
  // the speed of what you stood on comes along
  p.vx += p.mvx;
  p.vz += p.mvz;
  p.mvx = p.mvz = p.gv = p.air = p.skid = p.press = 0;
  p.from = p.y;
  p.out = p.nth = p.rest = 0;
  to(p, MOVE.AIR);
}
function jump(sim, p, wx, wz) {
  const slid = p.mode === MOVE.SLIDE;
  p.vy = T.move.jump * stat(p.sJump, 'jump') + max(0, min(p.gv, 2)) * 0.35;
  takeOff(p);
  p.jumps = 1;
  p.jumpBuf = p.coyote = p.wallN = p.wallC = 0;
  sim.emit(p, 'jump', at(p, { slid }));
}
function wallJump(sim, p, wx, wz, mag) {
  const P = T.parkour,
    nx = p.wx,
    nz = p.wz,
    n = p.vx * nx + p.vz * nz;
  // keep the speed along the wall, leave it at a fixed speed, and lean towards where the stick points
  let ax = p.vx - n * nx,
    az = p.vz - n * nz;
  const along = (wx * ax + wz * az) / (hypot2(ax, az) || 1);
  if (mag > 0.3 && along < -0.3) ax = az = 0; // jumping back the way you came
  // (whoever pushes away from it goes far, whoever still pushes on along it only comes clear of it)
  const out = P.wallOut * (mag > 0.3 ? lerp(0.68, 1.05, clamp(0.5 + wx * nx + wz * nz)) : 1);
  p.vx = ax + nx * out + wx * mag * 0.8;
  p.vz = az + nz * out + wz * mag * 0.8;
  p.vy = P.wallUp;
  p.jumpBuf = p.coyote = p.wallC = 0;
  p.wallN = 1;
  p.wallT = P.wallFree;
  p.jumps++;
  p.air = max(p.air, 0.01);
  to(p, MOVE.AIR);
  sim.emit(
    p,
    'walljump',
    at(p, { x: p.x - nx * T.move.radius, y: p.y + 0.55, z: p.z - nz * T.move.radius, nx, ny: 0, nz }),
  );
}
/** begin what seek() found: over it, up onto it, up to it and then over, or hands on it */
function climb(sim, p, s) {
  const P = T.parkour,
    { how } = F,
    thin = how === OVER,
    dist = hypot2(F.cx - p.x, F.cz - p.z),
    high = F.h;
  if (how === HOLD) {
    hold(sim, p, s);
    sim.emit(p, 'hang', { x: E.x, y: E.y, z: E.z, nx: E.nx, ny: 0, nz: E.nz, speed: p.carry, fall: p.fall });
    return;
  }
  p.vx += p.mvx;
  p.vz += p.mvz;
  p.mvx = p.mvz = p.gv = p.skid = p.wallC = p.press = p.nth = 0;
  p.ax = p.x;
  p.ay = p.y;
  p.az = p.z;
  p.bx = F.bx;
  p.by = F.by;
  p.bz = F.bz;
  p.cx = F.cx;
  p.cy = F.cy;
  p.cz = F.cz;
  p.wx = F.nx;
  p.wz = F.nz;
  p.out = F.out;
  p.bent = F.bent;
  p.tuck = how === UPOVER ? 2 : F.low;
  p.cv = max(0, p.vy);
  if (thin) crossing(p, s, high);
  else {
    const sx = F.bx + F.nx * F.out,
      sz = F.bz + F.nz * F.out;
    if (how === UPOVER) {
      // first to where the arms are straight on the edge. Where it ends is kept in ex, ey, ez
      p.ex = F.cx;
      p.ey = F.cy;
      p.ez = F.cz;
      p.cx = sx;
      p.cy = F.by - PERCH;
      p.cz = sz;
    }
    p.carry = min(s, runOf(p));
    p.dur = max(
      P.mantleT + P.mantleUp * max(0, how === UPOVER ? high - PERCH : high),
      (hypot2(sx - p.x, sz - p.z) + hypot2(p.cx - sx, p.cz - sz)) / max(s, runOf(p)),
    );
    p.dur /= 1 - tucked(p.x, p.z, sx, sz, p.cx, p.cz);
    to(p, MOVE.MANTLE);
  }
  sim.emit(p, thin ? 'vault' : 'mantle', {
    x: F.bx,
    y: F.by,
    z: F.bz,
    nx: F.nx,
    ny: 0,
    nz: F.nz,
    high,
    dur: p.dur,
    end: [F.cx, F.cy, F.cz],
  });
}
/** a climb, and its first step in the same tick: they come into it at the speed they had, and nobody stands still for a moment */
function begin(sim, p, i, s, wx, wz, mag, dt) {
  const vx = p.vx + p.mvx,
    vz = p.vz + p.mvz;
  p.cvx = p.cvz = 0;
  climb(sim, p, s);
  p.modeT = dt;
  if (p.mode === MOVE.HANG) return hanging(sim, p, wx, wz, mag, dt);
  climbing(sim, p, i, wx, wz, mag, dt);
  if (p.mode !== MOVE.VAULT && p.mode !== MOVE.MANTLE) return;
  p.cvx = vx - p.vx;
  p.cvz = vz - p.vz;
  carried(p, dt);
  p.vx = vx;
  p.vz = vz;
}
/** what they had more of speed runs out in the first moment of a climb. Never into the face of the thing */
const FADE = 0.13;
function carried(p, t) {
  const T1 = min(FADE, p.dur * 0.6),
    q = t / T1;
  if (q >= 1 || !(p.cvx || p.cvz)) return;
  const k = t * (1 - q) * (1 - q);
  let x = p.cvx * k,
    z = p.cvz * k;
  const d = (p.x + x - p.bx) * p.wx + (p.z + z - p.bz) * p.wz,
    least = min(0.27, (p.x - p.bx) * p.wx + (p.z - p.bz) * p.wz);
  if (p.mode === MOVE.MANTLE && d < least) (x += (least - d) * p.wx), (z += (least - d) * p.wz);
  p.x += x;
  p.z += z;
}
/** over the edge b, from a to c. high: how far the edge is above the feet */
function crossing(p, s, high) {
  const dist = hypot2(p.cx - p.ax, p.cz - p.az),
    ub = edgeAlong(p.ax, p.az, p.bx, p.bz, p.wx, p.wz, p.cx, p.cz),
    v = max(s, T.parkour.vaultPace),
    // never so quick that the body is thrown upwards: from standing one goes up first and then over
    t1 = max((dist * ub) / v, 0.09 + 0.09 * max(0, high)),
    // and nobody is pulled down on the other side
    t2 = max((dist * (1 - ub)) / v, (.2 * sqrt(max(0, p.by - 0.28 - p.cy))) / (1 - p.out));
  p.dur = t1 + t2;
  p.cu = t1 / p.dur;
  p.carry = v;
  to(p, MOVE.VAULT);
}
/** the way through a vault or a mantle is known beforehand: only the clock moves it */
function climbing(sim, p, i, wx, wz, mag, dt) {
  const thin = p.mode === MOVE.VAULT,
    u = min(1, p.modeT / p.dur),
    ox = p.x,
    oy = p.y,
    oz = p.z;
  if (thin) {
    // Straight over, from a run at an even speed. The feet clear the top by tucking
    const ub = edgeAlong(p.ax, p.az, p.bx, p.bz, p.wx, p.wz, p.cx, p.cz),
      m = clamp(((1 - ub) * p.cu) / (ub * (1 - p.cu)), 1, 5),
      k = u < p.cu ? ub * exp(m * log(max(1e-6, u / p.cu))) : lerp(ub, 1, (u - p.cu) / (1 - p.cu));
    p.x = lerp(p.ax, p.cx, k);
    p.z = lerp(p.az, p.cz, k);
    overAt(p.ay, p.by, p.cy, u, p.cu, p.out, way);
    p.y = way.y;
  } else {
    // up first, then in: the body never passes through the ledge
    wayAt(p.ax, p.ay, p.az, p.bx + p.wx * p.out, p.bz + p.wz * p.out, p.cx, p.cy, p.cz, u, way);
    p.x = way.x;
    // whoever comes up in a jump goes on rising, and does not stop first
    const T1 = max(1e-3, way.up * p.dur),
      q = min(1, u / way.up);
    p.y = min(max(way.y, p.cy), way.y + clamp(p.cv, 0, (2 * max(0, p.cy - p.ay)) / T1) * T1 * q * (1 - q) * (1 - q));
    p.z = way.z;
  }
  carried(p, p.modeT);
  p.vx = (p.x - ox) / dt;
  p.vy = (p.y - oy) / dt;
  p.vz = (p.z - oz) / dt;
  p.gy = thin ? min(p.ay, p.cy) : p.cy;
  p.low = damp(p.low, thin ? 0.55 : p.tuck === 1 ? 1 : 0.3, 14, dt);
  if (p.bent) p.low = max(p.low, min(1, (p.y + M_HEAD - p.by) / (T.move.height - T.move.lowHeight)));
  if (u < 1) return;
  const rest = max(0, p.modeT - p.dur); // the end came in the middle of the tick: what is left of it they go on
  p.x = p.cx;
  p.y = p.cy;
  p.z = p.cz;
  if (!thin && p.tuck === 2) {
    // up there: now over it
    p.ax = p.x;
    p.ay = p.y;
    p.az = p.z;
    p.cx = p.ex;
    p.cy = p.ey;
    p.cz = p.ez;
    p.out = 0.3;
    p.cvx = p.cvz = 0;
    crossing(p, p.carry, PERCH);
    sim.emit(p, 'vault', { x: p.bx, y: p.by, z: p.bz, nx: p.wx, ny: 0, nz: p.wz, high: PERCH, dur: p.dur, end: [p.cx, p.cy, p.cz] }); // prettier-ignore
    return;
  }
  if (p.tuck === 1) p.low = 1;
  // out of it with the speed you came in with. Up there one goes on the way one pushes
  if (thin) {
    const l = hypot2(p.cx - p.ax, p.cz - p.az) || 1;
    p.vx = ((p.cx - p.ax) / l) * p.carry;
    p.vz = ((p.cz - p.az) / l) * p.carry;
    // and falling as fast as they just were: the fall goes on, it does not begin again
    overAt(p.ay, p.by, p.cy, 0.94, p.cu, p.out, way);
    p.vy = min(0, (p.cy - way.y) / (0.06 * p.dur));
  } else {
    // (whoever pulls back does not turn round in no time)
    const on = mag > 0.3 && wx * p.wx + wz * p.wz < -0.2,
      k = on ? p.carry : p.carry * (mag > 0.3 ? 0.4 : 0.15),
      // (whoever pushes along the edge comes out of it curving that way)
      side = !on && mag > 0.3 ? (wz * p.wx - wx * p.wz) * p.carry * 0.6 : 0;
    p.vx = (on ? wx : -p.wx) * k - p.wz * side;
    p.vz = (on ? wz : -p.wz) * k + p.wx * side;
  }
  p.x += p.vx * rest;
  p.z += p.vz * rest;
  p.jumps = p.wallN = p.tuck = p.out = 0;
  drop(sim.phys, sim.t, p.x, p.y + 0.4, p.z, 1, PR);
  if (G.is === 1 && p.y - G.y < 0.3) {
    p.vy = 0;
    p.gy = G.y;
    to(p, MOVE.GROUND);
  } else {
    p.vy = max(p.vy, thin ? -6.5 : -3);
    p.air = 0;
    p.from = p.y;
    p.coyote = T.move.coyote; // a jump at the end of a vault always works
    to(p, MOVE.AIR);
  }
}
// ---------- walls ----------
const W = { nx: 0, nz: 0, d: 9 };
/** a real wall beside the chest: upright, tall, and going on in the direction of travel */
function wallAt(ph, t, p, ux, uz) {
  const r = T.move.radius + 0.17;
  const h = by(ph, p.x, p.y + 0.95, p.z, t);
  if (h.d > r || abs(h.ny) > 0.2 || h.m) return false;
  W.nx = h.nx;
  W.nz = h.nz;
  W.d = h.d;
  const like = (q) => q.d < r + 0.1 && q.nx * W.nx + q.nz * W.nz > 0.9;
  return like(by(ph, p.x, p.y + 1.45, p.z, t)) && ((!ux && !uz) || like(by(ph, p.x + ux * 0.35, p.y + 0.95, p.z + uz * 0.35, t)));
}
/** does the wall found last go on along (tx, tz), far enough to be worth it? again: they are on it, does it begin again behind a gap? */
function goes(ph, t, p, tx, tz, again) {
  if (again) {
    const h = by(ph, p.x + tx * 0.9, p.y + 0.95, p.z + tz * 0.9, t);
    return h.d < T.move.radius + 0.12 && h.nx * p.wx + h.nz * p.wz > 0.9;
  }
  for (const q of [0.4, 0.9, 1.4]) {
    const h = by(ph, p.x + tx * q, p.y + 0.95, p.z + tz * q, t);
    if (h.d > W.d + 0.1 || h.nx * W.nx + h.nz * W.nz < 0.8) return false;
  }
  return true;
}

// ---------- hanging ----------
// The edge the hands are on is p.ex, p.ey, p.ez, and it faces (p.wx, p.wz). It is any edge there is: going along it means feeling for it anew
const E = { x: 0, y: 0, z: 0, nx: 0, nz: 0 }, // the edge of whoever is moved right now
  N = { x: 0, y: 0, z: 0, nx: 0, nz: 0 }; // where it goes on
const HALF = 0.22, // half the way between the hands
  GRIP = [HALF - 0.03, 0.03 - HALF];
/** where a body hangs. For whoever draws it: the point on the edge between the hands, and the way it faces */
export const edgeOf = (p, o = {}) =>
  p.hold ? ((o.x = p.ex), (o.y = p.ey), (o.z = p.ez), (o.nx = p.wx), (o.nz = p.wz), o) : null;
/** is there room for a body that hangs from e? */
const hangRoom = (sim, e) =>
  room(sim.phys, sim.t, e.x + e.nx * OUT, e.y - HANG, e.z + e.nz * OUT, HANG + 0.15, 0.19, 0.3) &&
  !off(sim, e.x + e.nx * OUT, e.y - HANG, e.z + e.nz * OUT);
/** the edge close to (x, y, z) that faces (nx, nz), or at least nearly (like: 1 exactly, 0 across). -> N */
function edgeNear(sim, x, y, z, nx, nz, like) {
  const ph = sim.phys,
    qx = x + nx * 0.12,
    qz = z + nz * 0.12,
    h = by(ph, qx, y - 0.03, qz, sim.t),
    w = hypot2(h.nx, h.nz);
  if (h.d > 0.3 || w < 0.4 || h.m) return false;
  const ax = h.nx / w,
    az = h.nz / w,
    ex = qx - h.nx * h.d,
    ez = qz - h.nz * h.d;
  if (ax * nx + az * nz < like) return false;
  topAt(ph, sim.t, ex, y + 0.15, ez, ax, az, 0.32, 0.05);
  if (G.is !== 1 || G.m || abs(G.y - y) > 0.15) return false;
  N.x = ex;
  N.y = G.y;
  N.z = ez;
  N.nx = ax;
  N.nz = az;
  return true;
}
/** the hands find something at both ends of N? */
function bothHands(sim) {
  const { x, y, z, nx, nz } = N;
  let ok = true;
  for (const s of GRIP) ok = ok && edgeNear(sim, x - nz * s, y, z + nx * s, nx, nz, 0.7);
  N.x = x;
  N.y = y;
  N.z = z;
  N.nx = nx;
  N.nz = nz;
  return ok;
}
/** the end of this edge: does another one go on from here, going (tx, tz)? Into an inner corner, round an outer one, or over a small gap. -> N */
function goesOn(sim, tx, tz) {
  const { x, y, z, nx, nz } = E;
  if (edgeNear(sim, x + tx * 0.4 + nx * (OUT + 0.1), y, z + tz * 0.4 + nz * (OUT + 0.1), -tx, -tz, 0.7) && bothHands(sim))
    return true;
  let s = 0;
  while (s < 0.6 && edgeNear(sim, x + tx * (s + 0.04), y, z + tz * (s + 0.04), nx, nz, 0.85)) s += 0.04;
  const kx = x + tx * (s + 0.02) - nx * (HALF + 0.05),
    kz = z + tz * (s + 0.02) - nz * (HALF + 0.05);
  if (edgeNear(sim, kx, y, kz, tx, tz, 0.6) && bothHands(sim)) return true;
  return edgeNear(sim, x + tx * 0.52, y, z + tz * 0.52, nx, nz, 0.3) && bothHands(sim);
}
/** round an outer corner the body goes in a bow, or it would go through it. E is where the hands go next */
const bowOf = (p) => ((E.x - p.x + p.wx * OUT) * p.wx + (E.z - p.z + p.wz * OUT) * p.wz < -0.05 ? 0.16 : 0);
/** nothing in the way between here and the next edge, E? */
function wayRound(sim, p) {
  const w = bowOf(p);
  for (const k of [0.3, 0.5, 0.7]) {
    const q = w * 4 * k * (1 - k),
      x = lerp(p.x, E.x + E.nx * OUT, k) + (p.wx + E.nx) * q,
      z = lerp(p.z, E.z + E.nz * OUT, k) + (p.wz + E.nz) * q;
    if (!room(sim.phys, sim.t, x, lerp(p.y, E.y - HANG, k), z, HANG + 0.1, 0.17, 0.3)) return false;
  }
  return true;
}
const set = (o, q) => ((o.x = q.x), (o.y = q.y), (o.z = q.z), (o.nx = q.nx), (o.nz = q.nz), o);
/** the hands are on E from now on */
function onE(p) {
  p.ex = E.x;
  p.ey = E.y;
  p.ez = E.z;
  p.wx = E.nx;
  p.wz = E.nz;
}
/** put the hands on E. The body swings there from wherever it is */
function hold(sim, p, s, round = false) {
  p.hold = 1;
  p.holdT = 0;
  p.ax = p.x;
  p.ay = p.y;
  p.az = p.z;
  const bow = round ? bowOf(p) : 0;
  p.bx = (p.wx + E.nx) * bow;
  p.bz = (p.wz + E.nz) * bow;
  p.cy = 0;
  onE(p);
  p.carry = s;
  p.fall = max(0, -p.vy);
  p.dur = 0.09 + (round ? 0.32 : 0.2) * min(1, hypot3(E.x + E.nx * OUT - p.x, E.y - HANG - p.y, E.z + E.nz * OUT - p.z));
  p.vx = p.vy = p.vz = p.mvx = p.mvz = p.gv = p.air = p.skid = p.jumps = p.wallN = p.wallC = p.slideBuf = p.nth = p.rest = 0;
  to(p, MOVE.HANG);
  under(sim, p);
}
function under(sim, p) {
  drop(sim.phys, sim.t, E.x + E.nx * OUT, E.y - HANG + PR, E.z + E.nz * OUT, 14);
  p.gy = G.y;
}
/** where the body is, k of the way (0..1) from where it took hold to hanging still */
function hangAt(p, k, o) {
  const q = 4 * k * (1 - k);
  o.x = lerp(p.ax, E.x + E.nx * OUT, k) + p.bx * q;
  o.y = lerp(p.ay, E.y - HANG, k);
  o.z = lerp(p.az, E.z + E.nz * OUT, k) + p.bz * q;
  return o;
}
function letGo(sim, p, how) {
  p.hold = 0;
  p.holdT = T.parkour.hangRest;
  p.jumps = 1;
  p.coyote = p.slideBuf = p.out = 0;
  to(p, MOVE.AIR);
  if (how) sim.emit(p, how, at(p, {}));
}
function hanging(sim, p, wx, wz, mag, dt) {
  const P = T.parkour;
  if (!edgeOf(p, E)) return letGo(sim, p, '');
  // carried off by something else (a trade of places, a push)? Then the hands are no longer there
  hangAt(p, smooth(0, p.dur, p.modeT - dt), spot);
  if (hypot3(spot.x - p.x, spot.y - p.y, spot.z - p.z) > 0.3) return letGo(sim, p, '');
  let into = -(wx * E.nx + wz * E.nz) * mag,
    side = (wx * -E.nz + wz * E.nx) * mag;
  const still = p.modeT > p.dur;
  // round a corner the same stick now points somewhere else. As long as it is not moved, you go on the way you were going
  if (p.cy && mag > 0.3 && wx * p.cx + wz * p.cz > 0.9) {
    side = p.cy * mag;
    into = 0;
  } else p.cy = 0;
  p.holdT = into < -0.6 ? p.holdT + dt : 0;
  p.vx = p.vy = p.vz = 0;
  const off = () => {
    p.hold = 0;
    p.holdT = P.hangRest;
    wallJump(sim, p, wx, wz, mag);
  };
  if (p.jumpBuf > 0 && into < -0.35) return off();
  if (p.slideBuf > 0 || p.holdT > P.hangBack) return letGo(sim, p, 'letgo');
  if (still && (p.jumpBuf > 0 || (into > 0.47 && p.modeT > 0.3))) {
    let no = p.rest > 0 && p.jumpBuf <= T.move.buffer;
    if (no) p.rest--;
    else {
      asked = 0;
      const r = above(sim, p, p.nth, MOST);
      if (r > 0) {
        pullUp(sim, p);
        p.jumpBuf = 0;
        return;
      }
      p.nth = r < 0 ? F.id : 0;
      no = !r;
      if (no) p.rest = 8;
    }
    // no way up, and not even trying: then the jump means away from here
    if (no && p.jumpBuf > 0 && into < 0.3 && abs(side) < 0.35) return off();
  }
  if (still && abs(side) > 0.35 && abs(side) > into) {
    const way = side > 0 ? 1 : -1,
      s = abs(side) * P.hangAlong * dt,
      tx = -E.nz * way,
      tz = E.nx * way,
      on = (q) => edgeNear(sim, E.x + tx * q, E.y, E.z + tz * q, E.nx, E.nz, 0.8);
    if (on(HALF + s) && on(s) && hangRoom(sim, N)) {
      p.vx = (N.x - E.x) / dt;
      p.vz = (N.z - E.z) / dt;
      p.gait += s / 0.7;
      p.gait -= Math.floor(p.gait);
      set(E, N);
      onE(p);
      under(sim, p);
    } else if (goesOn(sim, tx, tz) && hangRoom(sim, N)) {
      set(E, N);
      if (wayRound(sim, p)) {
        hold(sim, p, 0, true);
        p.cx = wx;
        p.cy = way;
        p.cz = wz;
        sim.emit(p, 'hangon', { x: E.x, y: E.y, z: E.z, nx: E.nx, ny: 0, nz: E.nz, side: way });
      } else edgeOf(p, E);
    }
  }
  hangAt(p, smooth(0, p.dur, p.modeT), spot);
  p.x = spot.x;
  p.y = spot.y;
  p.z = spot.z;
  p.low = damp(p.low, 0, 14, dt);
}
/** room to stand on the edge they hang from, or at least to crouch, and a free way up to it? -> 1 and F, 0, or -1: go on from F.id */
function above(sim, p, from, most) {
  const { ex, ey, ez, wx, wz } = p;
  F.nx = wx;
  F.nz = wz;
  F.d = OUT;
  Q.lift = 0;
  for (F.low = 0; F.low < 2; F.low++)
    for (let i = 0; i < 5; i++) {
      F.id = F.low * 5 + i;
      if (F.id < from) continue;
      if (asked > most && F.id > from) return -1;
      F.bx = ex - wz * ASIDE[i];
      F.bz = ez + wx * ASIDE[i];
      topAt(sim.phys, sim.t, F.bx, ey + 0.12, F.bz, wx, wz, 0.3);
      if (G.is !== 1 || abs(G.y - ey) > 0.14) continue;
      F.by = G.y;
      F.h = G.y - p.y;
      if (onto(sim, p)) return 1;
    }
  return 0;
}
/** the same for whoever writes on the screen what you can do */
export const canUp = (sim, p) => p.mode === MOVE.HANG && above(sim, p, 0, 1e9) > 0;
/** from hanging to standing on the edge: above() has found out how */
function pullUp(sim, p) {
  p.cvx = p.cvz = 0;
  p.hold = p.holdT = p.nth = 0;
  climb(sim, p, 0);
}

// ---------- one tick ----------
export function movePlayer(sim, p, i, dt) {
  const M = T.move,
    P = T.parkour,
    ph = sim.phys,
    t = sim.t,
    down = (b) => (i.b & b) !== 0,
    hit = (b) => down(b) && !(p.prev & b),
    face = down(BTN.FACE);
  p.look = i.yaw / YAW;
  p.pitch = i.pitch / YAW;
  // where you want to go, in the world
  const sn = sin(p.look),
    cn = cos(p.look),
    mx = i.mx / 127,
    mz = i.mz / 127,
    l = hypot2(mx, mz),
    mag = l < 0.04 ? 0 : min(1, l),
    wx = mag ? (sn * mz - cn * mx) / l : 0,
    wz = mag ? (cn * mz + sn * mx) / l : 0,
    sprint = down(BTN.SPRINT) && !p.wind && !p.thr;
  // remembered presses
  const held = p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE || p.mode === MOVE.ROLL;
  if (p.mode !== MOVE.HANG) {
    p.hold = 0;
    p.holdT = max(0, p.holdT - dt);
  }
  // (whoever presses at the beginning of a climb wanted the climb: it has begun already, and a hop at its end would be a surprise)
  const early =
    (p.mode === MOVE.VAULT && p.dur - p.modeT > 0.3) || (p.mode === MOVE.MANTLE && (p.tuck === 2 || p.dur - p.modeT > 0.08));
  p.jumpBuf = early ? 0 : hit(BTN.JUMP) ? M.buffer + 1e-9 : held ? p.jumpBuf : max(0, p.jumpBuf - dt);
  p.slideBuf = hit(BTN.SLIDE)
    ? M.buffer + 1e-9
    : held || p.mode === MOVE.AIR
      ? down(BTN.SLIDE)
        ? p.slideBuf
        : 0
      : max(0, p.slideBuf - dt);
  p.slideT = max(0, p.slideT - dt);
  p.wallC = max(0, p.wallC - dt);
  p.wallT = max(0, p.wallT - dt);
  p.modeT += dt;
  if (p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE) {
    climbing(sim, p, i, wx, wz, mag, dt);
    if (p.mode === MOVE.GROUND || p.mode === MOVE.AIR) {
      if (p.jumpBuf > 0) jump(sim, p, wx, wz);
      else if (p.mode === MOVE.GROUND && p.slideBuf > 0) startSlide(sim, p);
    }
    return turn(sim, p, dt, face);
  }
  if (p.mode === MOVE.HANG) {
    hanging(sim, p, wx, wz, mag, dt);
    return turn(sim, p, dt, face);
  }
  const leave = p.jumpBuf > 0 && !(p.mode === MOVE.ROLL && p.modeT < M.rollT * 0.6);
  // ---- jumping
  if (leave) {
    const g = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN;
    if ((g || p.coyote > 0) && (p.low < 0.3 || room(ph, t, p.x, p.y, p.z, M.height))) jump(sim, p, wx, wz);
    else if (p.mode === MOVE.WALLRUN || p.wallC > 0) wallJump(sim, p, wx, wz, mag);
    else if (p.mode === MOVE.AIR && p.air > 0.12 && P.on && !face) {
      // beside a wall, not running on it: still a wall jump, unless the ground is so close that you meant a normal one
      const h = by(ph, p.x, p.y + 0.8, p.z, t);
      if (
        h.d < M.radius + 0.24 &&
        abs(h.ny) < 0.2 &&
        !h.m &&
        !(p.vy < 0 && p.y - p.gy < 0.5) &&
        wx * h.nx + wz * h.nz > -0.2 && // (who pushes at it wants to run on it or get up it, and is not thrown back)
        !(p.wallN && h.nx * p.wx + h.nz * p.wz > 0.7)
      ) {
        p.wx = h.nx;
        p.wz = h.nz;
        wallJump(sim, p, wx, wz, mag);
      }
    }
  }
  // ---- how fast, in which direction
  let s = hypot2(p.vx, p.vz);
  const ground = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN;
  if (ground) {
    p.coyote = M.coyote;
    p.jumps = p.wallN = p.air = 0;
    if (p.slideBuf > 0 && p.mode !== MOVE.SLIDE && p.mode !== MOVE.ROLL && s > M.slideMin && !p.wind && !face)
      startSlide(sim, p);
    if (p.mode === MOVE.SLIDE) sliding(p, wx, wz, mag, down(BTN.SLIDE), dt);
    else if (p.mode === MOVE.ROLL) {
      const k = max(s, runOf(p) * 0.8) / (s || 1);
      if (s > 0.1) {
        p.vx *= k;
        p.vz *= k;
        if (mag) bend(p, wx, wz, 6 * dt);
      }
      if (p.modeT >= M.rollT) to(p, MOVE.GROUND);
    } else {
      if (p.mode === MOVE.LAND && p.modeT >= M.landT) to(p, MOVE.GROUND);
      const crouch = down(BTN.SLIDE) || p.low > 0.5,
        top =
          (p.wind || p.thr ? M.aim : crouch ? M.crouch : sprint ? sprintOf(p) : runOf(p)) *
          (p.mode === MOVE.LAND ? 0.45 : 1) *
          (1 - M.uphill * clamp(p.slope, -0.25, 0.8));
      running(sim, p, wx, wz, mag, top, dt);
    }
  } else if (p.mode === MOVE.AIR) {
    p.coyote = max(0, p.coyote - dt);
    if (mag) {
      const on = (p.vx * wx + p.vz * wz) / (s || 1),
        top = max((sprint ? sprintOf(p) : runOf(p)) * mag, on > 0.5 ? s : 0),
        ex = wx * top - p.vx,
        ez = wz * top - p.vz,
        e = hypot2(ex, ez),
        // just after a wall jump the push away from it wins over a stick that still points at it
        a =
          M.airAccel *
          stat(p.sJump, 'air') *
          (p.wallN && p.wallT > 0 && wx * p.wx + wz * p.wz < 0 ? max(0, 1 - p.wallT / P.wallFree) : 1),
        k = e > 0 ? min(1, (a * dt) / e) : 0;
      p.vx += ex * k;
      p.vz += ez * k;
    } else {
      const k = exp(-M.airDrag * dt);
      p.vx *= k;
      p.vz *= k;
    }
    const cut = p.vy > 0 && p.jumps === 1 && !down(BTN.JUMP) && !face,
      g = p.vy > 0 ? (cut ? M.cut : M.gravity) : M.fall;
    p.vy = max(-M.terminal, p.vy - g * (abs(p.vy) < 1.1 && !cut ? M.hang : 1) * dt);
    p.air += dt;
  }
  // ---- is there something to climb or run along?
  s = hypot2(p.vx, p.vz);
  if (P.on && !face && mag > 0.4 && !p.thr) {
    if (p.mode === MOVE.GROUND || p.mode === MOVE.SLIDE || p.mode === MOVE.LAND) {
      let press = 0;
      if (p.mode !== MOVE.SLIDE) {
        Q.dx = wx;
        Q.dz = wz;
        Q.vx = p.vx;
        Q.vz = p.vz;
        Q.near = M.radius + 0.1;
        Q.ahead = P.ahead;
        Q.low = Q.lift = M.step + 0.03;
        Q.high = sprint && !p.wind ? P.reach : P.vaultHigh;
        Q.from = p.y;
        Q.air = Q.hang = false;
        // (found already, and only waiting for them to mean it? Then it is looked at again when it counts)
        if (p.press > 0 && p.press <= P.press && -(wx * p.wx + wz * p.wz) > 0.47) {
          press = p.press + dt;
          p.vx = p.vz = 0;
        } else if (search(sim, p) && (F.how === OVER || !p.wind) && !catching(sim, p)) {
          press = F.d < Q.near ? p.press + dt : 0;
          if ((s > P.speed && -(p.vx * F.nx + p.vz * F.nz) > 1) || press > P.press) {
            begin(sim, p, i, s, wx, wz, mag, dt);
            return turn(sim, p, dt, face);
          }
          // for that moment nobody slips off along it, or round its corner
          if (press) {
            p.vx = p.vz = 0;
            p.wx = F.nx;
            p.wz = F.nz;
          }
        }
      }
      p.press = press;
    } else if (p.mode === MOVE.WALLRUN || (p.mode === MOVE.AIR && p.air > 0.05)) {
      // in the air: whatever the hands can reach, in the direction you push
      if (p.gy < p.from - 0.8) p.out = 1; // over a gap
      const k = min(1, stat(p.sJump, 'jump'));
      Q.dx = wx;
      Q.dz = wz;
      Q.vx = p.vx;
      Q.vz = p.vz;
      Q.near = M.radius + 0.12;
      Q.ahead = 0.05;
      Q.low = Q.lift = M.airStep;
      // whoever jumps less high stretches further: an edge that an ordinary jump reaches is there for everybody (that jump is 1 m high)
      Q.high = P.reach + 1 - k * k;
      Q.from = p.from;
      Q.air = true;
      Q.hang = !p.holdT && !down(BTN.SLIDE) && p.vy < 2.5 && p.vy > -15;
      if (!p.wind && search(sim, p)) {
        // unless the jump clears it anyway
        const g = p.vy > 0 ? M.gravity : M.fall,
          q = max(0, F.d - 0.12) / max(s, 1),
          y = p.y + p.vy * q - (g * q * q) / 2;
        // and nobody pulls up out of a hard fall when the ground is right there
        if ((F.how === HOLD ? !lands(sim, p) : y < F.by + 0.04 && !(F.h > P.vaultHigh && p.vy < -M.hard && p.y - p.gy < 1.2)) && !catching(sim, p)) { // prettier-ignore
          begin(sim, p, i, F.how === OVER ? max(s, P.vaultPace) : s, wx, wz, mag, dt);
          return turn(sim, p, dt, face);
        }
      }
      if (F.stop < 0.6 && p.vy > 0) {
        const v = -(p.vx * F.nx + p.vz * F.nz),
          q = max(0, v - max(-0.5, F.stop - 0.3) * 7);
        p.vx += F.nx * q;
        p.vz += F.nz * q;
      }
      if (
        p.mode === MOVE.AIR &&
        s > P.wallMin &&
        !F.soon && // (an edge that comes within reach is what they mean)
        F.stop === 9 &&
        !p.wallT &&
        p.jumps > 0 &&
        p.vy > -6 &&
        p.y - p.gy > 0.35 &&
        wallAt(ph, t, p, 0, 0)
      ) {
        const lean = -(wx * W.nx + wz * W.nz),
          same = p.wallN && W.nx * p.wx + W.nz * p.wz > 0.7,
          tx = -W.nz,
          tz = W.nx,
          v = p.vx * tx + p.vz * tz;
        if (
          !same &&
          lean > P.wallLean &&
          lean < (abs(v) > 1.9 ? P.wallFlat : 0.8) && // (slowly and nearly straight at it they want up)
          abs(v) > P.wallMin &&
          (wx * tx + wz * tz) * v > 0 &&
          goes(ph, t, p, v < 0 ? -tx : tx, v < 0 ? -tz : tz) &&
          !catching(sim, p)
        ) {
          // it takes over the way they fly, and bends it: nothing changes from one moment to the next
          p.wx = W.nx;
          p.wz = W.nz;
          p.carry = max(abs(v), P.wallSpeed);
          p.press = 0;
          p.wallN = 1;
          to(p, MOVE.WALLRUN);
          sim.emit(
            p,
            'wallrun',
            at(p, {
              x: p.x - W.nx * W.d,
              y: p.y + 0.9,
              z: p.z - W.nz * W.d,
              nx: W.nx,
              ny: 0,
              nz: W.nz,
              side: v > 0 ? 1 : -1,
            }),
          );
        }
      }
    }
  }
  if (p.mode === MOVE.WALLRUN) {
    s = hypot2(p.vx, p.vz);
    const ux = p.vx / (s || 1),
      uz = p.vz / (s || 1),
      on = s > 1 && wallAt(ph, t, p, ux, uz) && W.nx * p.wx + W.nz * p.wz > 0.8;
    // a drainpipe, a window: over that they simply run on
    p.press = on ? 0 : goes(ph, t, p, ux, uz, true) ? p.press + dt : 1; // (where the wall ends they are off it at once)
    if (p.press > P.wallGap || s < 1 || p.modeT > P.wallTime || mag < 0.3 || wx * p.wx + wz * p.wz > 0.5 || wx * ux + wz * uz < -0.2) {
      p.wallC = P.wallLate;
      p.wallT = 0.25;
      p.press = 0;
      p.jumps = 2;
      to(p, MOVE.AIR);
    } else {
      // follow the wall round gentle bends, held a hair away from it
      if (on) {
        p.wx = W.nx;
        p.wz = W.nz;
      }
      const n = p.vx * p.wx + p.vz * p.wz,
        hold = on ? (M.radius + 0.02 - W.d) * 12 : 0,
        k = 1 - exp(-22 * dt),
        ax = p.vx - n * p.wx,
        az = p.vz - n * p.wz,
        a = hypot2(ax, az) || 1,
        // up to speed along it, the rest of the way they came with fades
        v = a + clamp(p.carry - a, -P.wallPick * dt, P.wallPick * dt),
        m = n + (hold - n) * k;
      p.vx = (ax / a) * v + p.wx * m;
      p.vz = (az / a) * v + p.wz * m;
      p.vy += (P.wallLift - P.wallFall * p.modeT - p.vy) * (1 - exp(-13 * dt));
      p.air += dt;
    }
  }
  // ---- move, a little at a time so nothing thin is skipped
  const vx = p.vx + p.mvx,
    vz = p.vz + p.mvz,
    n = max(1, Math.ceil((hypot2(vx, vz) * dt) / (M.radius * 0.55))),
    ox = p.x,
    oz = p.z,
    grounded = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN,
    lift = grounded ? M.step : M.airStep;
  let deep = 0,
    head = 0,
    walls = 0;
  for (let k = 0; k < n; k++) {
    p.x += ((p.vx + p.mvx) * dt) / n;
    p.z += ((p.vz + p.mvz) * dt) / n;
    deep = collide(ph, t, p, lift, grounded);
    head = max(head, B.head);
    walls += B.n;
  }
  if (walls && grounded && mag && !B.moved && !p.mvx && !p.mvz) {
    // Into a corner: the two walls hand the body to and fro. If that does not get it where they push, it stands still
    const dx = p.x - ox,
      dz = p.z - oz,
      d = hypot2(dx, dz);
    if (d < 0.07 && dx * wx + dz * wz < d * 0.15) {
      p.x = ox;
      p.z = oz;
      p.vx = p.vz = 0;
    }
  }
  apart(sim, p);
  if (sim.clamp) deep = max(deep, border(sim, p, ox, oz, lift, grounded, dt));
  if (deep > 0.03) {
    // no room: a gap narrower than the body, or squeezed by something moving
    if (!B.moved && !p.stuck) {
      p.x = ox;
      p.z = oz;
      p.vx = p.vz = 0;
      deep = collide(ph, t, p, lift, grounded);
    }
    if (deep > 0.03 && !grounded && p.vy < 0) {
      // fallen between two things that stand closer than a body is thick: no deeper
      p.y += min(0.16, -p.vy * dt);
      p.vy = 0;
      deep = collide(ph, t, p, lift, grounded);
    }
    if (deep > 0.03) p.stuck += dt;
    else p.stuck = 0;
    if (p.stuck > 0.2) unstick(sim, p, dt);
  } else p.stuck = 0;
  // ---- up and down
  if (grounded) stand(sim, p, dt);
  else {
    if (head > 0) {
      p.vy = min(p.vy, 0);
      p.y -= min(head, 0.1);
    }
    // look from where the feet were, not from where they are now: a fast fall is longer in one tick than any floor is deep
    const from = max(p.y, p.y + p.vy * dt);
    p.y += p.vy * dt;
    drop(ph, t, p.x, from + M.airStep + PR, p.z, (p.vy > 0 && p.modeT > 0.05 ? 4 : 12) + from - p.y);
    if (G.is === 2) {
      // in something from above: no further in
      if (G.ny > 0 && p.vy < 0) {
        p.y = from;
        p.vy = 0;
      }
      p.y += 5 * dt;
    } else {
      p.gy = G.y;
      p.gnx = G.nx;
      p.gny = G.is ? G.ny : 1;
      p.gnz = G.nz;
      const steep = G.ny < M.steep,
        // a hill can rise faster than you do: still on the way up you meet it, and then it is ground like any other
        met = p.vy > 0 && !steep && p.y < G.y && p.vx * G.nx + p.vy * G.ny + p.vz * G.nz < 0;
      if (met) p.y = G.y;
      if (G.is === 1 && (p.vy <= 0 || (met && p.modeT > 0.1)) && p.y <= G.y + 0.01) {
        if (steep && (p.modeT < 0.3 || hypot3(p.vx, p.vy, p.vz) > 0.8)) {
          // too steep to stand on: slide down along it
          const v = p.vx * G.nx + p.vy * G.ny + p.vz * G.nz;
          p.y = G.y;
          p.coyote = 0;
          if (v < 0) {
            p.vx -= v * G.nx;
            p.vy -= v * G.ny;
            p.vz -= v * G.nz;
          }
        } else if (steep || G.lean > 0.45) {
          if (fits(sim, p, G.y)) land(sim, p, wx, wz, mag, from);
          else {
            // nothing gets in there, not even crouched: it was a wall
            p.x = ox;
            p.z = oz;
            p.vx = p.vz = 0;
          }
        } else {
          // balanced on a corner: off it goes
          p.vx += G.lx * 14 * dt;
          p.vz += G.lz * 14 * dt;
          p.y = max(p.y, G.y - 0.1);
          p.vy = max(p.vy, -3);
        }
      }
    }
  }
  // ---- how tall
  const lowWant =
      p.mode === MOVE.SLIDE ? 1 : p.mode === MOVE.ROLL ? 1 : grounded && down(BTN.SLIDE) && !p.wind ? 0.8 : 0,
    was = p.low;
  p.low = damp(p.low, lowWant, lowWant > p.low ? 24 : 11, dt);
  if (p.low < 0.002) p.low = 0;
  if (
    p.low < was &&
    was > 0.02 &&
    !room(ph, t, p.x, p.y, p.z, lerp(M.height, M.lowHeight, p.low) + 0.05, M.radius - 0.06, M.step)
  )
    p.low = was; // no room to stand up yet
  footfall(sim, p, dt);
  turn(sim, p, dt, face, wx * mag, wz * mag);
}
/** turn the velocity towards (wx, wz) by at most `a`, keeping its size */
function bend(p, wx, wz, a) {
  const d = angleDiff(atan2(p.vx, p.vz), atan2(wx, wz)),
    k = clamp(d, -a, a),
    c = cos(k),
    s = sin(k),
    x = p.vx;
  p.vx = x * c + p.vz * s;
  p.vz = p.vz * c - x * s;
}
function running(sim, p, wx, wz, mag, top, dt) {
  const M = T.move;
  let s = hypot2(p.vx, p.vz);
  if (!mag) {
    const k = s > 0 ? max(0, s - M.brake * dt) / s : 0;
    p.vx *= k;
    p.vz *= k;
    p.skid = 0;
    return;
  }
  const want = top * mag,
    on = s > 0.01 ? (p.vx * wx + p.vz * wz) / s : 1;
  if (on < -0.3 && s > 1) {
    // turning round: plant a foot, lose it all, push off again
    if (!p.skid && s > runOf(p) * 0.55) sim.emit(p, 'turn', at(p, { v: s }));
    p.skid += dt;
    const ex = wx * want - p.vx,
      ez = wz * want - p.vz,
      k = min(1, (M.pivot * dt) / hypot2(ex, ez));
    p.vx += ex * k;
    p.vz += ez * k;
    return;
  }
  p.skid = 0;
  if (s < M.kick) {
    // the first step is there at once
    s = min(M.kick, want);
    p.vx = wx * s;
    p.vz = wz * s;
  } else bend(p, wx, wz, M.carve * dt);
  const ex = wx * want - p.vx,
    ez = wz * want - p.vz,
    e = hypot2(ex, ez);
  if (e < 1e-9) return;
  const up = want > s,
    run = runOf(p),
    a = up
      ? s < run * 0.97
        ? M.accel * (1 - 0.45 * (s / run))
        : M.sprintAccel
      : s > run && want >= run * 0.9
        ? M.ease
        : max(M.ease, M.brake * (1 - want / s)),
    k = min(1, (a * dt) / e);
  p.vx += ex * k;
  p.vz += ez * k;
}
function startSlide(sim, p) {
  const M = T.move,
    s = hypot2(p.vx, p.vz);
  p.slideBuf = 0;
  if (s < M.slideMin) return;
  const v = p.slideT > 0 ? s : max(s, min(s + M.slidePush, M.slideMax));
  p.vx *= v / s;
  p.vz *= v / s;
  p.slideT = M.slideRest + 0.6;
  to(p, MOVE.SLIDE);
  sim.emit(p, 'slide', at(p, { nx: p.gnx, ny: p.gny, nz: p.gnz, v }));
}
function sliding(p, wx, wz, mag, keep, dt) {
  const M = T.move,
    s = hypot2(p.vx, p.vz);
  if (mag && s > 0.1) bend(p, wx, wz, M.slideTurn * dt);
  const v = max(0, s - (M.slideDrag + M.slideHill * p.slope) * dt),
    k = s > 0 ? min(v, M.slideMax * 1.25) / s : 0;
  p.vx *= k;
  p.vz *= k;
  if (v < M.slideEnd || (!keep && p.modeT > 0.28)) to(p, MOVE.GROUND);
}
/** height on the ground: a line through the ground a little behind, under and in front of you */
function stand(sim, p, dt) {
  const M = T.move,
    ph = sim.phys,
    t = sim.t,
    top = p.y + M.step + PR + 0.05,
    was = p.y,
    low = p.y + 0.49, // just inside the reach of near()
    s = hypot2(p.vx, p.vz);
  drop(ph, t, p.x, top, p.z, M.step * 2 + 0.6 + PR, PR, low);
  if (G.is === 2) {
    // inside something (put there by the rules, or by a moving thing): up and out
    p.y += 5 * dt;
    return;
  }
  const g = G.y,
    fall = p.y - g,
    flat = G.ny === 1 && G.lean === 1 ? low : 0; // beside flat ground there is usually more of it
  if (!G.is || fall > M.step + 0.06) {
    // over an edge
    takeOff(p);
    p.vy = 0;
    p.gy = G.y;
    return;
  }
  p.gy = g;
  p.gnx = G.nx;
  p.gny = G.ny;
  p.gnz = G.nz;
  p.mvx = G.mx;
  p.mvz = G.mz;
  const my = G.my;
  if (p.gny < M.steep) {
    // too steep to stand on: from here it is falling, along the slope
    const v = min(p.gv, 0);
    takeOff(p);
    p.vy = v;
    p.coyote = 0;
    return;
  }
  let want = g,
    slope = 0;
  const w = clamp(s * M.stride, 0, 0.5);
  if (w > 0.05) {
    const ux = p.vx / s,
      uz = p.vz / s;
    let sum = g * 3,
      n = 3,
      up = 0,
      un = 0;
    // in pairs, so a wall or a drop on one side cannot tilt the line
    for (const [q, k] of PAIRS) {
      const o = w * q,
        ok = M.step + 0.04;
      drop(ph, t, p.x + ux * o, top, p.z + uz * o, M.step * 2 + 0.6, PR, flat);
      if (G.is !== 1 || abs(G.y - g) > ok) continue;
      const f = G.y;
      drop(ph, t, p.x - ux * o, top, p.z - uz * o, M.step * 2 + 0.6, PR, flat);
      if (G.is !== 1 || abs(G.y - g) > ok) continue;
      sum += (f + G.y) * k;
      n += 2 * k;
      up += ((f - G.y) / (2 * o)) * k;
      un += k;
    }
    want = sum / n;
    if (un) slope = up / un;
  }
  p.slope = damp(p.slope, slope, 18, dt);
  // a critically damped spring that already knows how fast the ground is rising, so it has nothing to catch up with
  const y = 1.3862943611198906 / M.settle,
    v = p.slope * s + my,
    j0 = p.y - want + v * dt,
    w1 = p.gv - v,
    j1 = w1 + y * j0,
    e = exp(-y * dt);
  p.y = want + e * (j0 + j1 * dt);
  p.gv = v + e * (w1 - y * j1 * dt);
  // never further from the ground than one step, and never up at a jerk: only so much faster than a hill can rise under them
  p.y = clamp(p.y, min(g - 0.24, was + 0.1 + (s + abs(my)) * dt), g + M.step);
  p.vy = 0;
}
const PAIRS = [
  [0.5, 2],
  [1, 1.4],
];
/** is there room for them on the ground at y? Under something low they come down crouched */
function fits(sim, p, y) {
  const M = T.move,
    free = (low) => room(sim.phys, sim.t, p.x, y, p.z, lerp(M.height, M.lowHeight, low) - 0.06, M.radius - 0.08, M.step);
  if (free(p.low)) return true;
  if (!free(1)) return false;
  p.low = 1;
  return true;
}
function land(sim, p, wx, wz, mag, from) {
  const M = T.move,
    s = hypot2(p.vx, p.vz),
    v = max(0, -p.vy),
    hard = v > M.hard,
    roll = hard && s > 2.5 && mag > 0.3 && !p.wind && !p.thr && (p.vx * wx + p.vz * wz) / s > 0.2 && !catching(sim, p);
  p.fall = v;
  p.y = max(p.y, min(G.y, from + 0.1)); // the rest of a step in the next ticks
  p.vy = p.gv = p.jumps = p.wallN = p.wallC = p.air = 0;
  // on something that moves: from now on speed is measured against it
  p.mvx = G.mx;
  p.mvz = G.mz;
  p.vx -= G.mx;
  p.vz -= G.mz;
  to(p, roll ? MOVE.ROLL : hard ? MOVE.LAND : MOVE.GROUND);
  p.coyote = M.coyote;
  sim.emit(p, 'land', at(p, { v, nx: p.gnx, ny: p.gny, nz: p.gnz, how: roll ? 'roll' : hard ? 'hard' : 'soft' }));
  if (roll) sim.emit(p, 'roll', at(p, { v, nx: p.gnx, ny: p.gny, nz: p.gnz }));
}
/** shut in by something solid: towards the nearest place with room, searched in a fixed order. Nobody is thrown there, it takes a moment */
function unstick(sim, p, dt) {
  const M = T.move;
  for (let r = 0.08; r < 4; r += r < 0.6 ? 0.08 : 0.3)
    for (let k = 0; k < 12; k++) {
      const x = p.x + sin((k * TAU) / 12) * r,
        z = p.z + cos((k * TAU) / 12) * r;
      if (off(sim, x, p.y, z)) continue;
      drop(sim.phys, sim.t, x, p.y + (r < 0.6 ? 0.4 : 1), z, 2.5);
      if (G.is !== 1 || G.ny < M.steep) continue;
      const y = G.y;
      if (!room(sim.phys, sim.t, x, y, z, M.height, M.radius - 0.02, M.step)) continue;
      const l = hypot3(x - p.x, y - p.y, z - p.z),
        q = min(1, (4 * dt) / max(l, 1e-6));
      p.x += (x - p.x) * q;
      p.y += (y - p.y) * q;
      p.z += (z - p.z) * q;
      p.vx = p.vz = p.vy = p.mvx = p.mvz = p.gv = 0;
      if (q < 1) return;
      p.gy = y;
      p.stuck = 0;
      to(p, MOVE.GROUND);
      return;
    }
  p.stuck = 0;
}
/** feet land in time with the distance covered */
function footfall(sim, p, dt) {
  const s = hypot2(p.vx, p.vz),
    wall = p.mode === MOVE.WALLRUN;
  if (!wall && p.mode !== MOVE.GROUND && p.mode !== MOVE.LAND) return;
  if (s < 0.4) {
    p.gait = 0;
    return;
  }
  const was = p.gait,
    now = was + (s * dt) / (2 * (0.5 + 0.23 * s)),
    foot = was < 0.5 && now >= 0.5 ? 1 : now >= 1 ? 0 : -1;
  p.gait = now >= 1 ? now - 1 : now;
  if (foot < 0) return;
  const k = foot ? 0.09 : -0.09, // right foot, left foot
    ux = p.vx / s,
    uz = p.vz / s;
  sim.emit(
    p,
    'step',
    wall
      ? {
          x: p.x - p.wx * T.move.radius,
          y: p.y + 0.2,
          z: p.z - p.wz * T.move.radius,
          nx: p.wx,
          ny: 0,
          nz: p.wz,
          foot,
          v: s,
        }
      : { x: p.x - uz * k, y: p.gy, z: p.z + ux * k, nx: p.gnx, ny: p.gny, nz: p.gnz, foot, v: s },
  );
}
/** which way the body faces: where you aim, else the ball if it is close, else the way you go */
function turn(sim, p, dt, face, wx = 0, wz = 0) {
  const b = sim.balls[p.slot],
    v = hypot2(p.vx, p.vz),
    fly = b.mode === BALL.FLY || b.mode === BALL.LOOSE,
    dx = b.x - p.x,
    dz = b.z - p.z,
    busy = p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE;
  let f = null;
  if (p.wind || p.thr || face) f = p.look;
  else if (p.mode === MOVE.HANG) f = atan2(-p.wx, -p.wz);
  else if (p.mode === MOVE.MANTLE) f = atan2(-p.wx, -p.wz);
  else if (busy) f = atan2(p.cx - p.ax, p.cz - p.az);
  else if (fly && (v < 1.5 || dx * dx + dz * dz < 2.25)) f = atan2(dx, dz);
  else {
    // The way they go and the way they push, together: along a wall they look where they want to, and not to and fro. Just after a kick
    // off a wall only the way they go
    const k = p.mode === MOVE.WALLRUN || p.mode === MOVE.SLIDE || p.mode === MOVE.ROLL ? 0 : 4 * (p.wallN ? 1 - min(1, p.wallT / T.parkour.wallFree) : 1),
      x = p.vx + wx * k,
      z = p.vz + wz * k;
    if (hypot2(x, z) > 0.6) f = atan2(x, z);
  }
  if (f !== null) p.yaw += clamp(angleDiff(p.yaw, f) * (1 - exp(-T.move.turn * dt)), -T.move.turnMax * dt, T.move.turnMax * dt);
}
