// Everything people can do, as short clips for the two meters: anim-jank.mjs (what jerks and slides) and anim-anatomy.mjs (what no joint can do).
//
//   for (const q of clips) { const p = q.make(); each tick: q.each?.(p, t, DT); if (!q.o.own && !p.rides?.what) step(p, DT); }
//
// `clips` is what anim-jank always measured. `more` is the rest: every emote, act, cheer, throw and way of getting about, on a tall body, a small
// one, a wide one and the baby. `every` is each single person on their feet: all their resting poses, both ways round, and what people do standing.
import { person, walker, big, watcher, Doing, EMOTES, PEOPLE, DOINGS, SEATS } from './anim-puppet.mjs'; // prettier-ignore
import { mixPose } from '../game/js/anim/pose.js';
import { SIGNATURES, USUAL, SMALL } from '../game/js/anim/signatures.js';
import { Physics } from '../game/js/physics.js';
import { BTN } from '../game/js/sim/input.js';
const { Body } = await import('../game/js/rip/roam/body.js');
const { min, max, abs, sin, cos, PI, atan2 } = Math,
  DT = 1 / 60;
// ---- everything there is ---------------------------------------------------------------------------------------------------
export const clips = [],
  more = [],
  every = [];
let list = clips;
const clip = (name, file, secs, make, each, o = {}) => list.push({ name, file, secs, make, each, o });
const FOLK = 'rip/folk/acts.js';
for (const [act, id, secs, seat, leans] of [
  ['idle', 'p10', 8], ['lean', 'p03', 8, 0, 1], ['nodlean', 'p12', 5, 0, 1], ['peer', 'p04', 9], ['read', 'p13', 7], ['watch', 'p09', 8], ['cheer', 'n7', 8], ['hide', 'p11', 6.5], ['practise', 'p02', 5.2], ['stretch', 'p05', 12], ['groove', 'p02', 4.7], ['coach', 'p06', 6], ['trick', 'p13', 5], ['chat', 'p01', 9.2], ['eat', 'p04', 3.4], ['warm', 'p03', 7], ['wave', 'p08', 1.9], ['joy', 'p11', 3], ['bravo', 'p09', 3], // prettier-ignore
  ['sit', 'p06', 8, 0.42], ['sit', 'p03', 8, 0.42], ['doze', 'p08', 11, 0.42], ['nod', 'p12', 5, 0.42], ['draw', 'p01', 7, 0.42], ['eatsit', 'p04', 3.4, 0.42], ['slurp', 'p12', 3.6, 0.6], ['mind', 'p10', 9, 0.42], ['mind', 'p02', 9, 0.42], ['play', 'p03', 11, 0.5], ['cane', 'n2', 8, 0.4], ['sit', 'p07', 5, 0.42], ['sit', 'n1', 5, 0.42], // prettier-ignore
  ['sweep', 'n4', 14], ['water', 'n5', 7], ['fry', 'n3', 10], ['cook', 'n5', 4], ['tidy', 'n1', 7], ['mend', 'n6', 8, 0.3], ['keep', 'n1', 8], // prettier-ignore
  ['cat', 'p07', 5], ['stroke', 'p05', 2.9], ['babble', 'p14', 3], ['reach', 'p14', 5], ['floor', 'p07', 5, 0.03, 1], ['plop', 'p14', 6, 0.02, 1], // prettier-ignore
])
  clip(`${act} ${id}`, FOLK, secs, () => {
    const p = person(id);
    p.act(act, { t: 0, seat: seat || 0, left: 9, first: true });
    return p;
  }, null, { seat: seat > 0.1 ? seat : 0, leans }); // prettier-ignore
