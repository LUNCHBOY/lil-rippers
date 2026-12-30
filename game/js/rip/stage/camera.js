// Where the picture is taken from. Plain numbers, no three.js, so node can test that both Lil Rippers are always in it.
//
// Everything is thought of in the bowl's own coordinates, as a place on a circle round the bowl:
//   az   0: looking across, you on the left, them on the right. Positive: round towards your own shoulder. degrees
//   r, h how far from the middle and how high, metres.   tx ty tz: what it looks at.   fov: degrees, top to bottom
// The world only comes in at the end, where the room's walls and ceiling have the last word.
//
//   const c = new BattleCam({ place: { x, y, z, yaw }, room: { min, max }, me, aspect })
//   c.shot('launch' | 'battle' | 'sudden' | 'lock' | 'finish' | 'person' | 'joy' | 'all' | 'end' | 'wide', { seat, x, z, tall }, cut)
//   c.update(dt, a, b, shake)      a, b: { x, y, z } the two Lil Rippers
//   c.hit(size, seat, even, x, z)     it stands still for a moment, with both of them in the picture, so that you see who flew. seat: who came off
//                  worse. even: both did, then it stays on the place where they met.   c.edge(x, z)   somebody hangs over the edge there: lower
// It never cuts or goes closer because of a hit, or within 0.4 s of one: the hit is what there is to see, not the camera.
//   'end' is the picture beside the card: { ..., all: [{ x, z, r, lo, hi }] } who has to be in it (r: how far they reach sideways, lo..hi: from
//                  where to where, metres), group: they are several.   c.paper = { w, h }: the share of the window that the card leaves free, from the top
//                  left corner. The camera looks straight at them, and c.shift { x, y } slides the picture into that part: half windows, right and up.
//                  To turn away from them instead would stretch everything, and on a telephone they would be gone
//   c.wild      from sudden death on: a little wider and higher, because everybody round the bowl stands
//   c.where[seat]                  for whoever draws on top: { x, y, h } the middle of that Lil Ripper and how tall it is, in shares of the
//                                  picture, 0..1 from its top left corner. Right after every update
//   c.pos, c.at, c.fov, c.roll     in the world.   c.heading: which way "up" on the stick goes, in the bowl's coordinates: { x, z }
import { define, T } from '../../tuning.js';
import { BOWL, STAND } from '../words.js';
import { shapeOf } from '../arena/shape.js';
define('ripcam', 'Battle camera', {
  az: [7, -20, 45, 'Round towards your shoulder', '°'],
  r: [2.78, 1.6, 4, 'Distance', 'm'],
  h: [1.2, 0.7, 2.6, 'Height', 'm'],
  fov: [26, 18, 70, 'Lens', '°'],
  follow: [0.3, 0, 1, 'Follows the fight'],
  still: [0.4, 0, 2, 'Nothing else moves it after a hit for', 's'],
  hold: [0.85, 0, 2, 'After a heavy hit it stays with both for', 's'],
  chase: [0.22, 0, 1, 'And leans to the one who flies'],
  wide: [1.1, 0, 5, 'Once open the lens stays so for', 's'],
  home: [0.9, 0.1, 9, 'And closes again', '/s'],
  beside: [1.04, 0.5, 1.4, 'Between two thumbs: so much of the bowl fits'],
  drift: [1.6, 0, 8, 'Slow drift', '°'],
  wall: [0.22, 0.1, 0.5, 'Stays off walls by', 'm'],
  least: [0.03, 0, 0.2, 'Beside the card: air round them'],
});
const RAD = Math.PI / 180,
  { sin, cos, min, max, hypot } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  E = BOWL.r,
  KEYS = ['az', 'r', 'h', 'tx', 'ty', 'tz', 'fov'];
const LINE = 0.86, // from where the group beside the card is seen: past the bowl
  FULL = { w: 1, h: 1 };
/** every picture moves a little while it is on. For so many seconds as it is meant to be seen, then it comes to rest within about so many more:
 * whoever stays longer, on the card above all, looks at a still picture. Without this the camera goes on until it is through the bowl */
