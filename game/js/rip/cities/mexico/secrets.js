// The six secrets of the café quarter. docs/notes/secrets.md is the kit. What stands there for them is in garden.js (roof, kiln), tiles.js, corner.js;
// here is what moves.
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { HUE, tone } from '../kit/draw.js';
import { G, KILN, RUN, SHARDS, WALL } from './plan.js';
import { tile, shard, GONE, S as TILE } from './tiles.js';
import { vase } from './garden.js';
import { Hop, CENTER, SECS, TARGET, LAST, ROW as K, SOLE, BOX, middle, half, TRIPS, MISSES } from './hop.js';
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
  });
  for (const q of five) if (q.g) still(q.g), small.push([q.g, q.p[0], q.p[2], 17, () => !q.gone || q.t < 0.45]); // prettier-ignore

  course(L);
  hopscotch(L);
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

// ---------- Mateo's hopscotch
const X = 1.6,
  Z = 13,
  zOf = (r) => Z - K * r;
function hopscotch(L) {
  L.game('mexico.hop', { at: [X, 0.3, zOf(-1) + 0.1], r: 0.95, words: 'Hop', start: (api) => hop(L, api) });
}
const flat = (c, a = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); // prettier-ignore
function hop(L, api) {
  const h = new Hop(Math.random),
    p = api.screen.body.p,
    folk = api.screen.folk,
    root = api.root,
    lay = (g, m, y) => {
      const q = new THREE.Mesh(g.rotateX(-PI / 2), m);
      q.position.y = y;
      q.renderOrder = root.children.length + 1; // one on the other: the foot is never under the colour
      root.add(q);
      return q;
    },
    // the row one has to reach is filled with colour, the foot of chalk slides towards it
    want = lay(new THREE.PlaneGeometry(1, 1), flat('#ffd23e', 0.75), 0.022),
    stripe = lay(new THREE.PlaneGeometry(1, 1), flat('#16704b'), 0.025),
    foot = lay(sole(), flat('#ffffff'), 0.03),
    ring = lay(new THREE.RingGeometry(0.15, 0.185, 22), flat('#ffffff'), 0.028),
    clay = paint({ color: '#4f6fd0', kind: 'prop' }),
    stones = [0, 1].map(() => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 6), clay);
      s.scale.y = 0.5;
      root.add(s);
      return s;
    }),
    thrown = { t: 0 },
    face = () => (h.way > 0 ? PI : 0);
  let yaw = face(),
    shake = 0,
    late = false, // the clock has run out. Whoever is in the air then still comes down
    glow = 0;
  const put = () => api.screen.body.put(X, 0, zOf(h.at), yaw);
  const throwing = () => {
    thrown.t = 0;
    thrown.set = h.stones;
  };
  if (typeof window !== 'undefined' && window.rip?.hold) window.HOP = h; // for tools/scenes/mexico-secrets.mjs
  put();
  throwing();
  // he steps aside and watches. Whoever is away stays away
  folk?.stage?.('mexico-1', { x: X + 0.98, z: zOf(1.2), yaw: -PI / 2 - 0.2 }, 'watch');
  api.camera([X - 2.0, 2.5, zOf(-3.1)], [X + 0.1, 0.5, zOf(2.9)], 47, 0.6);
  api.goal(`Cross 3 times · Center ${TARGET} hops`, 'Whole foot in yellow · center on green');
  api.time(SECS, () => (late = true));
  api.score(0, `0 / ${TARGET}`);
  api.say('Hold to aim');
  let until = 0;
  return {
    h,
    step(dt) {
      const a = api.hands;
      if (late && !h.fly && !api.over) api.done(false, h.score, `${h.trip} of ${TRIPS.length} crossings`);
      if (api.over) return;
      if (!late) {
        if (a.hit) h.press(true);
        // whoever still holds after the landing begins the next one at once
        else if (a.held && h.foot === null && h.right + h.miss > 0) h.press(true);
        if (a.let || !a.held) h.press(false);
      }
      const what = h.step(min(dt, 0.05));
      if (what === 'hop') (p.mode = 1), (p.modeT = 0), (p.y = 0.01), (p.vy = 3.1);
      else if (what === 'land' || what === 'home' || what === 'over') {
        api.score(h.score, `${h.centered} / ${TARGET}`);
        until = h.result ? 0.52 : 0;
        api.sound('step');
        api.sound('gate', { n: 1 + (h.right % 6) });
        api.kit.moment.small([X, 0.1, zOf(h.at)]);
      } else if (what === 'miss') (shake = 1), (until = 0.95), api.sound('late');
      if (what === 'home') throwing(), folk?.stage?.('mexico-1', undefined, 'cheer');
      if (what === 'over') {
        folk?.stage?.('mexico-1', undefined, 'cheer');
        api.done(h.won, h.score, h.won ? `${h.centered} centered · ${h.miss} missed` : `Center ${TARGET} hops · Got ${h.centered}`);
      }
      until -= dt;
      const leg = `${h.trip + 1}/3 · ${MISSES - h.miss} lives`;
      if (h.lost) api.done(false, h.score, h.miss === MISSES ? `${MISSES} misses · Aim for yellow` : 'Too many off-center hops');
      if (!api.over) {
        const pace = h.speed > 2.5 ? 'Fast' : h.speed < 2 ? 'Slow' : 'Steady';
        const hint = pace + (Math.abs(h.next - h.at) > 1 ? ' · Skip blue' : ' · Aim green');
        api.note(`${leg} · ${until > 0 ? h.result : hint}`);
        api.say(h.foot === null ? 'Hold to aim' : 'Release to hop');
      }
      // the body goes where the rules say. It jumps by itself
      const z = zOf(h.at);
      p.vz = h.fly ? (z - p.z) / max(dt, 1 / 120) : 0;
      p.vx = 0;
      p.x = X;
      if (!h.fly && Math.abs(z - p.z) > 0.3) put();
      else p.z = z;
      const f = face();
      if (f !== yaw && !h.fly && h.rest < 0.3) (yaw = f), put();
      // what lies on the ground
      const n = h.next, end = n === LAST || n === -1, wide = n === 3 || n === 5; // prettier-ignore
      glow += (0.88 - glow) * (1 - exp(-20 * dt));
      stripe.visible = want.visible = !api.over && !h.fly && h.rest <= 0;
      want.position.set(X, 0.022, zOf(middle(n)));
      want.scale.set(end ? 0.7 : wide ? 0.88 : BOX, 1, half(n) * 2 * K);
      want.material.opacity = glow;
      stripe.position.set(X, 0.025, zOf(middle(n)));
      stripe.scale.set(want.scale.x, 1, CENTER * 2 * K);
      const r = h.foot;
      foot.visible = ring.visible = r !== null;
      if (r !== null) {
        foot.position.z = ring.position.z = zOf(r);
        foot.position.x = ring.position.x = X;
        foot.rotation.y = yaw + PI;
        ring.scale.setScalar(0.64);
        ring.material.color.set('#ffffff');
      }
      // the stones fly in from Mateo's side, and hop when one treads on a line
      thrown.t += dt;
      shake = max(0, shake - dt * 2.5);
      stones.forEach((s, i) => {
        const row = thrown.set[i],
          k = min(1, max(0, thrown.t - i * 0.15) / 0.5);
        s.visible = row !== undefined;
        if (s.visible) s.position.set(X + 0.9 * (1 - k), 0.035 + 0.8 * (1 - k) + 1.4 * k * (1 - k) + 0.1 * shake * Math.abs(sin(shake * 9)), zOf(row) + 0.1 * (1 - k)); // prettier-ignore
      });
    },
    end() {
      folk?.stage?.('mexico-1', null);
      for (const m of [want, stripe, foot, ring]) m.material.dispose();
      clay.dispose();
    },
  };
}
/** the sole of a shoe in chalk */
function sole() {
  const s = new THREE.Shape(),
    N = 20;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 2 * PI, y = sin(a) * SOLE, w = 0.045 + 0.012 * sin(a) - (Math.abs(y + 0.015) < 0.04 ? 0.008 : 0); // prettier-ignore
    s[i ? 'lineTo' : 'moveTo'](cos(a) * w, y);
  }
  return new THREE.ShapeGeometry(s);
}
