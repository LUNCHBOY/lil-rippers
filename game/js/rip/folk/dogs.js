// The two dogs of the house. Only the home loads this file, and with it their bodies (js/dogs/, not ours: nothing about how they look is
// decided here). Luna, small and cream, sleeps by the fire. Ichi, the corgi, says hello and comes with you a little.
//
//   const d = new Dogs(folk, place)
//   d.update(dt, you, shake, cam)      after the people. shake: how much is happening in the bowl, 0..1
//   d.near(you) -> { who, words, act } | null       d.stroke(id)       d.of(id) -> { id, s } | undefined
//   d.leave()
//
// Where they are is only on this computer. They keep out of the ring round the bowl and out of doorways (goal), and the bodies stay in
// `kept` for the next visit.
import { THREE } from '../../render.js';
import { DogBody, dogsReady } from '../../dogs/body.js';
import { parts, Take } from '../fx/speaker.js';
const dogCue = (name) => (vol, pan, pitch) => {
  const a = parts();
  if (a) new Take(a, vol, pan).sample(name, 1, pitch);
};
const bark = dogCue('bulldog'),
  huff = dogCue('pant'),
  whine = dogCue('whine');
import { EMOTES } from '../../anim/poses.js';
import { ACTS } from './acts.js';
import { Build } from '../shop/kit.js';
import { DOORWAYS, INTO, ROOMS } from '../home/plan.js';
import { idle } from '../lean.js';
const { hypot, atan2, sin, cos, min, max, abs, PI, random } = Math,
  RING = 2.75, // from the middle of the bowl
  DOOR = 0.95, // from the middle of a doorway
  STROKE = 2.9, // seconds
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  kept = {},
  T = new THREE.Vector3(),
  RAYS = [-0.13, 0.13],
  GOAL = [0, 0];
