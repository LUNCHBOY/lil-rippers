// The eight creatures of the World Tour: what their moves look like in the bowl. The same rules as in moves.js: one shape you know each of them
// by, drawn from the state for as long as it lasts, and painted behind the two Lil Rippers.
//
//   first(id, q)            the big drawing while a special begins. q: { big, fx, go, left, t }
//   lasting(M, s, n, q)     what a move leaves on somebody: bubble, shell, swarm, honey, wind
//   act(M, s, e, key)       event `act`: the moments a move lands
//   patch(M, p, c, grow)    honey, water, and the herd that runs through. true if it was one of them
import { THREE } from '../../render.js';
import { clamp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { PATCH } from '../sim/state.js';
import { K, floorAt } from './marks.js';
import { pop } from './motion.js';
import * as wild from './wild.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  N = new THREE.Vector3(),
  X = new THREE.Vector3(),
  C = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  TAU = Math.PI * 2;
/** how high over the crown, how large, and where it goes when the bowl moves again: to the side, up */
const FIRST = {
  axolotl: [0.36, 0.3, 0, 0.04],
  colibri: [0.38, 0.34, 0.34, 0.04],
  bee: [0.36, 0.28, 0.2, 0.06],
  raptor: [0.48, 0.34, 0.1, -0.26],
  sealion: [0.36, 0.3, 0, 0.06],
  pelican: [0.38, 0.34, 0.24, -0.08],
  tortoise: [0.3, 0.36, 0, -0.1],
  horse: [0.38, 0.32, -0.22, 0],
  ...wild.FIRST,
};
/** these look to the right when they are drawn */
const SIDEWAYS = { pelican: 1, horse: 1, ...wild.SIDEWAYS };
export function first(id, { big, go, left, t }) {
  if (!FIRST[id]) return void big('glint', 0.36, 0, 0.3); // somebody whose moves are not drawn yet
  const [up, size, side, rise] = FIRST[id],
    k = go * go,
    m = big(id, up + rise * k, left * side * k, size, id === 'bee' || id === 'colibri' ? 0.12 * Math.sin(t * 40) : 0);
  if (SIDEWAYS[id]) m.wide = left;
  if (id === 'bee') m.a = P.butter;
}
/** a ring of light round somebody, with a glint: a bubble */
function bubble(fx, size, c, thick = 0.075) {
  const m = fx.air.put(K.DISC).col(P.white, c.pale);
  m.p.copy(A);
  m.look(size, 0, 1 + 0.05 * Math.sin(fx.t * 7));
  m.k0 = thick;
  m.bias = 0.15;
  const g = fx.air.put(K.ARC).col(P.white);
  g.p.copy(A);
  g.look(size * 0.75, 0.75);
  g.k0 = 0.2;
  g.k1 = 0.42;
  g.bias = 0.2;
}
/** its face in the colours of its owner, behind whoever it is about */
const face = (M, cell, up, size, c) => {
  const m = M.sign(cell, A, up, size, c, 0, -0.2);
  m.a = P.white;
  m.b = c.main;
  m.e = P.ink;
};
/** somebody else has the say over it: a clock of dots round it in the colour of whoever does, and they go out one by one */
const DOTS = 10,
  most = [0, 0];
function clock(fx, s, n, left, by) {
  if (left > most[s]) most[s] = left;
  const on = Math.ceil((left / most[s]) * DOTS);
  for (let i = 0; i < on; i++) {
    const a = (i / DOTS) * TAU,
      m = fx.floor.put(K.DISC).col(by.main);
    m.p.set(n.x + Math.sin(a) * 0.31, 0.016, n.z + Math.cos(a) * 0.31);
    m.lie(0.036);
  }
}
export function lasting(M, s, n, q) {
  const fx = M.fx,
    c = fx.col[s],
    by = fx.col[1 - s];
  fx.pos(s, A);
  // the bubble: the less is left of it, the thinner and the shakier it gets
  if (q.dome > 0) bubble(fx, 0.31 + 0.02 * Math.sin(fx.t * (9 + 16 * (1 - clamp(q.domeK / 0.25)))) * (1 - clamp(q.domeK / 0.25)), c, 0.03 + 0.09 * clamp(q.domeK / 0.25));
  if (q.blub > 0) {
    const old = wild.skin(M.who(s));
    if (old && !M.intro[s]) face(M, old, 0.08, 0.3 * clamp(q.blub / 8), c);
    else if (!old) bubble(fx, 0.29 * clamp(q.blub / 8), c);
  }
  wild.around(M, s, n, q);
  if (q.life > 0)
    // two hearts go round it: it has one more life
    for (let i = 0; i < 2; i++) {
      const a = fx.t * 2.4 + i * Math.PI;
      X.copy(A).addScaledVector(fx.axes.x, Math.cos(a) * 0.25);
      X.y += 0.12 + Math.sin(a) * 0.05;
      M.sign('heart', X, 0, 0.055 * clamp(q.life / 12), c, 0, 0.1);
    }
  // its shell, behind it, large. Not while the big drawing of the same is there
  if (q.tuck > 0 && !M.intro[s]) face(M, wild.faceOf(M.who(s), 'tortoise'), 0.12, 0.33 * clamp(q.tuck / 8), c);
  const held = q.stuck > 0 && q.held ? q.stuck : q.slow;
  if (held > 0) clock(fx, s, n, held, by);
  else most[s] = 0;
  if (q.slow > 0) {
    face(M, wild.faceOf(M.who(1 - s), 'tortoise'), 0.38, 0.17, by);
    // the hands of a clock that hardly move
    const m = fx.floor.put(K.SWIRL).col(by.main, by.deep);
    m.p.set(n.x, 0.012, n.z);
    m.lie(0.32 * clamp(q.slow / 14), fx.t * 0.5);
    m.k0 = 2;
    m.k1 = 0.3;
  }
  if (q.honey > 0) {
    const m = fx.floor.put(K.SPLAT).col(P.butter, P.orange, P.white);
    m.p.set(n.x, 0.012, n.z);
    m.lie(0.24);
    m.sd = 0.62;
  }
  if (q.swarm > 0)
    for (let i = 0; i < 5; i++) {
      const a = fx.t * 5 + (i * TAU) / 5;
      X.set(n.x + Math.cos(a) * 0.27, A.y + 0.12 + 0.05 * Math.sin(fx.t * 9 + i * 2), n.z + Math.sin(a) * 0.27);
      const m = M.sign('bee', X, 0, 0.07 * clamp(q.swarm / 14), by, 0.2 * Math.sin(fx.t * 30 + i), 0.1);
      m.a = P.butter;
      m.e = P.ink;
    }
  if (q.wind > 0) {
    // long strokes that blow it away from whoever flaps
    fx.between(N, 1 - s);
    for (let i = 0; i < 4; i++) {
      const k = (fx.t * 2.2 + i * 0.25) % 1,
        side = (i - 1.5) * 0.17;
      B.set(n.x - N.z * side + N.x * (k - 0.75) * 0.7, A.y + 0.03, n.z + N.x * side + N.z * (k - 0.75) * 0.7);
      C.copy(B).addScaledVector(N, 0.3);
      const m = fx.air.put(K.STROKE).col(P.white, by.pale);
      m.span(B, C, 0.026 * Math.sin(k * Math.PI), fx.eye);
      m.k0 = 0.4;
      m.k1 = 1;
      m.sd = i * 0.21;
    }
  }
  // in a bill, or up on a nose
  if (q.stuck > 0 && q.held === 1) face(M, wild.faceOf(M.who(1 - s), 'pelican'), 0.06, 0.32, by);
  else if (q.stuck > 0 && q.held === 2) face(M, 'sealion', -0.26, 0.24, by);
}
/** while it is in the air its shadow says where it is */
export function flight(M, n, q, c) {
  if (q.ground) return;
  const fx = M.fx,
    m = fx.floor.put(K.DISC).col(P.ink);
  m.p.set(n.x, 0.012, n.z);
  m.lie(0.2);
  const r = fx.floor.put(K.DISC).col(c.main);
  r.p.set(n.x, 0.014, n.z);
  r.lie(0.4);
  r.k0 = 0.12;
  r.k1 = 6;
  r.sd = fx.t * 0.4;
}
/** [star, ring, how hard the camera feels it]. In metres. What happens again and again is only a small star */
const ACT = {
  blub: [0.34, 0.5, 0.01],
  soak: [0, 0.4, 0],
  pop: [0.4, 0.62, 0.02],
  warp: [0.24, 0.42, 0],
  secondlife: [0.4, 0.8, 0.03],
  peck: [0.13, 0, 0],
  sting: [0.12, 0, 0],
  off: [0.3, 0.4, 0.02],
  stomp: [0, 0.62, 0.04],
  bark: [0, 1, 0.012],
  gust: [0, 0.9, 0],
  toss: [0.16, 0.3, 0.008],
  bat: [0.42, 0.6, 0.04],
  spit: [0.3, 0.45, 0.02],
  splash: [0.4, 1.3, 0.05],
  tuck: [0.3, 0.4, 0.015],
  kick: [0.44, 0.5, 0.04],
  herd: [0, 0, 0.02],
};
export function act(M, s, e, key) {
  if (wild.act(M, s, e, key)) return;
  const q = ACT[e.id];
  if (!q) return;
  const fx = M.fx,
    [star, ring, push] = q,
    c = fx.col[s],
    wet = e.id === 'splash',
    x = e.x ?? fx.now[s].x,
    z = e.z ?? fx.now[s].z;
  A.set(x, fx.now[s].y + 0.1, z);
  if (star) fx.hits.star(A, star, wet ? P.sky : c.main, c.pale, P.white, star > 0.2 ? 9 : 6, 0.42, star > 0.2 ? 0.22 : 0.13, key, s); // prettier-ignore
  if (ring) fx.hits.ring(x, z, ring, wet ? P.white : c.main, key, s, 0.32, 0.12);
  if (push) fx.kick(N.set(e.nx || 0, e.id === 'stomp' || wet ? -1 : 0, e.nz || 0), push, push * 8, push * 0.4);
  if (e.id === 'stomp' || wet || e.id === 'herd') fx.sound.land(fx.pan(A), 1);
  // what the bubble took is told too, and that it is gone
  if (e.id === 'soak' || e.id === 'pop') {
    if (e.hp >= 1 || e.id === 'pop') fx.numbers.say(s, e.id === 'pop' ? 'Pop!' : `Blocked ${Math.round(e.hp)}`, key, 0.045);
    if (e.id === 'pop') fx.sound.take(0.9, fx.pan(A))?.sample('puffer', 1, 1.5);
  } else if (e.id === 'warp') fx.sound.take(0.7, fx.pan(A))?.sample('whoosh', 0.7, 1.5);
  if (e.id === 'stomp') {
    const m = fx.floor.spawn(K.SHAPE, 0.34, key, s).col(P.ink, P.ink, P.ink);
    m.cell = 'raptor';
    m.p.set(x, 0.014, z);
    m.lie(0.24, Math.atan2(e.nx || 0, e.nz || 1));
  } else if (wet || e.id === 'secondlife')
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3,
        m = fx.air.spawn(K.SHAPE, 0.34, key, s).col(P.white, wet ? P.sky : c.main, P.white);
      m.cell = wet ? 'drop' : 'heart';
      m.p.copy(A).addScaledVector(fx.axes.x, Math.cos(a) * 0.36).addScaledVector(UP, 0.12 + Math.abs(Math.sin(a)) * 0.24); // prettier-ignore
      m.look(0.08);
      m.x0 = 0.08;
      m.wait = i * 0.015;
      m.bias = 0.2;
      m.move = pop;
    }
  if (e.id === 'secondlife' || e.id === 'bat') fx.crowd(0.8);
}
export function patch(M, p, c, grow) {
  const fx = M.fx;
  if (wild.patch(M, p, c, grow)) return true;
  if (p.kind === PATCH.HONEY) {
    const m = fx.floor.put(K.SPLAT).col(P.butter, P.orange, P.white);
    m.p.set(p.x, 0.008, p.z);
    m.lie(p.r * 1.15);
    m.grow = grow;
    m.sd = 0.62;
  } else if (p.kind === PATCH.WATER) {
    const m = fx.floor.put(K.DISC).col(P.sky);
    m.p.set(p.x, 0.008, p.z);
    m.lie(p.r * grow);
    // two waves run outwards on it
    for (let i = 0; i < 2; i++) {
      const k = (fx.t * 0.5 + i * 0.5) % 1,
        w = fx.floor.put(K.DISC).col(P.white);
      w.p.set(p.x, 0.012, p.z);
      w.lie(p.r * 0.92 * grow * (0.2 + 0.8 * k));
      w.k0 = 0.05 * (1 - k) + 0.012;
    }
  } else if (p.kind === PATCH.HERD) {
    const hop = Math.abs(Math.sin(fx.t * 13 + p.x * 3 + p.z * 5));
    N.set(p.ex, 0, p.ez);
    B.set(p.x, floorAt(p.x, p.z) + 0.15 + 0.06 * hop, p.z);
    const m = fx.air.put(K.SHAPE).col(P.white, c.main, P.ink);
    m.cell = 'horse';
    m.p.copy(B);
    m.look(0.19 * grow, 0.12 - 0.24 * hop);
    m.wide = N.dot(fx.axes.x) < 0 ? -1 : 1;
    m.bias = 0.05;
    const h = fx.floor.put(K.DISC).col(P.ink);
    h.p.set(p.x, 0.01, p.z);
    h.lie(0.11 * grow);
  } else return false;
  return true;
}
