// What one cannot see is not drawn. From the room the camera is in one looks through its openings into the next, and through those further on.
// Rooms and openings come from plan.js: a door that is added there is an opening here at once. zones(L) once, when the place is built.
import { THREE } from '../../../render.js';
import { ROOMS, DOORS, wallOf, T, U } from './plan.js';
import { SKY } from './look.js';
import { shade } from './shade.js';
const { min, max } = Math,
  v = new THREE.Vector4(),
  M = new THREE.Matrix4(),
  P0 = new THREE.Vector3(),
  ALL = [-1, -1, 1, 1],
  /** the glass of the water's room is an opening too */
  GLASS = ['egypt', 'far east', [[ROOMS.egypt.x1, 0, ROOMS.egypt.z0], [ROOMS.egypt.x1, 0, ROOMS.egypt.z1], [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z1], [ROOMS.egypt.x1 - 3.6, ROOMS.egypt.h, ROOMS.egypt.z0]]], // prettier-ignore
  /** from, to, four corners */
  OPEN = [...DOORS.map((d) => { const [a, b, axis, u, w, y, h] = d, k = wallOf(d); return [a, b, [[u, y], [w, y], [w, h], [u, h]].map(([p, q]) => (axis === 'x' ? [p, q, k] : [k, q, p]))]; }), GLASS]; // prettier-ignore
const far = (k) => k.startsWith('far'),
  /** integer index per room name for zero-alloc bitmask traversal */
  NAMES = [...Object.keys(ROOMS)],
  ROOM_BIT = new Map(),
  ROOM_IDX = new Map(),
  register = (k) => {
    if (!ROOM_IDX.has(k)) {
      const i = ROOM_IDX.size;
      ROOM_IDX.set(k, i);
      ROOM_BIT.set(k, 1 << i);
    }
    return ROOM_IDX.get(k);
  };
