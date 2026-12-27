// What is in the hands in a boat, at a game, at work: oars, a teapot with a very long spout, a bunch of flowers. The same kind of list as in
// props.js, which takes it over. make(b) one piece, or two(a, b) a piece for each bone; set(m, h, t) where it is. h.tip is the Craft of
// doings.js: points in metres from between the feet, x to their real left. Whatever has an end that matters writes it into h.tip.tip (world).
import { THREE } from '../../render.js';
const { sin, cos, PI, max, min, hypot } = Math,
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  D = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  TURN = new THREE.Quaternion(),
  WOOD = '#c98a5c',
  PALE = '#e8c48f',
  DARK = '#3b3040',
  STEEL = '#c9c4d2',
  CREAM = '#fff1d6',
  GONE = 0.001,
  /** a point from between the feet, in the world */
  spot = (o, h, v) => {
    const s = sin(h.yaw),
      c = cos(h.yaw);
    return o.set(h.x + v[0] * c + v[2] * s, h.y + v[1], h.z - v[0] * s + v[2] * c);
  },
  tipOf = (c, v) => {
    const o = (c.tip ||= { x: 0, y: 0, z: 0 });
    o.x = v.x;
    o.y = v.y;
    o.z = v.z;
  },
  /** its own +y along the way from a to b, and turned by `by` about itself */
  along = (m, at, a, b, by = 0) => {
    m.position.copy(at);
    m.quaternion.setFromUnitVectors(UP, D.subVectors(b, a).normalize());
    if (by) m.quaternion.multiply(TURN.setFromAxisAngle(UP, by));
  },
  level = (m, at, yaw, x = 0, z = 0) => {
    m.position.copy(at);
    m.rotation.set(x, yaw, z, 'YXZ');
  },
  is = (h) => (h.tip && typeof h.tip === 'object' ? h.tip : null),
  oar = (b) =>
    b
      .cyl(0.02, 0.02, 0.2, DARK, [0, 0.02, 0], { n: 10 })
      .cyl(0.024, 0.024, 1.45, WOOD, [0, 0.83, 0], { n: 10 })
      .cyl(0.031, 0.031, 0.09, '#8a5636', [0, 0.5, 0], { n: 10 })
      .box([0.13, 0.46, 0.018], '#d8472f', [0, 1.75, 0], { r: 0.008 })
      .box([0.131, 0.1, 0.019], CREAM, [0, 1.62, 0], { r: 0.008 }),
  petals = (b, x, y, z, colour, r = 0.03) => {
    for (let i = 0; i < 6; i++) b.ball(r * 0.62, colour, [x + cos((i * PI) / 3) * r * 0.8, y, z + sin((i * PI) / 3) * r * 0.8], { n: 8, s: [1, 0.55, 1] }); // prettier-ignore
    b.ball(r * 0.5, '#ffd34e', [x, y + r * 0.2, z], { n: 8 });
  },
  held = (up, ahead = 0) => (m, h) => {
    const c = is(h);
    m.position.copy(h.R).addScaledVector(h.n, up);
    m.position.x += sin(h.yaw) * ahead;
    m.position.z += cos(h.yaw) * ahead;
    m.rotation.set(0, h.yaw, 0);
    if (c) m.scale.setScalar(c.k ? 1 : GONE);
  };