const REST = { joy: [2.5, 1], all: [4, 1.5], hall: [2.7, 0.6], sudden: [1.2, 0.3], lock: [1.2, 0.8] },
  rest = (name, t) => {
    const [a, b] = REST[name] || [4, 2];
    return t < a ? t : a + b * (1 - Math.exp((a - t) / b));
  };
/** a lens that sees k times as much */
const wider = (fov, k) => min(84, (2 * Math.atan(Math.tan((fov * RAD) / 2) * k)) / RAD);
export class BattleCam {
  constructor({ place, room, me = 0, aspect = 16 / 9, land = shapeOf('round') }) {
    Object.assign(this, { place, room, me, aspect, land });
    /** whose shoulder: somebody who only watches sees it from the side of seat 0 */
    this.own = me === 1 ? 1 : -1;
    this.side = this.own; // seat 0 looks along +z, so its left hand picture is taken from -x
    this.name = '';
    this.o = {};
    this.t = 0;
    this.st = 0;
    this.want = Object.fromEntries(KEYS.map((k) => [k, 0]));
    this.now = { ...this.want };
    this.vel = { ...this.want };
    this.e = { t: 0, x: 0, z: 0 };
    this.h = { t: 0, still: 0, seat: 0, even: false, x: 0, z: 0, k: 0 };
    this.open = 1; // how much wider the lens is than it wants to be, to have both in the picture
    this.lens = 1;
    this.wideT = 0;
    this.free = 1; // so much of the width is for the bowl, the rest for thumbs
    this.beside = 1; // and where that is on its way
    this.paper = { w: 0.58, h: 1 }; // what the card leaves free
    this.shift = { x: 0, y: 0 };
    this.quiet = false; // for the HUD: a face or a strip has the stage
    this.wild = false;
    this.where = [0, 1].map(() => ({ x: 0.5, y: 0.5, h: 0.1 }));
    this.pos = { x: 0, y: 0, z: 0 };
    this.at = { x: 0, y: 0, z: 0 };
    this.roll = 0;
    this.heading = { x: -this.side, z: 0 };
    this.fresh = true;
    this.hz = 1;
  }
  /** change to another picture. cut: at once. Without it the camera travels there, round the bowl and never through anybody */
  shot(name, o = {}, cut = false, hz = 0.75) {
    this.name = name;
    this.o = o;
    this.st = 0;
    this.hz = hz;
    if (cut) this.fresh = true;
  }
  /** where the group beside the card stands: its middle x z, c: from there towards the camera, r: to the right in the picture. One long, both */
  lineup(seat) {
    const mine = seat ? 1 : -1,
      cx = this.side * sin(LINE),
      cz = -mine * cos(LINE);
    return { x: 0, z: mine * STAND, cx, cz, rx: cz, rz: -cx };
  }
  hit(size, seat, even, x = 0, z = 0) {
    const h = this.h;
    h.still = T.ripcam.still;
    if (size < 2) return;
    h.t = T.ripcam.hold * (size > 2 ? 1 : 0.65);
    h.seat = seat;
    h.even = even;
    h.x = x;
    h.z = z;
  }
  /** it hangs over the edge there */
  edge(x, z) {
    this.e.t = 0.7;
    this.e.x = x;
    this.e.z = z;
  }
  aim(a, b) {
    const w = this.want,
      q = T.ripcam,
      { own } = this,
      o = this.o,
      t = rest(this.name, this.st),
      set = (az, r, h, tx, ty, tz, fov) => {
        w.az = az;
        w.r = r;
        w.h = h;
        w.tx = tx;
        w.ty = ty;
        w.tz = tz;
        w.fov = fov;
      },
      mine = o.seat === undefined ? own : o.seat ? 1 : -1,
      flip = mine * own; // 1: on your side of the bowl, -1: on theirs
    switch (this.name) {
      case 'launch': {
        // beside your own shoulder, looking down the way it will fly
        const eye = max(1.3, (o.tall || 1.7) * 0.93 + (o.step || 0)) + 0.16;
        set(flip * (62 - t * 0.6), STAND + 0.75, eye, 0, 0.6, mine * 0.36, 54);
        break;
      }
      case 'lock': {
        // crown to crown: as far round as it takes to have one on each side of the picture, but not so far that you lose your bearings
        const x = o.x || 0,
          z = o.z || 0,
          k = (o.nx || 0) * this.side * own * (o.nz || 0) > 0 ? -1 : 1, // which way round is the shorter one
          turn = k * Math.atan2(Math.abs(o.nx || 0), Math.abs(o.nz ?? 1)),
          az = clamp(turn, -0.8, 0.8) + t * 0.12 * k,
          d = 1.3 - min(0.16, t * 0.2),
          cx = x + this.side * d * cos(az),
          cz = clamp(z + own * d * sin(az), -1.35, 1.35);
        w.az = Math.atan2(cz * own, cx * this.side) / RAD;
        w.r = max(0.5, hypot(cx, cz));
        w.h = 0.62 + 1.2 * max(0, w.r - 1.6); // from outside the bowl it has to look over the rim
        w.tx = x;
        w.ty = 0.2;
        w.tz = z;
        w.fov = 36;
        break;
      }
      case 'sudden':
        // the breath before sudden death: slowly in on both of them, with everybody behind them getting up
        set(
          q.az - 3 + t * 5,
          q.r + 0.32 - t * 0.5,
          q.h + 0.1 - t * 0.12,
          (a.x + b.x) * 0.2,
          0.84,
          (a.z + b.z) * 0.2,
          q.fov + 19 - t * 13,
        );
        break;
      case 'finish': {
        // low over the edge, close to the one that lost, and it goes along wherever that one ends up
        const most = o.away ? 3.6 : 2.6,
          x = clamp(o.x ?? 0, -most, most),
          z = clamp(o.z ?? 0, -most, most),
          to = clamp((z * own) / E, -1, 1) * 30,
          // towards us it flies past below the picture. Then we stay with the bowl and with those who saw it
          ours = this.now.az * RAD,
          past = o.away ? clamp((((o.x ?? 0) * this.side * cos(ours) + (o.z ?? 0) * own * sin(ours)) / E - 0.2) / 0.4) : 0,
          up = o.away ? max(past, clamp((t - 0.7) / 0.4)) : 0, // out of the bowl: along with it until it is down, then the faces
          k = 0.9 - 0.62 * up;
        this.gone = up;
        set(
          to + t * 3,
          E + 0.72 - min(0.2, t * 0.12) + up * 0.35,
          0.86 + up * 0.3,
          x * k + this.side * 0.4 * -up,
          clamp((o.y ?? 0.2) * 0.8 + 0.08, o.away ? -0.5 : 0.1, 1.1) * (1 - up) + 0.72 * up,
          z * k,
          (o.away ? 44 : 30) + up * 2 - (o.big ? 9 * Math.exp(-t * 5) : 0),
        );
        break;
      }
      case 'joy': {
        // all of somebody, from the hands in the air down to the shoes, from low down across the bowl, always a little on the move
        const tall = o.tall || 1.7,
          size = clamp(tall / 1.7, 0.68, 1.26),
          d = (3.05 - min(0.3, t * 0.16)) * size,
          to = 0.86 - t * 0.07, // past the bowl, not over it: the shoes dance as well
          z = mine * (STAND - d * cos(to)),
          x = this.side * d * sin(to);
        w.az = Math.atan2(z * own, x * this.side) / RAD;
        w.r = hypot(x, z);
        w.h = max(0.62, 0.78 * size);
        w.tx = 0;
        w.ty = tall * 0.62;
        w.tz = mine * STAND;
        w.fov = 48;
        break;
      }
      case 'hall':
        // a great hall from high up, once round and down: who came, and how many
        set(-64 + t * 21, 7.3 - t * 0.75, 6.1 - t * 1.25, 0, 1.7 - t * 0.25, 0, 66 - t * 4);
        break;
      case 'all':
        // everybody at once
        // from as far back as the room allows: a wide lens from close by pulls the bowl and whoever stands at the edge out of shape
        set(-6 + t * 2, 4 - t * 0.05, 1.75, 0, 0.85, 0, 36);
        break;
      case 'person':
      case 'end': {
        // somebody, from the waist up, across the bowl. In 'end' beside the card (frame), and with their friends all of them, seen as in 'joy'
        const tall = (o.tall || 1.7) + (o.step || 0),
          size = clamp((o.tall || 1.7) / 1.7, 0.62, 1.12),
          end = this.name === 'end',
          many = end && o.group,
          d = many ? 4 : (end ? 1.95 : 2.2) * size, // from the person
          to = many ? LINE : 0.5,
          z = mine * (STAND - d * cos(to)),
          x = this.side * d * sin(to);
        w.az = Math.atan2(z * own, x * this.side) / RAD + (end ? sin(t * 0.25) * 2 : t * 0.8);
        w.r = hypot(x, z);
        w.h = many ? 1.15 : tall * 0.86;
        w.tx = 0;
        w.ty = many ? 1 : tall - (o.tall || 1.7) * 0.24;
        w.tz = mine * STAND;
        w.fov = many ? 24 : end ? 38 : 47; // room for the hands of somebody who jumps
        break;
      }
      case 'wide':
        set(-24, q.r + 0.35, q.h + 0.35, 0, 0.34, 0, 46);
        break;
      default: {
        const mx = (a.x + b.x) / 2,
          mz = (a.z + b.z) / 2,
          h = this.h,
          e = h.still > 0 ? 0 : clamp(this.e.t * 3),
          // after a hit: in the middle between the two, a little towards the one who flies. Even: on the place itself
          v = h.even ? h : h.seat ? b : a,
          c = h.k * (1 - e) * (h.even ? 0.5 : q.chase),
          k = q.follow + 0.3 * e;
        const creep = clamp(t / 3); // sudden death: closer and closer
        const base = this.me < 0 && o.other ? -q.az : q.az;
        set(
          base + sin(this.t * 0.21) * q.drift,
          q.r - 0.1 * e,
          q.h - 0.18 * e, // low over the edge
          // nearer to us it goes down in the picture quickly: look there sooner
          mx * (mx * this.side > 0 ? max(k, 0.7) : k) + (this.e.x - mx) * e * 0.4 + (v.x - mx) * c,
          0.53 + (this.wild ? 0.2 - 0.1 * creep : 0) - 0.12 * e + (this.grand ? 0.13 : 0), // home: the top edge just over the heads across the bowl
          mz * k + (this.e.z - mz) * e * 0.4 + (v.z - mz) * c,
          q.fov + (this.wild ? 10 - 6 * creep : 0) + (this.grand ? 5 : 0), // grand: a hall full of people belongs in the picture
        );
      }
    }
  }
  update(dt, a, b, shake) {
    this.t += dt;
    this.st += dt;
    const { now: N, want: w, vel: v, h } = this;
    this.e.t -= dt;
    h.t -= dt;
    h.still -= dt;
    h.k += ((h.t > 0 ? 1 : 0) - h.k) * (1 - Math.exp(-5 * dt));
    this.aim(a, b);
    // critically damped: starts softly, arrives softly, never goes past
    const W = Math.PI * 2 * this.hz * 0.62,
      e = Math.exp(-W * dt);
    for (const k of KEYS) {
      if (this.fresh) {
        N[k] = w[k];
        v[k] = 0;
        continue;
      }
      const x = N[k] - w[k],
        j = (v[k] + W * x) * dt;
      N[k] = w[k] + (x + j) * e;
      v[k] = (v[k] - W * j) * e;
    }
    if (this.fresh) this.open = 1;
    this.fresh = false;
    this.place_(shake, dt);
    this.lens = 1;
    this.shift.x = this.shift.y = 0;
    if (this.name === 'end' && this.o.all) this.frame(this.o.all);
    else if (this.name === 'all' && this.o.all) this.frame(this.o.all, FULL);
    if (this.name === 'battle' || this.name === 'wide' || this.name === 'lock' || this.name === 'sudden')
      this.hold(a, b);
    else if (this.name === 'finish') {
      // the one it is about, always. The other one as well, as long as that does not make both of them small
      const lost = this.o.seat ? b : a;
      this.hold(lost, this.o.away ? lost : this.o.seat ? a : b, 52, 1 - this.gone);
      this.hold(lost, lost, 84, 1 - this.gone);
    }
    // it opens at once and closes slowly: somebody who flies to and fro must not make the picture breathe
    if (this.lens > this.open * 0.96) this.wideT = T.ripcam.wide;
    else this.wideT -= dt;
    if (this.wideT <= 0 && h.still <= 0) this.open = 1 + (this.open - 1) * Math.exp(-T.ripcam.home * dt);
    this.open = max(this.lens, this.open);
    if (this.open > this.lens) this.fov = wider(this.fov, this.open / this.lens);
    this.spots(a, b);
  }
  spots(a, b) {
    for (let i = 0; i < 2; i++) {
      const q = i ? b : a,
        y = q.y ?? 0.2,
        lo = this.see(q.x, y - 0.12, q.z),
        ly = lo[1],
        hi = this.see(q.x, y + 0.12, q.z),
        w = this.where[i];
      w.x = 0.5 + hi[0] / 2;
      w.y = 0.5 - (hi[1] + ly) / 4;
      w.h = (hi[1] - ly) / 2;
    }
  }
  /** everybody in `all` into the part of the window that the card leaves free, in its middle, as big as they fit. Never closer than the picture wants */
  frame(all, { w, h } = this.paper) {
    const { pos: p, at: t } = this,
      least = T.ripcam.least,
      a = this.now.az * RAD,
      ex = this.side * this.now.r * cos(a), // the camera, in the bowl's coordinates
      ez = this.own * this.now.r * sin(a);
    let fov = this.now.fov;
    for (let n = 0; n < 6; n++) {
      this.fov = fov;
      let l = 1e9,
        r = -1e9,
        b = 1e9,
        o = -1e9;
      for (const q of all) {
        // sideways, as the camera sees them
        const x = q.x - ex,
          z = q.z - ez,
          k = q.r / (hypot(x, z) || 1);
        for (const y of [q.lo, q.hi])
          for (const e of [-k, k]) {
            const [u, v] = this.see(q.x - z * e, y, q.z + x * e);
            l = min(l, u);
            r = max(r, u);
            b = min(b, v);
            o = max(o, v);
          }
      }
      const was = Math.tan((fov * RAD) / 2),
        k = max((r - l) / (2 * w), (o - b) / (2 * h)) / (1 - 2 * least);
      fov = clamp((2 * Math.atan(was * k)) / RAD, this.now.fov, 110); // so wide only where the paper covers most of it
      // and turn until their middle is the middle of the picture
      const fx = t.x - p.x,
        fy = t.y - p.y,
        fz = t.z - p.z,
        flat = hypot(fx, fz) || 1,
        d = hypot(flat, fy),
        dx = ((l + r) / 2) * was * this.aspect * d,
        dy = ((b + o) / 2) * was * d;
      t.x += (-fz / flat) * dx - ((fx / flat) * fy * dy) / d;
      t.z += (fx / flat) * dx - ((fz / flat) * fy * dy) / d;
      t.y += (flat / d) * dy;
    }
    this.fov = fov;
    this.shift.x = w - 1;
    this.shift.y = 1 - h;
  }
  /** whatever happens, both of them are in the picture: the lens opens as far as that takes */
  hold(a, b, most = 84, much = 1) {
    let k = 1;
    for (const q of [a, b]) {
      const l = hypot(q.x, q.z),
        f =
          l > E + 0.02 && q.y !== undefined
            ? q.y - 0.1
            : this.land.y(q.x * min(1, (E - 0.001) / (l || 1)), q.z * min(1, (E - 0.001) / (l || 1)));
      for (let i = 0; i < 2; i++) {
        const [x, y] = this.see(q.x, f + i * 0.24, q.z);
        k = max(k, Math.abs(x) / 0.8, y / 0.8, y / -0.7); // the names are at the bottom
      }
    }
    k = 1 + (k - 1) * much;
    if (k <= 1) return;
    const was = this.fov;
    this.fov = max(was, min(most, wider(was, k)));
    this.lens *= Math.tan((this.fov * RAD) / 2) / Math.tan((was * RAD) / 2);
  }
  place_(s, dt = 0) {
    const { now: N, side, own, place: P, room } = this,
      a = N.az * RAD,
      x = side * N.r * cos(a),
      z = own * N.r * sin(a),
      c = cos(P.yaw),
      n = sin(P.yaw),
      p = this.pos,
      t = this.at,
      m = T.ripcam.wall;
    p.x = P.x + x * c + z * n;
    p.y = P.y + N.h;
    p.z = P.z - x * n + z * c;
    t.x = P.x + N.tx * c + N.tz * n;
    t.y = P.y + N.ty;
    t.z = P.z - N.tx * n + N.tz * c;
    const was = hypot(p.x - t.x, p.y - t.y, p.z - t.z);
    if (room) {
      p.x = clamp(p.x, room.min.x + m, room.max.x - m);
      p.y = clamp(p.y, room.min.y + 0.3, room.max.y - m);
      p.z = clamp(p.z, room.min.z + m, room.max.z - m);
    }
    // a wall in the way: as much in the picture as before, through a wider lens
    const is = hypot(p.x - t.x, p.y - t.y, p.z - t.z) || 1;
    let fov = N.fov;
    if (is < was - 1e-4) fov = (2 * Math.atan((Math.tan((fov * RAD) / 2) * was) / is)) / RAD;
    // a tall narrow window needs a wider one too
    if (this.aspect < 1.6) fov = (2 * Math.atan((Math.tan((fov * RAD) / 2) * 1.6) / max(this.aspect, 0.5))) / RAD;
    // thumbs at both sides: the bowl fits in between
    this.beside += ((this.name === 'battle' || this.name === 'launch' ? this.free : 1) - this.beside) * min(1, dt * 5);
    if (this.beside < 0.995) {
      const l =
        (E * T.ripcam.beside * clamp(1 + (1.6 - this.aspect) * 0.75, 1, 1.2)) / // on a tablet the buttons reach only up to its middle
        (hypot(N.r, N.h) * this.beside * this.aspect);
      fov = max(fov, (2 * Math.atan(l)) / RAD);
    }
    // up on the stick is away from the camera. In a cut-away it stays what it was, so nobody loses their hold
    const fx = -x,
      fz = -z,
      l = hypot(fx, fz) || 1;
    // exactly what is seen. That a direction somebody holds does not turn under their thumb is up to input.js
    if (this.name === 'launch' || this.name === 'wide' || this.name === 'battle' || !dt) {
      this.heading.x = fx / l;
      this.heading.z = fz / l;
    }
    this.roll = 0;
    if (s) {
      // sideways and up in the picture
      const dx = t.x - p.x,
        dz = t.z - p.z,
        q = hypot(dx, dz) || 1,
        sx = (-dz / q) * s.x,
        sz = (dx / q) * s.x;
      for (const o of [p, t]) {
        o.x += sx;
        o.y += s.y;
        o.z += sz;
      }
      this.roll = s.roll || 0;
      fov *= 1 - clamp(s.zoom || 0, -0.3, 0.3);
      if (room) {
        p.x = clamp(p.x, room.min.x + 0.08, room.max.x - 0.08);
        p.y = clamp(p.y, room.min.y + 0.08, room.max.y - 0.08);
        p.z = clamp(p.z, room.min.z + 0.08, room.max.z - 0.08);
      }
    }
    this.fov = clamp(fov, 16, 84);
  }
  /** where a point of the bowl's coordinates lands in the picture: [-1..1, -1..1, distance]. For the tests */
  see(x, y, z) {
    const { place: P, pos: p, at: t } = this,
      c = cos(P.yaw),
      n = sin(P.yaw),
      q = [P.x + x * c + z * n - p.x, P.y + y - p.y, P.z - x * n + z * c - p.z];
    let f = [t.x - p.x, t.y - p.y, t.z - p.z];
    const l = hypot(...f);
    f = f.map((v) => v / l);
    const rl = hypot(f[0], f[2]),
      r = [-f[2] / rl, 0, f[0] / rl],
      u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]],
      dot = (g) => g[0] * q[0] + g[1] * q[1] + g[2] * q[2],
      z_ = dot(f),
      k = Math.tan((this.fov * RAD) / 2);
    return [dot(r) / z_ / k / this.aspect + this.shift.x, dot(u) / z_ / k + this.shift.y, z_];
  }
}
