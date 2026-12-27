// The secrets of the café quarter. docs/notes/secrets.md is the kit. What stands there for them is in garden.js (roof, kiln), tiles.js, corner.js;
// here is what moves.
import { THREE } from '../../../render.js';
import { HUE, tone } from '../kit/draw.js';
import { G, KILN, RUN, SHARDS, WALL } from './plan.js';
import { tile, shard, GONE, S as TILE } from './tiles.js';
import { vase } from './garden.js';
const { PI, sin, cos, min, max, exp, hypot } = Math,
  GOLD = '#ff9f2e';
/** from life.js, tiny: [group, x, z, how near one has to be to see it], pets: [group, x, z, seen from, with a shadow from, true] */
export function secrets(L, tiny, pets) {
  // ---- small things are only drawn when somebody is near enough to see them: [thing, x, z, how near, wanted()]. Animals throw a shadow only close by
  const small = [...tiny];
  for (const [g] of tiny) still(g);
  let ask = 0;
  L.each((dt) => {
    if ((ask -= dt) > 0) return;
    ask = 0.2;
    const e = L.eye;
    if (!e) return;
    for (const s of small) s[0].visible = (!s[4] || s[4]()) && hypot(e.x - s[1], e.z - s[2]) < s[3];
    for (const s of pets) {
      const d = hypot(e.x - s[1], e.z - s[2]);
      s[0].visible = d < s[3];
      if (d < s[4] !== s[5]) shadow(s[0], (s[5] = d < s[4]));
    }
  });
  // ---- up between the marigolds
  L.climb('mexico.roof', {
    at: G.at('verde', 0.35, -2.2, 7),
    r: 1.3,
    act: () => L.play('leaves', G.at('verde', 0.35, -2.2, 8), 9, 1),
  });

  // ---- a small wooden box beside the bakery's door, and in it what the baker has put aside
  const box = G.at('pan', 0.44, 0.44, 0.31),
    lid = L.put(
      (out) => {
        out.box([0.25, 0, 0], [0.5, 0.4, 0.03], { m: 'wall', c: '#c94f62', s: null });
        out.box([0.25, 0, 0.018], [0.38, 0.28, 0.012], { m: 'wall', c: '#e58a98', s: null });
        out.ball([0.44, 0, 0.035], 0.022, { m: 'wall', c: '#e2b04a', s: null, seg: 7, rings: 5 });
      },
      G.at('pan', 0.19, 0.44, 0.31),
      (G.pan.rot * PI) / 180,
    ),
    door = { a: 0, v: 0, open: 0 };
  still(lid);
  small.push([lid, box[0], box[2], 16]);
  L.find('mexico.bread', { at: box, r: 1.15, words: 'Open the bread box', act: () => ((door.open = 5), L.play('cups', box, 9, 0.8)) }); // prettier-ignore
  const shut = (G.pan.rot * PI) / 180;
  L.each((dt) => {
    if (!door.open && Math.abs(door.a) < 1e-3) return;
    door.open = max(0, door.open - dt);
    door.a += ((door.open ? 1.9 : 0) - door.a) * (1 - exp(-7 * dt));
    lid.rotation.y = shut - door.a;
  });

  // ---- the potter: look into the fire, and what is ready comes out to you
  const mouth = [KILN.x + sin(KILN.yaw) * 1.12, KILN.z + cos(KILN.yaw) * 1.12],
    done = L.put((out) => vase(out, 0, 0, 0, 0.1, '#1f9f8a', 2, '#ffd56b'), [mouth[0], 0.62, mouth[1]], KILN.yaw);
  still(done);
  done.visible = false;
  let warm = 0;
  L.find('mexico.kiln', {
    at: [mouth[0] + 0.2, 0.9, mouth[1] + 0.2],
    r: 1.5,
    words: 'Look into the kiln',
    show: [mouth[0] + 0.5, 0.8, mouth[1] + 0.5],
    act: () => ((warm = 6), L.play('bell', [mouth[0], 1, mouth[1]], 9, 0.5)),
  });
  L.each((dt, t) => {
    if (warm <= 0) return;
    warm -= dt;
    const k = min(1, (6 - warm) / 0.9, max(0, warm) / 0.6), e = k * k * (3 - 2 * k); // prettier-ignore
    done.visible = warm > 0;
    done.position.set(
      mouth[0] + sin(KILN.yaw) * 0.34 * e,
      0.62 + (0.34 + 0.02 * sin(t * 3)) * e,
      mouth[1] + cos(KILN.yaw) * 0.34 * e,
    );
    done.rotation.y = KILN.yaw + e * 2.6 + t * 0.4 * e;
    done.scale.setScalar(0.6 + 0.6 * e);
  });

  // ---- five pieces of an old wall. The one you find is back in its place
  const back = GONE.map(([i, j], k) => {
    const m = L.put((out) => tile(out, i, j, 0, 0, 0), [WALL.x + (i + 0.5) * TILE * cos(WALL.yaw) + sin(WALL.yaw) * 0.0155, WALL.y + (j + 0.5) * TILE, WALL.z - (i + 0.5) * TILE * sin(WALL.yaw) + cos(WALL.yaw) * 0.0155], WALL.yaw); // prettier-ignore
    const s = { m, on: false, k };
    m.visible = false;
    small.push([m, WALL.x, WALL.z, 9, () => s.on]);
    return s;
  });
  const five = L.gather('mexico.tiles', {
    at: SHARDS,
    r: 0.8,
    draw: (out, i) => shard(out, i),
    got: (i) => (back[i].on = true),
    lost: (i) => (back[i].on = false),
  });
  for (const q of five) if (q.g) still(q.g), small.push([q.g, q.p[0], q.p[2], 17, () => !q.gone || q.t < 0.45]); // prettier-ignore

  course(L);
}
/** too small for a shadow anybody would miss */
const shadow = (g, on) => g.traverse((m) => m.isMesh && (m.castShadow = on)),
  still = (g) => shadow(g, false);

