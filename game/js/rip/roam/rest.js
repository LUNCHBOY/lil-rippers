// How people stand while they walk about. Every way to move has four poses of its own: the first with the arms down, for whoever just
// stopped, and three to fall into when it takes longer. Children have two of theirs besides. Which leg carries, which pose comes first
// and how long it lasts comes from the person, and now and then it is the other leg's turn.
// It takes the place of one step of one body's animator (wait). The engine's own ways to stand, made for a throwing game, stay as they are.
import { pose, mirrorTo, C, NC } from '../../anim/pose.js';
import { ARMS } from '../../anim/poses.js';
import { clamp, lerp, damp } from '../../util.js';
const { sin, PI, random } = Math,
  { hips: H, chest: B, head: K } = C,
  ease = (a, b, t) => ((t = clamp((t - a) / (b - a))), t * t * (3 - 2 * t));
// ---------------------------------------------------------------- arms
/** beside the thigh, the elbow soft, the fingers curled */
const down = { shrug: 0, push: -2, fwd: -6, out: 9, twist: 14, elbow: 15, palm: 16, wrist: 5, curl: 0.46, point: 0.4, thumb: 0.3 },
  /** clear of a broad body, back of the hand ahead */
  hung = { ...down, shrug: 2, out: 20, twist: 30, elbow: 24, palm: 8, curl: 0.6, point: 0.55, thumb: 0.45 },
  /** open, turned a little outwards */
  open = { ...down, shrug: -3, push: -5, fwd: -8, out: 17, twist: -6, elbow: 18, palm: 0, wrist: -14, curl: 0.2, point: 0.1 },
  pocket = { shrug: 3, push: -4, fwd: -14, out: 17, twist: 26, elbow: 52, palm: 26, wrist: 4, curl: 0.3, point: 0.25, thumb: 0.1 },
  /** the thumb behind the belt, the elbow out */
  hook = { shrug: 3, push: 0, fwd: -14, out: 27, twist: 44, elbow: 70, palm: 10, wrist: 14, curl: 0.55, point: 0.5, thumb: 0 },
  hip = { shrug: 4, push: 4, fwd: -22, out: 42, twist: 56, elbow: 96, palm: -10, wrist: 42, curl: 0.5, point: 0.4, thumb: 0.2 },
  /** behind the back, one hand in the other */
  behind = { shrug: 2, push: -6, fwd: -24, out: 26, twist: 85, elbow: 66, palm: 40, wrist: 10, curl: 0.45, point: 0.4, thumb: 0.3 },
  /** one arm behind the back, the hand on the other arm */
  holds = { ...behind, elbow: 62 },
  /** crossed before the chest */
  folded = { shrug: 2, push: 8, fwd: 8, out: 13, twist: 72, elbow: 114, palm: 16, wrist: 8, curl: 0.45, point: 0.4, thumb: 0.25 },
  /** and that other arm */
  held = { ...down, push: -5, fwd: -7, out: 13, twist: 24, elbow: 12 };