for (const k of NAMES) register(k);
for (const [p, q] of OPEN) (register(p), register(q));
const ALL_NAMES = [...ROOM_IDX.keys()],
  FAR_MASK = ALL_NAMES.reduce((m, k) => (far(k) ? m | ROOM_BIT.get(k) : m), 0),
  EGYPT_BIT = ROOM_BIT.get('egypt') || 0,
  FAR_SOUTH_BIT = ROOM_BIT.get('far south') || 0,
  FAR_EAST_BIT = ROOM_BIT.get('far east') || 0,
  /** precomputed doorway entries with constant AABBs [minX, maxX, minY, maxY, minZ, maxZ] */
  PORTALS = OPEN.map(([p, q, P]) => {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const [px, py, pz] of P) {
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      if (pz < z0) z0 = pz;
      if (pz > z1) z1 = pz;
    }
    const ai = ROOM_IDX.get(p),
      bi = ROOM_IDX.get(q);
    return {
      ai,
      bi,
      aBit: 1 << ai,
      bBit: 1 << bi,
      P,
      aabb: [x0, x1, y0, y1, z0, z1],
    };
  }),
  /** room index -> neighbor indices sharing the same floor footprint (over/under) */
  STACKED = ALL_NAMES.map((k) => {
    const r = ROOMS[k];
    if (!r) return [];
    const out = [];
    for (const o in ROOMS) if (o !== k && ROOMS[o].x0 === r.x0 && ROOMS[o].z0 === r.z0) out.push(ROOM_BIT.get(o));
    return out;
  });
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
  for (let i = 0; i < P.length; i++) {
    const o = P[i];
    v.set(o[0], o[1], o[2], 1).applyMatrix4(M);
    // behind the eye the opening goes on past the edge of the picture. On the safe side: all of it
    if (v.w < 0.9) {
      behind++;
      continue;
    }
    const vx = v.x / v.w,
      vy = v.y / v.w;
    if (vx < a) a = vx;
    if (vy < b) b = vy;
    if (vx > c) c = vx;
    if (vy > d) d = vy;
  }
  if (behind === 4) return null;
  if (behind) return by;
  // the wall is thick: a little more than the opening in its middle
  (a = max(a - 0.03, by[0])), (b = max(b - 0.03, by[1])), (c = min(c + 0.03, by[2])), (d = min(d + 0.03, by[3]));
  return a < c && b < d ? [a, b, c, d] : null;
};
/** zero-alloc bitmask traversal returning [outMask, nearMask] or null when outside */
export function seenMasks(cam) {
  const { x, y, z } = cam.position,
    me = roomAt(x, y, z);
  if (!me) return null;
  const meIdx = ROOM_IDX.get(me),
    meBit = 1 << meIdx;
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  let outMask = 0,
    nearMask = 0;
  const go = (idx, by, pathMask, depth) => {
    outMask |= 1 << idx;
    if (depth > 6) return;
    for (let i = 0; i < PORTALS.length; i++) {
      const e = PORTALS[i],
        nextIdx = e.ai === idx ? e.bi : e.bi === idx ? e.ai : -1;
      if (nextIdx < 0) continue;
      const nextBit = 1 << nextIdx;
      if (pathMask & nextBit) continue;
      const k = through(e.P, by);
      if (k) go(nextIdx, k, pathMask | nextBit, depth + 1);
    }
  };
  go(meIdx, ALL, meBit, 1);
  // standing in a doorway one sees past both of its sides, and on through the doors of the next room
  for (let i = 0; i < PORTALS.length; i++) {
    const e = PORTALS[i],
      otherIdx = e.ai === meIdx ? e.bi : e.bi === meIdx ? e.ai : -1;
    if (otherIdx < 0) continue;
    const b = e.aabb,
      dx = x < b[0] ? b[0] - x : x > b[1] ? x - b[1] : 0,
      dy = y < b[2] ? b[2] - y : y > b[3] ? y - b[3] : 0,
      dz = z < b[4] ? b[4] - z : z > b[5] ? z - b[5] : 0;
    if (dx * dx + dy * dy + dz * dz < 1.69) go(otherIdx, ALL, meBit | (1 << otherIdx), 2);
  }
  // outside is one: through each window one can see the street, the park, and the house itself from outside
  if (outMask & (EGYPT_BIT | FAR_SOUTH_BIT)) outMask |= FAR_SOUTH_BIT | FAR_EAST_BIT;
  // the walls next door: half of each door belongs to them, and they keep the sun out
  for (let i = 0; i < PORTALS.length; i++) {
    const e = PORTALS[i];
    if ((outMask & e.aBit) && !(FAR_MASK & e.bBit)) nearMask |= e.bBit;
    if (outMask & e.bBit) nearMask |= e.aBit;
  }
  // and the room over or under it
  const st = STACKED[meIdx];
  for (let i = 0; i < st.length; i++) nearMask |= st[i];
  return [outMask, nearMask];
}
/** the rooms one sees with `cam`, into out; into near those next door, whose walls keep the sun out. null: outside, draw everything */
export function seen(cam, out = new Set(), near = new Set()) {
  out.clear(), near.clear();
  const r = seenMasks(cam);
  if (!r) return null;
  const [outMask, nearMask] = r;
  for (let i = 0; i < ALL_NAMES.length; i++) {
    const bit = 1 << i,
      k = ALL_NAMES[i];
    if (outMask & bit) out.add(k);
    if (nearMask & bit) near.add(k);
  }
  return out;
}
const [az, up] = SKY.sun.map((v) => (v * Math.PI) / 180),
  sunAt = [Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up)],
  shell = (o) => o.item.id.startsWith('room '),
  shells = (outs) => outs.filter(shell).flatMap((o) => ['near|wall', 'near|ground', 'near|metal'].flatMap((k) => o.geo[k] || []));
/**
 * The shadow pictures only get what light reaches: the walls, and of the things in them what stands in the sun or under glass. A room next door
 * that one does not see is only its walls for the eye as well. All of it is one list of corners in the right order, and a part of it for each picture
 */
