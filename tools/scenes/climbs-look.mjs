// For tools/climbs.mjs: pictures of what it finds, and what a place draws besides its own pieces.
//   PLACE=alley AT='[[x,y,z, nx,nz, "name"], ..]'       each edge as somebody in front of it sees it. nx, nz: away from the wall, as in the list (0,0: any side)
//   SOLID=1     every picture a second time, as -s, with the solid shapes drawn over it as lines
//   DRAWN=alley,home,..       no pictures: writes animals, boats, the bowl and so on to previews/climbs/drawn/<place>.json, where climbs.mjs looks
import fs from 'node:fs';
const visit = (page, id) =>
  page.eval(async (id) => {
    if (id !== 'home') await rip.visit(id);
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: id });
    console.warn = w;
    rip.ui.replaceChildren();
  }, id);
export default async ({ page, shot, log }) => {
  // what is hidden there, gates of a run and things to ride come and go, and one goes through them on purpose
  if (process.env.DRAWN)
    await page.eval(async () => {
      const K = (await import('/js/rip/roam/secrets/kit.js')).Secrets.prototype, thing = K.thing; // prettier-ignore
      K.thing = function (...a) {
        const g = thing.apply(this, a);
        if (g) g.userData.secret = true;
        return g;
      };
    });
  await page.play();
  for (const id of (process.env.DRAWN || '').split(',').filter((v) => v)) {
    await visit(page, id);
    await page.run(0.1);
    const text = await page.eval((id) => {
      const NOT = /^(leaves|boughs|plant shadows|lamplight|steam|flames|birds|birds far up|petals|shadow of the bowl)$|found moment|\bbeam$|\bveil$/,
        out = [];
      const walk = (o, own, name) => {
        if (!o.visible && !/^(living|dining|kitchen|stairs|entry|porch|piano|hall|corridor|den|craft|bedroom|dress|bath|loft|mud|wash)$/.test(o.name)) return;
        if (o.userData.secret) return;
        own ||= o.userData.live || (id === 'home' && o.name === 'life');
        name = o.name || name;
        const m = o.material, g = o.geometry; // prettier-ignore
        // a piece of the map is known already: near|wall, or in the home "kitchen wall"
        const known = id === 'home' ? !own : o.name.includes('|');
        if (o.isMesh && !known && g?.attributes.position && !m.transparent && !NOT.test(o.name)) {
          const P = g.attributes.position, I = g.index, n = o.isInstancedMesh ? Math.min(o.count, 400) : 1, V = o.position.clone(), M = o.matrixWorld.clone(), p = []; // prettier-ignore
          const soft = /cloth|lantern/.test(o.name) || m.side === 2, i = []; // prettier-ignore
          o.updateWorldMatrix(true, false);
          for (let k = 0; k < n; k++) {
            if (o.isInstancedMesh) o.getMatrixAt(k, M), M.premultiply(o.matrixWorld);
            else M.copy(o.matrixWorld);
            const a = p.length / 3;
            for (let q = 0; q < P.count; q++) V.fromBufferAttribute(P, q).applyMatrix4(M), p.push(+V.x.toFixed(3), +V.y.toFixed(3), +V.z.toFixed(3));
            for (let q = 0, l = I ? I.count : P.count; q < l; q++) i.push(a + (I ? I.getX(q) : q));
          }
          if (i.length < 6e5) out.push({ name: `${name || 'something'} ${out.length}`, key: soft ? 'near|cloth' : 'near|wall', p, i });
        }
        for (const c of o.children) walk(c, own, name);
      };
      walk(rip.place.group, false, '');
      return JSON.stringify(out);
    }, id);
    fs.mkdirSync('previews/climbs/drawn', { recursive: true });
    fs.writeFileSync(`previews/climbs/drawn/${id}.json`, text);
    const l = JSON.parse(text);
    log(id, l.length, 'meshes,', Math.round(l.reduce((s, m) => s + m.i.length / 3, 0)), 'triangles:', [...new Set(l.map((m) => m.name))].join(', ').slice(0, 300));
  }
  const AT = JSON.parse(process.env.AT || '[]'), id = process.env.PLACE || 'alley'; // prettier-ignore
  if (!AT.length) return;
  await visit(page, id);
  const at = (v, solid) =>
    page.eval(
      async (x, y, z, nx, nz, solid) => {
        const T = await import('three'), ph = rip.place.phys, S = window.climbsLook; // prettier-ignore
        S?.removeFromParent();
        // from in front, a little to the side, with nothing in between
        let best = -1, E = [x + 2, y + 1, z + 2]; // prettier-ignore
        const N = Math.atan2(nx, nz);
        for (const far of [3, 2, 1.3])
          for (const a of nx || nz ? [0.5, -0.5, 1, -1, 0] : [0, 1, 2, 3, 4, 5])
            for (const up of [0.9, 1.6, 0.3]) {
              const l = Math.hypot(far, up), d = [(Math.sin(N + a) * far) / l, up / l, (Math.cos(N + a) * far) / l], s = [x + nx * 0.08, y + 0.08, z + nz * 0.08]; // prettier-ignore
              const r = ph.ray(...s, ...d, l, 0, 0, 'view');
              const q = r / l + far * 0.05 - (r < l ? 1 : 0);
              if (q > best) (best = q), (E = s.map((v, i) => v + d[i] * Math.max(0.4, r - 0.15)));
            }
        rip.R.setLens(66, 0);
        rip.cam.position.set(...E);
        rip.cam.lookAt(x, y - 0.2, z);
        rip.focus.position.set(x, y - 1, z);
        const g = (window.climbsLook = new T.Group()), dot = new T.Mesh(new T.SphereGeometry(0.045), new T.MeshBasicMaterial({ color: '#ff0040' })); // prettier-ignore
        dot.position.set(x, y, z);
        g.add(dot);
        if (solid) {
          const L = [], seg = (a, b) => L.push(...a, ...b); // prettier-ignore
          for (const k of ph.cols) {
            if (Math.hypot(k.x - x, k.y - y, k.z - z) > 3.5 + k.R || k.R > 60) continue;
            const w = (a, b, c) => { const r = k.r; return r ? [k.x + r[0] * a + r[3] * b + r[6] * c, k.y + r[1] * a + r[4] * b + r[7] * c, k.z + r[2] * a + r[5] * b + r[8] * c] : [k.x + a, k.y + b, k.z + c]; }; // prettier-ignore
            if (k.t === 'box')
              for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) seg(w(-k.hx, s * k.hy, t * k.hz), w(k.hx, s * k.hy, t * k.hz)), seg(w(s * k.hx, -k.hy, t * k.hz), w(s * k.hx, k.hy, t * k.hz)), seg(w(s * k.hx, t * k.hy, -k.hz), w(s * k.hx, t * k.hy, k.hz)); // prettier-ignore
            else if (k.t === 'tri') {
              const a = [k.x + k.ax, k.y + k.ay, k.z + k.az], b = a.map((v, i) => v + k.e[i]), c = a.map((v, i) => v + k.f[i]); // prettier-ignore
              seg(a, b), seg(b, c), seg(c, a);
            } else if (k.t === 'rod') seg([k.x - k.ux * k.l, k.y - k.uy * k.l, k.z - k.uz * k.l], [k.x + k.ux * k.l, k.y + k.uy * k.l, k.z + k.uz * k.l]); // prettier-ignore
            else
              for (let i = 0; i < 12; i++) {
                const p = (j, h) => [k.x + Math.sin((j * Math.PI) / 6) * k.rad, k.y + h, k.z + Math.cos((j * Math.PI) / 6) * k.rad], h = k.hy; // prettier-ignore
                if (k.t === 'ball') seg(p(i, 0), p(i + 1, 0));
                else seg(p(i, h), p(i + 1, h)), seg(p(i, -h), p(i + 1, -h)), i % 3 || seg(p(i, h), p(i, -h));
              }
          }
          const b = new T.BufferGeometry();
          b.setAttribute('position', new T.Float32BufferAttribute(L, 3));
          const m = new T.LineSegments(b, new T.LineBasicMaterial({ color: '#00ffee', depthTest: false, transparent: true }));
          m.renderOrder = 99;
          m.frustumCulled = false;
          g.add(m);
        }
        rip.R.scene.add(g);
      },
      ...v.slice(0, 5), solid,
    ); // prettier-ignore
  let n = 0;
  for (const v of AT) {
    const name = v[5] || String(++n).padStart(2, '0');
    for (const s of process.env.SOLID ? [false, true] : [false]) {
      await at(v, s);
      await page.run(0.05);
      await shot(`${id}-${name}${s ? '-s' : ''}`);
    }
  }
  log(AT.length, 'spots');
};
