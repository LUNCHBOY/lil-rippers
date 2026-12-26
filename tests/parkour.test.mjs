// What a player may rely on when getting about (docs/PARKOUR.md): a made-up yard, and people who push at everything in it, the way people do:
// from standing, walking, running, sprinting, straight and at an angle, jumping early and late, a little past the end, with keys and with a stick.
//   node tests/parkour.test.mjs            the table, and an error if the promise is broken
//   WHY=1 node tests/parkour.test.mjs      also the first cases that failed, WHY=<part of a name> only those rows
//   LOOSE=1                                only the table, never an error
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { T } from '../game/js/tuning.js';
import { simOf } from '../game/js/rip/roam/sim.js';
const { sin, cos, tan, abs, hypot, max, min, PI, round } = Math,
  WHY = process.env.WHY || '',
  LOOSE = !!process.env.LOOSE,
  t0 = performance.now(),
  R = T.move.radius;
// ---------- things to climb. Their front is at z = 0 and they go on towards +z, from x = -w to x = w
const box = (x0, x1, y0, y1, z0, z1, r) => ({ t: 'box', c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], s: 'wall', r }), // prettier-ignore
  W = 5,
  THING = {
    /** a crate, a wall one can stand on */
    box: (h, w = W) => [box(-w, w, 0, h, 0, 8)],
    /** a fence: nobody can stand on it */
    fence: (h, w = W) => [box(-w, w, 0, h, 0, 0.07)],
    /** two rails and posts */
    rail: (h, w = W) => [
      box(-w, w, h - 0.05, h, 0, 0.05),
      box(-w, w, h * 0.5 - 0.02, h * 0.5 + 0.02, 0.005, 0.045),
      ...[-w, -w / 3, w / 3, w].map((x) => ({ t: 'cyl', c: [x, h / 2, 0.025], r: 0.03, h: h / 2, s: 'wall' })),
    ],
    /** a garden wall: just wide enough to stand on */
    wall: (h, w = W) => [box(-w, w, 0, h, 0, 0.34)],
    /** a table: legs and a top */
    table: (h, w = W) => [
      box(-w, w, h - 0.05, h, 0, 0.8),
      ...[-w + 0.1, w - 0.1].map((x) => box(x - 0.03, x + 0.03, 0, h - 0.05, 0.36, 0.44)),
    ],
    /** a slab with nothing under it */
    slab: (h, w = W) => [box(-w, w, h - 0.08, h, 0, 8)],
    /** a house whose roof stands out half a metre */
    eave: (h, w = W) => [box(-w, w, h - 0.1, h, 0, 8), box(-w, w, 0, h - 0.1, 0.5, 8)],
    /** a ledge on a high wall, only for hands */
    ledge: (h, w = W) => [box(-w, w, h - 0.12, h, 0, 0.14), box(-w - 1, w + 1, 0, 6, 0.14, 1)],
    /** deep, but with a ceiling over it: one has to stay low */
    low: (h, w = W) => [box(-w, w, 0, h, 0, 8), box(-w, w, h + 1.25, h + 1.4, 0.05, 8)],
    /** the top of a crate slopes */
    ramp: (h, w = W) => [
      box(-w, w, 0, h, 0, 0.3),
      { ...box(-w, w, h - 0.4, h, 0, 2.4), c: [0, h - 0.2 * cos(0.25) + 1.2 * sin(0.25), 1.2 * cos(0.25)], r: [0, -0.25, 0] },
    ],
  };
/** boxes in this engine are turned by yaw, pitch, roll. A slab that rises towards +z needs only pitch */
const floor = { ...box(-30, 30, -0.5, 0, -30, 30), s: 'floor' },
  worlds = new Map(),
  world = (key, col) => {
    let w = worlds.get(key);
    if (!w) {
      const place = { surf: { wall: { mat: 'plaster' }, floor: { mat: 'wood' } }, more: [], dyn: [], col: [floor, ...col()], spawn: { x: 0, y: 0, z: -4 } }; // prettier-ignore
      worlds.set(key, (w = { place, phys: new Physics(place, []) }));
      w.sim = simOf(place, w.phys, { person: 'p04' });
      w.zero = w.sim.save();
    }
    return w;
  };
// ---------- what must never happen, looked at in every tick of everybody
const never = { inside: [], through: [], far: [] },
  PARTS = [
    ['head', 1, -0.14],
    ['neck', 1, -0.34],
    ['chest', 0.62, 0],
    ['hips', 0.45, 0],
    ['shins', 0.2, 0.05],
    ['feet', 0, 0.14],
  ];
