// The four secrets of the house, one of each kind but the course: here one learns what a secret is. docs/SECRETS.md, docs/notes/home.md
//   the pieces      marble, sock, basket, nightcap, moon, stars: rooms.js puts them where MARBLES, SOCK, HIGH and MOON say
//   hide(life, L)   hands them to the kit of roam/secrets. L: game, gather, climb, find
//   Toss            the numbers of the sock game without a picture: node plays it in tests/home-secrets.test.mjs
import { F, LAND } from './plan.js';
import { Q, tone, rbox } from './kit.js';
const { sin, cos, min, max, abs, hypot, atan2, sqrt, exp, PI } = Math;
/** five marbles that rolled away: room, where they lie, two colours */
export const MARBLES = [
  { room: 'living', at: [3.0, 0, -3.95], c: ['#e8447a', '#fff3dc'] },
  { room: 'piano', at: [-3.95, 0, 5.12], c: ['#2f7fd6', '#c9ecff'] },
  { room: 'stairs', at: [0.9, LAND, 5.1], c: ['#f2a31e', '#fff0b8'] },
  { room: 'den', at: [-5.02, F, 11.2], c: ['#2fae7a', '#e6ffd8'] },
  { room: 'mud', at: [1.32, 0, 17.98], c: ['#7a4fc4', '#ffd1ec'] },
];
export const R = 0.068; // of a marble: a big one
/** the corner cabinet of the craft room: nowhere indoors can one stand higher. The cap hangs beside it */
export const HIGH = { at: [5.42, F + 1.115, 5.46], cap: [5.75, F + 2.02, 5.5] };
/** a night light in the corner behind the loft: nobody looks there. h: above the floor */
export const MOON = { at: [-4.2, 0.78, 14.3], touch: [-3.85, 0.8, 14.45] };
/** the basket, the socks beside it and where one stands to throw */
export const SOCK = { basket: [3.02, F, 20.42], r: 0.21, h: 0.26, socks: [2.62, F, 20.5], from: [2.2, F, 18.8], eye: [0.68, F + 1.6, 18.86], look: [2.5, F + 0.95, 19.62] }; // prettier-ignore
const KNIT = [
  ['#d9483a', '#fff3dc'],
  ['#2f6fb0', '#f2c14e'],
  ['#3f9a76', '#fff3dc'],
  ['#7a5ab0', '#ffb9c9'],
];
// ---------- pieces
/** hose() with rings that keep their edge: every point where the colour changes is there twice */
function rings(o, P, r, cs, q) {
  const A = [], B = [], C = []; // prettier-ignore
  P.forEach((p, i) => {
    A.push(p), B.push(r[i]), C.push(cs[i]);
    if (i < P.length - 1 && cs[i + 1] !== cs[i]) A.push(P[i + 1].map((v, k) => p[k] + (v - p[k]) * 0.999)), B.push(r[i + 1]), C.push(cs[i]); // prettier-ignore
  });
  o.hose(A, B, { ...Q, m: 'soft', c: cs[0], cs: C, ...q });
}
/** clear glass of one colour with thin threads that wind through it */
export const marble = (i) => (o) => {
  const [a, b] = MARBLES[i].c, d = tone(a, -0.22); // prettier-ignore
  o.ball([0, R, 0], R, { m: 'prop', s: null, stripes: [a, a, a, b, a, d, d, a, a, a, b, b, a, a, d, d, a, a, a, b, a, d, d, a], c: a, seg: 24, rings: 14 }); // prettier-ignore
};
const LEG = [[0.13, -0.05], [0.105, -0.05], [0.08, -0.05], [0.055, -0.05], [0.03, -0.05], [0.005, -0.05], [-0.03, -0.048], [-0.055, -0.02], [-0.06, 0.02], [-0.06, 0.06], [-0.06, 0.1], [-0.058, 0.13], [-0.056, 0.145]], // prettier-ignore
  THICK = [0.043, 0.044, 0.041, 0.04, 0.04, 0.041, 0.046, 0.046, 0.042, 0.041, 0.038, 0.025, 0.002];
