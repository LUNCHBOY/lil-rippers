// The creature of a core on its own feet, 0.3 m tall: for the strips that cut in, the bench and the shop.
//
//   const c = creature(R, 'cat', { paint });  scene.add(c.root);  c.update(dt)  each picture. paint.topper: it wears it here too
//   c.act('idle' | 'happy' | 'angry' | 'attack')      it goes there with a swing and stays, until told something else
//   c.act('celebrate')         its own dance, a clean loop of 4 s    c.pop(from)   out of the toy at from (a point in the world), over
//                              head and heels to c.root.position, and into the dance
//   c.face(name)               only the face, over any pose: idle happy angry attack smug wide. c.face() gives it back
//   c.settle()     there at once, for a picture       c.look(x, y)   -1..1
//   c.root faces +z, its feet at 0,0,0                c.skin.u.uFlash as on a Lil Ripper    c.dispose()
import { THREE } from '../../render.js';
import { Soup, T } from './geo.js';
import { HEADS } from './heads.js';
import { BODIES } from './bodies.js';
import { FACTORY } from './colours.js';
import { toGeometry, withTop, CAPPED } from './build.js';
import { TOPS } from './toppers.js';
import { Skin } from './skin.js';
import { KEYS, N, I, POSE, EYES, SHUT, POP, arms } from './poses.js';
import { OWN, DANCE } from './dances.js';
import { browOf } from './ink.js';
const { sin, cos, abs, max, min, exp, PI } = Math,
  kept = new Map(),
  FINE = 0.095;
function shapes(id, hat = false) {
  const key = id + hat;
  if (kept.has(key)) return kept.get(key);
  const B = BODIES[id],
    o = {},
    make = (k, f, crease = 45) => {
      const s = new Soup();
      s.hat = hat;
      s.push(T().scale(B.size));
      f(s);
      s.pop();
      o[k] = toGeometry(s.finish(crease));
    };
  make('head', (s) => (HEADS[id] || HEADS.cat).draw(s, FINE, true), 50);
  for (const k of ['body', 'arm', 'fore', 'leg', 'tail', 'wing', 'mouth'])
    if (B[k]) make(k, (s) => B[k](s, FINE * 0.8));
  kept.set(key, o);
  return o;
}
// ---------------------------------------------------------------- poses
const table = {};
const poseOf = (id, name) =>
  (table[id + name] ||= Float32Array.from(KEYS, (k) => ({ ...POSE[name], ...OWN[id]?.[name] })[k] || 0));

