// What one cannot see is not drawn. The mall is eight rooms that open into each other; from the one the camera is in, one looks through the openings
// into the next, and through those further on. A part no opening shows is left out, whatever it holds.
//   zones(L)   once, when the place is built. Splits what the map kit keeps in one piece (lamplight, small lines, thin things) by part as well
import { THREE } from '../../../render.js';
import { H, STEP, WEST, TREES, FORK, FOODS, SHORE, PORCH, LODGE, G } from './plan.js';
const { min, max } = Math,
  w = H.w,
  X = (x, z0, z1, h) => [[x, 0, z0], [x, 0, z1], [x, h, z1], [x, h, z0]], // prettier-ignore
  Z = (z, x0, x1, h) => [[x0, 0, z], [x1, 0, z], [x1, h, z], [x0, h, z]], // prettier-ignore
  /** a room: x0, z0, x1, z1. The first that holds the camera counts */
  ROOMS = {
    brook: [[SHORE.x0 - 3, SHORE.z0 - 1, SHORE.x1, SHORE.z1 + 2]],
    far: [[SHORE.x1, WEST - w - 6, STEP.x0, WEST + w + 2]],
    step: [[STEP.x0, STEP.z0 - 6, STEP.x1, STEP.z1 + 7]],
    west: [[STEP.x1, -w - 2, -15.85, w + 2]],
    court: [[-15.85, -H.c - 2, 13.4, H.c + 9], [-w - 2, FORK.z1, w + 6, -H.c - 2]],
    east: [[13.4, PORCH.z0 - 3, PORCH.x1 + LODGE.depth + 1, PORCH.z1 + 3]],
    food: [[FORK.x0 - 2, FORK.z0, FOODS.x1, FORK.z1], [FOODS.x0 + 0.1, FOODS.z0 - 3, FOODS.x1, FOODS.z1 + 3]],
    trees: [[TREES.x0 - 1, TREES.z0 - 3, TREES.x1 + 1, TREES.z1], [-w, TREES.z1, w, FORK.z0]],
  }, // prettier-ignore
  /** openings: from, to, four corners. A little larger than they are, for what stands in them */
  DOORS = [
    ['brook', 'far', X(SHORE.x1, WEST - w, WEST + w, SHORE.h)],
    ['far', 'step', X(STEP.x0, WEST - w, WEST + w, STEP.h)],
    ['step', 'west', X(STEP.x1, -w, w, STEP.h)],
    ['west', 'court', X(-15.85, -w, w, 6.6)],
    ['court', 'east', X(13.4, -w, w, 6.2)],
    ['court', 'food', Z(FORK.z1, -w, w, FORK.h)],
    ['food', 'trees', Z(FORK.z0, -w, w, FORK.h)],
    ['food', 'far east', X(FOODS.x1, FOODS.z0, FOODS.z1, FOODS.h1)],
    ['court', 'far south', Z(18.4, -w, w, 6)],
    ['step', 'far south', Z(STEP.z1, G.side.at[0] - 2.2, G.side.at[0] + 2.2, 3.2)],
    ['step', 'far north', Z(STEP.z0, G.way1.at[0] - 1.3, G.way1.at[0] + 1.3, 3.2)],
    ['far', 'far north', Z(WEST - w, G.way2.at[0] - 1.3, G.way2.at[0] + 1.3, 3.2)],
  ];
/** the part a point is in, or '' */
export const roomAt = (x, z) => { for (const k in ROOMS) for (const [a, b, c, d] of ROOMS[k]) if (x >= a && x <= c && z >= b && z <= d) return k; return ''; }; // prettier-ignore
const v = new THREE.Vector4(),
  M = new THREE.Matrix4(),
  ALL = [-1, -1, 1, 1];
