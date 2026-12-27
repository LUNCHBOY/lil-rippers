// What one cannot see is not drawn. From the room the camera is in one looks through its openings into the next, and through those further on.
// Rooms and openings come from plan.js: a door that is added there is an opening here at once. zones(L) once, when the place is built.
import { THREE } from '../../../render.js';
import { ROOMS, DOORS, wallOf, T, U } from './plan.js';
const { min, max } = Math,
  v = new THREE.Vector4(),
  M = new THREE.Matrix4(),
  P0 = new THREE.Vector3(),
  ALL = [-1, -1, 1, 1],
  /** the glass of the water's room is an opening too */
  GLASS = ['egypt', 'far east', [[ROOMS.egypt.x1, 0, ROOMS.egypt.z0], [ROOMS.egypt.x1, 0, ROOMS.egypt.z1], [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z1], [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z0]]], // prettier-ignore
  /** from, to, four corners */
  OPEN = [...DOORS.map((d) => { const [a, b, axis, u, w, y, h] = d, k = wallOf(d); return [a, b, [[u, y], [w, y], [w, h], [u, h]].map(([p, q]) => (axis === 'x' ? [p, q, k] : [k, q, p]))]; }), GLASS]; // prettier-ignore
const far = (k) => k.startsWith('far');
/** the room a point is in, half of the walls with it. '' outside */
export const roomAt = (x, y, z) => {
  for (const k in ROOMS) {
    const r = ROOMS[k];
    // where two rooms lie over each other the floor between them decides
    if (
      x >= r.x0 - T &&
      x <= r.x1 + T &&
      z >= r.z0 - T &&
      z <= r.z1 + T &&
      (r.y ? y > U - 0.2 : r.h > U || y <= U - 0.2)
    )
      return k;
  }
  return '';
};
/** the piece of the picture an opening covers, cut to what one saw it through. null: nothing of it */
const through = (P, by) => {
  let a = 9, b = 9, c = -9, d = -9, behind = 0; // prettier-ignore
  for (const [x, y, z] of P) {
    v.set(x, y, z, 1).applyMatrix4(M);
    // behind the eye the opening goes on past the edge of the picture. On the safe side: all of it
    if (v.w < 0.9) {
      behind++;
      continue;
    }
    (a = min(a, v.x / v.w)), (b = min(b, v.y / v.w)), (c = max(c, v.x / v.w)), (d = max(d, v.y / v.w));
  }
  if (behind === 4) return null;
  if (behind) return by;
  // the wall is thick: a little more than the opening in its middle
  (a = max(a - 0.03, by[0])), (b = max(b - 0.03, by[1])), (c = min(c + 0.03, by[2])), (d = min(d + 0.03, by[3]));
  return a < c && b < d ? [a, b, c, d] : null;
};
/** the rooms one sees with `cam`, into out; into near those next door, whose walls keep the sun out. null: outside, draw everything */
export function seen(cam, out = new Set(), near = new Set()) {
  out.clear(), near.clear();
  const { x, y, z } = cam.position,
    me = roomAt(x, y, z);
  if (!me) return null;
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const go = (room, by, path) => {
    out.add(room);
    if (path.length > 6) return;
    for (const [p, q, P] of OPEN) {
      const next = p === room ? q : q === room ? p : '';
      if (!next || path.includes(next)) continue;
      const k = through(P, by);
      if (k) go(next, k, [...path, next]);
    }
  };
  go(me, ALL, [me]);
  // standing in a doorway one sees past both of its sides, and on through the doors of the next room
  for (const [p, q, P] of OPEN) {
    const other = p === me ? q : q === me ? p : '';
    if (!other) continue;
    const off = (k, c) => max(min(...P.map((o) => o[k])) - c, c - max(...P.map((o) => o[k])), 0);
    if (Math.hypot(off(0, x), off(1, y), off(2, z)) < 1.3) go(other, ALL, [me, other]);
  }
  // outside is one: through each window one can see the street, the park, and the house itself from outside
  if (out.has('egypt') || out.has('far south')) out.add('far south').add('far east');
  // the walls next door: half of each door belongs to them, and they keep the sun out
  for (const [p, q] of OPEN) {
    if (out.has(p) && !far(q)) near.add(q);
    if (out.has(q)) near.add(p);
  }
  // and the room over or under it
  for (const k in ROOMS) if (k !== me && ROOMS[k].x0 === ROOMS[me].x0 && ROOMS[k].z0 === ROOMS[me].z0) near.add(k);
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
      put(cell, mesh);
      continue;
    }
    if (zone !== 'near' || !['glow', 'thin', 'mark'].includes(m)) continue;
    // the map kit has joined these over the whole place: the same corners, another list of triangles for each room
    const key = zone + '|' + m,
      lists = new Map();
    let at = 0;
    for (const o of outs) {
      const g = o.geo[key];
      if (!g) continue;
      const c = o.item.cell || 'hall',
        l = lists.get(c) || lists.set(c, { i: [], box: new THREE.Box3() }).get(c);
      for (const i of g.i) l.i.push(i + at);
      for (let i = 0; i < g.p.length; i += 3) l.box.expandByPoint(P0.set(g.p[i], g.p[i + 1], g.p[i + 2]));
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
      put(c, q);
    }
    visual.remove(mesh);
  }
  const S = new Set(),
    N = new Set();
  let was = '';
  L.each(() => {
    const c = L.app?.cam;
    if (!c?.isCamera) return;
    c.updateMatrixWorld();
    const s = L.zones.all ? null : seen(c, S, N),
      now = s ? [...s].join() + '/' + [...N].join() : '*';
    if (now === was) return;
    was = now;
    for (const [cell, list] of parts)
      for (const m of list) m.visible = !s || s.has(cell) || (N.has(cell) && m.name.includes('|wall|'));
  });
  /** a thing that moves: small ones throw no shadow, and none is drawn while its room is out of sight */
  const things = (cell, ...list) => {
    for (const g of list) g.traverse((m) => (m.castShadow = false)), put(cell, g);
    was = '';
  };
  L.zones = { parts, things, all: false, seen: () => was, has: (cell) => !was || was[0] === '*' || S.has(cell) };
}