// rides, games, the work of the new places (rip/folk/doings.js): a grown body, a broad one, a child, and one that is left-handed
const LEFT = PEOPLE.find((p) => p.hand === 'left')?.id || 'p04';
for (const act of Object.keys(DOINGS))
  for (const id of new Set(['p01', 'p06', 'p07', LEFT])) {
    // work at a table is for the grown up
    if (id === 'p07' && ['lantern', 'potter', 'plane', 'scale'].includes(act)) continue;
    const [seat, back] = SEATS[act] || [0, 0.42],
      leans = act === 'surf' || act === 'slide' || act === 'sledge';
    clip(`${act} ${id}`, 'rip/folk/doings.js', 9, () => {
      const p = person(id);
      p.act(act, { t: 0, seat, back, left: 99 });
      return p;
    }, null, { seat: seat > 0.1 ? seat : 0, leans }); // prettier-ignore
  }
// the player's own body on something that moves, turns and tips: on, along, and off again
for (const [act, id] of [['row', 'p01'], ['surf', 'p07'], ['paddle', 'p06'], ['sledge', LEFT], ['basket', 'p01']])
  clip(`riding ${act} ${id}`, 'rip/folk/doing.js', 7, () => walker(id), (p, t) => {
    const s = p.s,
      d = (p.rides ||= new Doing({}, { actor: p.actor, root: p.root }));
    if (t < 0.5 || t > 6) return void (d.stop(), (s.y = 0));
    if (!d.what) d.start(act, { with: {} });
    const u = t - 0.5;
    s.yaw = 0.6 * u;
    s.x = 4 * (1 - cos(0.6 * u));
    s.z = 4 * sin(0.6 * u);
    s.y = 0.1 * sin(u * 2) * max(0, min(1, 5.2 - u)) * (act === 'surf' ? 1 : 0.4);
    d.update(DT, act === 'surf' ? { ...s, roll: 0.2 * sin(u) * max(0, min(1, 5.2 - u)), pitch: 0.12 * sin(u * 1.7) * max(0, min(1, 5.2 - u)) } : s);
  }, { leans: 1, rides: 1 }); // prettier-ignore
// from one thing to the next, and back
for (const [id, x, y, sx, sy] of [['p06', null, 'sit', 0, 0.42], ['p06', 'sit', null, 0.42, 0], ['p03', 'idle', 'lean'], ['n4', 'keep', 'sweep'], ['n4', 'sweep', 'chat'], ['p07', 'idle', 'cat'], ['p08', 'doze', 'sit', 0.42, 0.42], ['p02', 'watch', 'joy'], ['p04', 'joy', 'idle'], ['p10', 'peer', 'wave'], ['p02', 'practise', 'groove'], ['n5', 'water', 'chat']]) // prettier-ignore
  clip(`${x || 'stand'} > ${y || 'stand'} ${id}`, 'rip/folk/person.js', 4, () => person(id), (p, t) => {
    const s = t < 2;
    p.act(s ? x : y, { t: s ? t : t - 2, seat: (s ? sx : sy) || 0, left: s ? 2 - t : 9, first: true });
  }, { seat: sx || sy || 0, sits: (t) => (sx && sy ? 1 : sx ? t < 1.9 : t > 3.6), leans: y === 'lean' || !!(sx || sy) }); // prettier-ignore