/** where such a hand lies (SPOTS in anim/poses.js) */
const ON = new Map([[pocket, 'pocket'], [hook, 'belt'], [hip, 'hip'], [behind, 'back'], [holds, 'held']]); // prettier-ignore
// ---------------------------------------------------------------- legs and back. The left leg carries
const LEGS = {
  easy: {
    hips: { left: 5, down: 1.6, fwd: 2.5, tilt: -3, turn: -7, lean: -6 },
    chest: { bend: 2, turn: 6, lean: 8 },
    head: { tilt: -3 },
    footL: { out: 7, fwd: -3, turn: 9 },
    footR: { out: 14, fwd: 7, turn: 24, knee: 14 },
  },
  /** all of it on one leg, the other knee bent and loose */
  cocked: {
    hips: { left: 8, down: 2.6, fwd: 3, tilt: -5, turn: -13, lean: -10 },
    chest: { bend: 4, turn: 9, lean: 13 },
    head: { tilt: -7, turn: 4 },
    footL: { out: 7, fwd: -4, turn: 8, knee: 0 },
    footR: { out: 19, fwd: 11, turn: 38, knee: 26 },
  },
  /** one leg set out to the side */
  aside: {
    hips: { left: 8, down: 3.4, fwd: 4, tilt: -6, turn: -14, lean: -10 },
    chest: { bend: -1, turn: 10, lean: 13 },
    head: { tilt: -4, down: -3 },
    footL: { out: 7, fwd: -4, turn: 12 },
    footR: { out: 29, fwd: 9, turn: 40, knee: 6 },
  },
  /** one ankle before the other, on the toes */
  crossed: {
    hips: { left: 5, down: 2.4, fwd: 2, tilt: -4, turn: -6, lean: -8 },
    chest: { bend: 4, turn: 7, lean: 11 },
    head: { tilt: -8 },
    footL: { out: 5, fwd: -3, turn: 12, knee: 0 },
    footR: { out: -9, fwd: 11, turn: 6, heel: 46, knee: 16 },
  },
  wide: {
    hips: { left: 1.5, down: 4, fwd: 4, tilt: -6, turn: -4 },
    chest: { bend: 4, turn: 3 },
    footL: { out: 23, fwd: -3, turn: 24, knee: 5 },
    footR: { out: 24, fwd: 4, turn: 26, knee: 6 },
  },
  close: {
    hips: { left: 2.5, down: 1, fwd: 1.5, tilt: -2, turn: -3, lean: -2.5 },
    chest: { bend: 0, turn: 3, lean: 3 },
    footL: { out: 6, fwd: -2, turn: 14 },
    footR: { out: 8, fwd: 4, turn: 16, knee: 6 },
  },
  /** knees together, toes in */
  shy: {
    hips: { left: 3.5, down: 2, fwd: 1, tilt: 2, turn: -5, lean: -5 },
    chest: { bend: 6, turn: 3, lean: 5 },
    head: { tilt: -7, down: 3 },
    footL: { out: 7, fwd: -2, turn: -2 },
    footR: { out: 9, fwd: 5, turn: -12, knee: -6, heel: 8 },
  },
};
/** legs, arms, what is different from that, and what it does all the while: rock, tap, twist, tiptoe, bounce */
const st = (legs, L, R, more = {}, does = '') => {
  const w = LEGS[legs],
    on = { L: ON.get(L), R: ON.get(R) },
    // the same with something on the back, where no hand has a place
    laden = L === behind ? () => st(legs, hook, down, more, does) : L === holds ? () => st(legs, pocket, down, more, does) : null;
  L = { ...L, ...more.arms, ...more.L };
  R = { ...R, ...more.arms, ...more.R };
  const all = { ...w, L, R };
  for (const q of ['hips', 'chest', 'head', 'footL', 'footR']) all[q] = { ...w[q], ...more[q] };
  return { p: pose(all), on, does, laden };
};
const flip = (s) => ({ p: mirrorTo(new Float64Array(NC), s.p), on: { L: s.on.R, R: s.on.L }, does: s.does });
const back = (bend, more) => ({ chest: { bend }, ...more });
const REST = {
  springy: [
    st('easy', down, down, {}, 'bounce'),
    st('easy', pocket, pocket, back(4), 'rock'),
    st('cocked', hook, down),
    st('easy', behind, behind, back(-2), 'bounce'),
  ],
  // feet like at the barre
  dancer: [
    st('close', open, open, { footL: { turn: 34 }, footR: { turn: 36, fwd: 9 } }),
    st('cocked', hip, open, back(-1)),
    st('close', open, open, { arms: { out: 27 }, chest: { bend: -5 }, head: { down: -4 }, footL: { turn: 34 }, footR: { turn: 34 } }, 'tiptoe'),
    st('cocked', holds, held, back(0)),
  ],
  lazy: [
    st('cocked', down, down, back(9)),
    st('crossed', pocket, pocket, back(8)),
    st('cocked', pocket, down, back(10, { hips: { left: 9.5, down: 3, fwd: 6, tilt: -9, turn: -13, lean: -11 } })),
    st('cocked', folded, folded, back(8)),
  ],
  eager: [
    st('wide', hung, hung, { footL: { out: 17, turn: 10 }, footR: { out: 18, turn: 10 } }, 'bounce'),
    st('easy', hook, hook, back(0), 'bounce'),
    st('aside', hip, down, back(0), 'tap'),
    st('easy', behind, behind, back(-3), 'rock'),
  ],
  // wide and solid, the belly first
  heavy: [
    st('wide', hung, hung, back(5)),
    st('wide', hook, hook, { hips: { down: 4, fwd: 7, tilt: -11 }, chest: { bend: 3 } }),
    st('wide', folded, folded, { chest: { bend: 6 }, head: { down: 3 } }),
    st('easy', pocket, hung, { footR: { out: 24 }, chest: { bend: 7 } }),
  ],
  careful: [
    st('shy', down, down, { arms: { out: 5, shrug: 3 } }),
    st('shy', holds, held, { arms: { shrug: 5 }, R: { out: 5 } }),
    st('shy', behind, behind, back(3), 'twist'),
    st('shy', pocket, pocket, { arms: { shrug: 8 }, chest: { bend: 9 } }),
  ],
  // on show: chest out, chin up
  showoff: [
    st('aside', open, open),
    st('aside', hip, open, { chest: { bend: -4 }, L: { out: 48 } }),
    st('aside', folded, folded, back(-4)),
    st('cocked', hook, hook, back(-3)),
  ],
  runner: [
    st('wide', down, down, { arms: { elbow: 30, out: 13 }, footL: { out: 14, turn: 6 }, footR: { out: 15, turn: 6 } }, 'bounce'),
    st('easy', hip, hip, back(2), 'tap'),
    st('aside', behind, behind, back(-2)),
    st('easy', hook, down, {}, 'bounce'),
  ],
  loose: [
    st('easy', down, down, { arms: { elbow: 8, fwd: -3, out: 12 }, chest: { bend: 9 }, head: { down: 4 } }),
    st('cocked', pocket, pocket, { chest: { bend: 12 }, head: { down: 5 } }),
    st('aside', pocket, down, back(9), 'tap'),
    st('crossed', hook, down, back(8)),
  ],
  steady: [
    st('easy', down, down, back(1)),
    st('close', behind, behind, { hips: { fwd: 4, tilt: -6 }, chest: { bend: 1 } }, 'rock'),
    st('easy', pocket, down, back(1)),
    st('close', folded, folded, { hips: { fwd: 3, tilt: -5 }, footL: { out: 10 }, footR: { out: 12 } }),
  ],
  // drawn in, the shoulders up
  sneaky: [
    st('shy', down, down, { arms: { shrug: 7, push: 5 }, chest: { bend: 11 }, head: { down: 0 } }),
    st('crossed', folded, folded, { arms: { shrug: 7 }, chest: { bend: 10 } }),
    st('close', pocket, pocket, { arms: { shrug: 9 }, chest: { bend: 13 } }),
    st('easy', holds, held, { arms: { shrug: 6 }, chest: { bend: 11 } }, 'tap'),
  ],
  // like a cupboard
  square: [
    st('wide', hung, hung, { footL: { turn: 4, out: 17 }, footR: { turn: 4, out: 17 }, chest: { bend: 0 } }),
    st('wide', folded, folded, { footL: { turn: 8 }, footR: { turn: 8 }, chest: { bend: 0 } }),
    st('wide', behind, behind, { footL: { turn: 10, out: 19 }, footR: { turn: 10, out: 19 }, chest: { bend: -3 } }, 'rock'),
    st('easy', hook, hung, back(0)),
  ],
  // more arm and leg than there is a place for
  lanky: [
    st('cocked', down, down, { arms: { elbow: 10, out: 15, fwd: 6 }, chest: { bend: 10 }, head: { down: 2 } }),
    st('crossed', holds, held, { chest: { bend: 10 }, R: { elbow: 6 } }),
    st('cocked', pocket, pocket, { arms: { out: 25 }, chest: { bend: 9 } }),
    st('easy', behind, behind, back(5), 'twist'),
  ],
  breezy: [
    st('cocked', open, open, back(-1), 'twist'),
    st('close', behind, behind, back(-4), 'twist'),
    st('crossed', hip, open, back(0)),
    st('easy', hook, open, back(-1), 'tap'),
  ],
  flowing: [
    st('cocked', open, open, back(-2)),
    st('easy', holds, held, back(-1)),
    st('aside', pocket, open, back(-2)),
    st('cocked', behind, behind, back(-3)),
  ],
  dapper: [
    st('close', behind, behind, back(-3)),
    st('close', behind, behind, { hips: { fwd: 4, tilt: -6 }, chest: { bend: -2 } }, 'rock'),
    st('easy', pocket, down, back(-3)),
    st('close', folded, folded, back(-3)),
  ],
};
/** and the small ones: arms that swing along, and up on the toes to see more */
const CHILD = [
  st('close', open, open, { arms: { out: 24, elbow: 14 }, footL: { turn: 2, out: 9 }, footR: { turn: 2, out: 9 } }, 'swing'),
  st('shy', behind, behind, back(-3), 'tiptoe'),
];
const DOWN = st('close', down, down, back(-2));
const ALL = {};
/** [as it is, mirrored] for each. laden: they carry something on their back */
const setOf = (who, young, laden) =>
  (ALL[who + young + laden] ||= (young ? [CHILD[0], CHILD[1], ...REST[who].slice(1, 3)] : REST[who]).map((s, i) => {
    // (the first of all has its arms down)
    if (laden && s.laden) s = i ? s.laden() : DOWN;
    return [s, flip(s)];
  }));
