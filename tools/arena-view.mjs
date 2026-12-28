// Can the battle be seen? In every place, from every camera a battle has: does anything of the place stand in or over the bowl, or before it?
//   node tools/arena-view.mjs orem seattle      every place without names. No page, a few seconds a place. Ends with 1 if something is in the way
// It asks the game's own camera (stage/camera.js) for each picture, on both sides, wide and narrow, with the tops in many spots, and looks along
// lines from there to the floor of the bowl, to both tops and, where the picture is about them, to the two players.
// The flight round the hall is only looked at where the finals are.
// People and what moves are not in it (life.js needs a page): tools/scenes/arena-view.mjs takes pictures of all that.
import { level, drawnOf } from './place.mjs';
import { BattleCam } from '../game/js/rip/stage/camera.js';
import { shapeOf } from '../game/js/rip/arena/shape.js';
import { ARENAS, BOWL, STAND } from '../game/js/rip/words.js';
import { FINAL } from '../game/js/rip/screens.js';
const ALL = ['alley', 'home', 'mexico', 'orem', 'malibu', 'anatolia', 'timp', 'leshan', 'cuando', 'marseille', 'seattle', 'met', 'cincinnati', 'sailport'];
const { sin, cos, PI, hypot, min, max } = Math, LIFT = 0.04, NEAR = 9; // prettier-ignore
const roomOf = async (id) =>
  id === 'home' ? (await import('../game/js/rip/home/plan.js')).BOWL_ROOM
  : id === 'alley' ? (await import('../game/js/rip/alley/plan.js')).ROOM
  : (await import(`../game/js/rip/cities/${id}/map.js`)).CITY.room; // prettier-ignore