for (const p of PEOPLE) clip(`standing ${p.id}`, 'anim/ + rip/roam/rest.js', 9, () => walker(p.id));
// on their way
const go = (name, id, secs, f, o = {}) => clip(`${name} ${id}`, 'anim/going, feet, gait', secs, () => walker(id), f, { goes: 1, ...o }); // prettier-ignore
/** speed v towards way, the body turning after it as roam does */
const move = (p, dt, v, way, quick = 14) => {
  const s = p.s,
    k = 1 - Math.exp(-quick * dt);
  s.vx += (sin(way) * v - s.vx) * k;
  s.vz += (cos(way) * v - s.vz) * k;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  const d = atan2(sin(way - s.yaw), cos(way - s.yaw));
  s.yaw += d * (1 - Math.exp(-11 * dt));
};
for (const id of ['p04', 'p07', 'p09', 'p14']) {
  for (const v of [1.2, 2.6, 5, 7]) if (id === 'p04' || v === 1.2 || v === 5) go(`straight ${v} m/s`, id, 3, (p, t, dt) => move(p, dt, v, 0)); // prettier-ignore
  go('start and stop', id, 5, (p, t, dt) => move(p, dt, t % 2.5 > 0.5 && t % 2.5 < 1.6 ? 5 : 0, 0));
  go('run and turn round', id, 4, (p, t, dt) => move(p, dt, 5, floor(t / 1.3) % 2 ? PI : 0));
  go('run a corner', id, 4, (p, t, dt) => move(p, dt, 5, (floor(t / 1) * PI) / 2));
  go('walk and turn round', id, 4, (p, t, dt) => move(p, dt, 1.3, floor(t / 1.3) % 2 ? PI : 0));
  go('turn on the spot', id, 5, (p, t, dt) => {
    const w = floor(t / 1.2) * 1.7,
      d = atan2(sin(w - p.s.yaw), cos(w - p.s.yaw));
    p.s.yaw += Math.sign(d) * min(abs(d), 5 * dt);
  });
}
// feelings
for (const n of ['pump', 'big', 'bail', 'clap', 'wave', 'comeon', 'shrug', 'point', 'bow', 'groove'])
  for (const id of ['p04', 'p07'])
    clip(`emote ${n} ${id}`, 'anim/poses.js', 3.2, () => walker(id), (p, t) => {
      if (t > 0.5 && !p.did) p.actor.an.emote(n, EMOTES[n].clip.end), (p.did = 1);
    }); // prettier-ignore
// at the bowl
const ME = { x: 0, y: 0, z: 0 },
  THEM = { x: 0, y: 0, z: 0 },
  spin = (t) => {
    ME.x = 0.5 * sin(t * 2.3);
    ME.z = 0.5 * cos(t * 1.7);
    THEM.x = -0.4 * sin(t * 1.9 + 1);
    THEM.z = 0.45 * cos(t * 2.1 + 2);
  };