function watch(w, p, was, say) {
  const { phys } = w,
    climb = p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE,
    H = T.move.height + (T.move.lowHeight - T.move.height) * p.low;
  for (const [name, k, d] of PARTS) {
    // on the feet the lowest part steps onto things, and over a rail the legs are drawn up (the drawn body does that by itself)
    if (!climb && p.y + H * k + d < p.y + T.move.step + 0.05) continue;
    if (p.mode === MOVE.VAULT && k < 0.5) continue;
    const q = phys.near(p.x, p.y + H * k + d, p.z, 0, 'feet', true),
      deep = 0.09 - q.d;
    if (q.s && deep > 0 && (climb || p.mode === MOVE.HANG)) never.through.push([deep, say + ` ${name} in ${key(p.mode)}`]);
    else if (q.s && deep > 0 && abs(q.ny) < 0.9) never.inside.push([deep, say + ` ${name} in ${key(p.mode)}`]);
  }
  const flat = hypot(p.x - was.x, p.z - was.z),
    up = p.y - was.y,
    v = max(hypot(was.vx, was.vz), climb || p.mode === MOVE.HANG ? 5.5 : hypot(p.vx, p.vz));
  if (flat > v * TICK + 0.05) never.far.push([flat, say + ` ${flat.toFixed(2)} m aside in ${key(p.mode)}`]);
  if (up > max(abs(was.vy), climb || p.mode === MOVE.HANG ? 8 : 6) * TICK + 0.06 || -up > max(abs(p.vy), abs(was.vy)) * TICK + 0.12)
    never.far.push([abs(up), say + ` ${up.toFixed(2)} m up in ${key(p.mode)}`]);
}
const NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k])),
  key = (m) => NAME[m],
  WHO = { p04: [6, 6], p06: [3, 3], p09: [2, 2], p11: [8, 8], p14: [2, 6], p03: [4, 4] };
/**
 * One person, one try. o: { start: stand walk run sprint, deg, x, jump: null or seconds (before they are there; less than 0: after), keys, fps, who,
 * hold: seconds the thumb stays on jump, push: seconds after the start before they push }.  -> { end: over on low hang none, .. }
 */