/** always the same number for the same person: from their measures, which nobody else has exactly */
const from = (an) => {
  let h = 7;
  for (const x of [an.fit.size, ...an.rig.legs.map((g) => g.l1 + g.l2), ...an.rig.arms.map((g) => g.l1 + g.l2)])
    h = (Math.imul(h, 31) + Math.round(x * 1e4)) | 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};
const LONG = 1.45; // seconds from one pose to the next
/** laden: there is a pack or something else on their back */
export function restful(an, laden = false) {
  const set = setOf(REST[an.who] ? an.who : 'springy', an.young > 0.5 ? 1 : 0, laden ? 1 : 0),
    n = from(an),
    side = n & 1, // the leg they like better
    slow = 0.8 + ((n >>> 3) % 5) * 0.12,
    // what they do now, what they did before, and since when
    r = { i: 0, f: side, a: set[0][side], b: set[0][side], t: 9, long: 2, last: -9, next: 1 + ((n >>> 6) % 3), does: 9 },
    look = { t: 1 + (n % 7) * 0.3, y: 0, p: 0, ty: 0, tp: 0 };
  an.about = r;
  r.go = (i, f) => {
    r.a = r.b;
    r.b = set[i][f];
    r.i = i;
    r.f = f;
    r.t = 0;
    r.does = -LONG;
    r.long = (i ? 5.5 + random() * 4.5 : 3 + random() * 2) * slow;
  };
  an.wait = (o, dt, ctx, busy) => {
    an.habit = null;
    an.idle.i = 9; // none of the engine's
    const here = an.t - r.last < 0.2;
    r.last = an.t;
    if (!here || busy || ctx.hold) {
      // just stopped, or the hands have something to do: arms down
      r.i = 0;
      r.a = r.b = set[0][r.f];
      r.t = r.does = 9;
      r.long = 10.2 + random() * 1.6;
      look.ty = look.tp = 0;
    }
    r.t += dt;
    if (r.t > r.long) {
      const i = r.next;
      // now and then back to the arms down, and never the same twice
      r.next = random() < 0.2 && i ? 0 : 1 + ((i + (random() < 0.7 ? 0 : 1)) % (set.length - 1));
      r.go(i, random() < 0.72 ? side : 1 - side);
    }
    const { a, b } = r,
      u = clamp(r.t / LONG),
      k = ease(0, 1, u),
      // a hand that changes place comes down on the way there, not straight through the body
      ka = 1 - ease(0, 0.62, u),
      kb = ease(0.34, 1, u),
      d = set[0][r.f].p;
    for (let i = 0; i < NC; i++)
      o[i] =
        ARMS[i] && a !== b && !(a.on.L === b.on.L && a.on.R === b.on.R && a.on.L)
          ? d[i] + (a.p[i] - d[i]) * ka + (b.p[i] - d[i]) * kb
          : lerp(a.p[i], b.p[i], k);
    an.lays = u < 0.12 ? a.on : u > 0.6 ? b.on : NONE;
    o[B.bend] += an.style.slouch * 0.3;
    r.does += dt;
    if (!busy) DOES[b.does]?.(o, r.does, ease(0, 0.6, r.does) * (1 - ease(r.long - 0.7, r.long, r.t)), r.f);
    // breath, in the shoulders too
    const br = sin(an.breath || 0) * (busy ? 0.4 : 1);
    o[B.bend] -= 1.1 * br;
    for (const P of [C.L, C.R]) (o[P.shrug] += 1.3 * br), (o[P.out] += 0.8 * br);
    // a look to one side, for a moment, and ahead again
    if ((look.t -= dt) < 0) {
      const off = !look.ty && random() < 0.75;
      look.ty = off ? (random() < 0.5 ? -1 : 1) * (13 + random() * 17) : 0;
      look.tp = off ? random() * 9 - 4 : 0;
      look.t = off ? 1.2 + random() * 1.8 : 1.8 + random() * 3;
    }
    look.y = damp(look.y, busy ? 0 : look.ty, 5, dt);
    look.p = damp(look.p, busy ? 0 : look.tp, 5, dt);
    o[K.turn] += look.y;
    o[K.down] += look.p;
    o[B.turn] += look.y * 0.16;
    an.cut('stand rest' + (busy ? 'busy' : ''), busy ? 5 : 3.6);
  };
}
const NONE = {};
/** t: seconds in the pose, k: how much, f: 1 when it is mirrored */
const DOES = {
  /** from the heels to the toes and back, twice, and then a while not */
  rock(o, t, k) {
    const w = t % 5.2;
    k *= ease(0, 0.4, w) * (1 - ease(2.4, 2.9, w));
    const s = sin((w * PI) / 0.72);
    o[H.fwd] += 1.6 * s * k;
    o[H.up] += 1.1 * Math.abs(s) * k;
    for (const F of [C.footL, C.footR]) o[F.heel] += (s > 0 ? 17 : 11) * s * k;
  },
  /** the free foot has a song in it */
  tap(o, t, k, f) {
    const w = t % 4.6;
    k *= ease(0, 0.2, w) * (1 - ease(2, 2.3, w));
    o[(f ? C.footL : C.footR).heel] -= 13 * Math.abs(sin(w * PI * 1.9)) * k;
    o[K.down] += 1.6 * Math.abs(sin(w * PI * 1.9)) * k;
  },
  /** the knees give a little, in time */
  bounce(o, t, k) {
    const w = t % 4;
    k *= ease(0, 0.4, w) * (1 - ease(2.1, 2.7, w));
    o[H.up] -= 1.3 * (1 - Math.cos(w * PI * 2.6)) * k;
  },
  /** hips one way, shoulders after them */
  twist(o, t, k) {
    o[H.turn] += 5 * sin(t * 2.1) * k;
    o[B.turn] += 6 * sin(t * 2.1 - 0.7) * k;
    o[H.left] += 1.2 * sin(t * 2.1) * k;
  },
  /** the same with loose arms that fly along */
  swing(o, t, k) {
    const s = sin(t * 3.4 - 1);
    o[H.turn] += 9 * sin(t * 3.4) * k;
    o[B.turn] += 15 * sin(t * 3.4 - 0.5) * k;
    o[C.L.fwd] -= 20 * s * k;
    o[C.R.fwd] += 20 * s * k;
    o[C.L.out] += 7 * k;
    o[C.R.out] += 7 * k;
  },
  tiptoe(o, t, k) {
    const w = t % 3.6;
    k *= ease(0, 0.35, w) * (1 - ease(1.7, 2.1, w));
    for (const F of [C.footL, C.footR]) o[F.heel] += 30 * k;
    o[H.up] += 4 * k;
    o[K.down] -= 5 * k;
  },
};
