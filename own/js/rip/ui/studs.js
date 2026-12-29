// The mark of an upgraded part: gold studs round its rim, one more with every step. They sit on the part, so they turn and hop with it.
//   const s = studs(app.R);  s.put(mesh, slot, step, fresh)     fresh: the last one is just being driven in      s.update(dt)   s.dispose()
import { THREE } from '../../render.js';
/** at which heights of a part a stud may sit, 0 its lowest point, 1 its highest */
const BAND = { crown: [0.3, 0.75], weight: [0.25, 0.75], tip: [0.5, 0.95] },
  SIZE = { crown: 0.0105, weight: 0.0095, tip: 0.0075 },
  IN = 0.24; // seconds
export function studs(R) {
  const geo = new THREE.IcosahedronGeometry(1, 1),
    mat = new THREE.MeshBasicMaterial({ color: R.ink('#ffd56b'), fog: false }),
    dark = new THREE.MeshBasicMaterial({ color: R.ink('#a85a2c'), fog: false }),
    by = {};
  /** the outermost points of the part, looked for in `n` directions */
  const rim = (g, slot, n) => {
    const p = g.attributes.position,
      out = [...Array(n)].map((_, i) => ({ a: (i / n) * Math.PI * 2 + 0.3, r: 0, x: 0, y: 0, z: 0 }));
    g.computeBoundingBox();
    const { min, max } = g.boundingBox,
      [lo, hi] = BAND[slot].map((k) => min.y + (max.y - min.y) * k);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); // prettier-ignore
      if (y < lo || y > hi) continue;
      for (const o of out) {
        const along = x * Math.sin(o.a) + z * Math.cos(o.a),
          off = Math.abs(x * Math.cos(o.a) - z * Math.sin(o.a));
        if (along - off * 1.5 > o.r) Object.assign(o, { r: along - off * 1.5, x, y, z });
      }
    }
    return out.filter((o) => o.r > 0);
  };
  function clear(slot) {
    by[slot]?.group.removeFromParent();
    delete by[slot];
  }
  return {
    put(mesh, slot, step, fresh) {
      clear(slot);
      if (!step || !mesh?.geometry?.attributes.position || !BAND[slot]) return;
      const group = new THREE.Group(),
        list = rim(mesh.geometry, slot, step).map((o) => {
          const s = new THREE.Group(),
            seat = new THREE.Mesh(geo, dark),
            head = new THREE.Mesh(geo, mat);
          seat.scale.set(1.3, 1.3, 0.5);
          head.position.z = 0.42;
          head.scale.set(0.95, 0.95, 0.75);
          s.add(seat, head);
          s.position.set(o.x, o.y, o.z);
          s.rotation.y = o.a;
          s.scale.setScalar(SIZE[slot]);
          group.add(s);
          return { s, a: o.a, x: o.x, z: o.z };
        });
      mesh.add(group);
      by[slot] = { group, list, t: fresh ? 0 : IN, size: SIZE[slot] };
    },
    update(dt) {
      for (const q of Object.values(by)) {
        if (q.t >= IN) continue;
        q.t = Math.min(IN, q.t + dt);
        const o = q.list[q.list.length - 1],
          k = q.t / IN,
          far = (1 - k * k) * 0.09;
        o.s.position.x = o.x + Math.sin(o.a) * far;
        o.s.position.z = o.z + Math.cos(o.a) * far;
        o.s.scale.setScalar(q.size * (1 + (1 - k) * 1.6));
      }
    },
    dispose() {
      Object.keys(by).forEach(clear);
      geo.dispose();
      mat.dispose();
      dark.dispose();
    },
  };
}
