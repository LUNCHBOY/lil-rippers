// What moves and answers on the river: the animals, the boats, the fire, and what hands can start.
import { THREE } from '../../../render.js';
import { afloat } from './boats.js';
import { wild } from './herd.js';
import { hidden } from './secrets.js';
import { flame } from './camp.js';
import { FIRE, G } from './plan.js';
import { WATER, landAt } from './ground.js';
import { C } from './look.js';
import { HUE } from '../kit/draw.js';
import { lens } from './near.js';
import { some, real, steady } from '../kit/sound.js';
const { sin, cos, PI, max, min, exp, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  one = (name, gain, rate = 1, wide = 0.08) => ({ wait: null, play: (k) => k.sample(name, gain, rate * some(1 - wide, 1 + wide)) }),
  two = (a, ga, ra, b, gb, rb) => ({ wait: null, play: (k) => (k.sample(a, ga, ra * some(0.93, 1.07)), k.sample(b, gb, rb * some(0.93, 1.07))) }); // prettier-ignore
/** what the kit alone can do: heard until the river's own sounds are there */
const OLD = {
  stroke: two('splash', 0.13, 0.8, 'wood', 0.04, 0.8),
  lap: one('water', 0.09, 0.55, 0.2),
  bump: two('knock', 0.2, 0.6, 'wood', 0.18, 0.7),
  board: two('wood', 0.16, 0.7, 'water', 0.1, 0.6),
  rumble: one('purr', 0.34, 0.36),
  dive: one('splash', 0.24, 0.62),
  snort: one('puffer', 0.24, 0.6),
  yawn: one('bulldog', 0.15, 0.42),
  leap: two('splash', 0.12, 1.1, 'soft', 0.12, 1),
  slide: two('slide', 0.2, 0.6, 'splash', 0.14, 0.8),
  eagle: { wait: null, play: (k) => (k.sample('gull', 0.2, 1.24), k.sample('gull', 0.13, 1.5)) },
  weavers: {
    wait: [2.5, 6],
    play: (k) => (k.sample('bird', 0.12, some(1.3, 1.6)), k.sample('bird', 0.09, some(1.7, 2.0))),
  },
  doves: { wait: [5, 13], play: (k) => k.sample('coo', 0.13, some(0.8, 0.95)) },
  insects: { wait: [1.6, 3.4], play: (k) => k.sample('insect', 0.06, some(0.8, 1.2)) },
  crackle: { wait: [0.6, 1.7], play: (k) => k.sample('fire', 0.12, some(0.9, 1.15)) },
  reeds: { wait: [3, 8], play: (k) => k.sample('leaves', 0.11, some(0.62, 0.8)) },
  rustle: one('leaves', 0.3, 0.8),
  shutter: two('tick', 0.22, 1.5, 'snap', 0.1, 1.3),
  pan: one('ring', 0.2, 0.9, 0.02),
  bleat: { wait: null, play: (k) => k.sample('whinny', 0.13, some(1.7, 2.0)) },
  kick: one('soft', 0.3, 1.2),
  goal: one('crowd', 0.2, 1.1),
  ...Object.fromEntries([1, 1.125, 1.25, 1.5, 1.68, 2, 2.25, 2.5].map((r, i) => ['bar' + i, { wait: null, play: (k) => (k.sample('wood', 0.17, 1.15 * r), k.sample('glass', 0.05, 0.5 * r)) }])), // prettier-ignore
};
const MAKE = {
  ...OLD,
  stroke: real('cuando/paddle', -30, OLD.stroke),
  lap: steady('cuando/river-lap', -37, OLD.lap),
  wade: OLD.lap,
  bump: real('cuando/canoe-bump', -27, OLD.bump),
  board: real('cuando/canoe-step', -28, OLD.board),
  rumble: real('cuando/elephant-rumble', -26, OLD.rumble, { or: ['cuando/elephant-blow', -29, 0.25] }),
  dive: real('cuando/big-dive', -27, OLD.dive),
  snort: real('cuando/hippo-snort', -29, OLD.snort, { then: ['cuando/hippo-grunt', -28, 0.65, 0.6] }),
  yawn: real('cuando/hippo-yawn', -30, OLD.yawn),
  leap: real('cuando/antelope-run', -29, OLD.leap),
  slide: real('cuando/croc-slide', -28, OLD.slide),
  eagle: real('cuando/fish-eagle', -26, OLD.eagle),
  weavers: real('cuando/weavers', -35, OLD.weavers, { wait: [4, 10] }),
  insects: steady('cuando/insects', -43, OLD.insects),
  reeds: real('cuando/reeds', -37, OLD.reeds, { wait: [4, 10] }),
  rustle: real('cuando/reeds-part', -29, OLD.rustle),
  shutter: real('cuando/camera', -28, OLD.shutter),
  bleat: real('cuando/goat', -29, OLD.bleat),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['bar' + (n - 1), real('cuando/silimba-' + n, -27, OLD['bar' + (n - 1)], { wide: 0 })])), // prettier-ignore
};
/** W0: the river, see river.js */
export function life(L, W0) {
  L.hear(
    [
      ...[-14, -7, 0, 7, 13].map((z, i, all) => ({ kind: 'lap', wait: [0.7, 1.4], at: [-2.4, WATER, z], to: [-2.4, WATER, all[i + 1] ?? z], r: 9, vol: 0.8 })), // prettier-ignore
      ...[-9, 0, 8].map((z, i, all) => ({ kind: 'lap', wait: [0.8, 1.6], at: [-24, WATER, z], to: [-24, WATER, all[i + 1] ?? z], r: 9, vol: 0.8 })), // prettier-ignore
      { kind: 'weavers', at: [-2.4, 5.6, -9.0], r: 15 },
      { kind: 'weavers', at: [-3.4, 5.4, -8.2], r: 13 },
      { kind: 'doves', at: [18.9, 5, 3.2], r: 20 },
      { kind: 'doves', at: [-31.6, 4, 1.4], r: 20 },
      { kind: 'crackle', at: [FIRE.x, 0.3, FIRE.z], r: 8 },
      { kind: 'crackle', at: G.at('kitchen', -1.6, -1, 0.8), r: 7 },
      { kind: 'reeds', at: [-9, 1, 14.5], r: 15 },
      { kind: 'reeds', at: [-3, 1, -21], r: 15 },
      ...[[24, -14], [23, 12], [6, 20], [-38, -8], [-36, 12]].map(([x, z]) => ({ kind: 'insects', at: [x, 0.3, z], r: 11 })), // prettier-ignore
      { kind: 'cups', at: G.at('canteen', 0, -0.5, 1.1), r: 8 },
    ],
    MAKE,
  );
  const H = wild({ ring: W0.ring, play: (...a) => L.play(...a) });
  L.group.add(H.mesh);
  L.done.push(H.drop);
  const F = afloat(L, W0, H);
  let wet = 0,
    was = null;
  L.each((dt) => {
    W0.tick(dt);
    const s = L.app?.screen,
      me = s?.me || null;
    H.tick(dt, me, !!me?.ride);
    const cam = L.app?.cam;
    if (cam) H.look(cam.position.x, cam.position.z, lens(cam));
    // whoever wades leaves rings too
    if (me && !me.ride && was) {
      wet += hypot(me.x - was.x, me.z - was.z);
      if (wet > 0.75) (wet = 0), (me.y ?? 0) < WATER - 0.05 && landAt(me.x, me.z) < WATER - 0.05 && (W0.ring(me.x, me.z, 0.85, 1.5), L.play('wade', [me.x, WATER, me.z], 9, 1.2)); // prettier-ignore
    }
    if (me) ((was ||= { x: 0, z: 0 }), (was.x = me.x), (was.z = me.z));
  });
  // ---- the small hippo under the landing stage
  L.hide(() => ((H.kid.glad = 6.4), W0.ring(H.kid.x, H.kid.z, 1.8, 2.2), L.play('dive', [H.kid.x, 0, H.kid.z], 14, 1), L.play('yawn', [H.kid.x, 0, H.kid.z], 16, 1))); // prettier-ignore
  hidden(L, { H, F });
  (fire(L), hands(L, H), birds(L));
}
/** flames: three drawn, one after the other, and sparks for whoever stirs */
function fire(L) {
  for (const [x, y, z, k] of [
    [FIRE.x, 0.06, FIRE.z, 1.15],
    [...G.at('kitchen', -1.62, -1.05, 0.52), 0.55],
  ]) {
    // prettier-ignore
    const m = [0, 1, 2].map((i) => L.put((out) => flame(out, i), [x, y, z], i));
    L.each((dt, t) => m.forEach((g, i) => ((g.visible = ((t * 8 + x) | 0) % 3 === i), g.scale.set(k, k * (1 + 0.14 * sin(t * 11 + x)), k)))); // prettier-ignore
  }
  const sparks = Array.from({ length: 9 }, () =>
    L.put((out) => out.box([0, 0, 0], [0.032, 0.032, 0.032], { m: 'glow', c: '#ffd873', s: null })),
  );
  let s = 9;
  for (const g of sparks) g.visible = false;
  L.touch(
    'fire',
    'Stir the fire',
    [FIRE.x, 0.5, FIRE.z],
    1.75,
    () => ((s = 0), L.play('crackle', [FIRE.x, 0.4, FIRE.z], 14, 2.4)),
  );
  L.each((dt) => {
    if (s > 2) return;
    s += dt;
    sparks.forEach((g, i) => {
      const t = s * 1.1 - i * 0.05;
      g.visible = t > 0 && t < 1.5 && s < 2;
      g.position.set(
        FIRE.x + 0.3 * sin(i * 2.4 + t * 3) * (0.4 + t),
        0.4 + t * (1.5 + (i % 3) * 0.4),
        FIRE.z + 0.3 * cos(i * 2.4 + t * 2) * (0.4 + t),
      );
      g.rotation.set(t * 5, t * 7 + i, 0);
    });
  });
}
function hands(L, H) {
  // ---- a silimba by the fire: ten bars of wood over gourds. It plays a little tune, a new one each time
  const at = [FIRE.x - 2.6, 0, FIRE.z - 2.35],
    yaw = 0.9;
  L.put(
    (out) => {
      for (const z of [-0.2, 0.2]) out.rod([-0.78, 0.44, z], [0.78, 0.44, z], 0.026, W(C.pole2, { seg: 6 }));
      for (const x of [-0.74, 0.74])
        for (const z of [-0.2, 0.2]) out.rod([x, 0, z * 1.35], [x, 0.44, z], 0.024, W(C.pole2, { seg: 6 }));
      for (let i = 0; i < 10; i++) {
        const x = -0.68 + i * 0.151, r = 0.085 - i * 0.0042; // prettier-ignore
        out.lathe([x, 0.4 - r * 2.9, 0], [[0, 0], [r * 0.7, r * 0.3], [r, r * 1.1], [r * 0.7, r * 1.9], [r * 0.4, r * 2.5], [r * 0.45, r * 2.8]], W(i % 2 ? '#c98f4e' : '#b97a45', { seg: 9 })); // prettier-ignore
      }
    },
    at,
    yaw,
  );
  // ten bars and one draw: copies of one, each as long as it sounds
  const wood = L.put((out) => out.box([0, 0, 0], [0.125, 0.03, 1], W('#96583c')), [at[0], 0.485, at[2]], yaw),
    bar = wood.isMesh ? wood : wood.getObjectByProperty('isMesh', true),
    row = new THREE.InstancedMesh(bar.geometry, bar.material, 10),
    M = new THREE.Matrix4(),
    bars = Array.from({ length: 10 }, (_, i) => ({ v: 0, x: -0.68 + i * 0.151, l: 0.68 - i * 0.024 })),
    lay = () => {
      bars.forEach((b, i) => row.setMatrixAt(i, M.makeScale(1, 1, b.l).setPosition(b.x, -0.02 * sin(b.v * PI), 0)));
      row.instanceMatrix.needsUpdate = true;
    };
  bar.removeFromParent();
  row.receiveShadow = true;
  row.frustumCulled = false;
  wood.add(row);
  lay();
  const TUNES = [[0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 0], [7, 5, 4, 5, 7, 4, 2, 4, 0, 2, 0], [0, 0, 4, 5, 4, 2, 3, 2, 1, 0, 0, 7]]; // prettier-ignore
  let tune = 0,
    note = 99,
    beat = 0;
  L.touch(
    'silimba',
    'Play the silimba',
    [at[0], 0.6, at[2]],
    1.35,
    () => ((tune = (tune + 1) % 3), (note = 0), (beat = 0)),
  );
  L.each((dt) => {
    if (bars.some((b) => b.v > 0)) (bars.forEach((b) => (b.v = max(0, b.v - dt * 5))), lay());
    const q = TUNES[tune];
    if (note >= q.length || (beat -= dt) > 0) return;
    beat = note % 4 === 3 ? 0.36 : 0.2;
    L.play('bar' + q[note], [at[0], 0.5, at[2]], 16, 1);
    bars[q[note++] + 1].v = 1;
  });
  // ---- Mwangala's pan calls everybody to the table
  const [px, py, pz] = G.at('kitchen', -2.2, 0.35, 1.95),
    pan = L.put((out) => { out.rod([0, 0.24, 0], [0, 0.0, 0], 0.008, W(C.pole2, { seg: 4 })); out.lathe([0, -0.2, 0], [[0, 0], [0.17, 0.012], [0.2, 0.05], [0.185, 0.05], [0.16, 0.024], [0, 0.016]], W('#5a5670', { seg: 16, tilt: [0, PI / 2, 0], two: 1 })); }, [px, py, pz], G.kitchen.rot * PI / 180), // prettier-ignore
    sw = { a: 0, v: 0 };
  L.touch('pan', 'Ring for supper', [px, 1.5, pz], 1.25, () => ((sw.v += 5), L.play('pan', [px, py, pz], 22, 1)));
  L.each((dt) => (pan.rotation.x = L.swing(sw, dt, 34, 1.2)));
  // ---- the goat in the beached boat, and a ball for whoever wants to shoot
  const g = H.goats[2];
  L.touch(
    'goat',
    'Stroke the goat',
    [g.hx, 0.9, g.hz],
    1.5,
    () => ((g.act = 'watch'), (g.t = 2.5), L.play('bleat', [g.hx, 0.8, g.hz], 14, 1)),
  );
  const goal = [-36.6, -11.6],
    spot = [-33.7, 0.13, -11.2],
    ball = L.put((out) => { out.ball([0, 0, 0], 0.13, W('#fff3dc', { seg: 12, rings: 8 })); for (let i = 0; i < 6; i++) { const a = i * 1.05, y = i % 2 ? 0.06 : -0.06; out.ball([cos(a) * 0.098, y, sin(a) * 0.098], 0.045, W(i % 2 ? HUE.cobalt : C.red, { seg: 6, rings: 4 })); } }, spot), // prettier-ignore
    b = { t: 9, side: 1 };
  L.touch('ball', 'Shoot', [spot[0], 0.3, spot[2]], 1.3, () => {
    if (b.t < 2.4) return;
    ((b.t = 0), (b.side = -b.side));
    L.play('kick', spot, 14, 1);
  });
  L.each((dt) => {
    if (b.t > 2.4) return;
    const old = b.t;
    b.t += dt;
    const k = min(1, b.t / 0.62),
      to = [goal[0] - 0.55, 0.13, goal[1] + b.side * 0.72];
    if (old < 0.62 && b.t >= 0.62) L.play('goal', [goal[0], 1, goal[1]], 22, 0.8);
    if (b.t < 1.5)
      ball.position.set(spot[0] + (to[0] - spot[0]) * k, 0.13 + 1.25 * sin(k * PI) * (1 - 0.3 * k), spot[2] + (to[2] - spot[2]) * k); // prettier-ignore
    else {
      const q = min(1, (b.t - 1.5) / 0.9); // and rolls back to where the next one stands
      ball.position.set(to[0] + (spot[0] - to[0]) * q, 0.13, to[2] + (spot[2] - to[2]) * q);
    }
    ball.rotation.z += dt * (b.t < 1.5 ? 12 * exp(-b.t * 1.5) : -9);
  });
}
/** guinea fowl between the tents, bee-eaters at the old tree, cranes far up */
function birds(L) {
  L.flock({ at: [15.4, 15.6], r: 1.3, n: 7, k: 2.0, c: '#5a5a80', head: '#e9e2ee', neck: '#4a76b8', beak: C.coral, tips: '#3a3860', perch: [[16.9, 3.3, 18.0, 1.4, 0.8]], sound: 'wings' }); // prettier-ignore
  L.flock({ at: [2.0, -14.9], y: 0.0, r: 0.8, n: 8, k: 0.95, c: '#e4487f', head: '#1f8a8f', neck: '#1f8a8f', beak: '#22264f', tips: '#c23468', perch: [[-0.6, 5.0, -10.4, 2.0, 0.6], [2.6, 4.3, -12.4, 1.2, 0.8]] }); // prettier-ignore
  L.sky({ n: 7, r: 30, y: 17, at: [-14, -14], c: '#6f6288', size: 1.5, speed: 0.07 });
}