/** a sock with a cuff, a heel and a toe of another colour, its foot towards +z, its middle at 0. flat: it lies on its side, on the floor */
export function sock(o, i, k = 1, flat = 0) {
  const [a, b] = KNIT[i % KNIT.length];
  rings(o, LEG.map(([y, z]) => (flat ? [-y * k, 0.04 * k, z * k] : [0, y * k, z * k])), THICK.map((v) => v * k), [b, a, a, a, a, a, b, b, a, a, a, b, b], { back: tone(a, -0.35), ref: flat ? [0, 1, 0] : [1, 0, 0], seg: 12 }); // prettier-ignore
}
/** three of them side by side, as if somebody had put them ready */
export const ready = (o) => [0, 1, 2].forEach((i) => o.in(0, 0, i * 0.15 - 0.12, 0.12 * (i - 1), (q) => sock(q, i, 1.15, 1)));
/** a nightcap on a wooden peg, seen from the front: it falls over to one side and ends in a bobble */
export function nightcap(o) {
  const n = 14, K = 1.35, P = [], r = [], cs = []; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    P.push([0.13 * t * t + 0.03 * sin(t * 3), 0.02 - 0.05 * t + 0.13 * sin(t * PI * 0.95) - 0.17 * t * t, 0.1 - 0.02 * t].map((v) => v * K)); // prettier-ignore
    r.push((0.092 * (1 - t) ** 0.75 + 0.014) * K);
    cs.push(i % 4 < 2 ? '#3f6fc8' : '#fff3dc');
  }
  o.rod([0, 0.08, 0], [0, 0.1, 0.13], 0.016, { ...Q, c: '#a8623e', seg: 8 });
  o.drum([0, 0.08, 0.008], 0.034, 0.034, { ...Q, c: '#a8623e', seg: 12 });
  rings(o, P, r, cs, { back: '#2f4f8f', seg: 18 });
  o.hose([[-0.016, -0.016, 0.135], [0.014, 0.046, 0.135]], [0.14, 0.135], { ...Q, m: 'soft', c: '#fff6e6', seg: 20 }); // prettier-ignore
  o.ball(P[n], 0.048, { m: 'soft', s: null, c: '#ffd23e', seg: 14, rings: 9 });
}
/** a crescent of milk glass on a small plug. Looks to +z */
export function moon(o) {
  const n = 18,
    A = [],
    B = [];
  for (let i = 0; i <= n; i++) {
    const a = PI * (0.24 + (1.52 * i) / n);
    A.push([cos(a) * 0.155, sin(a) * 0.155]);
    const s = -1 + (2 * i) / n;
    B.push([0.038 - sqrt(max(0, 1 - s * s)) * 0.084, -s * 0.106]);
  }
  o.in(0, 0, 0, 0, (q) => {
    for (const [z, c, m] of [[0.03, '#e0b85a', 'prop'], [0.036, '#fff0b0', 'glow']]) // prettier-ignore
      for (let i = 0; i < n; i++) {
        const g = m === 'glow' ? 0.9 : 1,
          p = ([x, y]) => [(x + 0.054) * g - 0.054, y * g, z];
        q.poly([p(A[i]), p(A[i + 1]), p(B[i + 1]), p(B[i])].reverse(), { ...Q, m, c, two: 1 });
      }
    rbox(q, [-0.1, 0, 0.015], [0.05, 0.07, 0.03], 0.008, { c: '#fff6e6', s: null });
  });
  // its light on the wall
  for (const [r, c, z] of [[0.5, '#120e06', 0.006], [0.42, '#120e06', 0.008], [0.35, '#161108', 0.01], [0.28, '#1a140a', 0.012], [0.22, '#20190c', 0.014]]) o.poly(Array.from({ length: 24 }, (_, i) => [cos((i / 24) * PI * 2) * r - 0.03, sin((i / 24) * PI * 2) * r, z]), { m: 'beam', s: null, c }); // prettier-ignore
}
/** stars it throws on the walls. They fly out of it, so 0 is where it hangs, turned like it: x along the wall, z into the room */
export function stars(o) {
  const star = (P, r, a, c) => {
    const at = (i) => { const q = i % 2 ? r * 0.44 : r, b = a + (i * PI) / 5; return P(cos(b) * q, sin(b) * q); }; // prettier-ignore
    for (let i = 0; i < 10; i += 2) o.poly([P(0, 0), at(i), at(i + 1)], { ...Q, m: 'glow', c, two: 1 }), o.poly([P(0, 0), at(i + 1), at(i + 2)], { ...Q, m: 'glow', c, two: 1 }); // prettier-ignore
  };
  // on its own wall, and on the wall round the corner (WALL metres to its side)
  const WALL = MOON.at[2] - 13.36;
  for (const [x, y, r, a] of [[-0.42, 0.4, 0.07, 0.2], [0.42, 0.3, 0.05, 0.7], [0.12, 0.56, 0.06, 0.4], [0.72, 0.68, 0.07, 0.1], [-0.36, 0.98, 0.05, 0.9], [0.3, 1.1, 0.07, 0.5], [0.74, 1.4, 0.055, 0.3], [-0.2, 1.55, 0.065, 0.8], [0.72, -0.2, 0.045, 0.3], [-0.42, -0.24, 0.05, 0.6]]) star((u, v) => [x + u, y + v, 0.018], r, a, y % 0.2 > 0.1 ? '#ffe08a' : '#fff6d8'); // prettier-ignore
  for (const [z, y, r, a] of [[0.25, 0.42, 0.06, 0.3], [0.66, 0.6, 0.05, 0.8], [0.24, 1.25, 0.06, 0.1], [1.43, 0.12, 0.05, 0.5], [1.44, 0.58, 0.062, 0.2], [2.18, 0.5, 0.05, 0.7]]) star((u, v) => [WALL - 0.018, y + v, z + u], r, a, z % 0.5 > 0.25 ? '#ffe08a' : '#fff6d8'); // prettier-ignore
}
// ---------- the sock game
const G = 6.5, // a sock falls softly
  NEAR = 0.75, // metres the weakest throw flies, and what the strongest adds
  MORE = 2.0,
  AIR = 0.75, // seconds until it would lie on the floor
  BIT = 1 / 240, // seconds, always the same: the basket knows before what the sock will do
  BACK = 0.5, // how much of its speed the wall gives back
  WIN = 3, // socks in the basket that make it
  ALL = 8; // socks there are