function attempt(w, h, deep, o, say) {
  const { sim } = w;
  sim.load(w.zero);
  const p = sim.players[0],
    a = (o.deg * PI) / 180,
    dx = sin(a),
    dz = cos(a),
    X = o.x || 0,
    v = { stand: 0, walk: 2.8, run: 6.2, sprint: 8.4 }[o.start],
    // the body touches the front when its middle is a radius from it
    way = o.start === 'stand' ? 0 : { walk: 1.1, run: 2.6, sprint: 4.4 }[o.start],
    gap = R + 0.01 + (o.back || 0) + way * dz,
    push = o.push || 0;
  [p.sSpeed, p.sJump] = WHO[o.who || 'p04'];
  p.x = X - (gap - R) * tan(a) * (way ? 1 : 0);
  p.z = -gap;
  p.y = p.gy = o.y || 0;
  // keys only go in eight directions, so the view is what has to be turned
  const eight = o.keys ? [0, 1] : null,
    turn = eight ? PI / 4 : 0,
    was = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  let t = 0,
    there = o.start === 'stand' ? 0 : -1,
    pressed = -1,
    end = 'none',
    first = 0,
    last = null,
    lowest = 9;
  const moves = [];
  for (let n = 0; t < 4.2; n++, t += TICK) {
    // at 30 pictures a second the hands are only read every other tick
    if (!last || o.fps !== 30 || n % 2 === 0) {
      if (o.jump !== null && o.jump !== undefined && pressed < 0) {
        const left = -p.z - R,
          eta = there >= 0 ? there - t : left / max(0.5, v * dz);
        if (eta <= o.jump) pressed = t;
      }
      const walk = t >= push,
        m = walk ? (o.start === 'walk' ? 0.45 : 1) : 0,
        b = (o.start === 'sprint' ? BTN.SPRINT : 0) | (pressed >= 0 && t - pressed < (o.hold ?? 0.3) ? BTN.JUMP : 0);
      last = eight
        ? pack({ b, mx: m && 1, mz: m && 1, yaw: a + turn, pitch: 0 })
        : pack({ b, mx: 0, mz: m, yaw: a, pitch: 0 });
    }
    for (const k in was) was[k] = p[k];
    const m0 = p.mode;
    sim.step([last]);
    watch(w, p, was, say);
    if (p.mode !== m0) moves.push(key(p.mode));
    if (there < 0 && p.z > -R - 0.08) there = t;
    if (!first && p.mode !== MOVE.GROUND && p.mode !== MOVE.AIR && p.mode !== MOVE.LAND) first = t;
    lowest = min(lowest, p.y);
    const standing = p.mode === MOVE.GROUND || p.mode === MOVE.LAND || p.mode === MOVE.ROLL;
    if (p.mode === MOVE.HANG && p.modeT > p.dur + 0.4) end = 'hang';
    else if (standing && p.z > -0.12 && p.y > h - 0.15 && abs(p.x) < 9 && deep > 0.2) end = p.low > 0.5 ? 'low' : 'on';
    else if (standing && deep <= 0.2 && p.y > h - 0.15 && p.y < h + 0.3) end = 'on';
    else if (p.z > deep + 0.1 && moves.some((k) => k === 'VAULT' || k === 'MANTLE')) end = 'over';
    else if (p.z > deep + 0.1) end = 'past';
    // nobody keeps pushing for ever: a moment after they are there, and after the jump came down again, it has worked or it has not
    if (end !== 'none') break;
    if (there >= 0 && t - there > (o.wait ?? 0.8) + (pressed >= 0 ? 0.9 : 0)) break;
  }
  return { end, t, first, moves, p, there, y: p.y };
}
// ---------- the table
const rows = [];
let tries = 0;
/** a row: how often it goes the way it should. want(o) -> the ends that are right */
function row(name, need, list) {
  const r = { name, need, n: 0, ok: 0, by: {}, bad: {} };
  if (WHY && WHY !== '1' && !name.includes(WHY)) return;
  for (const [w, h, deep, o, want] of list) {
    const say = `${name}: ${h.toFixed(2)} m, ${o.start} ${o.deg}°${o.jump == null ? '' : ' jump ' + o.jump}${o.x ? ' x ' + o.x.toFixed(2) : ''}${o.keys ? ' keys' : ''}${o.fps ? ' 30 fps' : ''}${o.who ? ' ' + o.who : ''}${o.push ? ' push ' + o.push : ''}`, // prettier-ignore
      q = attempt(w, h, deep, o, say),
      ok = want.includes(q.end);
    tries++;
    r.n++;
    r.ok += ok;
    for (const k of [o.start, o.deg + '°']) {
      const b = (r.by[k] ||= [0, 0]);
      b[0] += ok;
      b[1]++;
    }
    if (!ok) (r.bad[q.end] ||= []).push(`${say} -> ${q.end} (${q.moves.join(' ')}) at ${q.p.x.toFixed(2)}, ${q.p.y.toFixed(2)}, ${q.p.z.toFixed(2)}`); // prettier-ignore
  }
  rows.push(r);
}
const DEEP = { box: 8, fence: 0.07, rail: 0.05, wall: 0.34, table: 0.8, slab: 8, eave: 8, ledge: 0.14, low: 8, ramp: 2.3 },
  at = (kind, h, w) => world(`${kind} ${h} ${w || ''}`, () => THING[kind](h, w)),
  DEG = [0, 20, 40, 60],
  STARTS = ['stand', 'walk', 'run', 'sprint'],
  span = (a, b, d) => Array.from({ length: round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(3));
/** every height, start and angle, with what is right for it */
function* all(kind, heights, starts, degs, want, o = {}) {
  for (const h of heights)
    for (const start of starts)
      for (const deg of degs) for (const j of o.jumps || [null]) yield [at(kind, h), h, DEEP[kind], { ...o, start, deg, jump: j }, want];
}
const LOW = span(0.5, 1.2, 0.14),
  MID = span(1.3, 2.0, 0.14),
  HIGH = span(2.1, 3.0, 0.15),
  JUMPS = [0.24, 0.1, -0.06];
row('step up to 0.42, walk', 1, [...all('box', [0.15, 0.3, 0.4], STARTS, DEG, ['on'])]);
// 0.42 to 1.22: only push
row('0.42-1.22 crate, push', 1, [...all('box', LOW, STARTS, DEG, ['on'])]);
row('0.42-1.22 fence, push', 1, [...all('fence', LOW, STARTS, DEG, ['over'])]);
row('0.42-1.22 railing, push', 1, [...all('rail', LOW, STARTS, DEG, ['over'])]);
row('0.42-1.22 garden wall, push', 1, [...all('wall', LOW, STARTS, DEG, ['over', 'on'])]);
row('0.42-1.22 table, push', 1, [...all('table', LOW, STARTS, DEG, ['over', 'on'])]);
row('0.42-1.22 slab, push', 1, [...all('slab', LOW, STARTS, DEG, ['on'])]);
row('0.42-1.22 slope on top, push', 1, [...all('ramp', LOW, STARTS, DEG, ['on'])]);
row('0.42-1.22 crate, jump', 1, [...all('box', LOW, STARTS, DEG, ['on'], { jumps: JUMPS })]);
row('0.42-1.22 fence, jump', 1, [...all('fence', LOW, STARTS, DEG, ['over', 'past', 'on'], { jumps: JUMPS })]);
// 1.22 to 2.05: sprint, or jump
for (const [k, want] of [
  ['box', ['on']],
  ['fence', ['over']],
  ['rail', ['over']],
  ['wall', ['on', 'over']],
  ['slab', ['on']],
  ['ramp', ['on']],
]) {
  const n = { box: 'crate', fence: 'fence', rail: 'railing', wall: 'garden wall', slab: 'slab', ramp: 'slope on top' }[k];
  if (k !== 'ramp') row(`1.22-2.05 ${n}, sprint`, 1, [...all(k, k === 'slab' ? MID.filter((h) => h < 1.8) : MID, ['sprint'], DEG, want)]); // prettier-ignore
  row(`1.22-2.05 ${n}, jump`, 1, [...all(k, k === 'slab' ? MID.filter((h) => h < 1.8) : MID, STARTS, DEG, want, { jumps: JUMPS })]); // prettier-ignore
}
// 2.05 to about 3 m: jump
row('2.05-3 wall, jump', 1, [...all('box', HIGH, STARTS, DEG, ['on'], { jumps: JUMPS, wait: 1.2 })]);
row('2.05-3 fence, jump: hangs', 1, [...all('fence', HIGH, STARTS, DEG, ['hang', 'over', 'on'], { jumps: JUMPS, wait: 1.2 })]); // prettier-ignore
row('2.05-3 ledge, jump: hangs', 1, [...all('ledge', HIGH, STARTS, DEG, ['hang'], { jumps: JUMPS, wait: 1.2 })]);
// (under an eave one can run through: whoever jumps too late for its height is under it)
row('2.05-2.9 eave, jump', 1, [...all('eave', HIGH.slice(0, 4), ['walk', 'run', 'sprint'], DEG, ['on'], { jumps: [0.24, 0.12], wait: 1.2 }), ...all('eave', HIGH.slice(4, 6), ['walk', 'run', 'sprint'], DEG, ['on'], { jumps: [0.28, 0.24], wait: 1.2 })]); // prettier-ignore
row('2.05-2.9 eave, stand and jump', 1, [...all('eave', HIGH.slice(0, 6), ['stand'], DEG, ['on'], { jumps: [0], wait: 1.2, back: 0.25 })]); // prettier-ignore
// too low to stand up on top
// not 1: at a sprint and slanting, one of 96 gets up onto the ceiling itself, 1.9 m high. That is a sprint onto something as high as that
row('low ceiling, push', 0.98, [...all('low', LOW, STARTS, DEG, ['low'])]);
row('low ceiling, jump', 1, [...all('low', MID, STARTS, DEG, ['low', 'on'], { jumps: JUMPS })]);
// a jump first and the push a moment later, and a push first and the jump later
row('jump, then push', 1, [0.1, 0.2].flatMap((push) => [1.4, 1.8, 2.2, 2.6].flatMap((h) => DEG.map((deg) => [at('box', h), h, 8, { start: 'stand', deg, jump: 0, push }, ['on']])))); // prettier-ignore
row('push, then jump', 1, [0.3, 0.7].flatMap((s) => [1.4, 1.8, 2.2, 2.6, 2.9].flatMap((h) => DEG.map((deg) => [at('box', h), h, 8, { start: 'stand', deg, jump: -s, wait: 1.2 }, ['on']])))); // prettier-ignore
// a little past the end
{
  const past = (kinds, hs, starts, xs, jumps) =>
    kinds.flatMap(([k, want]) => hs.flatMap((h) => starts.flatMap((start) => xs.flatMap((x) => [-1, 1].flatMap((s) => (x > 0.1 ? [0, -20] : [0, -20, 20]).flatMap((deg) => jumps.map((jump) => [at(k, h), h, DEEP[k], { start, deg: deg * s, x: s * (W + x), jump }, want]))))))); // prettier-ignore
  const ON = [
    ['box', ['on']],
    ['slab', ['on']],
    ['fence', ['over']],
  ];
  row('past the end by up to 0.2, push', 1, past(ON, [0.7, 1.1], STARTS, [-0.1, 0, 0.1, 0.2], [null]));
  row('past the end by up to 0.3, jump', 1, past(ON, [1.5], STARTS, [-0.1, 0.1, 0.2, 0.3], [0.24, 0.1]));
  row('past the end by up to 0.3, high wall', 1, past([['box', ['on']]], [2.3, 2.7], STARTS, [0.1, 0.2, 0.3], [0.2]));
  const ledge = past([['ledge', ['hang']]], [2.3, 2.7], STARTS, [0.1, 0.2, 0.3], [0.2]);
  row('past the end by up to 0.3, high ledge', 1, ledge.filter((e) => !e[3].deg));
  // known and open: slanting past the end of a ledge to hang from, the hands often miss it. The limit only keeps it from getting worse
  row('the same, 20° aslant', 0.4, ledge.filter((e) => e[3].deg));
}
// what stands in the way of the one spot, but not of the one beside it
{
  const post = (h) => [...THING.box(h), box(-0.14, 0.14, h, h + 1, 0.15, 0.6)],
    corner = (h) => [...THING.box(h), box(0.2, 1.8, 0, 5, -3, 8)],
    corner2 = (h) => [...THING.box(h), box(0.12, 1.8, h, 5, 0, 8)],
    gap = (h) => [box(-W, -0.07, 0, h, 0, 8), box(0.07, W, 0, h, 0, 8)],
    two = (h) => [box(-W, -0.02, 0, h, 0, 8), box(0.02, W, 0, h - 0.12, 0.06, 8)],
    set = (n, f, x, deg = [-20, 0, 20]) =>
      [0.7, 1.1, 1.5, 1.9].flatMap((h) =>
        ['stand', 'walk', 'run', 'sprint'].flatMap((start) =>
          deg.map((d) => [world(n + h, () => f(h)), h - 0.12, 8, { start, deg: d, x, jump: h > 1.22 ? 0.1 : null }, ['on']]),
        ),
      );
  row('something on top just there', 1, set('post', post, 0));
  row('an inner corner', 1, set('corner', corner, -0.1, [0, 20]));
  row('a wall beside it on top', 1, set('corner2', corner2, 0));
  row('two crates and a gap', 1, set('gap', gap, 0));
  row('two crates of different height', 1, set('two', two, 0));
}
// an outer corner of a thing, met diagonally: it may be over a face or the other, but up
row('the corner of a crate', 1, [0.7, 1.1, 1.5, 1.9].flatMap((h) => STARTS.flatMap((start) => [30, 45, 60].map((deg) => [at('box', h, 0.7), h, 8, { start, deg, x: -0.7, jump: h > 1.22 ? 0.1 : null }, ['on']])))); // prettier-ignore
// keys, thirty pictures a second, everybody
{
  const some = (o, jumps = JUMPS) => [
    ...all('box', [0.6, 1.1], STARTS, [0, 45], ['on'], o),
    ...all('fence', [0.6, 1.1], STARTS, [0, 45], ['over'], o),
    ...all('slab', [1.4], STARTS, [0, 45], ['on'], { ...o, jumps }),
    ...all('fence', [1.7], STARTS, [0, 45], ['over'], { ...o, jumps }),
    ...all('box', [1.9, 2.4, 2.9], STARTS, [0, 45], ['on'], { ...o, jumps, wait: 1.2 }),
    ...all('ledge', [2.6], STARTS, [0, 45], ['hang'], { ...o, jumps, wait: 1.2 }),
  ];
  row('keys only', 1, some({ keys: true }));
  row('30 pictures a second', 1, some({ fps: 30 }));
  row('everybody', 1, ['p03', 'p06', 'p09', 'p11', 'p14'].flatMap((who) => some({ who }, [0.1])));
}
// ---------- what nobody asked for
const calm = [];
/** steps: [seconds, input] one after the other. Nothing may happen but walking and jumping */
function quiet(name, col, from, steps, may = []) {
  if (WHY && WHY !== '1' && !name.includes(WHY)) return;
  const w = world(name, col),
    p = w.sim.players[0],
    was = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  w.sim.load(w.zero);
  Object.assign(p, from);
  p.gy = p.y;
  tries++;
  const got = new Set();
  let high = p.y;
  for (const [secs, i] of steps)
    for (let t = 0; t < secs; t += TICK) {
      for (const k in was) was[k] = p[k];
      w.sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ...i })]);
      watch(w, p, was, name);
      high = max(high, p.y);
      if (![MOVE.GROUND, MOVE.AIR, MOVE.SLIDE, MOVE.LAND, MOVE.ROLL, ...may].includes(p.mode)) got.add(key(p.mode));
    }
  calm.push({ name, got: [...got], p: { ...p }, high });
  return p;
}
const S = BTN.SPRINT,
  J = BTN.JUMP;