export const DOING_THINGS = {
  oars: {
    two: (a, b) => (oar(a), oar(b)),
    set: (m, h) => {
      const c = is(h);
      if (!c?.oars) return;
      m.userData.bones.forEach((b, i) => {
        spot(A, h, c.oars[i].a);
        spot(B, h, c.oars[i].b);
        along(b, A, A, B, (i ? -1 : 1) * 0.2);
      });
    },
  },
  // made 2 m long, with the hand on its top
  paddle: {
    make: (b) => b.cyl(0.016, 0.016, 0.11, DARK, [0, 0, 0], { rot: [0, 0, PI / 2], n: 10 }).cyl(0.015, 0.015, 1.62, WOOD, [0, 0.8, 0], { n: 10 }).box([0.19, 0.4, 0.016], '#2f9e8f', [0, 1.8, 0], { r: 0.008 }).box([0.191, 0.07, 0.017], CREAM, [0, 1.69, 0], { r: 0.008 }), // prettier-ignore
    set: (m, h) => {
      const c = is(h);
      if (!c) return;
      along(m, spot(A, h, c.a), A, spot(B, h, c.b), h.yaw);
      m.scale.setScalar(h.size);
      tipOf(c, B);
    },
  },
  // the rope of a sledge, from its nose to both hands
  tow: {
    make: (b) => b.rope([[0, 0, 0], [0, -0.07, 0.22], [0, -0.16, 0.42], [0, -0.26, 0.6]], 0.009, '#d8472f', { m: 6, n: 12 }).cyl(0.014, 0.014, 0.27, WOOD, [0, 0, 0], { rot: [0, 0, PI / 2], n: 10 }), // prettier-ignore
    set: (m, h) => {
      A.lerpVectors(h.L, h.R, 0.5);
      level(m, A, h.yaw);
    },
  },
  bag: {
    make: (b) => b.ball(0.042, '#e8747c', [0, 0, 0], { n: 14, s: [1.1, 0.75, 1] }).cyl(0.02, 0.012, 0.022, CREAM, [0, 0.035, 0], { n: 10 }), // prettier-ignore
    set: held(0.04),
  },
  steel: {
    make: (b) => b.ball(0.037, '#aeb0bd', [0, 0, 0], { n: 20 }).ring(0.0368, 0.0016, '#7d7f8d', [0, 0, 0], { n: 24, m: 5 }), // prettier-ignore
    set: held(0.036),
  },
  pebble: {
    make: (b) => b.ball(0.036, '#8c8f9c', [0, 0, 0], { n: 14, s: [1.15, 0.36, 0.95] }),
    set: held(0.02),
  },
  skewer: {
    two: (a, b) => {
      a.cyl(0.0085, 0.006, 1.0, '#8a5636', [0, 0.45, 0], { n: 7 });
      b.cyl(0.021, 0.021, 0.045, '#fff6ee', [0, 0, 0], { n: 14 });
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      spot(A, h, c.a);
      spot(B, h, c.b);
      along(a, A, A, B, c.turn);
      along(b, B, A, B, c.turn);
      tipOf(c, B);
      // a game has a marshmallow of its own, one that gets brown
      if (c.bare) b.scale.setScalar(GONE);
    },
  },
  sandbrush: {
    make: (b) => b.cyl(0.011, 0.014, 0.165, WOOD, [0, 0.038, 0], { n: 10 }).cyl(0.017, 0.017, 0.022, STEEL, [0, 0.123, 0], { n: 12 }).cyl(0.017, 0.028, 0.055, PALE, [0, 0.16, 0], { n: 12, s: [1, 1, 0.6] }), // prettier-ignore
    set: (m, h) => {
      const c = is(h);
      if (!c) return;
      along(m, h.R, h.R, spot(B, h, c.b), 0);
      tipOf(c, B);
    },
  },
  // a twisted strip of paper, and a hook that is hardly there
  paperhook: {
    make: (b) => b.box([0.012, 0.17, 0.004], CREAM, [0, -0.085, 0], { r: 0.002 }).box([0.013, 0.02, 0.005], '#d8472f', [0, -0.01, 0], { r: 0.002 }).rope([[0, -0.165, 0], [0, -0.195, 0], [0.008, -0.203, 0], [0.014, -0.193, 0]], 0.0022, '#7d7f8d', { m: 5, n: 10 }), // prettier-ignore
    set: (m, h, t) => {
      level(m, h.R, h.yaw + 0.3 * sin(t * 1.7), 0, 0.05 * sin(t * 2.6));
      const c = is(h);
      if (c) tipOf(c, B.set(h.R.x, h.R.y - 0.2, h.R.z));
    },
  },
  teapot: {
    two: (a, b) => {
      // the pot hangs under the hand that has its handle, the spout is one straight pipe
      a.ball(0.092, '#c97a3a', [0, -0.03, 0.115], { n: 20, s: [1, 0.92, 1] }).cyl(0.034, 0.045, 0.028, '#a85f2a', [0, 0.058, 0.115], { n: 16 }).ball(0.014, '#a85f2a', [0, 0.083, 0.115], { n: 10 }).cyl(0.05, 0.056, 0.02, '#a85f2a', [0, -0.112, 0.115], { n: 16 }).rope([[0, 0.04, 0.05], [0, 0.055, -0.02], [0, 0, -0.035], [0, -0.06, -0.01], [0, -0.08, 0.05]], 0.011, '#a85f2a', { m: 8, n: 18 }).cyl(0.017, 0.007, 0.8, '#d98d4a', [0, -0.005, 0.56], { rot: [PI / 2, 0, 0], n: 12 }).cyl(0.026, 0.017, 0.07, '#a85f2a', [0, -0.012, 0.205], { rot: [PI / 2, 0, 0], n: 12 }); // prettier-ignore
      b.cyl(0.0055, 0.0035, 1, '#d9a24a', [0, -0.5, 0], { n: 8 });
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      spot(A, h, c.a);
      spot(B, h, c.b);
      D.subVectors(B, A);
      a.position.copy(h.R);
      a.rotation.set(-Math.atan2(D.y, hypot(D.x, D.z)), Math.atan2(D.x, D.z), 0, 'YXZ');
      a.scale.setScalar(h.size);
      B.copy(h.R).addScaledVector(D.normalize(), 0.955 * h.size);
      tipOf(c, B);
      // the tea falls straight down from the end of it
      const f = c.flow * max(0, B.y - h.y - c.cup);
      b.position.copy(B);
      b.scale.set(1, max(GONE, f), 1);
      if (!(f > 0.01)) b.scale.setScalar(GONE);
    },
  },
  camera: {
    make: (b) => b.box([0.125, 0.076, 0.045], DARK, [0, 0, 0], { r: 0.01 }).box([0.127, 0.03, 0.047], '#c98a5c', [0, -0.008, 0], { r: 0.008 }).cyl(0.03, 0.03, 0.045, DARK, [0, -0.004, 0.04], { rot: [PI / 2, 0, 0], n: 18 }).cyl(0.023, 0.023, 0.006, '#8fc4d8', [0, -0.004, 0.063], { rot: [PI / 2, 0, 0], n: 18 }).box([0.04, 0.02, 0.035], DARK, [0, 0.044, 0], { r: 0.006 }).cyl(0.008, 0.008, 0.01, '#d8472f', [-0.042, 0.042, 0], { n: 10 }), // prettier-ignore
    set: (m, h) => {
      const c = is(h);
      A.lerpVectors(h.L, h.R, 0.5);
      level(m, A, h.yaw, c ? -c.turn : 0);
      if (c) tipOf(c, B.set(A.x + sin(h.yaw) * 0.06, A.y, A.z + cos(h.yaw) * 0.06));
    },
  },
  // half finished: ribs all round, paper on some of them. And the sheet that is next
  lantern: {
    two: (a, b) => {
      for (let i = 0; i < 8; i++) {
        const u = (i * PI) / 4,
          P = [];
        for (let k = 0; k <= 8; k++) {
          const v = (k / 8) * PI,
            r = 0.045 + 0.085 * sin(v);
          P.push([sin(u) * r, 0.02 + 0.24 * (k / 8), cos(u) * r]);
        }
        a.rope(P, 0.0035, WOOD, { m: 5, n: 16 });
      }
      a.lathe([[0.045, 0.02], [0.077, 0.05], [0.108, 0.08], [0.126, 0.11], [0.13, 0.14], [0.126, 0.17], [0.108, 0.2], [0.077, 0.23], [0.045, 0.26]].map(([r, y]) => [r * 0.965, y]), '#f0a35c', [0, 0, 0], { n: 8 }).cyl(0.05, 0.05, 0.016, DARK, [0, 0.012, 0], { n: 16 }).cyl(0.05, 0.05, 0.016, DARK, [0, 0.264, 0], { n: 16 }); // prettier-ignore
      b.box([0.1, 0.004, 0.2], '#ffd9a0', [0, 0, 0], { r: 0.002 });
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      level(a, spot(A, h, c.a), h.yaw + c.turn);
      a.scale.setScalar(h.size);
      // it lies under the palm, whichever way that looks
      b.position.copy(h.R).addScaledVector(h.n, 0.012);
      b.quaternion.setFromUnitVectors(UP, D.copy(h.n).normalize());
      b.scale.setScalar(max(GONE, c.k * h.size));
    },
  },
  bunch: {
    two: (a, b) => {
      const F = [[0, 0.21, 0, '#ff8a3d'], [0.045, 0.19, 0.02, '#e8478b'], [-0.045, 0.185, 0.015, '#ffb13d'], [0.015, 0.18, 0.055, '#fff1d6'], [-0.02, 0.2, -0.045, '#e8478b'], [0.05, 0.165, -0.035, '#ff8a3d'], [-0.055, 0.165, -0.03, '#ffb13d']]; // prettier-ignore
      for (const [x, y, z, c] of F) {
        a.rope([[x * -0.35, -0.13, z * -0.35], [0, 0, 0], [x, y, z]], 0.0032, '#4f9a4a', { m: 5, n: 8 });
        petals(a, x, y, z, c, 0.036);
      }
      for (const s of [1, -1]) a.ball(0.03, '#5fae55', [0.05 * s, 0.1, 0.03 * -s], { n: 8, s: [0.9, 1.3, 0.25] });
      b.rope([[0, -0.15, 0], [0, 0, 0], [0.004, 0.17, 0]], 0.0034, '#4f9a4a', { m: 5, n: 8 }).ball(0.022, '#5fae55', [0.02, 0.07, 0], { n: 8, s: [1.1, 0.35, 0.5] }); // prettier-ignore
      petals(b, 0.004, 0.175, 0, '#ff8a3d', 0.04);
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      level(a, h.L, h.yaw + (c ? c.turn : 0), 0.22, 0.1 * h.m);
      level(b, h.R, h.yaw, 0.12, -0.12 * h.m);
      b.scale.setScalar(c ? max(GONE, c.k) : 1);
    },
  },
  // a lump on the wheel, as high and as wide as the hands have it: made 1 m wide and 1 m high
  clay: {
    make: (b) => b.lathe([[0, 0], [0.86, 0], [0.98, 0.08], [1, 0.3], [0.93, 0.6], [0.97, 0.88], [1.0, 1], [0.84, 0.99], [0.72, 0.8], [0, 0.72]], '#b5553a', [0, 0, 0], { n: 28 }), // prettier-ignore
    set: (m, h) => {
      const c = is(h);
      if (!c) return;
      const y = c.k * h.size,
        r = c.r * h.size;
      level(m, spot(A, h, c.a), c.turn);
      // hardly to be seen, and yet it goes round
      m.rotation.set(0.012 * sin(c.turn), c.turn, 0.012 * cos(c.turn), 'YXZ');
      m.scale.set(r, y, r);
      tipOf(c, B.copy(A).setY(A.y + y));
    },
  },
  plane: {
    two: (a, b) => {
      a.box([0.27, 0.05, 0.062], WOOD, [0, 0.028, 0], { r: 0.008 }).box([0.275, 0.008, 0.064], STEEL, [0, 0.004, 0], { r: 0.003 }).ball(0.021, '#8a5636', [0.105, 0.07, 0], { n: 12 }).box([0.03, 0.075, 0.026], '#8a5636', [-0.095, 0.08, 0], { r: 0.01, rot: [0, 0, 0.3] }).box([0.012, 0.075, 0.045], STEEL, [0.012, 0.07, 0], { r: 0.003, rot: [0, 0, 0.6] }); // prettier-ignore
      // the shaving that curls out of it
      const P = [];
      for (let i = 0; i <= 14; i++) P.push([sin(i * 0.75) * (0.034 - i * 0.0014), 0.075 + cos(i * 0.75) * (0.034 - i * 0.0014), i * 0.002 - 0.014]); // prettier-ignore
      b.rope(P, 0.005, PALE, { m: 5, n: 40 });
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      spot(A, h, c.a);
      level(a, A, h.yaw + (h.m < 0 ? PI : 0));
      a.scale.setScalar(h.size);
      level(b, A, h.yaw + (h.m < 0 ? PI : 0));
      b.position.y += 0.035;
      b.scale.setScalar(max(GONE, 1 - c.k));
    },
  },
  fish: {
    two: (a, b) => {
      a.ball(0.055, '#7fa3b8', [0, 0.034, 0], { n: 18, s: [2.7, 0.62, 1] }).ball(0.046, '#e6eef0', [0.01, 0.026, 0.012], { n: 14, s: [2.6, 0.5, 0.9] }).ball(0.007, '#2a1420', [0.115, 0.055, 0.018], { n: 8 }).cyl(0.012, 0.055, 0.075, '#5f8499', [-0.17, 0.034, 0], { rot: [0, 0, PI / 2], n: 10, s: [1, 1, 0.3] }).box([0.09, 0.012, 0.035], '#5f8499', [-0.01, 0.04, -0.055], { r: 0.005, rot: [0.3, 0, 0] }); // prettier-ignore
      b.box([0.026, 0.02, 0.1], WOOD, [0, 0.004, -0.02], { r: 0.008 }).box([0.05, 0.012, 0.03], STEEL, [0, -0.01, 0.045], { r: 0.004 }); // prettier-ignore
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      level(a, spot(A, h, c.a), h.yaw + (h.m < 0 ? PI : 0));
      a.scale.setScalar(h.size);
      level(b, h.R, h.yaw + 0.4 * h.m, 0.25);
      b.position.y -= 0.012;
    },
  },
  summitbook: {
    two: (a, b) => {
      for (const s of [1, -1]) a.box([0.118, 0.012, 0.165], '#3f6f5a', [0.06 * s, 0, 0], { r: 0.004, rot: [0, 0, -0.06 * s] }).box([0.108, 0.012, 0.152], CREAM, [0.057 * s, 0.009, 0], { r: 0.003, rot: [0, 0, -0.06 * s] }); // prettier-ignore
      for (let i = 0; i < 5; i++) a.box([0.08, 0.001, 0.0035], '#8f9ab0', [0.056, 0.018, -0.05 + i * 0.022], { rot: [0, 0, -0.06] }); // prettier-ignore
      b.cyl(0.0048, 0.0048, 0.12, '#ffd34e', [0, 0.03, 0], { n: 7 }).cyl(0.0048, 0.001, 0.02, CREAM, [0, -0.04, 0], { n: 7 }); // prettier-ignore
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      if (c.k) level(a, A.copy(h.L).setY(h.L.y + 0.018), h.yaw, 0.16);
      else level(a, spot(A, h, c.a).setY(h.y + c.a[1] + 0.008), h.yaw);
      level(b, h.R, h.yaw, -0.45, -0.3 * h.m);
      b.position.y -= 0.004;
    },
  },
  // one end in each hand, and between them what becomes a figure of eight
  climbrope: {
    two: (a, b) => {
      a.rope([[0, 0, 0], [0.012, -0.07, 0.012], [0.02, -0.2, 0], [0.005, -0.36, 0.01], [0.02, -0.5, 0]], 0.0075, '#e8472f', { m: 7, n: 20 }); // prettier-ignore
      const P = [];
      for (let i = 0; i <= 28; i++) {
        const u = (i / 28) * 2 * PI;
        P.push([sin(u) * 0.042, sin(2 * u) * 0.03, cos(u) * 0.009]);
      }
      b.rope(P, 0.0078, '#e8472f', { m: 7, n: 60 }).rope(P.map(([x, y, z]) => [x * 0.93, y * 0.8, z + 0.009]), 0.0045, '#ffd34e', { m: 6, n: 60 }); // prettier-ignore
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        c = is(h);
      if (!c) return;
      level(a, h.R, h.yaw);
      A.lerpVectors(h.L, h.R, 0.5);
      level(b, A, h.yaw);
      const w = max(0.045, h.L.distanceTo(h.R) / 2);
      // it reaches from hand to hand, and pulled tight it is a small thing
      b.scale.set(w / 0.042, min(1.6, 0.25 + 1.3 * c.k) * (1 - 0.45 * c.turn), 1);
    },
  },
  incense: {
    make: (b) => {
      for (const [x, z] of [[-0.006, 0], [0.006, 0], [0, 0.008]]) b.cyl(0.0022, 0.0022, 0.2, '#a5452f', [x * 1.6, 0.13, z * 1.6], { n: 6 }).cyl(0.0024, 0.0024, 0.05, PALE, [x * 1.3, 0.01, z * 1.3], { n: 6 }).ball(0.0036, '#ffb13d', [x * 1.6, 0.232, z * 1.6], { n: 6 }); // prettier-ignore
      return b;
    },
    set: (m, h) => {
      const c = is(h);
      A.lerpVectors(h.L, h.R, 0.5);
      level(m, A, h.yaw, 0.12 + (c ? c.turn : 0));
      if (c) tipOf(c, B.set(0, 0.23, 0).applyQuaternion(m.quaternion).add(A));
    },
  },
};