export function creature(R, id = 'cat', o = {}) {
  id = BODIES[id] ? id : 'cat';
  const B = BODIES[id],
    G = shapes(id, !!TOPS[o.paint?.topper] && CAPPED.has(id)),
    U = B.size,
    skin = new Skin(o.paint || FACTORY.core[id], id),
    root = new THREE.Group(),
    all = new THREE.Group(),
    group = (parent, at = [0, 0, 0], flip = 1) => {
      const g = new THREE.Group(),
        m = new THREE.Group(); // the mirror stays outside the turning, so both sides turn by the same numbers
      m.scale.x = flip;
      m.add(g);
      g.position.set(at[0] * U, at[1] * U, at[2] * U);
      parent.add(m);
      return g;
    },
    mesh = (parent, k) => {
      if (!G[k]) return null;
      const m = new THREE.Mesh(G[k], skin.fur(HEADS[id]));
      m.castShadow = true;
      parent.add(m);
      return m;
    };
  root.add(all);
  const trunk = mesh(all, 'body'),
    head = group(all, [B.head[0], B.head[1] - 0.5, B.head[2]]), // it nods from the neck
    face = group(head, [0, 0.5, 0]),
    side = (e) => {
      const arm = B.arm && group(all, B.armAt, e),
        fore = B.fore && group(arm, B.foreAt),
        leg = B.leg && group(all, B.legAt, e),
        wing = B.wing && group(all, B.wingAt, e);
      if (arm) mesh(arm, 'arm');
      if (fore) mesh(fore, 'fore');
      if (leg) mesh(leg, 'leg');
      if (wing) mesh(wing, 'wing');
      return { arm, fore, leg, wing };
    },
    L = side(1),
    Q = side(-1),
    tail = B.tail && group(all, B.tailAt),
    mouth = group(face, B.mouthAt);
  const top = mesh(face, 'head');
  top.geometry = withTop(top.geometry, id, o.paint?.topper, T().scale(U), 'feet');
  if (tail) mesh(tail, 'tail');
  mesh(mouth, 'mouth');
  const u = skin.u,
    H = HEADS[id] || HEADS.cat,
    now = Float32Array.from(poseOf(id, 'idle')),
    vel = new Float32Array(N),
    eye = [H.rest[0], H.rest[1], 0, 1, 1],
    gaze = [0, 0, 0, 0],
    want = new Float32Array(N), // the pose a dance asks for just now
    now2 = { yaw: 0, flip: 0, roll: 0, up: 0, aside: 0, squash: 0, face: '', aside1: 0, squash1: 0 },
    from = new THREE.Vector3();
  u.uPupil.value.set(...H.pupil);
  u.uBelly.value = 0;
  let name = 'idle',
    to = poseOf(id, name),
    t = Math.random() * 7,
    since = 9,
    air = 0, // left of the jump out of the toy
    thud = 0,
    thudv = 0,
    worn = ''; // a face somebody asked for
  const me = {
    root,
    skin,
    id,
    head: face,
    act(n) {
      if (n === 'celebrate') {
        name = n;
        to = want;
        since = 0;
        return me;
      }
      name = POSE[n] ? n : 'idle';
      to = poseOf(id, name);
      since = 0;
      // a wind-up: everything first goes a little the other way
      if (name === 'attack') for (let i = 0; i < N; i++) vel[i] -= i === I.mouth ? 0 : (to[i] - now[i]) * 9;
      if (name === 'happy') vel[I.up] += 2.5;
      return me;
    },
    pop(at) {
      root.updateWorldMatrix(true, false);
      if (at) root.worldToLocal(from.set(at.x || 0, at.y || 0, at.z || 0));
      else from.set(0, 0, 0);
      me.act('celebrate');
      air = POP;
      me.update(0);
      return me;
    },
    face(n = '') {
      worn = EYES[n] ? n : '';
      return me;
    },
    look(x = 0, y = 0) {
      gaze[2] = x;
      gaze[3] = y;
      return me;
    },
    settle() {
      now.set(to);
      vel.fill(0);
      since = 0;
      for (let i = 0; i < 5; i++)
        eye[i] = (EYES[worn || name] || EYES.happy)[i] + (i < 2 && (worn || name) !== 'happy' ? H.rest[i] : 0);
      me.update(0);
      return me;
    },
    update(dt) {
      dt = min(dt, 0.05);
      t += dt;
      since += dt;
      const party = name === 'celebrate',
        o = now2;
      if (party) {
        want.fill(0);
        o.yaw = o.flip = o.roll = o.up = o.aside = o.squash = 0;
        o.face = 'happy';
        if (air > 0) {
          arms(want, 1, -0.2, 2.2, 0, 0.2);
          arms(want, -1, -0.2, 2.2, 0, 0.2);
          want[I.mouth] = 1;
          want[I.wing] = 0.9;
          since = 0;
        } else if (since < 0.35) {
          // down, arms wide: ta-dah
          arms(want, 1, -0.2, 1.75, 0, 0.35);
          arms(want, -1, -0.2, 1.75, 0, 0.35);
          want[I.mouth] = 1;
        } else DANCE[id]((((since - 0.35) % 4) / 4) * 8, want, o);
      }
      const k = party ? 520 : name === 'attack' ? 260 : 150,
        d = party ? 34 : name === 'attack' ? 20 : 15;
      for (let s = 0; s < 2; s++)
        for (let i = 0; i < N; i++) {
          vel[i] += ((to[i] - now[i]) * k - vel[i] * d) * dt * 0.5;
          now[i] += vel[i] * dt * 0.5;
        }
      const p = now,
        happy = name === 'happy' ? 1 : 0,
        angry = name === 'angry' ? 1 : 0,
        breath = sin(t * 2.4),
        hop = happy * abs(sin(t * 7.5)),
        shiver = angry * sin(t * 46) * 0.012 * (0.5 + 0.5 * sin(t * 2.2)),
        drift = B.float ? B.float + sin(t * 1.7) * 0.07 : 0,
        slow = name === 'idle' && !B.hum,
        flap = B.wing ? sin(t * (slow ? 3 : 26)) * (slow ? 0.1 : 0.34) : 0,
        // some never stop: wings that are arms hum too
        hum = B.hum && !B.wing ? sin(t * 38) * B.hum : 0,
        fat = 1 + p[I.fat] + (B.float ? breath * 0.012 : 0),
        sq = happy * (0.05 - hop * 0.09);
      all.position.set(shiver * U * 3, (p[I.up] + hop * 0.32 + drift) * U, p[I.ahead] * U);
      all.rotation.set(
        p[I.lean],
        p[I.twist] + shiver,
        p[I.roll] * (1 + 0.5 * sin(t * 1.2)) + happy * sin(t * 7.5) * 0.07,
      );
      let wide = sq;
      if (party || thud || thudv) {
        // over the soft pose the hard part of the dance: turns, jumps, steps, squash
        if (air > 0) {
          air = max(0, air - dt);
          if (!air) thudv = 7;
        }
        const q = 1 - air / POP,
          e = 1 - exp(-dt * 16),
          arc = air > 0 ? 4 * q * (1 - q) * 0.34 : 0;
        o.aside1 += ((party ? o.aside : 0) - o.aside1) * e;
        o.squash1 += ((party ? o.squash : 0) - o.squash1) * (1 - exp(-dt * 30));
        thudv += (-thud * 420 - thudv * 18) * dt;
        thud += thudv * dt;
        if (!party && abs(thud) + abs(thudv) + abs(o.aside1) < 1e-3) thud = thudv = o.aside1 = 0;
        wide = sq + o.squash1 + thud;
        if (party) {
          all.position.y += o.up * U + arc;
          all.position.x += o.aside1 * U;
          if (air > 0) {
            all.position.x += from.x * (1 - q);
            all.position.y += from.y * (1 - q);
            all.position.z += from.z * (1 - q);
          }
          all.rotation.y += o.yaw;
          // a somersault goes round its middle, not round its feet
          const turn = air > 0 ? q * q * (3 - 2 * q) * PI * 2 : o.flip,
            mid = B.head[1] * 0.6 * U;
          all.rotation.x += turn;
          all.position.y += mid * (1 - cos(turn));
          all.position.z -= mid * sin(turn);
          all.rotation.z += o.roll;
          all.position.y += mid * (1 - cos(o.roll));
          all.position.x += mid * sin(o.roll);
        }
      }
      const grow = party && air > 0 ? 0.45 + 0.55 * min(1, (1 - air / POP) * 1.6) : 1;
      all.scale.set(fat * (1 + wide) * grow, fat * (1 - wide) * grow, fat * (1 + wide) * grow);
      if (trunk) trunk.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.018);
      head.position.y = (B.head[1] - 0.5 + breath * 0.014) * U;
      head.rotation.set(
        p[I.nod] + breath * 0.012,
        p[I.turn] * (0.7 + 0.5 * sin(t * 0.6)) + gaze[0] * 0.5,
        p[I.tip] + happy * sin(t * 7.5 + 0.6) * 0.09,
      );
      // jaws that are never still: the whole face goes round a little
      if (B.chew)
        face.position.set(
          name === 'idle' ? sin(t * 6) * 0.035 * U : 0,
          (0.5 + (name === 'idle' ? cos(t * 6) * 0.018 : 0)) * U,
          0,
        );
      limbs(L, p, I.aLx, p[I.legL] - p[I.lean], p[I.wing] * -0.35 + flap, breath, happy * sin(t * 15) * 0.22 + hum);
      limbs(Q, p, I.aRx, p[I.legR] - p[I.lean], p[I.wing] * -0.35 + flap, breath, happy * sin(t * 15 + 1) * 0.22 + hum);
      if (tail) {
        const w = angry ? 11 : happy ? 14 : 2.1;
        tail.rotation.set(-p[I.tail] * 0.5, sin(t * w) * (angry ? 0.2 : 0.26), sin(t * w - 0.9) * 0.1);
      }
      const m = max(0, min(1.15, p[I.mouth] * (name === 'attack' ? 0.94 + 0.06 * sin(t * 24) : 1)));
      if (B.jaw) mouth.rotation.x = m * (B.jaw === true ? 0.62 : B.jaw);
      else {
        mouth.visible = m > 0.06;
        u.uOpen.value = +mouth.visible;
        mouth.scale.set(0.72 + 0.28 * m, max(0.05, m), 0.9 + 0.1 * m);
      }
      // ---- the face
      const feel = worn || (party ? o.face : name),
        shut = SHUT[feel] || 0,
        E = EYES[feel],
        // open or shut and nothing between: half a blink looks like a dirty look
        q = abs(E[0] - eye[0]) > 0.3 ? 1 : 1 - exp(-dt * 18),
        w = t % 3.4,
        blink = (name === 'idle' || angry) && since > 0.6 && w < 0.12 ? 1 : 0;
      for (let i = 0; i < 5; i++)
        eye[i] =
          i > 3
            ? E[i]
            : eye[i] +
              (E[i] + (i < 2 && !shut && feel !== 'wide' ? H.rest[i] * (feel === 'smug' ? 0.4 : 1) : 0) - eye[i]) * q;
      u.uEye.value.set(eye[0] + (1.02 - eye[0]) * blink, eye[1] * (1 - blink), eye[2], eye[3]);
      browOf(u, eye, U);
      gaze[0] += (gaze[2] - gaze[0]) * q * 0.6;
      gaze[1] += (gaze[3] - gaze[1]) * q * 0.6;
      u.uEye2.value.set(
        gaze[0] * 0.32 + (name === 'idle' ? sin(t * 0.6) * 0.14 : 0),
        gaze[1] * 0.3,
        blink > 0.5 ? -0.5 : eye[4],
        0,
      );
    },
    dispose() {
      root.removeFromParent();
      skin.dispose();
    },
  };
  me.update(0);
  return me;
}
/** at: where in the pose the four numbers of this arm begin */
function limbs(s, p, at, leg, wing, breath, wave) {
  if (s.arm) s.arm.rotation.set(p[at], 0, p[at + 1] + breath * 0.02 + wave);
  if (s.fore) s.fore.rotation.set(p[at + 2], 0, p[at + 3] + wave);
  if (s.leg) s.leg.rotation.x = leg;
  if (s.wing) s.wing.rotation.set(0, 0.42 + wing, breath * 0.01);
}