function sparing(mesh, outs, order) {
  const [zone, m, cell] = mesh.name.split('|'),
    g = mesh.geometry,
    I = g.index.array,
    sort = [[], [], [], [], []]; // sun only, walls, both, from above only, neither
  let at = 0;
  const own = []; // the first corner that is no longer a wall's
  for (const o of outs) {
    const q = o.geo[zone + '|' + m];
    if (!q || o.item.cell !== cell) continue;
    own.push([at, shell(o)]);
    at += q.p.length / 3;
  }
  if (at !== g.attributes.position.count) return console.warn('zones: ' + mesh.name + ' is not what it was');
  const wall = (v) => own.findLast((e) => e[0] <= v)[1],
    lit = order(g.attributes.position.array, I);
  for (let t = 0; t < I.length; t += 3) sort[wall(I[t]) ? 1 : [4, 0, 3, 2][lit[t / 3]]].push(I[t], I[t + 1], I[t + 2]);
  const [sun, walls, both, above] = sort.map((l) => l.length);
  g.setIndex(new THREE.BufferAttribute(new I.constructor(sort.flat()), 1));
  if (!(sun + walls + both + above)) return void (mesh.castShadow = false);
  const all = () => g.setDrawRange(0, Infinity);
  mesh.onBeforeShadow = (r, o, c, cam) => (cam.matrixWorldInverse.elements[6] > 0.999 ? g.setDrawRange(sun, walls + both + above) : g.setDrawRange(0, sun + walls + both)); // prettier-ignore
  mesh.onBeforeRender = () => mesh.userData.bare && g.setDrawRange(sun, walls);
  mesh.onAfterShadow = mesh.onAfterRender = all;
}
export function zones(L) {
  const { visual, outs } = L.map,
    parts = new Map(), // cell -> meshes
    put = (cell, m) => (parts.get(cell) || parts.set(cell, []).get(cell)).push(m);
  let order = null;
  for (const mesh of [...visual.children]) {
    if (!mesh.isMesh) continue;
    const [zone, m, cell] = mesh.name.split('|');
    if (cell) {
      put(cell, mesh);
      if (m === 'ground') mesh.castShadow = false; // a floor lies on its slab
      if (mesh.castShadow && cell in ROOMS) sparing(mesh, outs, (order ||= shade(shells(outs), [sunAt, [0, 1, 0]])));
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
  // the plants are planted together, some of them in more than one room
  const green = [];
  visual.traverse((mesh) => {
    const box = /^(leaves|boughs)$/.test(mesh.name) && (mesh.geometry.boundingBox || new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position));
    if (box) green.push([mesh, new Set(outs.filter((o) => o.plants?.some((q) => box.distanceToPoint(P0.fromArray(q.at)) < 1.5)).map((o) => o.item.cell))]);
  });
  const S = new Set(),
    N = new Set();
  let prevOut = -2,
    prevNear = -2;
  const syncSets = () => {
    S.clear(), N.clear();
    if (prevOut < 0) return;
    for (let i = 0; i < ALL_NAMES.length; i++) {
      const bit = 1 << i,
        k = ALL_NAMES[i];
      if (prevOut & bit) S.add(k);
      if (prevNear & bit) N.add(k);
    }
  };
  L.each(() => {
    const c = L.app?.cam;
    if (!c?.isCamera) return;
    c.updateMatrixWorld();
    const r = L.zones.all ? null : seenMasks(c),
      om = r ? r[0] : -1,
      nm = r ? r[1] : -1;
    if (om === prevOut && nm === prevNear) return;
    prevOut = om;
    prevNear = nm;
    syncSets();
    for (const [cell, list] of parts) {
      const bit = ROOM_BIT.get(cell) || 0,
        vis = om < 0 || !!(om & bit);
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        m.visible = vis || (!!(nm & bit) && m.name.includes('|wall|'));
        m.userData.bare = !vis;
      }
    }
    for (const [mesh, cells] of green) mesh.visible = om < 0 || [...cells].some((k) => S.has(k));
  });
  /** a thing that moves: small ones throw no shadow, and none is drawn while its room is out of sight */
  const things = (cell, ...list) => {
    for (const g of list) g.traverse((m) => (m.castShadow = false)), put(cell, g);
    prevOut = prevNear = -2;
  };
  L.zones = {
    parts,
    things,
    all: false,
    seen: () => (prevOut === -2 ? '' : prevOut < 0 ? '*' : [...S].join() + '/' + [...N].join()),
    has: (cell) => prevOut === -2 || prevOut < 0 || S.has(cell),
  };
}