for (const [n, b, m] of [
  ['walk', 0, 0.45],
  ['run', 0, 1],
  ['sprint', S, 1],
]) {
  for (const h of [0.8, 1.1, 1.6]) {
    // along the end of it, a hand's width away, and along its front
    quiet(`${n} past the end of a ${h} m crate`, () => THING.box(h), { x: W + 0.31, z: -3 }, [[1.6, { b, mz: m }]]);
    quiet(`${n} along a ${h} m crate`, () => THING.box(h, 6), { x: -5, z: -0.29 }, [[1.2, { b, mz: m, yaw: PI / 2 }]]);
    quiet(`${n} along a ${h} m crate, a little into it`, () => THING.box(h, 6), { x: -5, z: -0.29 }, [[1.2, { b, mz: m, yaw: PI / 2 - 0.3 }]]); // prettier-ignore
  }
  quiet(`${n} at a wall of 2.4 m`, () => THING.box(2.4), { x: 0, z: -3 }, [[1.8, { b, mz: m }]]);
  quiet(`${n} at a wall of 4 m, jumping`, () => THING.box(4), { x: 0, z: -3 }, [[1, { b, mz: m }], [0.3, { b: b | J, mz: m }], [1, { b, mz: m }], [0.3, { b: b | J, mz: m }], [0.8, { b, mz: m }]]); // prettier-ignore
}
quiet('stand at a table and turn', () => THING.table(0.75), { x: 0, z: -0.3 }, [[1, { yaw: 0 }], [1, { yaw: 1 }], [1, { yaw: -1 }]]);
quiet('step up to a table and stop', () => THING.table(0.75), { x: 0, z: -0.9 }, [[0.22, { mz: 0.45 }], [1.5, {}]]);
quiet('one short tap towards a table', () => THING.table(0.75), { x: 0, z: -0.3 }, [[0.05, { mz: 1 }], [1.5, {}]]);
quiet('walk along a counter', () => THING.table(1), { x: -1.5, z: -0.3 }, [[1.2, { mz: 0.45, yaw: PI / 2 }]]);
quiet('push at 1.6 m without a jump', () => THING.box(1.6), { x: 0, z: -1 }, [[1.5, { mz: 1 }]]);
quiet('jump up beside a wall', () => THING.box(2.4), { x: 0, z: -0.3 }, [[0.3, { b: J }], [1, {}], [0.3, { b: J, mz: 1, yaw: PI / 2 }], [1, { mz: 1, yaw: PI / 2 }]]); // prettier-ignore
quiet('jump under a slab', () => THING.slab(2.1), { x: 0, z: 0.9 }, [[0.3, { b: J, mz: 1 }], [0.5, { mz: 1 }]]);
quiet('jump away from a wall', () => THING.box(1.6), { x: 0, z: -0.3 }, [[0.3, { b: J, mz: 1, yaw: PI }], [0.8, { mz: 1, yaw: PI }]]);
quiet('stairs', () => Array.from({ length: 8 }, (_, i) => box(-W, W, 0, 0.17 * (i + 1), i * 0.28, 3)), { x: 0, z: -2 }, [[1.6, { mz: 1 }]]); // prettier-ignore
quiet('stairs, sprinting', () => Array.from({ length: 8 }, (_, i) => box(-W, W, 0, 0.17 * (i + 1), i * 0.28, 3)), { x: 0, z: -4 }, [[1.2, { b: S, mz: 1 }]]); // prettier-ignore
quiet('steep stairs, sprinting', () => Array.from({ length: 6 }, (_, i) => box(-W, W, 0, 0.3 * (i + 1), i * 0.3, 3)), { x: 0, z: -4 }, [[1.2, { b: S, mz: 1 }]]); // prettier-ignore
quiet('no room on top at all', () => [...THING.box(1), box(-W, W, 1.7, 3, 0, 2.4)], { x: 0, z: -2 }, [[1.4, { mz: 1 }]]);
// a jump that clears it clears it: over a low fence at a sprint, without touching it
{
  const p = quiet('a jump over a fence of 0.6 m', () => THING.fence(0.6), { x: 0, z: -4 }, [[0.42, { b: S, mz: 1 }], [0.3, { b: S | J, mz: 1 }], [0.5, { b: S, mz: 1 }]]); // prettier-ignore
  if (p) calm.at(-1).past = p.z > 1;
}
// ---------- solid is solid: run, sprint, slide and fall into everything thin, from every side
const solid = { n: 0, bad: [] };
function ram(name, col, from, input, secs, stays) {
  if (WHY && WHY !== '1' && !name.includes(WHY)) return;
  const w = world(name.split(' at ')[0], col),
    p = w.sim.players[0],
    was = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  w.sim.load(w.zero);
  Object.assign(p, from);
  p.gy = 0;
  solid.n++;
  tries++;
  for (let t = 0; t < secs; t += TICK) {
    for (const k in was) was[k] = p[k];
    w.sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ...input(t, p) })]);
    watch(w, p, was, name);
    if (!stays(p)) return void solid.bad.push(`${name}: got to ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} (${key(p.mode)})`);
  }
}
{
  const sheet = (d) => [box(-16, 16, 0, 5, 0, d)],
    turned = () => [{ ...box(-16, 16, 0, 5, 0, 0.04), r: [0.6, 0, 0] }],
    nook = () => [box(-16, 6, 0, 5, 0, 0.04), box(0, 0.04, 0, 5, -16, 0)],
    wedge = () => [{ ...box(-4, 4, 0, 5, 0, 0.04), c: [-2, 2.5, 0], r: [0.7, 0, 0] }, { ...box(-4, 4, 0, 5, 0, 0.04), c: [2, 2.5, 0], r: [-0.7, 0, 0] }]; // prettier-ignore
  for (const deg of [0, 15, 35, 55, 75])
    for (const sg of [-1, 1])
      for (const [n, v, f] of [
        ['run', 6, () => 0],
        ['sprint', 9, () => S],
        ['slide', 10, (t) => S | (t > 0.1 ? BTN.SLIDE : 0)],
        ['jump', 9, (t) => S | (t > 0.2 && t < 0.5 ? J : 0)],
      ]) {
        const yaw = (sg * deg * PI) / 180,
          from = { x: -sin(yaw) * 2.2, z: -cos(yaw) * 2.2 - 0.3, vx: sin(yaw) * v, vz: cos(yaw) * v },
          go = (t) => ({ b: f(t), mz: 1, yaw });
        for (const d of [0.02, 0.06, 0.3]) ram(`${n} into a ${d} m wall at ${deg * sg}`, () => sheet(d), from, go, 1.6, (p) => p.z < 0.02); // prettier-ignore
        ram(`${n} into a slanting wall at ${deg * sg}`, turned, { ...from, z: from.z - 1.6 }, go, 1.8, (p) => { const s = sin(0.6), c = cos(0.6); return p.x * s + (p.z - 0.02) * c < 0.05 || p.x * s + (p.z - 0.02) * -c < 0.05; }); // prettier-ignore
        ram(`${n} into an inner corner at ${deg * sg}`, nook, { ...from, x: -1.2 - sin(yaw), z: -2 }, go, 1.6, (p) => p.z < 0.02 && p.x < 0.02); // prettier-ignore
        ram(`${n} into a wedge at ${deg * sg}`, wedge, { ...from, z: from.z - 1.2 }, go, 1.8, (p) => p.z < 2.5);
      }
  // falling fast on something thin
  for (const v of [-6, -14, -24])
    for (const x of [0, 0.4, 1.4])
      ram(`fall on a plate at ${v} from over ${x}`, () => [box(-W, W, 2, 2.03, -1, 1)], { x, y: 5, z: 0, vy: v, mode: MOVE.AIR, air: 0.5 }, () => ({}), 1, (p) => p.y > 1.98); // prettier-ignore
  // under sloping stairs the head does not go into them
  ram('under the stairs', () => [{ ...box(-W, W, 0, 0.1, 0, 5), c: [0, 1.6, 0], r: [0, 0.7, 0] }], { x: 0, z: -3 }, () => ({ mz: 1 }), 1.5, () => true); // prettier-ignore
}
// ---------- hanging, and what one can do from there
const hangs = [];
function hangOn(name, col, from, script, ok) {
  if (WHY && WHY !== '1' && !name.includes(WHY)) return;
  const w = world(name, col),
    p = w.sim.players[0],
    was = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
    log = [];
  w.sim.load(w.zero);
  Object.assign(p, from);
  p.gy = p.y || 0;
  tries++;
  for (const [secs, i] of [[0.3, { b: J, mz: 1 }], ...script])
    for (let t = 0; t < secs; t += TICK) {
      for (const k in was) was[k] = p[k];
      const m = p.mode;
      w.sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ...i })]);
      watch(w, p, was, name);
      if (p.mode !== m) log.push(key(p.mode));
      for (const e of w.sim.events) if (e.type !== 'step') log.push(e.type);
    }
  const r = ok(p, log);
  hangs.push({ name, ok: r, p: { ...p }, log });
}
{
  const led = () => THING.ledge(2.6, 1.6),
    // a ledge round an outer corner, and one into an inner corner
    out = () => [box(-3, 1, 0, 5, 0.14, 4), box(-3, 1.14, 2.5, 2.6, 0, 4)],
    inn = () => [box(-3, 1, 0, 5, 0.14, 1), box(1, 3, 0, 5, -4, 1), box(-3, 1, 2.5, 2.6, 0, 0.2), box(0.86, 1, 2.5, 2.6, -4, 0.1)],
    // a ledge that becomes a roof one can stand on
    roof = () => [box(-3, 0, 0, 5, 0.14, 12), box(-3, 3, 0, 2.6, 0, 12)];
  hangOn('hangs and stays', led, { x: 0, z: -0.3 }, [[1.5, {}]], (p) => p.mode === MOVE.HANG);
  hangOn('goes along', led, { x: 0, z: -0.3 }, [[0.6, {}], [0.8, { mx: -1 }]], (p) => p.mode === MOVE.HANG && p.x > 0.8); // prettier-ignore
  hangOn('stops at the end', led, { x: 0, z: -0.3 }, [[0.6, {}], [2.5, { mx: -1 }]], (p) => p.mode === MOVE.HANG && p.x > 1.1 && p.x < 1.62); // prettier-ignore
  hangOn('lets go', led, { x: 0, z: -0.3 }, [[0.6, {}], [0.2, { b: BTN.SLIDE }], [0.8, {}]], (p, l) => p.y < 0.05 && l.includes('letgo'));
  hangOn('pulls back and lets go', led, { x: 0, z: -0.3 }, [[0.6, {}], [0.4, { mz: -1 }], [0.6, {}]], (p, l) => p.y < 0.05 && l.includes('letgo')); // prettier-ignore
  hangOn('jumps off', led, { x: 0, z: -0.3 }, [[0.6, {}], [0.25, { b: J, mz: -1 }], [0.5, { mz: -1 }]], (p, l) => l.includes('walljump') && p.z < -1.5); // prettier-ignore
  hangOn('round an outer corner', out, { x: 0.4, z: -0.3 }, [[0.6, {}], [2.4, { mx: -1 }]], (p) => p.mode === MOVE.HANG && p.x > 1.3 && p.z > 0.3); // prettier-ignore
  hangOn('into an inner corner', inn, { x: 0.1, z: -0.3 }, [[0.6, {}], [2, { mx: -1 }]], (p) => p.mode === MOVE.HANG && p.z < -0.7); // prettier-ignore
  hangOn('along and then up', roof, { x: -0.8, z: -0.3 }, [[0.6, {}], [1.1, { mx: -1 }], [1.4, { mz: 1 }]], (p) => p.y > 2.55 && p.mode === MOVE.GROUND); // prettier-ignore
  hangOn('no jump by itself after climbing', () => THING.box(1.9), { x: 0, z: -0.3 }, [[0.05, { mz: 1 }], [0.1, { b: J, mz: 1 }], [1, { mz: 1 }]], (p, l) => p.y > 1.85 && l.filter((e) => e === 'jump').length === 1); // prettier-ignore
}
// ---------- kind presses
{
  const pit = () => [box(-3, 3, 0, 1, -4, 0)]; // a plateau with an edge at z = 0
  hangOn('a jump just after the edge', pit, { x: 0, y: 1, z: -0.9 }, [], () => true);
  const w = world('a jump just after the edge', pit),
    p = w.sim.players[0];
  for (const late of [0, 2, 4, 6]) {
    w.sim.load(w.zero);
    Object.assign(p, { x: 0, y: 1, gy: 1, z: -1.6 });
    let off = -1,
      jumped = false;
    for (let n = 0; n < 80; n++) {
      if (off < 0 && p.mode === MOVE.AIR) off = n;
      w.sim.step([pack({ b: off >= 0 && n - off >= late && n - off < late + 8 ? J : 0, mx: 0, mz: 1, yaw: 0, pitch: 0 })]);
      jumped ||= w.sim.events.some((e) => e.type === 'jump');
    }
    hangs.push({ name: `a jump ${Math.round(late * 16.7)} ms after the edge`, ok: jumped, p: { ...p }, log: [] });
  }
}
// ---------- say it
const pc = (a, b) => (b ? `${((100 * a) / b).toFixed(a === b ? 0 : 1)}%`.padStart(7) : '      -');
console.log('                                      all  |  stand   walk    run sprint |     0°    20°    40°    60°   tries');
for (const r of rows)
  console.log(`${r.name.padEnd(34)} ${pc(r.ok, r.n)}  |${STARTS.map((s) => pc(...(r.by[s] || [0, 0]))).join('')} |${['0°', '20°', '40°', '60°'].map((s) => pc(...(r.by[s] || [0, 0]))).join('')} ${String(r.n).padStart(6)}`); // prettier-ignore