// ---------- once round the park, over everybody's head
/** a gate: two canes and a string of paper flags. All of them are one draw */
function course(L) {
  const at = RUN.gates,
    G0 = L.map.model({
      kind: 'c.piece',
      draw(out) {
        const K = [HUE.pink, GOLD, '#59bdbb', '#8f6fe0', '#ffd23e'], M = { m: 'wall', s: null, two: 1 }; // prettier-ignore
        for (const s of [-1, 1]) {
          out.rod([s * 0.86, -0.25, 0], [s * 0.86, 2.3, 0], 0.028, { m: 'wall', c: '#f4ead8', s: null, seg: 6 });
          for (let i = 0; i < 4; i++) out.rod([s * 0.86, 0.3 + i * 0.5, 0], [s * 0.86, 0.5 + i * 0.5, 0], 0.031, { m: 'wall', c: K[i], s: null, seg: 6 }); // prettier-ignore
          out.ball([s * 0.86, 2.34, 0], 0.07, { m: 'wall', c: GOLD, s: null, seg: 8, rings: 5 });
        }
        for (let i = 0; i < 6; i++) {
          const x = -0.72 + i * 0.288, y = 2.24 - 0.13 * cos((x / 0.86) * (PI / 2)), c = K[i % 5]; // prettier-ignore
          out.poly([[x - 0.13, y - 0.24, 0], [x + 0.13, y - 0.24, 0], [x + 0.13, y, 0], [x - 0.13, y, 0]], { ...M, c, back: tone(c, -0.12) }); // prettier-ignore
          for (const d of [-0.087, 0, 0.087]) out.poly([[x + d - 0.043, y - 0.24, 0], [x + d, y - 0.3, 0], [x + d + 0.043, y - 0.24, 0]], { ...M, c, back: tone(c, -0.12) }); // prettier-ignore
          out.poly([[x - 0.05, y - 0.12, 0.004], [x, y - 0.18, 0.004], [x + 0.05, y - 0.12, 0.004], [x, y - 0.06, 0.004]], { ...M, c: '#fff1d6' }); // prettier-ignore
        }
      },
    }),
    one = G0.children[0],
    all = new THREE.InstancedMesh(one.geometry, one.material, at.length),
    P = at.map(([x, y, z, , yaw, wide]) => {
      const o = new THREE.Object3D();
      o.position.set(x, y, z);
      o.rotation.set(0, yaw, 0, 'YXZ');
      o.scale.x = wide || 1;
      return o;
    });
  all.name = 'gates of paper';
  all.castShadow = false;
  all.receiveShadow = true;
  const lay = () => {
    for (let i = 0; i < P.length; i++) P[i].updateMatrix(), all.setMatrixAt(i, P[i].matrix);
    all.instanceMatrix.needsUpdate = true;
  };
  lay();
  all.computeBoundingSphere();
  for (const o of P.slice(-2)) o.scale.set(o.scale.x, 1e-4, 1);
  lay();
  L.group.add(all);
  L.done.push(() => (all.dispose(), one.geometry.dispose()));
  // the last two stand on the street: they only come up while somebody runs
  const low = P.slice(-2);
  let up = 0;
  const c = L.course('mexico.run', {
    startColors: ['#008877', '#fff8dd'],
    from: RUN.from,
    r: 1,
    words: 'Race over the rooftops',
    goal: 'Circle the park on the roofs',
    tips: [
      'Jump onto the toy stall',
      'Climb past the tortilla shop',
      'Jump along the blue wall',
      'Run over the arch',
      'Follow the green balcony',
      'Jump to the canopy · Crates below',
      'Leap to the bookshop · Crates below',
      'Hop onto the striped awning',
      'Jump down toward the park',
      'Sprint back toward the bus',
    ],
    gates: at,
    secs: RUN.secs,
    high: 1.4,
    node: (i) => P[i],
  });
  let on = 0;
  L.each((dt) => {
    on = c.state ? 2 : max(0, on - dt);
    up += ((c.state ? 1 : 0) - up) * (1 - exp(-6 * dt));
    for (const o of low) o.scale.y = max(1e-4, up);
    if (on) lay();
  });
}
