// From a map document to a place you can see and play in.
//   buildMap(doc) -> { visual, place, update(item), remove(id), dress(world), doc, stats }
//   loadMap(R, id, onProgress) -> the place, ready for the game: what loadPlace gives for the older towns
// Everything drawn goes through paint(), merged by material, so a whole town is a few dozen draw calls.
import * as THREE from 'three';
import { paint } from '../paint.js';
import { make, placeOf, shadeFor } from './core.js';
import { dress } from './life.js';
import { drawn } from './pictures.js';
import { plant } from '../paint/foliage.js';
import { limbsOf, lumpMesh } from './plants.js';
import { SKIES } from '../paint/sky.js';
import { shadowProxy } from '../paint/shadows.js';
const MARK = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 },
  // no shadow. thin: wires, flags, rails and poles, whose shadows would only be scribbles
  QUIET = { leaf: 1, water: 0.5, glow: 0, mark: 1, thin: 1 };
/** The far shadow picture is 9 cm to a dot: anything smaller than this, in square metres, cannot be seen in it */
const SPECK = 0.03;
/** draw only these corners in the far shadow picture, whose camera is the widest, and everything in the other pictures */
const lightly = (mesh, big) => {
  mesh.onBeforeShadow = (r, o, c, cam, g) => cam.right > 50 && g.setDrawRange(0, big);
  mesh.onAfterShadow = (r, o, c, cam, g) => g.setDrawRange(0, Infinity);
};
const SPLIT_MIN_TRIS = 22000,
  SPLIT_CELL = 64;