for (const id of ['p01', 'p02', 'p05', 'p07', 'p11', 'n3'])
  clip(`battle ${id}`, 'rip/stage/people.js', 9, () => big(id), (p, t, dt) => {
    spin(t);
    p.pull(t > 1 && t < 2.2 ? (t - 1) / 1.1 : t < 1 ? 0 : 1);
    if (t > 2.3 && !p.did) p.rip(), (p.did = 1);
    if (t > 4 && p.did < 2) p.hit(0.8), (p.did = 2);
    if (t > 5 && p.did < 3) p.hurt(0.9), (p.did = 3);
    if (t > 6 && p.did < 4) p.near(), (p.did = 4);
    if (t > 7 && p.did < 5) p.lock(true), (p.did = 5);
    p.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
for (const p of PEOPLE.slice(0, 13)) {
  for (const w of ['joy', 'sorry']) clip(`${w} ${p.id}`, 'rip/stage/cheers.js', 6, () => big(p.id), (q, t, dt) => {
    if (t > 0.6 && !q.did) q[w](), (q.did = 1);
    q.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
}
for (const [id, low] of [['p03', 0], ['p08', 0], ['p12', 1], ['p10', 2], ['n8', 0]])
  clip(`watching ${id}${['', ' squatting', ' kneeling'][low]}`, 'rip/stage/people.js', 8, () => watcher(id, low), (p, t, dt) => {
    spin(t);
    if (t > 2 && !p.did) p.gasp(1), (p.did = 1);
    if (t > 3.2 && p.did < 2) p.flinch(1), (p.did = 2);
    if (t > 4.4 && p.did < 3) p.happy(1), (p.did = 3);
    if (t > 5.8 && p.did < 4) p.leap(), (p.did = 4);
    p.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
function floor(x) {
  return Math.floor(x);
}
// ---- the rest, for anim-anatomy.mjs ------------------------------------------------------------------------------------------
list = more;
const BODIES = ['p15', 'p07', 'p09', 'p14'], // tall, small, wide, the baby
  FEEL = Object.keys(EMOTES).filter((n) => !n.startsWith('rip')); // (whoever stands at the bowl brings one of their own)
for (const n of FEEL)
  for (const id of BODIES)
    clip(`feel ${n} ${id}`, 'anim/poses.js', n === 'pump' || n === 'big' || n === 'bail' ? 3.2 : 2.4, () => walker(id), (p, t) => {
      if (t > 0.3 && !p.did) p.actor.an.emote(n, EMOTES[n].clip.loop ? 1.7 : EMOTES[n].clip.end), (p.did = 1);
    }); // prettier-ignore
for (const [act, secs] of [['wave', 12], ['joy', 3], ['cheer', 12], ['watch', 12], ['stretch', 9], ['groove', 2.5], ['practise', 5.2], ['trick', 5], ['coach', 6], ['bravo', 3.5], ['chat', 14], ['idle', 16], ['keep', 14], ['peer', 12], ['hide', 6.5]]) // prettier-ignore
  for (const id of BODIES) {
    if (id === 'p14' && !['joy', 'groove'].includes(act)) continue;
    clip(`act ${act} ${id}`, FOLK, secs, () => {
      const p = person(id);
      p.act(act, { t: 0, seat: 0, left: 99, first: true });
      return p;
    }); // prettier-ignore
  }
for (const p of PEOPLE.slice(13))
  for (const w of ['joy', 'sorry']) clip(`${w} ${p.id}`, 'rip/stage/cheers.js', 5, () => big(p.id), (q, t, dt) => {
    if (t > 0.3 && !q.did) q[w](), (q.did = 1);
    q.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
for (const id of ['p14', 'p09', 'p15', 'p13'])
  clip(`battle ${id}`, 'rip/stage/people.js', 9, () => big(id), clips.find((q) => q.name === 'battle p01').each, { own: 1 });
for (const id of BODIES) clip(`watching ${id}`, 'rip/stage/people.js', 8, () => watcher(id, 0), clips.find((q) => q.name === 'watching p03').each, { own: 1 }); // prettier-ignore
// throws and the way everybody has their own: [the pose it waits in, held for a while, and then the throw]
for (const [n, g] of [...Object.entries(SIGNATURES), ...Object.entries(USUAL), ['small', SMALL]])
  clip(`throw ${n} ${n === 'small' ? 'p07' : 'p04'}`, 'anim/signatures.js', 1.9 + g.end, () => walker(n === 'small' ? 'p07' : 'p04'), (p, t) => {
    EMOTES['throw ' + n] ||= { clip: { end: 9, sample: (o, u) => (u < 1.3 ? mixPose(o, g.easy || g.hold, g.hold, min(1, u / 0.8)) : g.go.sample(o, u - 1.37)) }, face: 'neutral' }; // prettier-ignore
    if (t > 0.2 && !p.did) p.actor.an.emote('throw ' + n, 9), (p.did = 1);
  }); // prettier-ignore
// getting about in a yard of their own, by the game's own body: a run at something, and what they do there
const wall = (z0, z1, h, x = 6, y = 0) => ({ t: 'box', c: [0, y + (h - y) / 2, (z0 + z1) / 2], h: [x, (h - y) / 2, abs(z1 - z0) / 2], r: [0, 0, 0], s: 'floor' }), // prettier-ignore
  yard = (col) => {
    const place = { name: 'yard', surf: { floor: { label: 'yard', mat: 'stone', floor: 'stone' } }, col: [wall(-60, 60, 0, 60, -1), ...col], more: [], dyn: [], holds: [], spawn: { x: 0, z: 0 }, low: -2 }; // prettier-ignore
    return { place, phys: new Physics(place, []), scene: { add() {}, remove() {} }, R: {} };
  },
  side = { t: 'box', c: [1.05, 2, 8], h: [0.4, 2, 7], r: [0, 0, 0], s: 'floor' },
  on = { mz: 1, b: BTN.SPRINT },
  J = (o, a, b, t) => (t >= a && t < b ? { ...o, b: (o.b || 0) | BTN.JUMP } : o),
  YARD = {
    'low wall': [[wall(5, 5.3, 0.9)], (t) => J(on, 0.62, 0.8, t)],
    crate: [[wall(5, 12, 1.2)], (t) => J(on, 0.55, 0.8, t)],
    'high edge': [[wall(5, 12, 2.3)], (t) => J(on, 0.5, 0.9, t)],
    'hang and up': [[wall(5, 12, 2.9)], (t) => J(t < 2 ? on : { mz: 1 }, t < 2 ? 0.5 : 2.4, t < 2 ? 0.95 : 2.8, t)],
    // onto a bench with a wall behind it, and up and down there for want of anything to hold on to
    'up at a wall': [[wall(3, 12, 0.86), wall(3.6, 12, 3.5)], (t) => J({ mz: t < 1.6 ? 1 : 0 }, 0.3, 0.7, t < 1.2 ? t : ((t - 1.2) % 0.9) + 0.2)],
    'along the wall': [[side], (t) => J(t < 0.25 ? { mz: 1, b: BTN.SPRINT } : { mz: 1, mx: -0.35, b: BTN.SPRINT }, 0.55, 1.6, t)],
    'jump on the spot': [[], (t) => J({}, 0.2, 0.4, t % 1.2)],
    'running jump': [[], (t) => J(on, 0.7, 1, t)],
    slide: [[], (t) => (t > 0.8 && t < 1.5 ? { mz: 1, b: BTN.SPRINT | BTN.SLIDE } : on)],
    'off a roof': [[wall(3, -3, 3.4)], () => on, 3.4],
    'run and back': [[], (t) => ({ mz: floor(t / 0.9) % 2 ? -1 : 1, b: BTN.SPRINT })],
    'jog and back': [[], (t) => ({ mz: floor(t / 0.9) % 2 ? -1 : 1 })],
    'walk and back': [[], (t) => ({ mz: floor(t / 0.9) % 2 ? -0.3 : 0.3 })],
    'round corners': [[], (t) => [{ mz: 1 }, { mx: 1 }, { mz: -1 }, { mx: -1 }][floor(t / 0.6) % 4]],
  };
for (const [n, [col, f, y = 0]] of Object.entries(YARD))
  for (const id of /wall$|edge|jump|hang/.test(n) ? [...BODIES, 'p01', 'p13', 'p18'] : BODIES)
    clip(`move ${n} ${id}`, 'anim/animator.js', 3.6, () => {
      const b = new Body(yard(col), PEOPLE.find((p) => p.id === id));
      b.put(0, y, 0, 0);
      return b;
    }, (b, t, dt) => b.step(dt, { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ...f(t) }), { own: 1, goes: 1 }); // prettier-ignore
// ---- each single person ----------------------------------------------------------------------------------------------------
list = every;
for (const { id } of PEOPLE) {
  clip(`rests ${id}`, 'rip/roam/rest.js', 18, () => walker(id), (p, t) => {
    const n = Math.floor(t / 2.2),
      r = p.actor.an.about;
    if (!r) return;
    if (n !== p.did) r.go(((p.did = n) >> 1) % 4, n & 1);
    r.long = 99; // no other one meanwhile
  }); // prettier-ignore
  // before every battle: the launcher out over the edge, the wind-up, the cord pulled, and a while of the fight
  clip(`launch ${id}`, 'rip/stage/people.js', 9, () => big(id), (p, t, dt) => {
    spin(t);
    p.pull(t > 1 && t < 2.2 ? (t - 1) / 1.1 : t < 1 ? 0 : 1);
    if (t > 2.3 && !p.did) p.rip(), (p.did = 1);
    p.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
  if (id !== 'p14')
    clip(`stands ${id}`, FOLK, 42, () => person(id), (p, t) => {
      const n = min(6, Math.floor(t / 6));
      p.act(['idle', 'keep', 'watch', 'peer', 'chat', 'cheer', 'wave'][n], { t: t - n * 6, seat: 0, left: 9, first: true });
    }); // prettier-ignore
}