EMOTES.folkStroke ||= { clip: { end: STROKE, sample: (o, t) => ACTS.stroke(o, t) }, face: 'happy' };
/** a heart that comes up when they are stroked */
function heart() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.05);
  s.bezierCurveTo(-0.075, 0.0, -0.06, 0.06, -0.026, 0.056);
  s.bezierCurveTo(-0.01, 0.054, 0, 0.042, 0, 0.032);
  s.bezierCurveTo(0, 0.042, 0.01, 0.054, 0.026, 0.056);
  s.bezierCurveTo(0.06, 0.06, 0.075, 0.0, 0, -0.05);
  const m = new Build().cut(s, 0.018, '#ff5d7a', [0, 0, 0]).mesh({ shadow: false, brush: 0 });
  m.visible = false;
  return m;
}
export class Dogs {
  constructor(folk, place) {
    this.folk = folk;
    this.phys = folk.app.phys;
    this.day = folk.day;
    this.bowl = folk.duel?.at || { x: 0, z: 0 };
    const stand = (tag) => (place.stands || []).find((s) => s.tag === tag),
      r = place.spots?.main?.room;
    this.room = r ? { x0: r.min.x + 0.35, x1: r.max.x - 0.35, z0: r.min.z + 0.35, z1: r.max.z - 0.35 } : { x0: -4, x1: 4, z0: -4, z1: 4 }; // prettier-ignore
    this.doors = DOORWAYS.filter((d) => (ROOMS[d.a].y || 0) === 0 && !d.y).map((d) => {
      const q = ROOMS[d.a],
        [ax, v] = [d.side[0], q[d.side[0]][+d.side[1]]],
        [ix, iz] = INTO[d.side];
      return { x: ax === 'x' ? v : d.at, z: ax === 'x' ? d.at : v, r: max(DOOR, d.w / 2 + 0.25), ix, iz };
    });
    this.list = [];
    this.root = new THREE.Group();
    this.root.name = 'dogs';
    folk.root.add(this.root);
    this.hearts = [heart(), heart(), heart()];
    for (const h of this.hearts) this.root.add(h);
    const bed = stand('dog') || { x: 2.6, z: -2.9, yaw: -PI / 2 },
      rug = stand('dog-sit') || { x: -1.75, z: 2.75, yaw: 2.6 };
    dogsReady.then((ok) => {
      if (!ok) this.folk.dogless = true; // nobody waits for them any longer
      if (!ok || !this.root.parent) return;
      this.list = [this.make('ichi', 'Ichi', rug, true), this.make('luna', 'Luna', bed, false)];
    });
  }
  make(id, name, at, bold) {
    const b = (kept[id] ||= new DogBody(id));
    idle(b.root);
    b.floor = (x, y, z) => this.phys.ground(x, y + 0.4, z, this.phys.now || 0, 'crew');
    b.place(at.x, at.y || 0, at.z, at.yaw);
    b.root.visible = true;
    this.root.add(b.root);
    return { id, name, at, bold, b, s: { x: at.x, y: at.y || 0, z: at.z, yaw: at.yaw }, v: 0, do: bold ? 'hello' : 'sleep', t: 0, long: bold ? 5 : 60 + random() * 40, way: [], ear: 0, pet: 0, up: 0, eye: new THREE.Vector3(), tick: 0 }; // prettier-ignore
  }
  of(id) {
    return this.list.find((d) => d.id === id);
  }
  /** a place they may stop at: in the room, out of the ring, not in a doorway, not in anybody's lap */
  goal(x, z) {
    const { room: r, bowl: w } = this;
    for (let k = 0; k < 2; k++) {
      x = max(r.x0, min(r.x1, x));
      z = max(r.z0, min(r.z1, z));
      const d = hypot(x - w.x, z - w.z) || 0.01;
      if (d < RING) ((x = w.x + ((x - w.x) / d) * RING), (z = w.z + ((z - w.z) / d) * RING));
      for (const q of this.doors) {
        const e = hypot(x - q.x, z - q.z);
        // to the side of it, along the wall
        if (e < q.r) {
          const u = (x - q.x) * q.iz - (z - q.z) * q.ix >= 0 ? 1 : -1;
          x = q.x + q.iz * u * q.r + abs(q.ix) * (x - q.x);
          z = q.z - q.ix * u * q.r + abs(q.iz) * (z - q.z);
        }
      }
    }
    GOAL[0] = x;
    GOAL[1] = z;
    return GOAL;
  }
  free(x, z) {
    return this.phys.near(x, 0.3, z, this.phys.now || 0, 'crew').d > 0.17;
  }
  open(x, z, X, Z) {
    const w = this.bowl,
      dx = X - x,
      dz = Z - z,
      l = hypot(dx, dz);
    if (l < 0.05) return true;
    const u = max(0, min(1, ((w.x - x) * dx + (w.z - z) * dz) / (l * l)));
    if (hypot(x + dx * u - w.x, z + dz * u - w.z) < RING - 0.3) return false;
    for (let i = 0; i < 2; i++) {
      const s = RAYS[i];
      if (this.phys.ray(x + (dz / l) * s, 0.24, z - (dx / l) * s, dx / l, 0, dz / l, l, this.phys.now || 0, 0, 'crew') < l - 0.02) return false; // prettier-ignore
    }
    return true;
  }
  /** along the paths of the house, if it is not straight ahead */
  go(d, x, z) {
    d.way.length = 0;
    const { s } = d;
    if (this.open(s.x, s.z, x, z)) return void d.way.push([x, z]);
    const { D, N, paths } = this.day,
      P = paths.points,
      seen = (a, b) => P.map((q, i) => i).filter((i) => abs(P[i][1]) < 0.3 && this.open(a, b, P[i][0], P[i][2]));
    let best = 1e9,
      way = null;
    const from = seen(s.x, s.z),
      to = seen(x, z);
    for (const i of from)
      for (const j of to) {
        const l = hypot(P[i][0] - s.x, P[i][2] - s.z) + D[i][j] + hypot(P[j][0] - x, P[j][2] - z);
        if (l < best) ((best = l), (way = [i, j]));
      }
    if (!way) return;
    let i = way[0];
    d.way.push([P[i][0], P[i][2]]);
    for (let k = 0; i !== way[1] && k < 20; k++) d.way.push([P[(i = N[i][way[1]])][0], P[i][2]]);
    d.way.push([x, z]);
  }
  update(dt, you, shake, cam) {
    const inside = this.within(you);
    for (const d of this.list) {
      d.t += dt;
      d.pet -= dt;
      d.up -= dt;
      if (shake > 0.5 && d.ear < 0.2) (d.ear = 1.6), (d.up = d.bold ? 0 : 2.6), d.bold && random() < 0.5 && this.voice(d, bark, 0.4, cam); // prettier-ignore
      d.ear -= dt;
      (d.bold ? this.ichi : this.luna).call(this, d, you, inside);
      this.move(d, dt, you, d.run);
      this.show(d, dt, you, shake, cam);
    }
    this.float(dt, cam);
    // you walk off: enough of it
    let p = null;
    for (let i = 0; i < this.list.length; i++) if (this.list[i].pet > 0.4) { p = this.list[i]; break; }
    if (p && hypot(you.vx || 0, you.vz || 0) > 0.6) {
      p.pet = 0.3;
      const an = this.body?.an;
      if (an?.act?.name === 'folkStroke') an.act = null;
    }
  }
  /** the player's own body, on the screen where you walk about */
  get body() {
    return this.folk.app.screen?.body?.a;
  }
  within({ x, z, y }) {
    const r = this.room;
    return abs(y || 0) < 1 && x > r.x0 - 0.4 && x < r.x1 + 0.4 && z > r.z0 - 0.4 && z < r.z1 + 0.4;
  }
  next(d, what, long) {
    d.do = what;
    d.t = 0;
    d.long = long;
    d.way.length = 0;
    d.think = 0;
  }
  /** hello, with you for half a minute, then back to the carpet, a look round the room, and again */
  ichi(d, you, inside) {
    const { s } = d,
      far = hypot(you.x - s.x, you.z - s.z);
    d.run = false;
    if (d.pet > 0) return void (d.way.length = 0);
    if (d.do === 'hello' || d.do === 'along') {
      if (!inside) {
        // goes as far as the door, looks after you, and comes back
        if (d.do === 'along' && d.t < d.long) d.t = d.long - 4;
        if (d.do === 'hello') d.t = 0;
      }
      d.run = far > 2.6;
      if ((inside || d.do === 'along') && d.t - (d.think || 0) > 0.45) {
        d.think = d.t;
        const gap = d.do === 'hello' ? 1.05 : 1.35;
        if (far > gap + (d.way.length ? 0.1 : 0.75)) {
          // beside you, on the side it comes from
          const [x, z] = this.goal(you.x + ((s.x - you.x) / far) * gap, you.z + ((s.z - you.z) / far) * gap);
          if (hypot(x - s.x, z - s.z) > 0.3) this.go(d, x, z);
        } else d.way.length = 0;
      }
      if (d.t > d.long)
        d.do === 'hello' ? this.next(d, 'along', 26 + random() * 14) : this.next(d, 'rest', 20 + random() * 16);
      return;
    }
    if (d.do === 'rest') {
      if (!d.think) ((d.think = 1), this.go(d, d.at.x, d.at.z));
      if (d.t > d.long) this.next(d, 'stroll', 16);
      return;
    }
    // sniffs at two or three things
    if (!d.way.length && d.t - (d.think || -9) > 3.4) {
      d.think = d.t;
      const l = this.day.paths.points,
        q = l[(random() * l.length) | 0],
        [x, z] = this.goal(q[0] + random() - 0.5, q[2] + random() - 0.5);
      if (abs(q[1]) < 0.3 && this.free(x, z)) this.go(d, x, z);
    }
    if (d.t > d.long) inside ? this.next(d, 'along', 22 + random() * 16) : this.next(d, 'rest', 24);
  }
  /** sleeps. Gets up now and then, turns about, stretches, and lies down again */
  luna(d) {
    d.run = false;
    if (d.pet > 0) return;
    if (d.do === 'sleep') {
      if (d.t > d.long) this.next(d, 'stretch', 2.4);
    } else if (d.do === 'stretch') {
      if (d.t > d.long) this.next(d, 'look', 13);
    } else if (d.do === 'look') {
      if (!d.think) {
        d.think = 1;
        const [x, z] = this.goal(d.at.x - 1.1, d.at.z + 0.35);
        this.go(d, x, z);
      }
      if (d.t > d.long) this.next(d, 'back', 9);
    } else {
      if (!d.think) ((d.think = 1), this.go(d, d.at.x, d.at.z));
      if (d.t > 1 && !d.way.length) this.next(d, 'sleep', 70 + random() * 60);
    }
  }
  move(d, dt, you, run) {
    const { s } = d,
      q = d.way[0];
    let want = 0;
    if (q) {
      const x = q[0] - s.x,
        z = q[1] - s.z,
        l = hypot(x, z),
        last = d.way.length === 1;
      if (l < (last ? 0.09 : 0.3)) d.way.shift();
      else {
        // round whoever stands in the way
        let ax = x / l,
          az = z / l;
        if (l > 0.35) {
          let ox = s.x - you.x,
            oz = s.z - you.z,
            e = hypot(ox, oz);
          if (e < 0.85 && e > 0.01) {
            const k = (1 - e / 0.85) * 1.7,
              side = ox * az - oz * ax >= 0 ? 1 : -1;
            ax += (ox / e) * k * 0.5 + az * side * k;
            az += (oz / e) * k * 0.5 - ax * side * k;
          }
          const people = this.folk.people;
          for (let i = 0; i < people.length; i++) {
            const p = people[i];
            if (p.where?.place?.seat && !p.where.walk) continue;
            ox = s.x - p.s.x;
            oz = s.z - p.s.z;
            e = hypot(ox, oz);
            if (e < 0.75 && e > 0.01) {
              const k = (1 - e / 0.75) * 1.7,
                side = ox * az - oz * ax >= 0 ? 1 : -1;
              ax += (ox / e) * k * 0.5 + az * side * k;
              az += (oz / e) * k * 0.5 - ax * side * k;
            }
          }
        }
        const off = wrap(atan2(ax, az) - s.yaw);
        s.yaw = wrap(s.yaw + max(-1, min(1, off * 1.6)) * min(1, dt * 5.5));
        want = (run ? 2.7 : 1.05) * max(0.12, cos(min(1.5, abs(off)))) * (last ? min(1, l / 0.5 + 0.2) : 1);
      }
    } else if (d.face !== undefined) {
      const off = wrap(d.face - s.yaw);
      if (abs(off) > 0.12) s.yaw = wrap(s.yaw + max(-1, min(1, off * 2)) * dt * 2.4);
    }
    d.v += (want - d.v) * min(1, dt * 7);
    if (d.v < 0.03) return void (d.v = 0);
    const x = s.x + sin(s.yaw) * d.v * dt,
      z = s.z + cos(s.yaw) * d.v * dt;
    // never through anything. Stuck for a moment: give it up
    if (this.free(x, z) || !this.free(s.x, s.z)) ((s.x = x), (s.z = z), (d.stuck = 0));
    else if (((d.v *= 0.5), (d.stuck = (d.stuck || 0) + dt)) > 0.6) ((d.way.length = 0), (d.stuck = 0));
  }
  show(d, dt, you, shake, cam) {
    const { s, b } = d,
      still = d.v < 0.12,
      far = hypot(you.x - s.x, you.z - s.z),
      e = cam.matrixWorld.elements,
      dx = s.x - e[12],
      dz = s.z - e[14],
      dy = s.y + 0.3 - e[13],
      seen = hypot(dx, dz) < 13 && -(dx * e[8] + dy * e[9] + dz * e[10]) > -1;
    if (!seen) return void ((b.root.visible = false), (d.gone = true));
    b.root.visible = true;
    if (d.gone) {
      b.place(s.x, s.y, s.z, s.yaw);
      // a paw that was in the air when they went out of sight does not go on to where it wanted to be then
      for (const n in b.feet) b.feet[n].known = 0;
      d.gone = false;
    }
    const x = (d.x ||= {});
    for (const k in x) x[k] = 0;
    let pose = 'stand',
      look = null;
    d.face = undefined;
    const talker = this.talks();
    if (d.pet > 0) {
      pose = d.bold && d.pet < STROKE - 1.1 && d.pet > 0.5 ? 'belly' : 'lean';
      if (d.do === 'sleep' && !d.bold) ((pose = 'pant'), (x.jaw = -0.6), (x.tongue = -0.8));
      look = you;
    } else if (still && !d.way.length) {
      if (d.do === 'sleep') {
        pose = 'lie';
        if (d.up > 0) ((x.np = -0.1), (look = this.bowl));
        else ((x.np = 0.62), (x.lid = 1), (x.ear = -0.3), (x.wag = -0.25), (x.tail = -0.3));
        // somebody comes close: one look, and on she sleeps
        if (d.up <= 0 && far < 1.7 && (d.t + 1) % 9 < 2.6) ((x.np = 0.2), (x.lid = 0.25), (x.wag = 0.3), (look = you));
      } else if (d.do === 'stretch') pose = 'stretch';
      else if (d.do === 'hello') ((pose = far < 1.7 && d.t < 3.4 ? 'bow' : 'stand'), (x.wag = 0.7), (x.wf = 2));
      else if (d.do === 'rest') pose = d.t > 9 ? 'pant' : 'sit';
      else if (d.do === 'stroll') pose = 'sniff';
      else pose = 'sit';
      if (pose !== 'sniff' && pose !== 'stretch' && d.do !== 'sleep') {
        look = talker || (far < 3.5 || d.do === 'along' || d.do === 'hello' ? you : null);
        // it sits towards you, not with its back
        if (look && d.do !== 'rest' && hypot(look.x - s.x, look.z - s.z) > 0.4)
          d.face = atan2(look.x - s.x, look.z - s.z);
      }
    } else if (d.do === 'hello' || d.run) ((x.wag = 0.5), (x.wf = 1.4));
    // something happened in the bowl
    if (d.ear > 0) {
      x.ear = 1;
      if (d.pet <= 0) look = this.bowl;
    }
    b.look = look ? this.eyes(d, look, dt) : null;
    if (pose !== d.pose) d.pose = pose;
    b.pose = pose;
    b.extra = x;
    b.pos.set(s.x, s.y, s.z);
    b.yaw = s.yaw;
    b.v = still ? 0 : d.v;
    b.update(dt);
  }
  /** whoever is talking just now, or null */
  talks() {
    const f = this.folk;
    if (f.talking?.p.talkT > 0) return f.talking.p;
    for (const p of f.people) if (p.what === 'chat' && p.tells) return p;
    return null;
  }
  /** their eyes go from one to the other, they do not jump */
  eyes(d, o, dt) {
    if (o.top) o.top(T).setY(T.y - 0.15);
    else if (o === this.bowl) T.set(o.x, 0.45, o.z);
    else T.set(o.x, (o.y || 0) + this.folk.eyes, o.z);
    if (!d.b.look) d.eye.copy(T);
    return d.eye.lerp(T, min(1, dt * 7));
  }
  near(you) {
    if (abs(you.y || 0) > 1) return null;
    let best = null,
      least = 1.25;
    for (const d of this.list) {
      const x = d.s.x - you.x,
        z = d.s.z - you.z,
        l = hypot(x, z);
      if (d.pet > 0.4 || d.v > 1.6 || l >= least) continue;
      if (l < 0.5 || (x * sin(you.yaw) + z * cos(you.yaw)) / l > 0.1) ((least = l), (best = d));
    }
    if (!best) return null;
    const o = (this.offer ||= { act: 'stroke' });
    o.who = best.id;
    o.words = 'Pet ' + best.name;
    return o;
  }
  stroke(id) {
    const d = this.of(id);
    if (!d) return;
    d.pet = STROKE;
    d.way.length = 0;
    d.hearts = 0;
    if (d.do === 'rest' || d.do === 'stroll') this.next(d, 'along', 24);
    this.body?.emote?.('folkStroke', STROKE);
    this.voice(d, d.bold ? huff : whine, 0.3, this.folk.app.cam);
  }
  float(dt, cam) {
    let d = null;
    for (let i = 0; i < this.list.length; i++) if (this.list[i].pet > 0) { d = this.list[i]; break; }
    if (d) {
      const n = min(3, ((STROKE - d.pet) / 0.7) | 0);
      if (n > d.hearts) {
        const h = this.hearts[d.hearts++ % 3];
        d.b.headPoint(0, 0.2, 0, h.position);
        h.position.x += (d.hearts - 2) * 0.09;
        h.userData.t = 0;
        h.visible = true;
      }
    }
    for (const h of this.hearts) {
      if (!h.visible) continue;
      const t = (h.userData.t += dt / 1.5);
      if (t >= 1) h.visible = false;
      h.position.y += dt * 0.26;
      h.rotation.y = atan2(cam.position.x - h.position.x, cam.position.z - h.position.z) + sin(t * 9) * 0.25;
      h.scale.setScalar(min(1, t * 7) * (t > 0.75 ? (1 - t) * 4 : 1) + 0.001);
    }
  }
  voice(d, f, vol, cam) {
    const x = d.s.x - cam.position.x,
      z = d.s.z - cam.position.z,
      l = hypot(x, z) || 1,
      e = cam.matrixWorld.elements;
    f((vol * 3) / (3 + l), (x * e[0] + z * e[2]) / l, d.bold ? 1 : 1.35);
    if (f === bark) d.b.bark = 1;
  }
  leave() {
    for (const d of this.list) d.b.root.removeFromParent();
    this.list = [];
    for (const h of this.hearts) h.geometry.dispose();
    this.root.removeFromParent();
  }
}