export function buildMap(doc) {
  const t0 = performance.now(),
    outs = doc.items.map(make),
    visual = new THREE.Group(),
    shade = shadeFor(doc),
    batch = new Map(), // baseKey -> Mesh[]
    pics = new Map(),
    isRoomCity = doc.id === 'met' || doc.id === 'orem';
  visual.matrixAutoUpdate = false;
  visual.updateMatrix();
  shade.fill(outs);
  const mats = new Map(),
    matOf = (k) => mats.get(k) || (mats.set(k, matFor(k)), mats.get(k));
  const matFor = (k) => {
    const [zone, m] = k.split('|'),
      kind = m === 'mark' ? 'wall' : m === 'thin' ? 'prop' : m === 'pane' ? 'glass' : m,
      // rim 0: the light along an edge is for round things. On a flat wall seen from the side it turned all of it grey
      q = paint({
        vertexColors: true,
        kind,
        rim: kind === 'wall' ? 0 : undefined,
        brush: m === 'mark' ? 0.5 : zone === 'far' ? 0.6 : 1,
      });
    if (m === 'mark') Object.assign(q, MARK);
    // a pane somebody sits behind: about half as dense as other glass, so that skin and clothes keep their colour
    if (m === 'pane') (q.opacity = 0.36), (q.userData.clear = 0.5);
    return q;
  };
  /** the openness of an item's corners, kept with the item */
  const airOf = (o) => {
    for (const [k, g] of Object.entries(o.geo)) {
      if (k.endsWith('pic')) continue;
      const n = g.p.length / 3,
        a = (g.a = new Float32Array(n));
      if (!k.startsWith('near')) a.fill(1);
      else
        for (let i = 0; i < n; i++)
          a[i] = shade.open(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2], g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]);
    }
  };
  outs.forEach(airOf);
  /** explicit cell preserved for room-portal cities (met/orem) and far/sea batches */
  const fixedCell = (o) => {
    if (isRoomCity) return o.item.cell || (doc.id === 'orem' ? 'floor' : 'hall');
    const c = o.item.cell;
    return c === 'far' || c === 'sea' ? c : null;
  };
  const baseKeyOf = (o, k) => {
    if (!k.startsWith('near|')) return k;
    const c = fixedCell(o);
    return c ? k + '|' + c : k;
  };
  const makeMesh = (name, geo, mat, cast, receive, m, bigCount) => {
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    if (m === 'mark') mesh.renderOrder = 1;
    if (cast) lightly(mesh, bigCount);
    visual.add(mesh);
    return mesh;
  };
  /** put one batch together again from all the items that are in it, spatially splitting large near batches by triangle centroid */
  const merge = (k) => {
    const prev = batch.get(k);
    if (prev) {
      for (const m of prev) visual.remove(m), m.geometry.dispose();
      batch.delete(k);
    }
    const [zone, m, cell] = k.split('|'),
      geoKey = zone + '|' + m,
      L = [];
    for (const o of outs) {
      const g = o.geo[geoKey];
      if (!g) continue;
      if (zone === 'near') {
        const fc = fixedCell(o);
        if ((fc || undefined) !== cell) continue;
      }
      L.push(g);
    }
    let nv = 0,
      ni = 0;
    for (const g of L) (nv += g.p.length / 3), (ni += g.i.length);
    if (!nv || !ni) return;
    const isFar = zone === 'far' || (cell === 'far' && doc.id !== 'orem'),
      cast = !isFar && zone === 'near' && (QUIET[m] === undefined || m === 'leaf'),
      receive = zone === 'near' && m !== 'glow' && m !== 'water',
      mat = matOf(geoKey);
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      C = new Float32Array(nv * 3),
      A = new Float32Array(nv);
    let vOff = 0;
    const offs = new Int32Array(L.length);
    for (let li = 0; li < L.length; li++) {
      const g = L[li];
      offs[li] = vOff;
      P.set(g.p, vOff * 3);
      N.set(g.n, vOff * 3);
      C.set(g.c, vOff * 3);
      A.set(g.a, vOff);
      vOff += g.p.length / 3;
    }
    const triCount = ni / 3,
      trySplit = zone === 'near' && !cell && triCount > SPLIT_MIN_TRIS;
    if (trySplit) {
      let loX = Infinity,
        hiX = -Infinity,
        loZ = Infinity,
        hiZ = -Infinity;
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i],
          z = P[i + 2];
        if (x < loX) loX = x;
        if (x > hiX) hiX = x;
        if (z < loZ) loZ = z;
        if (z > hiZ) hiZ = z;
      }
      // walls are most of a town and throw its shadows: in smaller squares, so that what is behind you is left out
      const wall = m === 'wall',
        step = Math.max(wall ? SPLIT_CELL / 2 : SPLIT_CELL, Math.ceil(Math.max(hiX - loX, hiZ - loZ) / (wall ? 6 : 3))),
        cells = new Map();
      for (let li = 0; li < L.length; li++) {
        const g = L[li],
          gi = g.i,
          vo = offs[li];
        for (let t = 0; t < gi.length; t += 3) {
          const i0 = gi[t] + vo,
            i1 = gi[t + 1] + vo,
            i2 = gi[t + 2] + vo,
            p0 = i0 * 3,
            p1 = i1 * 3,
            p2 = i2 * 3,
            cx = (P[p0] + P[p1] + P[p2]) / 3,
            cz = (P[p0 + 2] + P[p1 + 2] + P[p2 + 2]) / 3,
            ck = Math.floor(cx / step) + ',' + Math.floor(cz / step);
          let b = cells.get(ck);
          if (!b) cells.set(ck, (b = { big: [], small: [] }));
          if (cast) {
            const ux = P[p1] - P[p0],
              uy = P[p1 + 1] - P[p0 + 1],
              uz = P[p1 + 2] - P[p0 + 2],
              vx = P[p2] - P[p0],
              vy = P[p2 + 1] - P[p0 + 1],
              vz = P[p2 + 2] - P[p0 + 2],
              area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
            (area > SPECK ? b.big : b.small).push(i0, i1, i2);
          } else b.big.push(i0, i1, i2);
        }
      }
      if (cells.size > 1) {
        const seen = new Int32Array(nv),
          remap = new Int32Array(nv),
          made = [];
        let stamp = 0,
          idx = 0;
        for (const [ck, b] of cells) {
          stamp++;
          const big = b.big,
            small = b.small,
            totalIdx = big.length + small.length;
          let cnv = 0;
          for (let i = 0; i < big.length; i++) {
            const vi = big[i];
            if (seen[vi] !== stamp) (seen[vi] = stamp), (remap[vi] = cnv++);
          }
          for (let i = 0; i < small.length; i++) {
            const vi = small[i];
            if (seen[vi] !== stamp) (seen[vi] = stamp), (remap[vi] = cnv++);
          }
          const CP = new Float32Array(cnv * 3),
            CN = new Float32Array(cnv * 3),
            CC = new Float32Array(cnv * 3),
            CA = new Float32Array(cnv),
            CI = new Uint32Array(totalIdx);
          stamp++;
          let e = 0;
          const copyVert = (vi) => {
            const lv = remap[vi];
            if (seen[vi] !== stamp) {
              seen[vi] = stamp;
              const s3 = vi * 3,
                d3 = lv * 3;
              CP[d3] = P[s3];
              CP[d3 + 1] = P[s3 + 1];
              CP[d3 + 2] = P[s3 + 2];
              CN[d3] = N[s3];
              CN[d3 + 1] = N[s3 + 1];
              CN[d3 + 2] = N[s3 + 2];
              CC[d3] = C[s3];
              CC[d3 + 1] = C[s3 + 1];
              CC[d3 + 2] = C[s3 + 2];
              CA[lv] = A[vi];
            }
            return lv;
          };
          for (let i = 0; i < big.length; i++) CI[e++] = copyVert(big[i]);
          for (let i = 0; i < small.length; i++) CI[e++] = copyVert(small[i]);
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(CP, 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(CN, 3));
          geo.setAttribute('color', new THREE.BufferAttribute(CC, 3));
          geo.setAttribute('ao', new THREE.BufferAttribute(CA, 1));
          geo.setIndex(new THREE.BufferAttribute(CI, 1));
          // keep 'near|ground' on the first chunk so cities patching the shared ground material still find it
          const name = k === 'near|ground' && idx === 0 ? k : k + '|' + ck;
          idx++;
          made.push(makeMesh(name, geo, mat, cast, receive, m, big.length));
        }
        batch.set(k, made);
        return;
      }
    }
    // single unsplit mesh for this batch
    const I = new Uint32Array(ni);
    let nb = 0;
    if (cast) {
      const big = [],
        small = [];
      for (let li = 0; li < L.length; li++) {
        const g = L[li],
          gi = g.i,
          vo = offs[li];
        for (let t = 0; t < gi.length; t += 3) {
          const i0 = gi[t] + vo,
            i1 = gi[t + 1] + vo,
            i2 = gi[t + 2] + vo,
            p0 = i0 * 3,
            p1 = i1 * 3,
            p2 = i2 * 3,
            ux = P[p1] - P[p0],
            uy = P[p1 + 1] - P[p0 + 1],
            uz = P[p1 + 2] - P[p0 + 2],
            vx = P[p2] - P[p0],
            vy = P[p2 + 1] - P[p0 + 1],
            vz = P[p2 + 2] - P[p0 + 2],
            area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
          (area > SPECK ? big : small).push(i0, i1, i2);
        }
      }
      nb = big.length;
      for (let i = 0; i < nb; i++) I[i] = big[i];
      for (let i = 0; i < small.length; i++) I[nb + i] = small[i];
    } else {
      let e = 0;
      for (let li = 0; li < L.length; li++) {
        const g = L[li],
          gi = g.i,
          vo = offs[li];
        for (let i = 0; i < gi.length; i++) I[e++] = gi[i] + vo;
      }
      nb = ni;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('ao', new THREE.BufferAttribute(A, 1));
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    batch.set(k, [makeMesh(k, geo, mat, cast, receive, m, nb)]);
  };
  const keys = (o) =>
    Object.keys(o.geo)
      .filter((k) => !k.endsWith('pic'))
      .map((k) => baseKeyOf(o, k));
  for (const k of new Set(outs.flatMap(keys))) merge(k);
  /** the leaves: one bed for the whole town, in a few large squares */
  let green = null;
  const dark = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  const grow = () => {
    if (green) {
      for (const m of green.children) if (m.name === 'plant shadows') shadowProxy(m, false);
      visual.remove(green);
      green.dispose();
    }
    const all = outs.flatMap((o) => o.plants);
    visual.add((green = plant(all, { chunk: 32, one: doc.id === 'cuando' })));
    green.matrixAutoUpdate = false;
    green.updateMatrix();
    for (const m of green.children) (m.castShadow = false), (m.matrixAutoUpdate = false), m.updateMatrix();
    // their shadows come from the same few plain lumps that a ball hits, consolidated into coarse beds (skipping far scenery)
    const beds = new Map(),
      shadowChunk = 26; // the shadow picture round the player is 34 m wide: larger beds would be drawn for nothing
    for (const o of outs) {
      if (o.zone === 'far' || (o.item.cell === 'far' && doc.id !== 'orem')) continue;
      for (const q of o.plants) {
        if (q.quiet || (q.far && doc.id !== 'cuando')) continue;
        const k = Math.floor(q.at[0] / shadowChunk) + ',' + Math.floor(q.at[2] / shadowChunk),
          b = beds.get(k) || beds.set(k, { p: [], i: [] }).get(k),
          { lumps, limbs } = limbsOf(q),
          add = (v, i) => {
            const n = b.p.length / 3;
            for (const c of v) b.p.push(...c);
            for (const c of i) b.i.push(c + n);
          };
        for (const l of lumps) {
          const { v, i } = lumpMesh(l, q.far || q.kind === 'clump', lumps); // the shadow of a pot plant needs no more
          add(v, i);
        }
        for (const [a, c, r0, r1] of limbs) {
          const ring = (e, r) =>
            [0, 1, 2, 3].map((j) => [e[0] + r * [1, 0, -1, 0][j], e[1], e[2] + r * [0, 1, 0, -1][j]]);
          add(
            [...ring(a, r0), ...ring(c, r1)],
            [0, 1, 2, 3].flatMap((j) => [j, j + 4, (j + 1) % 4, (j + 1) % 4, j + 4, ((j + 1) % 4) + 4]),
          );
        }
      }
    }
    for (const b of beds.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setIndex(b.i);
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, dark);
      m.name = 'plant shadows';
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      m.castShadow = true;
      shadowProxy(m, true);
      green.add(m);
    }
  };
  grow();
  /** pictures: one quad each, with its own canvas, drawn when the lettering has loaded */
  const picture = (d) => {
    const c = drawn(d.name, d.w, d.h),
      map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const m = paint({ map, kind: 'wall', rim: 0, brush: 0.6, alphaTest: 0.5 }),
      q = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).translate(d.w / 2, d.h / 2, 0), m);
    Object.assign(m, MARK, { polygonOffsetFactor: -2 });
    q.receiveShadow = true;
    q.position.set(...d.o);
    q.rotation.y = d.yaw;
    q.matrixAutoUpdate = false;
    q.updateMatrix();
    q.renderOrder = 2;
    q.name = 'picture ' + d.name;
    return q;
  };
  const showPics = (o) => {
    for (const q of pics.get(o) || [])
      visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
    pics.set(
      o,
      o.pics.map((d) => visual.add(picture(d)) && visual.children.at(-1)),
    );
  };
  /** one piece as a group of its own, for things that move */
  const model = (item) => {
    const o = make({ at: [0, 0, 0], ...item, moves: 1 }),
      g = new THREE.Group();
    for (const k of Object.keys(o.geo)) {
      if (k.endsWith('pic')) continue;
      const q = o.geo[k],
        geo = new THREE.BufferGeometry(),
        n = q.p.length / 3;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
      geo.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
      geo.setIndex(q.i);
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, matOf(k));
      m.castShadow = !/mark|thin/.test(k) && (geo.boundingSphere?.radius ?? 1) >= 0.35;
      m.receiveShadow = true;
      if (k.endsWith('mark')) m.renderOrder = 1;
      g.add(m);
    }
    for (const d of o.pics) g.add(picture(d));
    return g;
  };
  let place = placeOf(doc, outs);
  const map = {
    doc,
    visual,
    get place() {
      return place;
    },
    outs,
    model,
    /** change or add one item and rebuild only what it touches. Gives back the milliseconds it took. The physics wants a new Physics(place) after */
    update(item) {
      const t = performance.now(),
        i = doc.items.findIndex((q) => q.id === item.id),
        old = i < 0 ? null : outs[i],
        o = make(item, i < 0 ? doc.items.length : i);
      airOf(o);
      if (i < 0) doc.items.push(item), outs.push(o);
      else (doc.items[i] = item), (outs[i] = o);
      for (const k of new Set([...(old ? keys(old) : []), ...keys(o)])) merge(k);
      if (old && pics.has(old)) {
        const g = pics.get(old);
        pics.delete(old);
        for (const q of g) visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
      }
      if (o.plants.length || old?.plants.length) grow();
      if (map.painted) showPics(o);
      place = placeOf(doc, outs);
      return performance.now() - t;
    },
    remove(id) {
      const i = doc.items.findIndex((q) => q.id === id);
      if (i < 0) return;
      const [o] = outs.splice(i, 1);
      doc.items.splice(i, 1);
      for (const k of keys(o)) merge(k);
      if (o.plants.length) grow();
      for (const q of pics.get(o) || [])
        visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
      pics.delete(o);
      place = placeOf(doc, outs);
    },
    /** the pictures, and everything that moves. Called by World once the fonts are there */
    dress(world) {
      map.painted = 1;
      outs.forEach(showPics);
      dress(world, doc, model);
    },
    dispose() {
      for (const list of batch.values()) for (const m of list) visual.remove(m), m.geometry.dispose();
      batch.clear();
      if (green) visual.remove(green), green.dispose(), (green = null);
      dark.dispose();
      for (const list of pics.values())
        for (const q of list) visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
      pics.clear();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
  let tris = 0,
    batches = 0;
  for (const list of batch.values())
    for (const m of list) (tris += m.geometry.index.count / 3), batches++;
  map.stats = {
    ms: performance.now() - t0,
    triangles: tris,
    batches,
  };
  return map;
}
export async function loadMap(R, id, look = '', onProgress = () => {}) {
  // the map, and where hands can hold on (made by assets-src/holds.mjs)
  const [r, h] = await Promise.all([fetch(`data/maps/${id}.json`), fetch(`data/holds_${id}.json`)]);
  if (!r.ok) throw new Error('could not load the map of ' + id);
  const doc = await r.json(),
    L = doc.light;
  onProgress(0.3);
  R.setSky({ ...(SKIES[doc.sky] || SKIES.gold), ...L });
  onProgress(0.6);
  const map = buildMap(doc),
    place = map.place;
  R.scene.add(map.visual);
  place.group = map.visual;
  place.map = map;
  if (h.ok) place.holds = await h.json();
  else console.error('no edges to climb in ' + id);
  place.dress = (world) => map.dress(world);
  return place;
}
