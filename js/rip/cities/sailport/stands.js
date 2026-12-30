// Everybody in the stands of the Hall of Rippers, from game/data/stands.bin (tools/scenes/bake-stands.mjs): eight people, each in five moments
// between hands before the chest and arms in the air. The graphics card goes to and fro between them, so all of them cheer without a skeleton.
//
//   crowd(L, U, seats, HEAD, END)     U, HEAD, END: the clock and the lights all of the show share, see show.js. seats: who sits where (hall.js)
import { THREE } from '../../../render.js';
import { unzip } from '../../../body/store.js';
const { floor, PI } = Math,
  FILM = 5,
  QUARTERS = 4,
  /** which of the three meshes a row gets, the front one first */
  LOD = [0, 1, 1, 2, 2];
let kept = null;
/** the file: length of the head, the head as JSON { figures: [{ lod, n, t }] }, then for each of them five times its corners (x y z in mm), the
 *  normals of the first and the last moment, colour, marks (shade, shirt, stick) and its triangles */
const figures = () =>
  (kept ||= (async () => {
    const r = await fetch(new URL('../../../../data/stands.bin', import.meta.url));
    if (!r.ok) throw new Error('stands.bin: ' + r.status);
    const raw = await unzip(await r.arrayBuffer()),
      l = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + l)));
    let o = 4 + l;
    const take = (Kind, n) => new Kind(raw.slice(o, (o += n * Kind.BYTES_PER_ELEMENT)).buffer);
    return head.figures.map(({ lod, n, t }) => {
      const a = {},
        set = (k, Kind, size, norm) => (a[k] = new THREE.BufferAttribute(take(Kind, n * size), size, norm));
      for (let i = 0; i < FILM; i++) set(i ? 'p' + i : 'position', Int16Array, 3, false);
      set('normal', Int8Array, 3, true);
      set('n1', Int8Array, 3, true);
      set('color', Uint16Array, 3, true);
      set('mark', Uint8Array, 4, true);
      return { lod, a, index: new THREE.BufferAttribute(take(Uint16Array, t * 3), 1) };
    });
  })().catch((e) => ((kept = null), console.warn('nobody in the stands:', e.message), [])));

const paint = (U, HEAD, END) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    vertexShader: `${HEAD} attribute vec3 p1, p2, p3, p4, n1, color, cA; attribute vec4 mark, at, own; varying vec3 vC, vG; varying float vN, vS, vF;
        void main() {
          float a = atan(at.x, at.z), id = own.x, beat = uT * (4.6 + id) + id * 40.;
          // a wave goes round the hall now and then, and everybody is up while it is loud
          float wave = smoothstep(.86, 1., cos(a - uT * 1.1)) * smoothstep(.1, .5, sin(uT * .21));
          float up = clamp(max(wave, uUp * (.55 + .6 * h1(id * 7.))), 0., 1.), hop = abs(sin(beat)) * (.04 + .16 * up) * step(.25, up + id * .3) + .08 * up;
          // whoever has a stick of light keeps it high between two cheers, and they swing it
          float stick = step(.5, own.z), rest = stick * (.3 + .5 * h1(id * 3.)), u = clamp(mix(rest, 1., up) + (.05 + .1 * max(up, stick)) * sin(beat * .7 + id * 9.) + .04, 0., 1.) * 4.;
          vec4 k = max(vec4(0.), 1. - abs(vec4(u) - vec4(1., 2., 3., 4.)));
          vec3 p = (position * max(0., 1. - u) + p1 * k.x + p2 * k.y + p3 * k.z + p4 * k.w) * .001, n = normalize(mix(normal, n1, u * .25));
          if (mark.z > .5 && stick < .5) p *= 0.;
          p.x += .05 * sin(beat * .5) * p.y; p *= abs(own.y); p.y += hop;
          // every second one is the mirror image
          p.x *= own.w; n.x *= own.w;
          float c = cos(at.w), s = sin(at.w); mat2 y = mat2(c, -s, s, c); p.xz = y * p.xz; n.xz = y * n.xz; p += at.xyz;
          vN = dot(n, normalize(vec3(-at.x, 7., -at.z)));
          vec3 col = color * mix(vec3(1.), cA, mark.y) * mix(.62, 1., mark.x);
          // light that wanders over the stands
          vF = smoothstep(.55, .95, cos(a * 3. - uT * .5) * cos(a * 2. + uT * .31 + at.y * .3));
          vG = neon(floor(a * 1.9 + 9.) + 2.);
          vS = mark.z; vC = mix(col, neon(floor(id * 37.)) * 1.15 + .12, vS);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
    fragmentShader: `varying vec3 vC, vG; varying float vN, vS, vF; void main() {
          float w = max(fwidth(vN), .02), lit = smoothstep(.05 - w, .05 + w, vN);
          vec3 c = vC * mix(vec3(.56, .5, .82), vec3(1.06, 1., .96), lit); c = mix(c, c * .55 + vG * .38, vF * .6);
          gl_FragColor = vec4(mix(c, vC, vS), 1.);${END}`,
  });

/** they come as soon as the file is here */
export function crowd(L, U, seats, HEAD, END) {
  let gone = false;
  const all = [],
    R = L.app.R;
  L.done.push(() => {
    gone = true;
    for (const m of all) m.geometry.dispose(), m.material.dispose();
  });
  figures().then((F) => {
    if (gone || !F.length) return;
    const m = paint(U, HEAD, END),
      by = new Map(),
      many = F.length / 3;
    let last = -1;
    for (const s of seats) {
      const q = floor((((s.yaw / (2 * PI)) % 1) + 1) * QUARTERS) % QUARTERS,
        lod = LOD[s.row],
        // everybody sits in the front rows. Further up each quarter has one half of them in the middle rows and the other half at the back: half the draws
        step = lod ? 2 : 1,
        n = floor(many / step);
      // never the same face twice in a row
      let who = floor(s.r * 997) % n;
      if (who === last) who = (who + 1 + (floor(s.r * 31) % (n - 1))) % n;
      last = who;
      const key = [q, who * step + (lod ? (q + lod) % 2 : 0), lod].join();
      (by.get(key) || by.set(key, []).get(key)).push(s);
    }
    for (const [key, l] of by) {
      const [, who, lod] = key.split(',').map(Number),
        f = F.filter((e) => e.lod === lod)[who],
        g = new THREE.InstancedBufferGeometry(),
        set = (k, a, n) => g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(a), n));
      for (const k in f.a) g.setAttribute(k, f.a[k]);
      g.index = f.index;
      g.instanceCount = l.length;
      set('at', l.flatMap((s) => [...s.at, s.yaw]), 4); // prettier-ignore
      set('cA', l.flatMap((s) => R.ink(s.body).toArray()), 3); // prettier-ignore
      set('own', l.flatMap((s) => [s.r, 1.08 + (s.size - 1.1) * 0.45, s.stick, floor(s.r * 5077) % 2 ? 1 : -1]), 4); // prettier-ignore
      const b = new THREE.Box3();
      for (const s of l) b.expandByPoint(new THREE.Vector3(...s.at)), b.expandByPoint(new THREE.Vector3(s.at[0], s.at[1] + 2, s.at[2]));
      g.boundingSphere = b.expandByScalar(0.8).getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(g, m);
      mesh.name = 'crowd';
      mesh.castShadow = mesh.receiveShadow = false;
      L.group.add(mesh);
      all.push(mesh);
    }
  });
}
figures();