/** one step of a sock in the air: 'in' when it falls through the opening of the basket, 'out' when it lies on the floor. What one sees is what counts:
 *  nothing is decided before, and no sock goes through the side of the basket. q: the Toss, for its measures */
const fall = (f, q, dt) => {
  const was = f.x,
    front = q.dist - q.wide;
  f.vy -= G * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.x > q.dist + q.wall && f.vx > 0) (f.x = q.dist + q.wall), (f.vx *= -BACK); // off the wall behind the basket
  if (f.y < q.rim && f.vy < 0 && abs(f.x - q.dist) < q.wide && (f.y - f.vy * dt >= q.rim || abs(was - q.dist) < q.wide)) return 'in';
  if (f.y < q.rim && was <= front && f.x > front) (f.x = front), (f.vx = 0); // against its side
  if (f.y < q.rim && was >= q.dist + q.wide && f.x < q.dist + q.wide) (f.x = q.dist + q.wide), (f.vx = 0);
  return f.y < 0.05 ? 'out' : '';
};
/** one throw after the other: say press(true / false), step(dt), read wind, sock, inside, left */
export class Toss {
  constructor({ dist = 1.8, high = 0.8, wall = 0.42, rim = SOCK.h, wide = 0.3 } = {}) {
    Object.assign(this, { dist, high, wall, rim, wide });
    this.late = 0.02;
    this.hand = [0.2, high]; // where the last one left the hand
    this.left = ALL;
    this.inside = 0;
    this.wind = 0; // how far the arm is back, 0..1
    this.t = 0;
    this.held = false;
    this.fly = null; // { x, y, vx, vy, t, in, end }: x metres from the feet towards the basket
    this.over = 0;
  }
  /** the arm swings a little faster with every sock that is in */
  get pace() {
    return 0.62 + 0.06 * this.inside;
  }
  /** where a throw that goes now would come down */
  get aim() {
    return NEAR + MORE * this.wind;
  }
  /** a sock that goes now ends in the basket: it is thrown in the mind, by the same rule */
  get good() {
    return this.held && this.wind >= 0.06 && this.ends(this.aim) === 'in';
  }
  ends(to) {
    const f = this.launch({}, ...this.hand, to);
    let r = '';
    for (let i = 0; i < 480 && !r; i++) r = fall(f, this, BIT);
    return r;
  }
  launch(f, x, y, to) {
    return Object.assign(f, { x, y, vx: (to - x) / AIR, vy: (0.05 - y + 0.5 * G * AIR * AIR) / AIR });
  }
  /** true: a sock is let go */
  press(on) {
    if (on && !this.held && !this.fly && this.left > 0) (this.held = true), (this.t = 0);
    else if (!on && this.held) {
      this.held = false;
      // a tap is not a throw
      if (this.wind < 0.06) return (this.wind = 0), false;
      this.left--;
      this.to = this.aim;
      this.wind = 0;
      this.fly = { x: 0.2, y: this.high, vx: 0, vy: 0, t: -0.16, in: false, end: 0 };
      return true;
    }
    return false;
  }
  /** where the hand is when the sock leaves it */
  go(x, y) {
    const f = this.fly;
    if (!f || f.gone) return;
    f.gone = true;
    f.t = 0;
    this.hand = [x, y];
    this.launch(f, x, y, this.to);
  }
  step(dt) {
    if (this.held) {
      this.t += dt * this.pace;
      const u = this.t % 2;
      this.wind = u < 1 ? u : 2 - u;
    }
    const f = this.fly;
    if (!f) return '';
    f.t += dt;
    // the hand says when it lets go. If it says nothing, it goes all the same
    if (!f.gone) return f.t > this.late && this.go(0.2, this.high), '';
    if (f.end) {
      f.end += dt;
      if (f.end > 0.42) this.fly = null;
      if (!this.fly && !this.left) this.over = 1;
      return '';
    }
    let r = '';
    for (f.rest = (f.rest || 0) + dt; f.rest >= BIT && !r; f.rest -= BIT) r = fall(f, this, BIT);
    if (!r) return '';
    f.y = r === 'in' ? this.rim - 0.06 : 0.05;
    f.end = 1e-3;
    if ((f.in = r === 'in')) this.inside++;
    return r;
  }
}
export { WIN, ALL };
// ---------- the four of them
const live = (life, room, name) => life.get(room, name);
export function hide(life, L) {
  L.gather('home.marbles', {
    at: MARBLES.map(({ at: [x, y, z] }) => [x, y + R, z]),
    r: 0.75,
    // the mesh in the group: rooms.js shows and hides the group with its room
    node: (i) => {
      const m = live(life, MARBLES[i].room, 'marble' + i)?.children[0] || null;
      if (m) m.matrixAutoUpdate = true; // it hops when it is found
      return m;
    },
  });
  L.climb('home.high', { at: HIGH.at, r: 0.42 });
  L.find('home.nook', {
    at: MOON.touch,
    r: 1.25,
    words: 'Touch the moon',
    act: () => life.shine(),
  });
  const [bx, by, bz] = SOCK.basket;
  L.game('home.sock', {
    at: [bx, by + 0.6, bz],
    r: 1.7,
    words: 'Toss the socks',
    start: (api) => play(life, api),
  });
}
/** one round */
function play(life, api) {
  const [bx, by, bz] = SOCK.basket,
    [ax, , az] = SOCK.from,
    dist = hypot(bx - ax, bz - az),
    yaw = atan2(bx - ax, bz - az),
    ux = sin(yaw),
    uz = cos(yaw),
    toss = new Toss({ dist }),
    socks = life.socks(ALL),
    pile = live(life, 'bath', 'socks'),
    spin = { a: 0 };
  let n = 0, // the sock that is in the hand or in the air
    hop = 0,
    perk = 0,
    pose = null;
  const hand = () => {
    const s = socks[n];
    if (!s) return;
    s.visible = true;
    s.scale.setScalar(1);
    if (pose) pose.with.thing = s; // it lies in the hand until that lets go
    // or, without an arm that throws, it hangs beside the hip and goes back the longer one holds
    const k = -0.05 - 0.32 * toss.wind;
    if (!pose) s.position.set(ax + ux * k - uz * 0.27, by + 0.66 + 0.1 * toss.wind, az + uz * k + ux * 0.27);
    s.rotation.set(-1.1 - toss.wind * 0.9, yaw, 0, 'YXZ');
  };
  /** it slides to its place on top of the others in the basket. k 1: there it is */
  const rest = (s, k) => {
    const i = toss.inside,
      a = i * 2.4,
      { position: p, rotation: r } = s;
    p.set(p.x + (bx + cos(a) * 0.085 - p.x) * k, p.y + (by + SOCK.h + 0.015 + 0.012 * i - p.y) * k, p.z + (bz + sin(a) * 0.085 - p.z) * k); // prettier-ignore
    r.set(-1.45, a, 0.2 * sin(i), 'YXZ');
  };
  life.toss = toss;
  life.place(ax, by, az, yaw);
  if (pile) pile.visible = false;
  pose = api.pose('toss', { with: { wind: 0, thing: null } });
  if (pose) {
    toss.late = 0.2;
    pose.on = (what, v) => {
      if (what !== 'go') return;
      toss.go((v.x - ax) * ux + (v.z - az) * uz, v.y - by);
      // from here on the hand holds the next one (hidden until its turn), or it would take back the one that flies. After the last: nothing
      pose.with.thing = socks[n + 1] || life.none;
      pose.with.empty = !socks[n + 1];
    };
  }
  // from the side of the throwing arm, over the chest of drawers: the person left, the basket right, the way of the sock between them
  api.camera(SOCK.eye, SOCK.look, 58, 0.6);
  api.say('Hold, then let go');
  api.score(0);
  hand();
  return {
    toss,
    step(dt) {
      const h = api.hands,
        was = toss.fly;
      if (h.hit) toss.press(true);
      if ((h.let || !h.held) && toss.press(false)) {
        api.say(null);
        pose?.let();
        life.say('swish', [ax, by + 1, az]);
      }
      const what = toss.step(min(dt, 0.05)),
        f = toss.fly,
        s = socks[n];
      if (pose) pose.with.wind = toss.wind;
      if (f && s) {
        if (f.gone) {
          if (f.end && f.in) rest(s, 1 - exp(-14 * dt));
          else {
            spin.a += dt * (f.end ? 0 : 9);
            s.position.set(ax + ux * f.x, by + f.y, az + uz * f.x);
            s.rotation.set(f.end ? -1.5 : -1.4 + spin.a, yaw + 0.3 * n, f.end ? 1.45 : 0, 'YXZ');
          }
        }
      }
      if (what === 'in') {
        hop = 1;
        life.say('plop', [bx, by, bz]);
        api.score(toss.inside);
      } else if (what === 'out') life.say('flop', [bx, by, bz]);
      if (was && !toss.fly) {
        if (was.in && s) rest(s, 1);
        n++;
        spin.a = 0;
        if (!toss.over) hand();
      } else if (!f) hand();
      // the basket stretches as long as a sock would land in it: that is when one lets go
      perk += ((toss.good ? 1 : 0) - perk) * (1 - exp(-22 * dt));
      hop = max(0, hop - dt * 2.4);
      const g = live(life, 'bath', 'laundry');
      if (g) {
        const k = 0.16 * perk + 0.2 * sin(hop * 10) * hop;
        g.scale.set(1 - k * 0.35, 1 + k, 1 - k * 0.35);
      }
      if (toss.over) {
        toss.over = 0;
        api.done(toss.inside >= WIN, toss.inside);
      }
    },
    end() {
      if (pose) pose.on = null;
      for (const s of socks) s.visible = false;
      if (pile) pile.visible = true;
      const g = live(life, 'bath', 'laundry');
      if (g) g.scale.set(1, 1, 1);
    },
  };
}