/** the piece of the picture an opening covers, cut to what one saw it through. null: nothing of it */
const through = (P, by) => {
  let a = 9, b = 9, c = -9, d = -9, behind = 0; // prettier-ignore
  for (const [x, y, z] of P) {
    v.set(x, y, z, 1).applyMatrix4(M);
    // behind the eye: the opening goes on past the edge of the picture. On the safe side: all of it
    if (v.w < 0.25) {
      behind++;
      continue;
    }
    (a = min(a, v.x / v.w)), (b = min(b, v.y / v.w)), (c = max(c, v.x / v.w)), (d = max(d, v.y / v.w));
  }
  if (behind === 4) return null;
  if (behind) return by;
  (a = max(a - 0.02, by[0])), (b = max(b - 0.02, by[1])), (c = min(c + 0.02, by[2])), (d = min(d + 0.02, by[3]));
  return a < c && b < d ? [a, b, c, d] : null;
};
/** the parts one sees from `at`, whose picture is `cam`. Pure but for the matrix */
export function seen(cam, out = new Set(), near = new Set()) {
  out.clear();
  near.clear();
  const me = roomAt(cam.position.x, cam.position.z);
  if (!me) return null;
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const go = (room, by, from, n) => {
    out.add(room);
    if (n > 7) return;
    for (const [p, q, P] of DOORS) {
      const next = p === room ? q : q === room ? p : '';
      if (!next || next === from) continue;
      const k = through(P, by);
      if (k) go(next, k, room, n + 1);
    }
  };
  go(me, ALL, '', 0);
  // of the next rooms the walls stay: they keep the sun out of this one
  for (const [p, q] of DOORS) if (!q.startsWith('far ')) p === me ? near.add(q) : q === me && near.add(p);
  return out;
}
export function zones(L) {
  const { visual, outs } = L.map,
    parts = new Map(), // cell -> meshes
    put = (cell, m) => (parts.get(cell) || parts.set(cell, []).get(cell)).push(m);
  for (const mesh of [...visual.children]) {
    if (!mesh.isMesh) continue;
    const [zone, m, cell] = mesh.name.split('|');
    if (cell) {
      if (cell !== 'floor') put(cell, mesh);
      continue;
    }
    if (zone !== 'near' || !['glow', 'thin', 'mark'].includes(m)) continue;
    // one after the other as the map kit has joined them: the same corners, another list of triangles for each part
    const key = zone + '|' + m,
      lists = new Map();
    let at = 0;
    for (const o of outs) {
      const g = o.geo[key];
      if (!g) continue;
      const c = o.item.cell || 'floor',
        l = lists.get(c) || lists.set(c, { i: [], box: new THREE.Box3() }).get(c);
      for (const i of g.i) l.i.push(i + at);
      for (let i = 0; i < g.p.length; i += 3) l.box.expandByPoint(P.set(g.p[i], g.p[i + 1], g.p[i + 2]));
      at += g.p.length / 3;
    }
    if (at !== mesh.geometry.attributes.position.count) {
      console.warn('zones: ' + mesh.name + ' is not what it was');
      continue;
    }
    for (const [c, { i, box }] of lists) {
      const geo = new THREE.BufferGeometry();
      for (const k in mesh.geometry.attributes) geo.setAttribute(k, mesh.geometry.attributes[k]);
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(i), 1));
      geo.boundingBox = box.clone();
      geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const q = new THREE.Mesh(geo, mesh.material);
      q.name = mesh.name + '|' + c;
      q.matrixAutoUpdate = false;
      (q.castShadow = mesh.castShadow), (q.receiveShadow = mesh.receiveShadow), (q.renderOrder = mesh.renderOrder);
      visual.add(q);
      if (c !== 'floor') put(c, q);
    }
    visual.remove(mesh);
  }
  const S = new Set(),
    N = new Set(),
    cam = () => L.app?.cam;
  let was = '';
  L.each(() => {
    const c = cam();
    if (!c?.isCamera) return;
    c.updateMatrixWorld();
    const s = seen(c, S, N),
      now = s ? [...s].join() + '/' + [...N].join() : '*';
    if (now === was) return;
    was = now;
    for (const [cell, list] of parts)
      for (const m of list) m.visible = !s || s.has(cell) || (N.has(cell) && m.name.includes('|wall|'));
  });
  /** a thing that moves: small ones throw no shadow, and none is drawn while its part of the mall is out of sight */
  const things = (cell, ...list) => {
    for (const g of list) g.traverse((m) => (m.castShadow = false)), put(cell, g);
    was = '';
  };
  L.zones = { parts, things, seen: () => was, has: (cell) => !was || was[0] === '*' || S.has(cell) };
}
const P = new THREE.Vector3();