const vec = (p) => (Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p);
export async function views(id) {
  const { outs, bowl } = await level(id), r = await roomOf(id), room = { min: vec(r.min), max: vec(r.max) }; // prettier-ignore
  const at = { x: bowl.x, y: (bowl.y || 0) + LIFT, z: bowl.z, yaw: bowl.yaw }, c = cos(at.yaw), n = sin(at.yaw); // prettier-ignore
  // only what is round the bowl: the rest of a town cannot be in between
  const close = outs.map(([name, o]) => {
    const geo = {};
    for (const [k, g] of Object.entries(o.geo || {})) {
      const i = [];
      for (let t = 0; t < g.i.length; t += 3) {
        const q = [0, 1, 2].map((e) => g.i[t + e] * 3), X = q.map((a) => g.p[a] - at.x), Z = q.map((a) => g.p[a + 2] - at.z); // prettier-ignore
        if (min(...X) < NEAR && max(...X) > -NEAR && min(...Z) < NEAR && max(...Z) > -NEAR) i.push(g.i[t], g.i[t + 1], g.i[t + 2]);
      }
      if (i.length) geo[k] = { ...g, i };
    }
    return [name, { ...o, geo }];
  });
  const D = drawnOf(close, { limbs: true }), found = new Map(), seen = {}; // prettier-ignore
  const world = (x, y, z) => [at.x + x * c + z * n, at.y + y, at.z - x * n + z * c];
  const line = (cam, name, what, x, y, z) => {
    const v = cam.see(x, y, z), s = (seen[name] ||= { n: 0, hit: 0 }); // prettier-ignore
    if (v[2] <= 0 || Math.abs(v[0]) > 1 || Math.abs(v[1]) > 1) return; // not in the picture
    const [a, b, e] = world(x, y, z), p = cam.pos, dx = a - p.x, dy = b - p.y, dz = e - p.z, l = hypot(dx, dy, dz); // prettier-ignore
    const h = D.look(p.x, p.y, p.z, dx / l, dy / l, dz / l, l - 0.004);
    s.n++;
    if (h.t < 0) return;
    s.hit++;
    const key = `${D.of[h.t]} ${D.key[h.t]}`, f = found.get(key) || found.set(key, { n: 0, shots: {}, what: {}, P: null }).get(key); // prettier-ignore
    f.n++;
    f.shots[name] = (f.shots[name] || 0) + 1;
    f.what[what] = (f.what[what] || 0) + 1;
    f.P ||= [p.x + (dx / l) * h.d - at.x, p.y + (dy / l) * h.d - at.y + LIFT, p.z + (dz / l) * h.d - at.z];
  };
  const floor = (cam, name, S) => {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) {
      const q = BOWL.r * [0.03, 0.25, 0.5, 0.72, 0.93][i], t = ((j + i / 2) / 12) * 2 * PI, x = cos(t) * q, z = sin(t) * q; // prettier-ignore
      line(cam, name, 'floor', x, S.y(x, z) + 0.002, z);
    } // prettier-ignore
  };
  const body = (cam, name, seat) => { for (const y of [0.9, 1.3, 1.6]) line(cam, name, 'player', 0, y - LIFT, (seat ? 1 : -1) * STAND); }; // prettier-ignore
  const spots = [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.5, -0.5], [-0.5, 0.5]]; // prettier-ignore
  for (const me of [0, 1, -1])
    for (const aspect of [16 / 9, 19.5 / 9, 4 / 3])
      for (const arena of ARENAS) {
        const S = shapeOf(arena), cam = new BattleCam({ place: at, room, me, aspect, land: S }), top = ([x, z]) => ({ x, y: S.y(x, z) + 0.1, z }); // prettier-ignore
        const take = (name, o, secs, a, b, who) => {
          cam.shot(name, o, true);
          for (const t of secs) {
            cam.st = t; // so far into the picture
            cam.fresh = true;
            cam.update(1e-4, a, b);
            floor(cam, name, S);
            for (const q of [a, b]) line(cam, name, 'top', q.x, q.y, q.z);
            for (const s of who || []) body(cam, name, s);
          }
        };
        for (let i = 0; i < spots.length; i++) {
          const a = top(spots[i]), b = top(spots[(i + 2) % spots.length]); // prettier-ignore
          for (const wild of [false, true]) (cam.wild = wild), take('battle', {}, [0, 4], a, b);
          cam.wild = false;
          take('lock', { x: a.x, z: a.z, nx: sin(i), nz: cos(i) }, [0, 0.8], a, a);
          for (const away of [false, true]) take('finish', { seat: i % 2, x: a.x * (away ? 2 : 1), y: a.y, z: a.z * (away ? 2 : 1), away }, [0, 0.8, 2], a, b); // prettier-ignore
        }
        const a = top([0, -0.6]), b = top([0, 0.6]); // prettier-ignore
        for (const seat of [0, 1]) for (const tall of [1.1, 1.85]) {
          take('launch', { seat, tall }, [0, 3], a, b);
          for (const k of ['person', 'joy']) take(k, { seat, tall }, [0, 2], a, b, [seat]);
          take('end', { seat, tall }, [0, 3], a, b, [seat]), take('end', { seat, tall, group: true }, [0, 3], a, b, [seat]);
        } // prettier-ignore
        for (const [k, l] of [['wide', [0, 2]], ['all', [0, 3]], ['sudden', [0, 1]], ...(id === FINAL ? [['hall', [0, 1.3, 2.7]]] : [])]) take(k, {}, l, a, b, [0, 1]); // prettier-ignore
      }
  return { found: [...found].sort((a, b) => b[1].n - a[1].n), seen };
}
if (process.argv[1]?.endsWith('arena-view.mjs')) {
  let bad = 0;
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : ALL) {
    const t = performance.now(), { found, seen } = await views(id), all = Object.values(seen).reduce((s, q) => [s[0] + q.n, s[1] + q.hit], [0, 0]); // prettier-ignore
    if (all[1]) bad++;
    console.log(`== ${id}: ${all[1] ? 'IN THE WAY' : 'free'}, ${all[1]} of ${all[0]} lines (${((performance.now() - t) / 1000).toFixed(0)} s)   ${Object.entries(seen).filter((q) => q[1].hit).map(([k, q]) => `${k} ${((q.hit / q.n) * 100).toFixed(1)}%`).join(', ')}`); // prettier-ignore
    for (const [k, f] of found.slice(0, 12)) console.log(`   ${String(f.n).padStart(6)}  [${k}]  hides ${Object.keys(f.what).join(', ')} in ${Object.keys(f.shots).join(', ')}  · ${f.P.map((v) => v.toFixed(2))} from the bowl`); // prettier-ignore
  }
  process.exit(bad ? 1 : 0);
}