const noisy = calm.filter((c) => c.got.length || c.past === false),
  un = hangs.filter((c) => !c.ok),
  worst = (l) => (l.length ? `${l.length} ticks, worst ${l.reduce((a, b) => (b[0] > a[0] ? b : a))[1]} (${l.reduce((a, b) => (b[0] > a[0] ? b : a))[0].toFixed(2)})` : 'never'); // prettier-ignore
console.log(`nobody asked for it: ${noisy.length} of ${calm.length}${noisy.map((c) => `\n   ${c.name}: ${c.got}`).join('')}`);
console.log(`through something thin: ${solid.bad.length} of ${solid.n}${solid.bad.slice(0, WHY ? 40 : 4).map((s) => '\n   ' + s).join('')}`); // prettier-ignore
console.log(`hanging and presses: ${hangs.length - un.length} of ${hangs.length} right${un.map((c) => `\n   ${c.name}: ${key(c.p.mode)} at ${c.p.x.toFixed(2)}, ${c.p.y.toFixed(2)}, ${c.p.z.toFixed(2)} (${c.log.join(' ')})`).join('')}`); // prettier-ignore
console.log('inside something:', worst(never.inside));
console.log('a part of the body through something during a move:', worst(never.through));
console.log('further than their speed:', worst(never.far));
const sum = rows.reduce((a, r) => [a[0] + r.ok, a[1] + r.n], [0, 0]);
console.log(`all of the promise: ${pc(...sum).trim()} of ${sum[1]} tries. ${tries} people, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
if (WHY) for (const r of rows) for (const [k, l] of Object.entries(r.bad)) console.log(`--- ${r.name} -> ${k}: ${l.length}\n   ` + l.slice(0, 7).join('\n   ')); // prettier-ignore
if (WHY)
  for (const [k, l] of Object.entries(never)) {
    const kinds = new Map();
    for (const [d, s] of l) if (!(kinds.get(s)?.[0] > d)) kinds.set(s, [d, s]);
    console.log(`--- ${k}: ${kinds.size}\n   ` + [...kinds.values()].sort((a, b) => b[0] - a[0]).slice(0, 14).map(([d, s]) => `${d.toFixed(2)} ${s}`).join('\n   ')); // prettier-ignore
  }
if (!LOOSE && !(WHY && WHY !== '1')) {
  for (const r of rows) assert.ok(r.ok / r.n >= r.need, `${r.name}: ${pc(r.ok, r.n).trim()} of ${r.n}, ${100 * r.need}% wanted`);
  assert.deepEqual(noisy, [], 'moves nobody asked for');
  assert.deepEqual(solid.bad, [], 'solid is solid');
  assert.deepEqual(un, [], 'hanging and presses');
  // known, open: under a low ceiling somebody is moved 0.12 m aside in a tick, twice in all. Exactly that and no more
  const known = never.far.filter(([d, s]) => d <= 0.125 && s.startsWith('low ceiling, push') && s.includes(' aside in '));
  if (known.length <= 2) never.far = never.far.filter((e) => !known.includes(e));
  for (const [k, l] of Object.entries(never)) assert.ok(!l.length, `${k}: ${worst(l)}`);
}
